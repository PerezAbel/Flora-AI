import { router } from 'expo-router';
import { AccountPage } from '@/components/agro/account-page';
import { Button, Card, Icon, Text, s } from '@/components/agro/ui';
import { View } from 'react-native';

export default function FarmerHelpSupportScreen() {
  return <AccountPage>
    <Card>
      <View style={s.row}><Icon name="key-outline" /><Text style={s.sectionTitle}>Recover your account</Text></View>
      <Text style={s.text}>Open account recovery and enter the email you used to sign up. If an account matches, Flora sends an account ID and a reset code.</Text>
      <Text style={s.small}>Check your spam folder if the email hasn’t arrived. Enter the details from the most recent message and choose a new password.</Text>
      <Button title="Recover account" icon="arrow-forward-outline" onPress={() => router.push('/reset-password')} />
    </Card>
    <Card>
      <View style={s.row}><Icon name="construct-outline" /><Text style={s.sectionTitle}>Fix common errors</Text></View>
      <Text style={s.text}>Can’t sign in</Text>
      <Text style={s.small}>Check that you’re using your registered email. If your account is still unverified, open the verification email and follow its link before signing in again.</Text>
      <Text style={s.text}>Camera or photo picker won’t open</Text>
      <Text style={s.small}>Allow Flora to use your camera or photo library in your device or browser settings. You can also choose an existing photo.</Text>
      <Text style={s.text}>A page or scan won’t load</Text>
      <Text style={s.small}>Check your connection and reopen the page. If the issue continues, send the page name and error message through Feedback.</Text>
      <Button title="Open feedback" icon="chatbox-ellipses-outline" secondary onPress={() => router.push('/feedback')} />
    </Card>
  </AccountPage>;
}
