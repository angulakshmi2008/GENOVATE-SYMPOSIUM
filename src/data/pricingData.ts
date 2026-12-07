import type { GenovateEvent } from '../types';
import { events as defaultOfficialEvents } from './siteData';

// ─── Official GENOVATE 2027 Registration Pricing Configuration ─────
// SOURCE OF TRUTH: Official Symposium Pricing Schedule (Technical & Non-Technical)

export interface PricingRule {
  id: string;
  category: 'technical' | 'non_technical';
  name: string;
  fee: number; // in INR
  feeFormatted: string;
  appliesTo: string;
}

export const OFFICIAL_PRICING: Record<string, PricingRule> = {
  // ─── Technical Events ───
  hackathon: {
    id: 'hackathon',
    category: 'technical',
    name: 'Hackathon',
    fee: 150,
    feeFormatted: '₹150',
    appliesTo: 'Day 1 Hackathon (01 February 2027)',
  },
  technical_event: {
    id: 'technical_event',
    category: 'technical',
    name: 'Other Technical Events',
    fee: 100,
    feeFormatted: '₹100',
    appliesTo: 'Poster Wars, Debugging, Bioforensics, Bio Battlefield, Build, Pitch, Defend, Bio Chaos & Protein Playground',
  },

  // ─── Non-Technical Events ───
  ramp_walk: {
    id: 'ramp_walk',
    category: 'non_technical',
    name: 'Ramp Walk',
    fee: 99,
    feeFormatted: '₹99',
    appliesTo: 'Runway Showcase',
  },
  singing: {
    id: 'singing',
    category: 'non_technical',
    name: 'Solo Singing',
    fee: 99,
    feeFormatted: '₹99',
    appliesTo: 'Solo Vocal Event',
  },
  dance: {
    id: 'dance',
    category: 'non_technical',
    name: 'Group & Solo Dance',
    fee: 99,
    feeFormatted: '₹99',
    appliesTo: 'Group Dance & Solo Dance',
  },
  non_technical_other: {
    id: 'non_technical_other',
    category: 'non_technical',
    name: 'Other Non-Technical Events',
    fee: 80,
    feeFormatted: '₹80',
    appliesTo: 'Mobile Gaming, Adaptune, Connections, Treasure Hunt, Chess & Carrom',
  },
};

export const EVENT_FEE_MAP: Record<
  string,
  {
    fee: number;
    ruleId: string;
    feeFormatted: string;
    label: string;
    classification: 'technical' | 'non_technical';
    isTeam: boolean;
    minTeamMembers: number;
    maxTeamMembers: number;
  }
> = Object.fromEntries(
  defaultOfficialEvents.map((ev) => {
    const fee = ev.feeAmount ?? (ev.classification === 'technical' ? 100 : 80);
    const ruleId =
      ev.id === 'event-01'
        ? 'hackathon'
        : ev.classification === 'technical'
          ? 'technical_event'
          : ev.id === 'event-12'
            ? 'ramp_walk'
            : ev.id === 'event-13'
              ? 'singing'
              : ev.id === 'event-10' || ev.id === 'event-11'
                ? 'dance'
                : 'non_technical_other';

    return [
      ev.id,
      {
        fee,
        ruleId,
        feeFormatted: `₹${fee}`,
        label: ev.category,
        classification: ev.classification ?? 'technical',
        isTeam: ev.participation === 'Team',
        minTeamMembers: ev.minTeamMembers ?? 1,
        maxTeamMembers: ev.maxTeamMembers ?? 1,
      },
    ];
  })
);

export function getItemMetadata(itemId: string, liveEvent?: GenovateEvent | null) {
  const fallback = EVENT_FEE_MAP[itemId];
  if (liveEvent) {
    const fee = typeof liveEvent.feeAmount === 'number' ? liveEvent.feeAmount : (fallback?.fee ?? 80);
    const isTeam =
      liveEvent.participation === 'Team' ||
      (liveEvent.participation === 'Individual' ? false : fallback?.isTeam ?? false);
    const minTeamMembers = liveEvent.minTeamMembers ?? fallback?.minTeamMembers ?? (isTeam ? 2 : 1);
    const maxTeamMembers = liveEvent.maxTeamMembers ?? fallback?.maxTeamMembers ?? minTeamMembers;
    const classification: 'technical' | 'non_technical' =
      liveEvent.classification ||
      (liveEvent.category.toLowerCase().includes('non-technical') ||
      liveEvent.category.toLowerCase().includes('non_technical')
        ? 'non_technical'
        : fallback?.classification ?? 'technical');

    return {
      fee,
      ruleId: fallback?.ruleId || (classification === 'technical' ? 'technical_event' : 'non_technical_other'),
      feeFormatted: `₹${fee}`,
      label: liveEvent.category || fallback?.label || 'Event Entry',
      classification,
      isTeam,
      minTeamMembers,
      maxTeamMembers,
    };
  }

  return (
    fallback || {
      fee: 80,
      ruleId: 'non_technical_other',
      feeFormatted: '₹80',
      label: 'Event Entry',
      classification: 'technical' as const,
      isTeam: false,
      minTeamMembers: 1,
      maxTeamMembers: 1,
    }
  );
}

/**
 * Resolves the official registration fee for an event.
 * Internal college participants receive a departmental waiver (₹0).
 */
export function resolveItemFee(
  itemId: string,
  isInternal: boolean,
  liveEvent?: GenovateEvent | null
): { fee: number; feeFormatted: string; label: string } {
  if (isInternal) {
    return { fee: 0, feeFormatted: 'Free (SIMATS Pass)', label: 'Internal Waiver' };
  }
  const meta = getItemMetadata(itemId, liveEvent);
  return { fee: meta.fee, feeFormatted: meta.feeFormatted, label: meta.label };
}

/**
 * Calculates validated registration total for an array of event IDs.
 */
export function calculateValidatedTotal(
  eventIds: string[],
  isInternal: boolean,
  liveEvents?: GenovateEvent[]
): number {
  if (isInternal) return 0;
  let total = 0;
  for (const id of eventIds) {
    const ev = liveEvents?.find((e) => e.id === id) || null;
    if (ev && ev.registrationEnabled === false) continue;
    total += resolveItemFee(id, false, ev).fee;
  }
  return total;
}
