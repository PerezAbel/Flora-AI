import { Button, Card, Icon, Label, Pill, Text, s } from '@/components/agro/ui';
import { imageSource, photos, useAgro } from "@/contexts/agro-context";
import { useTheme } from '@/contexts/theme-context';
import {
  crops, emptyBudget, emptySoil, getFarms, getPlan, readSoilReport, sampleSoil,
  soilChoices, stages, type Farm, type Plan, type Soil,
} from '@/services/farm-planner';
import type { SavedFarm } from '@/services/saved-farms';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { Image, ImageBackground, Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

function Field({ title, value, onChange, numeric, placeholder, multiline }: {
  title: string; value: string; onChange: (value: string) => void;
  numeric?: boolean; placeholder?: string; multiline?: boolean;
}) {
  const { colors } = useTheme();
  return <View style={styles.field}>
    <Text style={s.small}>{title}</Text>
    <TextInput accessibilityLabel={title} value={value} onChangeText={onChange} multiline={multiline}
      keyboardType={numeric ? 'numbers-and-punctuation' : 'default'} placeholder={placeholder}
      maxLength={multiline ? 4096 : numeric ? 25 : 300} placeholderTextColor={colors.muted}
      style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.line }]} />
  </View>;
}

function Choices({ title, selected, values, onChange }: {
  title: string; selected: string; values: readonly (readonly [string, string])[];
  onChange: (value: string) => void;
}) {
  return <View style={styles.field}>
    <Text style={s.small}>{title}</Text>
    <View style={styles.row}>{values.map(([key, label]) =>
      <Pill key={key} text={label} active={key === selected} onPress={() => onChange(key)} />)}</View>
  </View>;
}

function Toggle({ title, value, onChange }: { title: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={s.between}><Text style={s.small}>{title}</Text>
    <Switch accessibilityLabel={title} value={value} onValueChange={onChange} />
  </View>;
}

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return <Card><Text accessibilityRole="header" style={styles.heading}>{title}</Text><View style={styles.content}>{children}</View></Card>;
}

function Expand({ title, children }: PropsWithChildren<{ title: string }>) {
  const [open, setOpen] = useState(false);
  return <Card>
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}
      style={[s.between, styles.expand]}>
      <Text style={styles.heading}>{title}</Text><Icon name={open ? 'chevron-up' : 'chevron-down'} />
    </Pressable>
    {open && <View style={styles.content}>{children}</View>}
  </Card>;
}

const unit = (value: number | null | undefined, label: string) =>
  value == null ? '—' : `${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}${label}`;
const dates = (values: string[], empty = 'No candidates') => values.join(', ') || empty;
const choices = (values: readonly string[]) => values.map(value => [value, value[0].toUpperCase() + value.slice(1)] as const);

