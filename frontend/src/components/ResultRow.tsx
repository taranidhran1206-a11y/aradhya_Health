import { StyleSheet, Text, View } from 'react-native';

import type { LabResult, ResultStatus } from '@/lib/api';
import { colors, radius, space } from '@/theme';

const STATUS_TEXT: Record<ResultStatus, string> = {
  low: 'Low',
  high: 'High',
  normal: 'In range',
  unknown: 'No range',
};

const STATUS_COLOR: Record<ResultStatus, string> = {
  low: colors.amber,
  high: colors.amber,
  normal: colors.green,
  unknown: colors.muted,
};

function fmt(n: number) {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

/** One result against its healthy range, as on the "explained blood test" concept screen. */
export function ResultRow({ result }: { result: LabResult }) {
  const { range_low: low, range_high: high, value, status } = result;
  const color = STATUS_COLOR[status];

  let bar = null;
  if (low !== null && high !== null && high > low) {
    // Scale so the healthy band sits in the middle and the value always fits.
    const span = high - low;
    const min = Math.min(low - span * 0.6, value);
    const max = Math.max(high + span * 0.6, value);
    const pct = (n: number) => `${((n - min) / (max - min)) * 100}%` as const;
    bar = (
      <View style={styles.track}>
        <View style={[styles.band, { left: pct(low), width: `${(span / (max - min)) * 100}%` }]} />
        <View style={[styles.marker, { left: pct(value), backgroundColor: color }]} />
      </View>
    );
  }

  const range =
    low !== null && high !== null
      ? `Healthy range ${fmt(low)}–${fmt(high)}`
      : high !== null
        ? `Healthy below ${fmt(high)}`
        : low !== null
          ? `Healthy above ${fmt(low)}`
          : 'No healthy range on the report';

  return (
    <View style={styles.row}>
      <View style={styles.top}>
        <Text style={styles.name}>{result.name}</Text>
        <Text style={styles.value}>
          {fmt(value)}
          {result.unit ? <Text style={styles.unit}> {result.unit}</Text> : null}
        </Text>
      </View>
      {bar}
      <View style={styles.top}>
        <Text style={styles.range}>{range}</Text>
        <Text style={[styles.pill, { color, borderColor: color }]}>{STATUS_TEXT[status]}</Text>
      </View>
      <Text style={styles.explanation}>{result.explanation}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: colors.text, fontSize: 16, fontWeight: '600', flexShrink: 1 },
  value: { color: colors.text, fontSize: 17, fontWeight: '700' },
  unit: { color: colors.muted, fontSize: 13, fontWeight: '400' },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.cardRaised,
    marginVertical: space.xs,
  },
  band: { position: 'absolute', top: 0, bottom: 0, backgroundColor: colors.greenTrack },
  marker: { position: 'absolute', top: -4, width: 4, height: 14, borderRadius: 2, marginLeft: -2 },
  range: { color: colors.muted, fontSize: 13 },
  pill: {
    fontSize: 12,
    fontWeight: '600',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  explanation: { color: colors.muted, fontSize: 14, lineHeight: 20 },
});
