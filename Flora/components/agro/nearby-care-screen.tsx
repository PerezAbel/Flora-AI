import { AccountPage } from "@/components/agro/account-page";
import { ListingPhotoPicker } from "@/components/agro/listing-photo-picker";
import type { PropsWithChildren } from "react";
import ExpertMap from '@/components/agro/expert-map';
import { Button, Card, Field, Icon, Page, Pill, Sheet, Text, s } from '@/components/agro/ui';
import { imageSource, photos, useAgro } from '@/contexts/agro-context';
import { useTheme } from '@/contexts/theme-context';
import { careCategories, findPractices, sampleVetListings, type CarePosition, type ExpertPin, type VetListing } from '@/services/vet-directory';
import * as Location from 'expo-location';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';

type Draft = Omit<VetListing, 'id' | 'sample' | 'services'> & { services: string };
const emptyDraft: Draft = {
  name: '', practitioner: '', category: 'vet', town: '', address: '', phone: '',
  services: '', description: '', hours: '', fees: '', farmVisits: false,
};
const makeListingId = () => 'practice-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

const veterinaryGallery = [
  { photo: require('@/assets/images/agro/vet-gallery-front.webp'), label: 'Front view of a veterinarian examining a goat' },
  { photo: require('@/assets/images/agro/vet-gallery-left.webp'), label: 'Left-side view of the veterinary exam' },
  { photo: require('@/assets/images/agro/vet-gallery-right.webp'), label: 'Right three-quarter view of the veterinary exam' },
];

function practiceImage({ category, photoUri }: VetListing) {
  if (photoUri) return { uri: photoUri };
  if (category === 'agronomist' || category === 'pathologist') return imageSource(photos.maize);
  if (category === 'agrovet' || category === 'pharmacy') return imageSource(photos.tools);
  return imageSource(photos.livestock);
}

function MyVetsPage({ children }: PropsWithChildren) {
  return <AccountPage>{children}</AccountPage>;
}

