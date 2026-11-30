import { AccountPage } from "@/components/agro/account-page";
import { Button, Card, Field, Text, s } from '@/components/agro/ui';
import { apiRequest, hasSession } from '@/services/api';
import { router } from 'expo-router';
import { useState } from 'react';

export default function FeedbackScreen() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function submit() {
    const text = message.trim();
    if (!text || busy) return;
    setBusy(true);
    setStatus('');
    try {
      await apiRequest('/support/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: 'Flora app feedback', message: text }),
      });
      setMessage(current => current.trim() === text ? '' : current);
      setStatus('Feedback submitted.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not submit feedback.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountPage>
      <Card>
        <Text style={s.sectionTitle}>Send feedback</Text>
        {hasSession() ? (
          <>
            <Field label="Feedback message" value={message} onChangeText={value => setMessage(value.slice(0, 2000))} multiline />
            <Button title={busy ? 'Sending…' : 'Send feedback'} icon="send-outline" disabled={busy || !message.trim()} onPress={submit} />
          </>
        ) : (
          <>
            <Text style={s.text}>Sign in to send feedback to Flora support.</Text>
            <Button title="Sign in" onPress={() => router.push({ pathname: '/login', params: { from: 'feedback' } })} />
          </>
        )}
        {!!status && <Text accessibilityLiveRegion="polite" style={s.small}>{status}</Text>}
      </Card>
    </AccountPage>
  );
}
