import { StyleSheet, Text, View } from 'react-native';

import { Body, Card, Heading, Muted, Screen, SectionTitle } from '@/components/ui';
import { API_URL } from '@/lib/api';
import { useBackendStatus } from '@/lib/useBackendStatus';
import { colors, space } from '@/theme';

const STEPS = [
  'You take a photo of a report or pick a PDF. It is turned into text on your phone.',
  'Aradhya removes everything that identifies you. You see the list and can change it. The original never leaves your phone.',
  'Only the de-identified text is sent to be explained.',
  'The answer comes back to your phone, the only place your details are joined back to it.',
  'Your records stay on the phone, encrypted, and are shared with a doctor only when you choose.',
];

export default function PrivacyScreen() {
  const status = useBackendStatus();

  return (
    <Screen>
      <Heading>Your privacy</Heading>
      <Body>
        Health records are the most personal data most people have. Personal details come out
        first, on your phone, and only what’s needed to explain the results is sent anywhere.
      </Body>

      <SectionTitle>How it works</SectionTitle>
      {STEPS.map((step, i) => (
        <View key={i} style={styles.step}>
          <Text style={styles.number}>{i + 1}</Text>
          <Body style={{ flex: 1 }}>{step}</Body>
        </View>
      ))}
      <Muted>
        Today the app does steps 2 to 4 with text you paste in. Photos, PDFs and encrypted storage
        come next.
      </Muted>

      <SectionTitle>Connection</SectionTitle>
      <Card>
        <Muted>Backend</Muted>
        <Body>{API_URL}</Body>
        <Muted>
          {status === 'online' ? 'Reachable' : status === 'offline' ? 'Not reachable' : 'Checking…'}
        </Muted>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: space.md },
  number: { color: colors.gold, fontSize: 16, fontWeight: '700', width: 18, lineHeight: 23 },
});