export default function NearbyCareScreen({ management = false }: { management?: boolean }) {
  const { colors } = useTheme();
  const { vetListings, setVetListings } = useAgro();
  const params = useLocalSearchParams<{ category?: string }>();
  const category = careCategories.some(option => option.id === params.category) ? params.category : 'all';
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const [notice, setNotice] = useState('');
  const [formError, setFormError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [detailId, setDetailId] = useState<string>();
  const [deleteId, setDeleteId] = useState<string>();
  const [nearby, setNearby] = useState<VetListing[]>([]);
  const [position, setPosition] = useState<CarePosition | null>(null);
  const [searchLabel, setSearchLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [locationError, setLocationError] = useState('');
  const searchId = useRef(0);
  const showSamples = !management && nearby.length === 0;
  const detail = (management ? vetListings : [...nearby, ...sampleVetListings]).find(listing => listing.id === detailId);

  const visible = useMemo(() => {
    const source = management ? vetListings : showSamples ? sampleVetListings : nearby;
    return source.filter(listing =>
      (management || category === 'all' || listing.category === category) &&
      [listing.name, listing.practitioner, listing.town, listing.address, ...listing.services].join(' ').toLowerCase().includes(query.trim().toLowerCase())
    );
  }, [management, vetListings, nearby, showSamples, category, query]);
  const pins = useMemo<ExpertPin[]>(() => visible.flatMap(item => item.position && !item.sample ? [
    { ...item.position, id: item.id, name: item.name, category: item.category, sample: item.sample },
  ] : []), [visible]);

  const searchNearby = useCallback(async (search: { town: string } | { requestPermission: boolean }) => {
    const town = 'town' in search ? search.town.trim() : '';
    if ('town' in search && !town) return;
    const id = ++searchId.current;
    setLoading(true);
    setLocationError('');
    setSearchLabel('');
    setNearby([]);
    setPosition(null);
    try {
      let center: CarePosition | null = null;
      if ('requestPermission' in search) {
        if (search.requestPermission && !(await Location.requestForegroundPermissionsAsync()).granted) {
          throw new Error('Location access is off. Search by town instead.');
        }
        const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        center = {
          latitude: Number(coords.latitude.toFixed(4)),
          longitude: Number(coords.longitude.toFixed(4)),
        };
      }
      if (id !== searchId.current) return;
      setPosition(center);
      const results = await findPractices(center ?? { town });
      if (id !== searchId.current) return;
      setNearby(results);
      setSearchLabel(center ? 'Within 30 km of your location' : `Verified offices in ${town}`);
    } catch (error) {
      if (id !== searchId.current) return;
      setLocationError(error instanceof Error ? error.message : 'Search unavailable. Try entering a town.');
    } finally {
      if (id === searchId.current) setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    if (management || searchId.current) return;
    let active = true;
    void Location.getForegroundPermissionsAsync().then(permission => {
      if (active && searchId.current === 0 && permission.granted) {
        void searchNearby({ requestPermission: false });
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [management, searchNearby]));

  const openLink = async (url: string) => {
    try { await Linking.openURL(url); }
    catch { setNotice('Could not open this link. Please try again or use the contact details shown.'); }
  };
  const startListing = (listing?: VetListing) => {
    setEditingId(listing?.id);
    setDraft(listing ? { ...listing, services: listing.services.join(', ') } : emptyDraft);
    setFormError('');
    setShowForm(true);
  };
  const updateDraft = <Key extends keyof Draft>(key: Key, value: Draft[Key]) => setDraft(previous => ({ ...previous, [key]: value }));
  const save = () => {
    const phone = draft.phone.replace(/[\s()-]/g, '');
    const services = [...new Set(draft.services.split(/[,\n]/).map(service => service.trim()).filter(Boolean))];
    if (!draft.name.trim() || !draft.practitioner.trim() || !draft.town.trim() || !draft.address.trim() || !services.length) {
      setFormError('Add a practice name, practitioner, town, address and at least one service.');
      return;
    }
    if (!/^\+?\d{9,15}$/.test(phone)) {
      setFormError('Enter a valid phone number, including the country code where needed.');
      return;
    }
    const listing: VetListing = {
      id: editingId ?? makeListingId(), sample: false,
      name: draft.name.trim(), practitioner: draft.practitioner.trim(), category: draft.category,
      town: draft.town.trim(), address: draft.address.trim(), phone, services,
      description: draft.description.trim(), hours: draft.hours.trim(), fees: draft.fees.trim(), farmVisits: draft.farmVisits,
      photoUri: draft.photoUri,
    };
    setVetListings(previous => editingId ? previous.map(item => item.id === editingId ? listing : item) : [listing, ...previous]);
    setShowForm(false);
    setQuery('');
    setNotice('Listing saved for this app session. It is not published to other farmers yet.');
  };
  const searchMaps = () => {
    const search = careCategories.find(option => option.id === category)?.query ?? 'veterinarian or agronomist';
    void openLink('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(search + (area.trim() ? ' in ' + area.trim() : ' near me')));
  };

  const CarePage = management ? MyVetsPage : Page;
  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <CarePage>
        {management ? (
          <Button title="Add your practice" icon="add-outline" onPress={() => startListing()} />
        ) : (
          <View style={s.row}>
            <View style={[styles.search, styles.townSearch, { backgroundColor: colors.card }]}>
              <Icon name="location-outline" size={18} color={colors.muted} />
              <TextInput accessibilityLabel="Town or area" value={area} onChangeText={setArea}
                placeholder="Enter a town…" placeholderTextColor={colors.muted}
                onSubmitEditing={() => void searchNearby({ town: area })} returnKeyType="search"
                style={[styles.searchInput, { color: colors.text }]} />
            </View>
            <Button title="Search town" disabled={!area.trim() || loading} onPress={() => void searchNearby({ town: area })} />
          </View>
        )}
        <View style={[styles.search, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Icon name="search" size={18} color={colors.muted} />
          <TextInput accessibilityLabel="Search practices or services" placeholder="Search vets, practices, services…" placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} style={[styles.searchInput, { color: colors.text }]} />
        </View>
        {!management && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Pill text="All care" active={category === 'all'} onPress={() => router.setParams({ category: 'all' })} />
            {careCategories.map(option => <Pill key={option.id} text={option.label} active={category === option.id} onPress={() => router.setParams({ category: option.id })} />)}
          </ScrollView>
        )}
        {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
        {!management && (
          <View style={styles.mapSection}>
            <Text accessibilityRole="header" style={s.sectionTitle}>Office map</Text>
            <ExpertMap center={position} pins={pins} onSelect={id => { setNotice(''); setDetailId(id); }} />
            <Button title="Use my location" icon="locate-outline" disabled={loading} onPress={() => void searchNearby({ requestPermission: true })} />
            {loading && <Text accessibilityLiveRegion="polite" style={s.small}>Finding care offices…</Text>}
            {!!locationError && <Text accessibilityRole="alert" style={s.small}>{locationError}</Text>}
            <View style={styles.legend}>
              <Text style={s.small}>V · Vets and animal hospitals</Text>
              <Text style={s.small}>A · Agronomists and plant specialists</Text>
            </View>
          </View>
        )}
        <Text accessibilityRole="header" style={management ? s.sectionTitle : s.title}>
          {management ? `Your practices · ${visible.length}` : 'Nearby offices'}
        </Text>
        {!management && (
          <>
            {!!searchLabel && (
              <Text accessibilityLiveRegion="polite" style={s.small}>
                {showSamples ? 'No verified offices found. Try another town or check Google Maps.' : `${searchLabel} · ${visible.length} shown`}
              </Text>
            )}
            {showSamples && !searchLabel && !loading && !locationError && (
              <Text style={s.small}>Use your location or search by town to find verified offices.</Text>
            )}
            {careCategories.map(type => {
              const offices = visible.filter(listing => listing.category === type.id);
              if (!offices.length) return null;
              return (
                <View key={type.id} style={styles.officeGroup}>
                  <Text accessibilityRole="header" style={s.sectionTitle}>{type.label}</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    directionalLockEnabled
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.officeRow}
                  >
                    {offices.map(listing => (
                      <Pressable
                        key={listing.id}
                        accessibilityRole="button"
                        accessibilityLabel={`View ${listing.name}${listing.distanceKm == null ? '' : `, ${listing.distanceKm} km away`}`}
                        onPress={() => { setNotice(''); setDetailId(listing.id); }}
                        style={({ pressed }) => [styles.officeCard, { backgroundColor: colors.card, borderColor: colors.line }, pressed && styles.pressed]}
                      >
                        <Image source={practiceImage(listing)} style={[styles.practicePhoto, { backgroundColor: colors.raised }]} accessible={false} />
                        <View style={styles.officeDetails}>
                          <View style={styles.officeHeading}>
                            <Text style={styles.officeName}>{listing.name}</Text>
                            <Icon name="chevron-forward" size={16} color={colors.muted} />
                          </View>
                          {!!(listing.address || listing.town) && <Text style={s.small} numberOfLines={2}>{[listing.address, listing.town].filter(Boolean).join(', ')}</Text>}
                          {!!listing.hours && <Text style={s.small} numberOfLines={2}>{listing.hours}</Text>}
                          {listing.services.length > 0 && <Text style={s.small} numberOfLines={2}>{listing.services.join(' · ')}</Text>}
                          {listing.distanceKm != null && <Text style={[styles.officeDistance, { color: colors.mint }]}>{listing.distanceKm} km away</Text>}
                          {listing.sample && <Text style={s.small}>Preview listing</Text>}
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              );
            })}
          </>
        )}
        {management && (
          <View style={styles.grid}>
            {visible.map(listing => {
              const type = careCategories.find(option => option.id === listing.category)!;
              return (
                <View key={listing.id} style={[styles.product, { backgroundColor: colors.card }]}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`View services for ${listing.name}`} onPress={() => { setNotice(''); setDetailId(listing.id); }}>
                    <Image source={practiceImage(listing)} style={[styles.practicePhoto, { backgroundColor: colors.raised }]} accessibilityLabel={listing.photoUri ? `Photo of ${listing.name}` : "Illustrative farm image, not a photo of this practice"} />
                    <Text style={[styles.productBadge, { backgroundColor: colors.raised, color: colors.mint }]}>Your listing</Text>
                    <View style={{ padding: 12, gap: 4 }}>
                      <Text style={[s.small, { fontSize: 10 }]} numberOfLines={1}>{listing.practitioner}</Text>
                      <Text style={[s.text, { fontWeight: '700', fontSize: 13, lineHeight: 18 }]} numberOfLines={2}>{listing.name}</Text>
                      <Text style={{ color: colors.orange, fontSize: 10 }} numberOfLines={1}>{type.label} · {listing.town}{listing.distanceKm != null ? ` · ${listing.distanceKm} km` : ''}</Text>
                      <Text style={[s.small, { fontSize: 10 }]} numberOfLines={2}>{listing.services.join(' · ')}</Text>
                    </View>
                  </Pressable>
                  <View style={[s.between, { paddingHorizontal: 12, paddingBottom: 10, gap: 6 }]}>
                    <Text style={{ color: colors.mint, fontSize: 14, fontWeight: '800', flex: 1 }} numberOfLines={2}>{listing.fees || 'Ask for a quote'}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${listing.name}`} onPress={() => startListing(listing)} style={[styles.add, { backgroundColor: colors.raised }]}>
                      <Icon name="create-outline" size={18} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
        {!visible.length && !loading && (
          <Card>
            <Icon name="storefront-outline" size={36} />
            <Text style={s.sectionTitle}>{management ? 'Your practice belongs here' : 'No matching offices'}</Text>
            <Text style={s.small}>{management ? 'Add your practice and list the services you offer to farmers.' : 'Try a different category or search term.'}</Text>
          </Card>
        )}
        {!management && (
          <Button title="Find providers in Google Maps" icon="map-outline" onPress={searchMaps} />
        )}
        {management && <Text style={s.small}>Practice drafts are saved for this app session.</Text>}
      </CarePage>
      {management && (
        <Sheet visible={showForm} title={editingId ? 'Edit your practice' : 'List your practice'} onClose={() => setShowForm(false)}>
          <Text style={s.small}>Describe your practice and the services farmers can contact you for. This saves a session preview.</Text>
          <Field label="Practice or facility name *" value={draft.name} onChangeText={value => updateDraft('name', value)} placeholder="Your veterinary practice" />
          {showForm && <ListingPhotoPicker label="Practice photo" uri={draft.photoUri} onChange={uri => updateDraft('photoUri', uri)} />}
          <Field label="Practitioner or team name *" value={draft.practitioner} onChangeText={value => updateDraft('practitioner', value)} placeholder="Practitioner or team" />
          <Text style={s.small}>Practice type</Text>
          <View style={styles.services}>{careCategories.map(option => <Pill key={option.id} text={option.label} active={draft.category === option.id} onPress={() => updateDraft('category', option.id)} />)}</View>
          <Field label="Town / county *" value={draft.town} onChangeText={value => updateDraft('town', value)} placeholder="Town and county" />
          <Field label="Address / landmark *" value={draft.address} onChangeText={value => updateDraft('address', value)} placeholder="Street, building or landmark" />
          <Field label="Contact phone *" value={draft.phone} onChangeText={value => updateDraft('phone', value)} placeholder="+254712345678" />
          <Field label="Services offered *" value={draft.services} onChangeText={value => updateDraft('services', value)} placeholder="Consultations, vaccinations, poultry care…" multiline />
          <Text style={s.small}>Separate services with commas or new lines.</Text>
          <Field label="About your practice" value={draft.description} onChangeText={value => updateDraft('description', value)} placeholder="Animals or crops you work with, experience and service area" multiline />
          <Field label="Opening hours" value={draft.hours} onChangeText={value => updateDraft('hours', value)} placeholder="Mon–Sat, 8am–5pm; appointments available" />
          <Field label="Fees / pricing" value={draft.fees} onChangeText={value => updateDraft('fees', value)} placeholder="Include currency, or ask for a quote" />
          <View style={s.between}><Text style={s.text}>Farm visits available</Text><Switch accessibilityLabel="Offer farm visits" value={draft.farmVisits} onValueChange={value => updateDraft('farmVisits', value)} /></View>
          {!!formError && <Text accessibilityRole="alert" style={s.text}>{formError}</Text>}
          <Button title={editingId ? 'Save changes' : 'Save practice listing'} icon="checkmark-outline" onPress={save} />
          {editingId && <Button title="Remove listing" secondary icon="trash-outline" onPress={() => { setShowForm(false); setDeleteId(editingId); }} />}
        </Sheet>
      )}
      <Sheet visible={!!detail} title={detail?.name ?? 'Practice details'} onClose={() => setDetailId(undefined)}>
        {detail && (
          <>
            <Text style={s.small}>{detail.sample ? 'Preview listing' : detail.directory ? 'Verified practice' : 'Session listing'} · {careCategories.find(option => option.id === detail.category)?.label}</Text>
            {!!detail.photoUri && <Image source={{ uri: detail.photoUri }} accessibilityLabel={`Photo of ${detail.name}`} style={[styles.detailPhoto, { backgroundColor: colors.raised }]} />}
            {!detail.photoUri && (detail.category === 'vet' || detail.category === 'hospital') && (
              <View style={styles.officeGroup}>
                <Text accessibilityRole="header" style={s.sectionTitle}>Illustrative photo gallery</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} directionalLockEnabled contentContainerStyle={styles.officeRow}>
                  {veterinaryGallery.map(({ photo, label }) => (
                    <Image key={label} source={photo} accessibilityLabel={label} style={[styles.galleryPhoto, { backgroundColor: colors.raised }]} />
                  ))}
                </ScrollView>
              </View>
            )}
            {!!detail.practitioner && <Text style={s.sectionTitle}>{detail.practitioner}</Text>}
            <Text style={s.text}>{detail.description || 'Contact the practice for more information.'}</Text>
            <Text style={s.sectionTitle}>Services offered</Text>
            {!detail.services.length && <Text style={s.small}>Contact the practice for its available services.</Text>}
            {detail.services.map(service => <View key={service} style={s.row}><Icon name="checkmark-circle-outline" size={18} /><Text style={[s.text, styles.screen]}>{service}</Text></View>)}
            <Text style={s.sectionTitle}>Location & availability</Text>
            {!!(detail.address || detail.town) && <Text style={s.text}>{[detail.address, detail.town].filter(Boolean).join(', ')}</Text>}
            {detail.distanceKm != null && <Text style={s.text}>{detail.distanceKm} km from your search location</Text>}
            <Text style={s.text}>{detail.hours || 'Contact for opening hours'}</Text>
            <Text style={s.text}>{detail.farmVisits ? 'Farm visits available — contact to arrange.' : 'Contact the practice to arrange a visit.'}</Text>
            <Text style={s.sectionTitle}>Fees</Text>
            <Text style={s.text}>{detail.fees || 'Ask for a quote'}</Text>
            {!detail.sample && (
              <>
                {!!detail.phone && <>
                  <Text selectable style={s.text}>{detail.phone}</Text>
                  <Button title="Call practice" icon="call-outline" onPress={() => void openLink('tel:' + detail.phone.replace(/[^+\d]/g, ''))} />
                </>}
                <Button title="Directions in Google Maps" secondary icon="map-outline" onPress={() => {
                  const destination = detail.position ? `${detail.position.latitude},${detail.position.longitude}` : [detail.name, detail.address, detail.town].filter(Boolean).join(', ');
                  void openLink('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destination));
                }} />
              </>
            )}
            {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
          </>
        )}
      </Sheet>
      {management && (
        <Sheet visible={!!deleteId} title="Remove this listing?" onClose={() => setDeleteId(undefined)}>
          <Text style={s.text}>This removes the practice and its services from your session directory.</Text>
          <Button title="Remove listing" onPress={() => { setVetListings(previous => previous.filter(listing => listing.id !== deleteId)); setDeleteId(undefined); setDetailId(undefined); setNotice('Listing removed.'); }} />
          <Button title="Keep listing" secondary onPress={() => setDeleteId(undefined)} />
        </Sheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  search: { flexDirection: 'row', gap: 9, alignItems: 'center', paddingHorizontal: 14, borderRadius: 13 },
  townSearch: { flex: 1, minWidth: 0 },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 14 },
  mapSection: { gap: 10 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  officeGroup: { gap: 8 },
  officeRow: { gap: 12, paddingBottom: 4 },
  officeCard: { width: 208, borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  officeDetails: { flexGrow: 1, padding: 12, gap: 4 },
  officeHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  officeName: { flex: 1, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  officeDistance: { fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.65 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  product: { width: '47%', flexGrow: 1, borderRadius: 16, overflow: 'hidden', maxWidth: '49%' },
  practicePhoto: { width: '100%', height: 135 },
  detailPhoto: { width: '100%', height: 185, borderRadius: 12 },
  galleryPhoto: { width: 256, height: 144, borderRadius: 12 },
  productBadge: { position: 'absolute', top: 8, left: 8, fontSize: 10, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 10 },
  add: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  services: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
