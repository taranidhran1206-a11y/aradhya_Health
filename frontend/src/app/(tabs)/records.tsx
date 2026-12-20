import { router } from 'expo-router';

import { Body, Button, Card, Heading, Muted, Screen } from '@/components/ui';

export default function RecordsScreen() {
  return (
    <Screen>
      <Heading>Records</Heading>
      <Card>
        <Body>Reports you add will show up here, with your results lined up over time.</Body>
        <Muted>
          Coming next: saving reports on this phone, encrypted, and the results-over-time view.
        </Muted>
      </Card>
      <Button title="Add a report" onPress={() => router.push('/report/new')} />
    </Screen>
  );
}