function PlanResults({ plan }: { plan: Plan }) {
  return <>
    <Section title={plan.sample ? 'Sample forecast · Nairobi area' : plan.farm || 'Location forecast'}>
      <Text style={s.small}>{plan.sample ? 'Illustrative data for testing.' : `Open-Meteo model forecast · ${plan.timezone ?? 'Unknown time zone'}`}</Text>
      {plan.daily.length > 0 && <Text>{unit(plan.current.temperature, ' °C')} · {unit(plan.current.chance, '% rain chance')} · {unit(plan.current.humidity, '% humidity')} · {unit(plan.current.wind, ' km/h wind')}</Text>}
      <Text style={s.small}>Elevation {unit(plan.elevation, ' m')}</Text>
      {plan.daily.length ? plan.daily.slice(0, 7).map(day => <Text key={day.date} style={s.small}>
        {day.date} · {unit(day.low, '°')} to {unit(day.high, '°C')} · {unit(day.rain, ' mm rain')} · {unit(day.chance, '% chance')} · {unit(day.humidity, '% humidity')} · {unit(day.wind, ' km/h')}
      </Text>) : <Text>Forecast unavailable. Try again or use the sample farm.</Text>}
    </Section>
    <Expand title="Extended forecast">
      {plan.daily.slice(7).map(day => <Text key={day.date} style={s.small}>
        {day.date} · {unit(day.low, '°')} to {unit(day.high, '°C')} · {unit(day.rain, ' mm rain')} · {unit(day.chance, '% chance')}
      </Text>)}
      <Label>HOURLY · NEXT 48 HOURS</Label>
      {plan.hourly.length ? plan.hourly.map(hour => <Text key={hour.date} style={s.small}>
        {hour.date.replace('T', ' ')} · {unit(hour.temperature, '°C')} · {unit(hour.rain, ' mm rain')} · {unit(hour.chance, '% chance')} · {unit(hour.humidity, '% humidity')} · {unit(hour.wind, ' km/h')}
      </Text>) : <Text style={s.small}>Hourly forecast unavailable.</Text>}
    </Expand>
    <Section title="Farm advisories">
      {plan.windows.alerts.length ? plan.windows.alerts.map(alert => <View key={`${alert.id}-${alert.date}`} style={styles.item}>
        <Text style={styles.emphasis}>{alert.title} · {alert.date}</Text><Text style={s.small}>{alert.body}</Text>
      </View>) : <Text style={s.small}>No advisories from the available forecast.</Text>}
      {plan.saved_alerts != null && <Text>{plan.saved_alerts} new advisories saved to notifications.</Text>}
    </Section>
    <Expand title="Microclimate readings">
      {Object.entries(plan.sensors).map(([name, reading]) => <Text key={name} style={s.small}>
        {name.replace('_', ' ')} · {unit(reading.value, ' ' + reading.unit)} · {new Date(reading.recorded_at).toLocaleString()}{reading.stale ? ' · last reading' : ''}
      </Text>)}
      {!Object.keys(plan.sensors).length && <Text style={s.small}>Choose a saved farm with connected sensors to see readings.</Text>}
    </Expand>
    {plan.answer && <Section title="Weather assistant"><Text>{plan.answer}</Text></Section>}
    <Section title="Crop suitability">
      <Text style={s.small}>Preliminary screening using the available soil, climate and elevation inputs.</Text>
      {plan.crops.map(crop => <View key={crop.id} style={styles.item}>
        <Text style={styles.emphasis}>{crop.name} · {crop.score == null ? 'Insufficient inputs' : `${crop.score}% screening match`}</Text>
        {!!crop.matches.length && <Text style={s.small}>Matches {crop.matches.join(', ')}</Text>}
        {!!crop.flags.length && <Text style={s.small}>Check {crop.flags.join(', ')}</Text>}
      </View>)}
    </Section>
    <Section title="Field work · next seven days">
      <Text>Planting candidates · {dates(plan.windows.planting)}</Text>
      <Text>Drying candidates · {dates(plan.windows.harvest)}</Text>
      <Text>Review fertilizer or spray weather · {dates(plan.windows.application)}</Text>
      <Text>Three-day ET₀ minus rain · {unit(plan.windows.deficit, ' mm')}</Text>
      <Text style={s.small}>{plan.windows.soil_note} Before applying a product, check its label and conditions in the field.</Text>
    </Section>
    <Section title="Harvest and growth stages">
      <Text style={styles.emphasis}>{plan.harvest.start} to {plan.harvest.end}</Text>
      <Text>{plan.harvest.method}</Text>
      {plan.harvest.normal_days > 0 && <Text style={s.small}>{plan.harvest.weather_days} days with daily temperatures and {plan.harvest.normal_days} days estimated from historical monthly averages.</Text>}
      {plan.harvest.coverage_gap && <Text style={s.small}>Temperature coverage is insufficient for a heat-based maturity estimate.</Text>}
      {plan.harvest.stages.map(stage => <Text key={stage.name} style={s.small}>{stage.name} · {stage.date}</Text>)}
      <Text style={s.small}>Dry dates in the maturity range · {dates(plan.harvest.dry_dates, 'Unavailable in the current forecast')}</Text>
    </Section>
    <Expand title="Yield and profit scenarios">
      {plan.budgets.length ? plan.budgets.map(item => <Text key={item.crop}>{item.crop} · {item.yield_low}–{item.yield_high} t/ha · Margin {item.profit_low} to {item.profit_high} per hectare</Text>)
        : <Text style={s.small}>Enter a yield and cost scenario to compare crops.</Text>}
    </Expand>
    <Expand title="Seasonal outlook">
      <Text style={s.small}>Rain probabilities show the share of model runs in each category against the last 10 complete years. Model anomalies use the provider’s baseline.</Text>
      {plan.seasonal.length ? plan.seasonal.map(month => <View key={month.date} style={styles.item}>
        <Text>{month.date} · Rain anomaly {unit(month.rain_anomaly, ' mm')} · Temperature anomaly {unit(month.temperature_anomaly, ' °C')}</Text>
        {month.probabilities && <Text style={s.small}>Rainfall · {month.probabilities.drier}% drier · {month.probabilities.near}% near typical · {month.probabilities.wetter}% wetter</Text>}
      </View>)
        : <Text style={s.small}>Seasonal outlook unavailable.</Text>}
    </Expand>
    <Expand title="Historical climate · recent months">
      {plan.history.length ? plan.history.map(month => <Text key={month.date}>{month.date} · {unit(month.rain, ' mm rain')} · {unit(month.temperature, ' °C mean temperature')}</Text>)
        : <Text style={s.small}>Historical climate data unavailable.</Text>}
    </Expand>
  </>;
}

