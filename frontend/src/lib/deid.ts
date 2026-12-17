/**
 * On-phone de-identifier: finds the details in a report that say who someone is, so they
 * can be removed before anything leaves the phone. The person sees every finding and can
 * choose to keep one (the backend will still refuse text that looks identifying).
 *
 * First pass, tuned for Malaysian reports: MyKad numbers, Malaysian phone numbers, email
 * addresses, and labelled fields such as "Patient:", "Address:", "DOB:" or "Lab ref:".
 * It has not been tested on real reports yet. Keep the patterns in step with
 * backend/app/services/identifiers.py.
 */

export type DetailKind =
  | 'name'
  | 'mykad'
  | 'phone'
  | 'email'
  | 'address'
  | 'date_of_birth'
  | 'passport'
  | 'reference_number';

export type Finding = {
  id: string;
  kind: DetailKind;
  /** What it is, in plain words, e.g. "MyKad number". */
  label: string;
  /** The text that was found. Shown only on the phone. */
  value: string;
  start: number;
  end: number;
};

export const DETAIL_INFO: Record<DetailKind, { label: string; noun: string; token: string }> = {
  name: { label: 'Your name', noun: 'your name', token: '[NAME]' },
  mykad: { label: 'MyKad number (your date of birth is in it)', noun: 'a MyKad number', token: '[MYKAD]' },
  phone: { label: 'Phone number', noun: 'a phone number', token: '[PHONE]' },
  email: { label: 'Email address', noun: 'an email address', token: '[EMAIL]' },
  address: { label: 'Home address', noun: 'a home address', token: '[ADDRESS]' },
  date_of_birth: { label: 'Date of birth', noun: 'a date of birth', token: '[DOB]' },
  passport: { label: 'Passport number', noun: 'a passport number', token: '[PASSPORT]' },
  reference_number: { label: 'Lab reference number', noun: 'a lab reference number', token: '[REF NO]' },
};

const MYKAD = /(?<!\d)\d{6}-?\d{2}-?\d{4}(?!\d)/g;
const PHONE = /(?<![\d.])(?:\+?60[-\s]?|0)(?:1\d[-\s]?\d{3,4}|[3-9]\d?[-\s]?\d{3,4})[-\s]?\d{4}(?![\d.])/g;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

// Group 1: label and separator. Group 2: the value.
const LABELLED = new RegExp(
  '^([ \\t]*(' +
    [
      "patient(?:'s)?\\s+name",
      'patient',
      'name',
      'nama(?:\\s+pesakit)?',
      'address',
      'alamat',
      'i/?c(?:\\s*no\\.?)?',
      'nric(?:\\s*no\\.?)?',
      'mykad(?:\\s*no\\.?)?',
      'passport(?:\\s*no\\.?)?',
      'dob',
      'date\\s+of\\s+birth',
      'tarikh\\s+lahir',
      'tel(?:ephone)?(?:\\s*no\\.?)?',
      'phone(?:\\s*no\\.?)?',
      'mobile',
      'h/?p',
      'e-?mail',
      'mrn',
      'lab\\s*(?:ref|no)\\.?(?:\\s*no\\.?)?',
      'ref(?:erence)?\\s*no\\.?',
    ].join('|') +
    ')(?:[ \\t]*[:\\uff1a][ \\t]*|\\t+|[ ]{2,}))(.*?)[ \\t]*$',
  'gim',
);

const ONLY_TOKENS = /^(?:\[[A-Z][A-Z _]*\]\s*)*$/;

function labelKind(label: string): DetailKind {
  const l = label.toLowerCase();
  if (/^(patient|name|nama)/.test(l)) return 'name';
  if (/^(address|alamat)/.test(l)) return 'address';
  if (/^(i\/?c|nric|mykad)/.test(l)) return 'mykad';
  if (l.startsWith('passport')) return 'passport';
  if (/^(dob|date|tarikh)/.test(l)) return 'date_of_birth';
  if (/^(tel|phone|mobile|h\/?p)/.test(l)) return 'phone';
  if (/^e-?mail/.test(l)) return 'email';
  return 'reference_number';
}

function makeFinding(kind: DetailKind, value: string, start: number): Finding {
  return {
    id: `${kind}-${start}`,
    kind,
    label: DETAIL_INFO[kind].label,
    value,
    start,
    end: start + value.length,
  };
}

/** Every personal detail found in the text, in reading order, without overlaps. */
export function findPersonalDetails(text: string): Finding[] {
  const findings: Finding[] = [];
  const overlaps = (start: number, end: number) =>
    findings.some((f) => start < f.end && end > f.start);

  // Labelled fields first: the label says what the value is.
  for (const match of text.matchAll(LABELLED)) {
    const value = match[3];
    if (!value || value === '-' || ONLY_TOKENS.test(value)) continue;
    const start = (match.index ?? 0) + match[1].length;
    findings.push(makeFinding(labelKind(match[2]), value, start));
  }

  const patterns: [DetailKind, RegExp][] = [
    ['mykad', MYKAD],
    ['phone', PHONE],
    ['email', EMAIL],
  ];
  for (const [kind, pattern] of patterns) {
    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      if (!overlaps(start, start + match[0].length)) {
        findings.push(makeFinding(kind, match[0], start));
      }
    }
  }

  return findings.sort((a, b) => a.start - b.start);
}

/** The text with each finding replaced by its token, except the ones the person kept. */
export function redact(text: string, findings: Finding[], keep: ReadonlySet<string> = new Set()) {
  let out = text;
  for (const f of [...findings].sort((a, b) => b.start - a.start)) {
    if (keep.has(f.id)) continue;
    out = out.slice(0, f.start) + DETAIL_INFO[f.kind].token + out.slice(f.end);
  }
  return out;
}
