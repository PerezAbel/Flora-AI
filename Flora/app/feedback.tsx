import { AccountPage } from '@/components/agro/account-page';
import { Button, Card, Field, Icon, Text, s } from '@/components/agro/ui';
import { useTheme } from '@/contexts/theme-context';
import { apiRequest, hasSession } from '@/services/api';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

type MonthlyRating = { month: string; rating: number | null };
const scores = [1, 2, 3, 4, 5];
const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function FeedbackScreen() {
  const { colors } = useTheme();
  const [monthlyRating, setMonthlyRating] = useState<MonthlyRating>();
  const [score, setScore] = useState<number | null>(null);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingStatus, setRatingStatus] = useState('');
  const [message, setMessage] = useState('');
  const [complaintBusy, setComplaintBusy] = useState(false);
  const [complaintStatus, setComplaintStatus] = useState('');
  const lastComplaint = useRef<{ text: string; id: string }>(null);

  const loadRating = useCallback(async () => {
    setRatingStatus('');
    try {
      const saved: MonthlyRating = await apiRequest('/feedback/rating/');
      setMonthlyRating(saved);
      setScore(saved.rating);
    } catch {
      setRatingStatus('Could not load this month’s rating.');
    }
  }, []);

  useFocusEffect(useCallback(() => {
    if (hasSession()) void loadRating();
  }, [loadRating]));

  async function saveRating() {
    if (!score || ratingBusy) return;
    setRatingBusy(true);
    setRatingStatus('');
    try {
      const saved: MonthlyRating = await apiRequest('/feedback/rating/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: score }),
      });
      setMonthlyRating(saved);
      setScore(saved.rating);
      setRatingStatus('Your rating for this month was saved.');
    } catch (error) {
      setRatingStatus(error instanceof Error ? error.message : 'Could not save your rating.');
    } finally {
      setRatingBusy(false);
    }
  }

  async function sendComplaint() {
    const text = message.trim();
    if (!text || complaintBusy) return;
    const submission = lastComplaint.current?.text === text ? lastComplaint.current : {
      text,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    };
    lastComplaint.current = submission;
    setComplaintBusy(true);
    setComplaintStatus('');
    try {
      await apiRequest('/support/complaint/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, client_id: submission.id }),
      });
      lastComplaint.current = null;
      setMessage(current => current.trim() === text ? '' : current);
      setComplaintStatus('Complaint received and queued for email to Flora support.');
    } catch (error) {
      setComplaintStatus(error instanceof Error ? error.message : 'Could not send your complaint.');
    } finally {
      setComplaintBusy(false);
    }
  }

  if (!hasSession()) return (
    <AccountPage>
      <Card>
        <Text style={s.sectionTitle}>How satisfied are you with Flora?</Text>
        <Text style={s.text}>Sign in to rate the app each month or send a complaint to Flora support.</Text>
        <Button title="Sign in" onPress={() => router.push({ pathname: '/login', params: { from: 'feedback' } })} />
      </Card>
    </AccountPage>
  );

  return (
    <AccountPage>
      <Card>
        <Text accessibilityRole="header" style={s.sectionTitle}>How satisfied are you with Flora?</Text>
        {monthlyRating ? (
          <>
            <Text style={s.text}>{monthLabel.format(new Date(`${monthlyRating.month}T00:00:00Z`))}</Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="App satisfaction" style={[s.row, styles.ratings]}>
              {scores.map(value => (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityLabel={`${value} out of 5`}
                  accessibilityState={{ checked: value === score }}
                  disabled={ratingBusy}
                  onPress={() => setScore(value)}
                  style={[styles.rating, { backgroundColor: value === score ? colors.mint : colors.raised }]}
                >
                  <Icon name={value <= (score ?? 0) ? 'star' : 'star-outline'} size={19} color={value === score ? colors.bg : colors.mint} />
                  <Text style={[styles.score, { color: value === score ? colors.bg : colors.text }]}>{value}</Text>
                </Pressable>
              ))}
            </View>
            <View style={s.between}>
              <Text style={s.small}>Very dissatisfied</Text>
              <Text style={s.small}>Very satisfied</Text>
            </View>
            <Button title={ratingBusy ? 'Saving…' : 'Save monthly rating'} disabled={ratingBusy || !score || score === monthlyRating.rating} onPress={() => void saveRating()} />
          </>
        ) : ratingStatus ? (
          <Button title="Retry loading rating" secondary onPress={() => void loadRating()} />
        ) : (
          <Text style={s.small}>Loading this month’s rating…</Text>
        )}
        {!!ratingStatus && <Text accessibilityLiveRegion="polite" style={s.small}>{ratingStatus}</Text>}
      </Card>
      <Card>
        <Text accessibilityRole="header" style={s.sectionTitle}>Send a complaint</Text>
        <Text style={s.small}>Flora support receives your complaint by email and can reply to your account address.</Text>
        <Field
          label="Your complaint"
          value={message}
          onChangeText={value => setMessage(value.slice(0, 2000))}
          placeholder="Tell us what happened…"
          multiline
        />
        <Button title={complaintBusy ? 'Sending…' : 'Send complaint'} icon="send-outline" disabled={complaintBusy || !message.trim()} onPress={() => void sendComplaint()} />
        {!!complaintStatus && <Text accessibilityLiveRegion="polite" style={s.small}>{complaintStatus}</Text>}
      </Card>
    </AccountPage>
  );
}

const styles = StyleSheet.create({
  ratings: { flexWrap: 'wrap', gap: 6 },
  rating: { flex: 1, minWidth: 42, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 10 },
  score: { fontSize: 12, fontWeight: '700' },
});
