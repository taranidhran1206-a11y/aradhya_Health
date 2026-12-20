import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import { Body, Card, Heading, Muted, Screen } from '@/components/ui';
import { colors, radius, space } from '@/theme';

export default function AskScreen() {
  return (
    <Screen>
      <Heading>Symptom check</Heading>

      <View style={styles.emergency}>
        <Feather name="alert-triangle" size={18} color={colors.danger} />
        <Text style={styles.emergencyText}>
          If you think it’s an emergency, call 999 now. Don’t wait for an app.
        </Text>
      </View>

      <Card>
        <Body>
          Soon you’ll be able to describe how you feel. Aradhya will ask a few follow-up
          questions, warn you straight away about anything that needs 999, and otherwise suggest
          whether to see a GP and what to tell them.
        </Body>
        <Muted>
          The warning-sign rules will be reviewed by clinicians before this is switched on.
        </Muted>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  emergency: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'flex-start',
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
  },
  emergencyText: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 21, fontWeight: '600' },
});
