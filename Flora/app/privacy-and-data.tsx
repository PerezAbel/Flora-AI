import { useLanguage } from '@/contexts/language-context';
import { AccountPage } from '@/components/agro/account-page';
import { Card, Text, s } from '@/components/agro/ui';

export default function PrivacyAndDataScreen() {
  const { tr } = useLanguage();
  return (
    <AccountPage>
      <Card>
        <Text style={s.sectionTitle}>{tr('Consent Settings')}</Text>
        <Text style={s.text}>{tr('Share anonymized scan data: Enabled')}</Text>
        <Text style={s.text}>{tr('Use feedback for model improvement: Enabled')}</Text>
        <Text style={s.text}>{tr('Location sharing for risk maps: Enabled')}</Text>
      </Card>

      <Card>
        <Text style={s.sectionTitle}>{tr('Data Retention')}</Text>
        <Text style={s.text}>{tr('Scan history retention: 24 months')}</Text>
        <Text style={s.text}>{tr('Photo retention: 12 months')}</Text>
        <Text style={s.small}>{tr('You can request export or deletion of your records.')}</Text>
      </Card>
    </AccountPage>
  );
}