export default function CropPlanner({ selectedFarm, scanId }: {
  selectedFarm?: SavedFarm;
  scanId?: string;
}) {
  const { colors } = useTheme();
  const initialLatitude = selectedFarm?.latitude;
  const initialLongitude = selectedFarm?.longitude;
  const hasFarmCoordinates = initialLatitude != null && initialLongitude != null;
  const [mode, setMode] = useState(hasFarmCoordinates ? 'live' : 'sample');
  const { soilScans } = useAgro();
  const initialScan = soilScans.find(scan => scan.id === scanId);
  const [panel, setPanel] = useState(initialScan ? 'edit' : 'results');
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farm, setFarm] = useState('');
  const [location, setLocation] = useState({
    latitude: initialLatitude?.toString() ?? '', longitude: initialLongitude?.toString() ?? '', elevation: '',
  });
  const [soil, setSoil] = useState<Soil>(initialScan ? { ...emptySoil, ...initialScan.readings } : hasFarmCoordinates ? emptySoil : sampleSoil);
  const [scanReadingsApplied, setScanReadingsApplied] = useState(!!initialScan);
  const [report, setReport] = useState('');
  const [crop, setCrop] = useState('maize');
  const [variety, setVariety] = useState('standard');
  const [planting, setPlanting] = useState('');
  const [stage, setStage] = useState('');
  const [observed, setObserved] = useState('');
  const [waterStress, setWaterStress] = useState(false);
  const [heat, setHeat] = useState({ heat_low: '', heat_high: '' });
  const [budget, setBudget] = useState(emptyBudget);
  const [budgets, setBudgets] = useState<Record<string, typeof emptyBudget>>({});
  const [question, setQuestion] = useState('');
  const [saveAlerts, setSaveAlerts] = useState(false);
  const [plan, setPlan] = useState<Plan>();
  const [busy, setBusy] = useState(true);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const initialRequest = hasFarmCoordinates
      ? { mode: 'live', latitude: initialLatitude, longitude: initialLongitude }
      : { mode: 'sample' };
    getPlan(initialRequest).then(result => { if (active) setPlan(result); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [hasFarmCoordinates, initialLatitude, initialLongitude]);

  useEffect(() => {
    if (mode !== 'live') return;
    let active = true;
    getFarms().then(records => { if (active) setFarms(records); })
      .catch(() => { if (active) setFarms([]); });
    return () => { active = false; };
  }, [mode]);

  function selectMode(value: string) {
    if (busy || value === mode) return;
    setMode(value);
    setPlan(undefined);
    if (!scanReadingsApplied) setSoil(value === 'sample' ? sampleSoil : emptySoil);
    setStatus('');
    setError('');
  }

  function selectCrop(value: string) {
    setCrop(value);
    setBudget(budgets[value] ?? emptyBudget);
    setHeat({ heat_low: '', heat_high: '' });
  }

  async function update() {
    if (busy) return;
    setError('');
    setStatus('');
    const nextBudgets = { ...budgets };
    if (Object.values(budget).some(value => value.trim())) nextBudgets[crop] = budget;
    else delete nextBudgets[crop];
    const data: Record<string, unknown> = {
      mode, crop, variety, question: question.trim(), water_stress: waterStress,
      soil: Object.fromEntries(Object.entries(soil).filter(([, value]) => value !== '')),
      budgets: nextBudgets,
    };
    if (mode === 'live') {
      if (location.elevation.trim()) data.elevation = location.elevation;
      if (farm) { data.farm = farm; data.save_alerts = saveAlerts; }
      else { data.latitude = location.latitude; data.longitude = location.longitude; }
    }
    if (planting.trim()) data.planting_date = planting.trim();
    if (stage) data.stage = stage;
    if (observed.trim()) data.observed_date = observed.trim();
    for (const [key, value] of Object.entries(heat)) if (value.trim()) data[key] = value;
    setBusy(true);
    try {
      setPlan(await getPlan(data));
      setBudgets(nextBudgets);
      setStatus('Farm plan updated.');
      setPanel('results');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the farm plan.');
    } finally { setBusy(false); }
  }

  const forecastSummary = plan?.daily.length
    ? [unit(plan.current.temperature, ' °C'), unit(plan.current.chance, '% rain chance')].join(' · ')
    : 'Weather, planting windows and harvest planning';

  return <>
    <ImageBackground source={imageSource(photos.farm)} style={styles.forecastCard} imageStyle={styles.forecastImage}>
      <View style={styles.forecastShade}>
        <Text accessibilityRole="header" style={styles.forecastTitle}>Weather forecast</Text>
        <Text style={styles.forecastText}>{forecastSummary}</Text>
        {plan && <Text style={styles.forecastText}>{plan.sample ? 'Sample forecast · Nairobi area' : plan.farm || 'Location forecast'}</Text>}
      </View>
    </ImageBackground>
    <Section title="Soil scans">
      {!soilScans.length && <Text style={s.small}>Choose Soil in Flora AI to save a scan here.</Text>}
      {soilScans.map(scan => (
        <View key={scan.id} style={styles.scan}>
          <View style={s.row}>
            <Image source={{ uri: scan.imageUri }} accessibilityLabel="Saved soil photo" style={styles.scanPhoto} />
            <View style={{ flex: 1 }}>
              <Text style={styles.emphasis}>{scan.analysis.color_label}</Text>
              <Text style={s.small}>{new Date(scan.capturedAt).toLocaleDateString()} · {scan.analysis.contrast.toLowerCase()} photo contrast</Text>
              <Text style={s.small}>{[
                scan.readings.ph && `pH ${scan.readings.ph}`,
                scan.readings.moisture && `${scan.readings.moisture}% moisture`,
                scan.readings.texture,
              ].filter(Boolean).join(' · ') || 'Photo observations'}</Text>
            </View>
          </View>
          {!!Object.keys(scan.readings).length && <Button title="Use measured readings" secondary onPress={() => {
            setSoil({ ...emptySoil, ...scan.readings });
            setScanReadingsApplied(true);
            setError('');
            setStatus('Measured soil readings loaded.');
            setPanel('edit');
          }} />}
        </View>
      ))}
    </Section>
    <View style={styles.planDetails}>
      <Button
        title={panel === 'edit' ? 'Back to forecast' : 'Edit farm plan'}
        icon={panel === 'edit' ? 'arrow-back' : 'create-outline'}
        secondary
        onPress={() => setPanel(panel === 'edit' ? 'results' : 'edit')}
      />
    {panel === 'edit' && <>
    <Section title="Farm and forecast">
      <Choices title="Data source" selected={mode} values={[[ 'sample', 'Sample farm' ], ['live', 'Live forecast']]} onChange={selectMode} />
      {mode === 'live' && <>
        {!!farms.length && <Choices title="Farm" selected={farm} values={[['', 'Enter coordinates'], ...farms.map(entry => [entry.id, entry.name] as const)]} onChange={setFarm} />}
        <View style={styles.row}>
          {!farm && <>
            <Field title="Latitude" numeric value={location.latitude} onChange={latitude => setLocation({ ...location, latitude })} />
            <Field title="Longitude" numeric value={location.longitude} onChange={longitude => setLocation({ ...location, longitude })} />
          </>}
          <Field title="Elevation override (m)" numeric value={location.elevation} onChange={elevation => setLocation({ ...location, elevation })} />
        </View>
        <Text style={s.small}>Model forecasts come from Open-Meteo. Saved farms also show connected sensor readings.</Text>
      </>}
    </Section>
    <Section title="Soil report">
      <View style={styles.row}>
        <Field title="Soil pH" numeric value={soil.ph} onChange={ph => setSoil({ ...soil, ph })} />
        <Field title="Moisture (%)" numeric value={soil.moisture} onChange={moisture => setSoil({ ...soil, moisture })} />
        <Field title="Moisture target (%)" numeric value={soil.moisture_target} onChange={moisture_target => setSoil({ ...soil, moisture_target })} />
      </View>
      {(['texture', 'drainage', 'nutrients'] as const).map(key => <Choices key={key}
        title={key[0].toUpperCase() + key.slice(1)} selected={soil[key]}
        values={[[ '', 'Unknown' ], ...choices(soilChoices[key])]} onChange={value => setSoil({ ...soil, [key]: value })} />)}
      <Toggle title="Irrigated field" value={soil.irrigated} onChange={irrigated => setSoil({ ...soil, irrigated })} />
      {mode === 'sample' && <Button title="Load sample soil report" secondary onPress={() => { setSoil(sampleSoil); setScanReadingsApplied(false); setError(''); setStatus('Sample soil report loaded.'); }} />}
    </Section>
    <Expand title="Import a soil report">
      <Text style={s.small}>Paste measured data from a lab or sensor report. Fields include ph, texture, drainage, nutrients, moisture, moisture_target and irrigated.</Text>
      <Field title="Soil report JSON" value={report} onChange={setReport} multiline placeholder='{"ph":6.2,"texture":"loam","moisture":21}' />
      <Button title="Read report" secondary onPress={() => {
        try {
          const values = readSoilReport(report);
          setSoil(previous => ({ ...previous, ...values }));
          setError('');
          setStatus('Soil report values loaded.');
        } catch (err) {
          setStatus('');
          setError(err instanceof Error ? err.message : 'Could not read the soil report.');
        }
      }} />
      {!!error && <Text accessibilityLiveRegion="polite" style={{ color: colors.orange }}>{error}</Text>}
      {!!status && <Text accessibilityLiveRegion="polite" style={s.small}>{status}</Text>}
    </Expand>
    <Section title="Planting and harvest">
      <Choices title="Crop" selected={crop} values={crops} onChange={selectCrop} />
      <Choices title="Variety maturity" selected={variety} values={choices(['early', 'standard', 'late'])} onChange={setVariety} />
      <View style={styles.row}>
        <Field title="Planting date" value={planting} onChange={setPlanting} placeholder="YYYY-MM-DD" />
        {!!stage && <Field title="Observation date" value={observed} onChange={setObserved} placeholder="YYYY-MM-DD" />}
      </View>
      <Choices title="Observed growth stage" selected={stage} values={[['', 'None'], ...choices(stages)]} onChange={value => { setStage(value); if (!value) setObserved(''); }} />
      <Toggle title="Crop is showing water stress" value={waterStress} onChange={setWaterStress} />
      {['maize', 'beans', 'sorghum'].includes(crop) && <View style={styles.row}>
        <Field title="Variety heat target low (°C GDD)" numeric value={heat.heat_low} onChange={heat_low => setHeat({ ...heat, heat_low })} />
        <Field title="Variety heat target high (°C GDD)" numeric value={heat.heat_high} onChange={heat_high => setHeat({ ...heat, heat_high })} />
      </View>}
    </Section>
    <Expand title="Compare yield and profit scenarios">
      <Text style={s.small}>Enter your historical yield range and a price and cost in the same currency. Update the plan, then switch crops to compare.</Text>
      <View style={styles.row}>
        <Field title="Low yield (t/ha)" numeric value={budget.yield_low} onChange={yield_low => setBudget({ ...budget, yield_low })} />
        <Field title="High yield (t/ha)" numeric value={budget.yield_high} onChange={yield_high => setBudget({ ...budget, yield_high })} />
        <Field title="Price per tonne" numeric value={budget.price} onChange={price => setBudget({ ...budget, price })} />
        <Field title="Costs per hectare" numeric value={budget.cost} onChange={cost => setBudget({ ...budget, cost })} />
      </View>
    </Expand>
    <Section title="Weather assistant">
      <Field title="Farm question" value={question} onChange={setQuestion} placeholder="Should I plant this week?" />
      {mode === 'live' && !!farm && <Toggle title="Save new advisories to notifications" value={saveAlerts} onChange={setSaveAlerts} />}
      <Button title={busy ? 'Updating farm plan…' : 'Update farm plan'} icon="refresh" onPress={update} disabled={busy} />
      {!!error && <Text accessibilityLiveRegion="polite" style={{ color: colors.orange }}>{error}</Text>}
      {!!status && <Text accessibilityLiveRegion="polite" style={s.small}>{status}</Text>}
    </Section>
    </>}
    {panel === 'results' && <>
      {busy && <Text accessibilityLiveRegion="polite">Loading farm plan…</Text>}
      {!!error && !plan && <Text accessibilityLiveRegion="polite" style={{ color: colors.orange }}>{error}</Text>}
      {plan && <PlanResults plan={plan} />}
    </>}
    </View>
  </>;
}

const styles = StyleSheet.create({
  forecastCard: { minHeight: 196, borderRadius: 18, overflow: 'hidden', backgroundColor: '#1E3C2A' },
  forecastImage: { width: '100%', height: '100%' },
  forecastShade: { flex: 1, gap: 7, padding: 18, justifyContent: 'center', backgroundColor: 'rgba(7, 26, 16, 0.63)' },
  forecastTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '800' },
  forecastText: { color: '#E6F4E8', fontSize: 14 },
  planDetails: { gap: 18 },
  heading: { fontSize: 17, fontWeight: '700', flexShrink: 1 },
  content: { gap: 10, marginTop: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  field: { flexGrow: 1, flexBasis: 126, minWidth: 0, gap: 5 },
  input: { borderWidth: 1, borderRadius: 10, padding: 10, minHeight: 42, fontSize: 15 },
  expand: { minHeight: 40 },
  item: { gap: 4, marginBottom: 6 },
  scan: { gap: 8, paddingVertical: 6 },
  scanPhoto: { width: 52, height: 52, borderRadius: 9 },
  emphasis: { fontWeight: '700' },
});
