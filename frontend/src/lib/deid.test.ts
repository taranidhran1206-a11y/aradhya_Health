/// <reference types="node" />
// Run with: npm test  (Node's built-in test runner; Node 22.18+ runs TypeScript directly)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findPersonalDetails, redact } from './deid.ts';
import { SAMPLE_REPORT } from './sample-report.ts';

test('finds the five personal details in the sample report', () => {
  const kinds = findPersonalDetails(SAMPLE_REPORT).map((f) => f.kind);
  assert.deepEqual(kinds, ['name', 'mykad', 'phone', 'address', 'reference_number']);
});

test('redacts everything by default and leaves the results alone', () => {
  const text = redact(SAMPLE_REPORT, findPersonalDetails(SAMPLE_REPORT));
  for (const gone of ['Nur Aisyah', '920314', '012-345', 'Jalan Mawar', 'KK-2026-118']) {
    assert.ok(!text.includes(gone), `${gone} should be removed`);
  }
  assert.match(text, /Patient: \[NAME\]/);
  assert.match(text, /IC no: \[MYKAD\]/);
  assert.match(text, /Haemoglobin {5}11\.2 L {3}12\.0-15\.5 g\/dL/);
  assert.match(text, /12\/12\/2026/, 'the test date stays so results can be compared');
  assert.match(text, /Age \/ sex: 34 F/);
});

test('keeps a detail the person chose to keep', () => {
  const findings = findPersonalDetails(SAMPLE_REPORT);
  const ref = findings.find((f) => f.kind === 'reference_number')!;
  const text = redact(SAMPLE_REPORT, findings, new Set([ref.id]));
  assert.match(text, /Lab ref: KK-2026-118/);
  assert.match(text, /Patient: \[NAME\]/);
});

test('finds unlabelled MyKad, phone and email anywhere in the text', () => {
  const text = 'Seen 900101-14-5678, call +60 3-1234 5678 or 0123456789, or siti@example.com';
  const kinds = findPersonalDetails(text).map((f) => f.kind);
  assert.deepEqual(kinds, ['mykad', 'phone', 'phone', 'email']);
});

test('does not flag results, ranges or dates', () => {
  const text = 'Platelets 265 150-400 x10^9/L\nCreatinine 0.9 0.6-1.2 mg/dL\nDate: 05-12-2026';
  assert.deepEqual(findPersonalDetails(text), []);
});

test('leaves already-redacted fields alone', () => {
  assert.deepEqual(findPersonalDetails('Patient: [NAME]\nLab ref: [REF NO]'), []);
});
