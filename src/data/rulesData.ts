// ─── Official GENOVATE 2027 Rules Configuration ─────────────────────
// Structured placeholder categories ready for official organizer rules.
// Do not invent fake rules, thresholds, or policies.

export interface RuleGroup {
  id: 'technical' | 'non_technical' | 'general';
  title: string;
  subtitle: string;
  items: string[];
}

export const SYMPOSIUM_RULES: RuleGroup[] = [
  {
    id: 'technical',
    title: 'Technical Event Rules',
    subtitle: 'Governing technical challenges, hackathons, workshops, and presentations',
    items: [
      'Official technical event guidelines will be published here by the organizing committee.',
      'Please verify event-specific team sizes and participation formats on the event card before registering.',
    ],
  },
  {
    id: 'non_technical',
    title: 'Non-Technical Event Rules',
    subtitle: 'Governing quizzes, creative showcases, and non-technical competitions',
    items: [
      'Official non-technical event guidelines will be published here by the organizing committee.',
      'Please verify individual or team participation requirements prior to submission.',
    ],
  },
  {
    id: 'general',
    title: 'General Symposium Rules',
    subtitle: 'Campus reporting, institutional ID, and verification protocol',
    items: [
      'Official general symposium rules will be updated here by the Department of Computational Biology, SIMATS Engineering.',
      'All registrations remain in PENDING verification status until manually verified by the organizing team.',
    ],
  },
];
