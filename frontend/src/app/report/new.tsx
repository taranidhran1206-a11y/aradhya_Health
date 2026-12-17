import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { ResultRow } from '@/components/ResultRow';
import {
  Body,
  Button,
  Card,
  Heading,
  Muted,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { ApiError, ExplainResponse, explainReport } from '@/lib/api';
import { DETAIL_INFO, DetailKind, findPersonalDetails, redact } from '@/lib/deid';
import { SAMPLE_REPORT } from '@/lib/sample-report';
import { colors, fonts, radius, space } from '@/theme';

type Step = 'paste' | 'review' | 'explained';

export default function NewReportScreen() {
  const [step, setStep] = useState<Step>('paste');
  const [text, setText] = useState('');
  const [kept, setKept] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [explained, setExplained] = useState<ExplainResponse | null>(null);

  const findings = useMemo(() => findPersonalDetails(text), [text]);
  const redacted = useMemo(() => redact(text, findings, kept), [text, findings, kept]);
  const removedCount = findings.length - kept.size;

  function toggle(id: string) {
    setKept((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function explain() {
    setLoading(true);
    setError(null);
    try {
      setExplained(await explainReport(redacted));
      setStep('explained');
    } catch (e) {
      if (e instanceof ApiError && e.kinds.length) {
        const what = e.kinds.map((k) => DETAIL_INFO[k as DetailKind]?.noun ?? k);
        const list =
          what.length > 1 ? `${what.slice(0, -1).join(', ')} and ${what.at(-1)}` : what[0];
        setError(`${e.message} It found ${list}.`);
      } else {
        setError(e instanceof Error ? e.message : 'Something went wrong.');
      }
    } finally {
      setLoading(false);
    }
  }

  function startOver() {
    setText('');
    setKept(new Set());
    setExplained(null);
    setError(null);
    setStep('paste');
  }

  if (step === 'paste') {
    return (
      <Screen key="paste" edges={['bottom']}>
        <Muted>Step 1 of 3</Muted>
        <Heading>Add a report</Heading>
        <Body>
          Paste the text of a lab report. Taking a photo or picking a PDF comes next; for now,
          text works.
        </Body>
        <TextInput
          style={styles.input}
          multiline
          value={text}
          onChangeText={(t) => {
            setText(t);
            setKept(new Set());
          }}
          placeholder={'Haemoglobin  11.2 L  12.0-15.5 g/dL\nMCV  76 L  80-100 fL\n…'}
          placeholderTextColor={colors.faint}
          autoCorrect={false}
          autoCapitalize="none"
          textAlignVertical="top"
        />
        <Button title="Remove personal details" onPress={() => setStep('review')} disabled={!text.trim()} />
        <Button title="Try a made-up sample report" variant="link" onPress={() => setText(SAMPLE_REPORT)} />
      </Screen>
    );
  }

  if (step === 'review') {
    return (
      <Screen key="review" edges={['bottom']}>
        <Muted>Step 2 of 3</Muted>
        <Heading>I’ve taken out what’s personal</Heading>
        <Body>
          Before anything leaves your phone, I remove the details that say who you are. Check
          them, then I’ll explain the results.
        </Body>

        <View style={styles.paper}>
          <RedactedText text={redacted} />
        </View>

        <SectionTitle>
          {findings.length
            ? `Removed before sending · ${removedCount}`
            : 'I didn’t find any personal details'}
        </SectionTitle>
        {findings.length === 0 && (
          <Muted>Read the text above once more before you send it.</Muted>
        )}
        {findings.map((f) => {
          const removing = !kept.has(f.id);
          return (
            <View key={f.id} style={styles.finding}>
              <Feather
                name={removing ? 'check' : 'eye'}
                size={16}
                color={removing ? colors.green : colors.amber}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.findingLabel}>{f.label}</Text>
                <Text style={styles.findingValue}>{removing ? 'Removed' : `Kept: ${f.value}`}</Text>
              </View>
              <Switch
                value={removing}
                onValueChange={() => toggle(f.id)}
                trackColor={{ true: colors.gold, false: colors.border }}
                thumbColor={colors.text}
                accessibilityLabel={`Remove ${f.label}`}
              />
            </View>
          );
        })}

        {error && (
          <View style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button title="Explain this report" onPress={explain} loading={loading} />
        <Button title="Change the text" variant="link" onPress={() => setStep('paste')} />
        <Muted style={{ textAlign: 'center' }}>
          Only the text above, with those parts removed, is sent.
        </Muted>
      </Screen>
    );
  }

  return (
    <Screen key="explained" edges={['bottom']}>
      <Muted>Step 3 of 3 · personal details removed</Muted>
      <Heading>Your results</Heading>

      {explained && (
        <>
          <Card>
            <Text style={styles.plainWords}>In plain words</Text>
            <Body>{explained.summary}</Body>
            {explained.engine === 'rules' && (
              <Muted>
                For now this is a simple check against the ranges on your report. Fuller
                explanations come when the language model is connected.
              </Muted>
            )}
          </Card>

          {explained.results.map((r, i) => (
            <ResultRow key={`${r.reported_name}-${i}`} result={r} />
          ))}

          {explained.questions_for_doctor.length > 0 && (
            <>
              <SectionTitle>Worth asking your doctor</SectionTitle>
              {explained.questions_for_doctor.map((q) => (
                <View key={q} style={styles.bullet}>
                  <Text style={styles.bulletDot}>•</Text>
                  <Body style={{ flex: 1 }}>{q}</Body>
                </View>
              ))}
            </>
          )}

          <Muted style={{ textAlign: 'center' }}>{explained.disclaimer}</Muted>
        </>
      )}

      <Button title="Add another report" variant="secondary" onPress={startOver} />
    </Screen>
  );
}

/** The de-identified text, with each removed detail shown as a dark tag. */
function RedactedText({ text }: { text: string }) {
  const parts = text.split(/(\[[A-Z][A-Z _]*\])/);
  return (
    <Text style={styles.paperText}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Text key={i} style={styles.token}>
            {` ${part.slice(1, -1)} `}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 220,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
    color: colors.text,
    fontFamily: fonts.mono,
    fontSize: 13,
    lineHeight: 19,
  },
  paper: { backgroundColor: '#F4F1E8', borderRadius: radius.md, padding: space.lg },
  paperText: { color: '#1C1C1C', fontFamily: fonts.mono, fontSize: 12, lineHeight: 19 },
  token: {
    backgroundColor: '#15171B',
    color: colors.gold,
    fontWeight: '700',
    fontSize: 11,
  },
  finding: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.xs,
  },
  findingLabel: { color: colors.text, fontSize: 15 },
  findingValue: { color: colors.muted, fontSize: 13 },
  error: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
  },
  errorText: { color: colors.text, fontSize: 14, lineHeight: 20 },
  plainWords: { color: colors.gold, fontWeight: '600', fontSize: 14 },
  bullet: { flexDirection: 'row', gap: space.sm },
  bulletDot: { color: colors.gold, fontSize: 16, lineHeight: 23 },
});
