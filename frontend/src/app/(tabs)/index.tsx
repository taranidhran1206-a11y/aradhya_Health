import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Card, EmergencyNote, Heading, Muted, Screen } from '@/components/ui';
import { useBackendStatus } from '@/lib/useBackendStatus';
import { colors, radius, space } from '@/theme';

function greeting(now: Date) {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const STATUS_TEXT = {
  checking: 'Checking that Aradhya is reachable…',
  online: 'Aradhya is online.',
  offline: "Aradhya can't be reached. Start the backend, or check EXPO_PUBLIC_API_URL.",
};

export default function TodayScreen() {
  const now = new Date();
  const status = useBackendStatus();

  return (
    <Screen>
      <View style={styles.header}>
        <Image source={require('../../../assets/logo.png')} style={styles.avatar} />
        <View>
          <Muted>
            {now.toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Muted>
          <Heading>{greeting(now)}</Heading>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.action} onPress={() => router.push('/report/new')}>
          <Feather name="camera" size={20} color={colors.gold} />
          <Text style={styles.actionText}>Add a report</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => router.push('/ask')}>
          <Feather name="activity" size={20} color={colors.gold} />
          <Text style={styles.actionText}>Check a symptom</Text>
        </Pressable>
      </View>

      <Card>
        <Muted>Latest report</Muted>
        <Body>
          No reports yet. Add one and Aradhya will explain it in plain words, after taking out
          the details that say who you are.
        </Body>
      </Card>

      <View style={styles.status}>
        <View
          style={[
            styles.dot,
            {
              backgroundColor:
                status === 'online' ? colors.green : status === 'offline' ? colors.danger : colors.faint,
            },
          ]}
        />
        <Muted style={{ flex: 1 }}>{STATUS_TEXT[status]}</Muted>
      </View>

      <View style={styles.status}>
        <Feather name="lock" size={14} color={colors.muted} />
        <Muted style={{ flex: 1 }}>
          Personal details are taken out on this phone before anything is sent.
        </Muted>
      </View>

      <EmergencyNote />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: { width: 48, height: 48, borderRadius: radius.md },
  actions: { flexDirection: 'row', gap: space.md },
  action: {
    flex: 1,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.lg,
  },
  actionText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
