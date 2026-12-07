import { DEFAULT_EVENTS_CATALOG } from './events.js';

export interface ServerCatalogItem {
  id: string;
  title: string;
  itemType: 'technical' | 'non_technical';
  fee: number;
  isTeam: boolean;
  minTeamMembers: number; // total members including team lead
  maxTeamMembers: number;
  registrationEnabled?: boolean;
}

export const SERVER_EVENT_CATALOG: Record<string, ServerCatalogItem> = Object.fromEntries(
  DEFAULT_EVENTS_CATALOG.map((ev) => [
    ev.id,
    {
      id: ev.id,
      title: ev.title,
      itemType: ev.classification,
      fee: ev.feeAmount,
      isTeam: ev.isTeam,
      minTeamMembers: ev.minTeamMembers,
      maxTeamMembers: ev.maxTeamMembers,
      registrationEnabled: ev.registrationEnabled,
    },
  ])
);

export function calculateAuthoritativeTotal(
  itemIds: string[],
  isInternal: boolean,
  dynamicCatalog?: Map<string, ServerCatalogItem>
): {
  totalAmount: number;
  items: Array<ServerCatalogItem & { appliedFee: number }>;
} {
  const uniqueIds = Array.from(new Set(itemIds));
  const items: Array<ServerCatalogItem & { appliedFee: number }> = [];
  let totalAmount = 0;

  for (const id of uniqueIds) {
    const item = dynamicCatalog ? dynamicCatalog.get(id) : SERVER_EVENT_CATALOG[id];
    if (!item) {
      throw new Error(`Invalid event ID: ${id}`);
    }
    if (item.registrationEnabled === false) {
      throw new Error(`${item.title} is currently disabled for registration.`);
    }
    const appliedFee = isInternal ? 0 : item.fee;
    items.push({ ...item, appliedFee });
    totalAmount += appliedFee;
  }

  return { totalAmount, items };
}
