import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { calculateValidatedTotal } from '../data/pricingData';
import { useConfigStore } from './index';
import type { ParticipantType } from '../types';

interface EventSelectionState {
  participantType: ParticipantType;
  selectedEventIds: string[];
  isReviewModalOpen: boolean;

  setParticipantType: (type: ParticipantType) => void;
  toggleEvent: (eventId: string) => void;
  addEvent: (eventId: string) => void;
  removeEvent: (eventId: string) => void;
  pruneDisabledEvents: (enabledIds: string[]) => void;
  clearSelection: () => void;
  openReviewModal: () => void;
  closeReviewModal: () => void;
  getTotalAmount: () => number;
}

export const useEventSelectionStore = create<EventSelectionState>()(
  persist(
    (set, get) => ({
      participantType: 'external',
      selectedEventIds: [],
      isReviewModalOpen: false,

      setParticipantType: (type) => set({ participantType: type }),

      toggleEvent: (eventId) =>
        set((state) => {
          const exists = state.selectedEventIds.includes(eventId);
          return {
            selectedEventIds: exists
              ? state.selectedEventIds.filter((id) => id !== eventId)
              : [...state.selectedEventIds, eventId],
          };
        }),

      addEvent: (eventId) =>
        set((state) => {
          if (state.selectedEventIds.includes(eventId)) return state;
          return { selectedEventIds: [...state.selectedEventIds, eventId] };
        }),

      removeEvent: (eventId) =>
        set((state) => ({
          selectedEventIds: state.selectedEventIds.filter((id) => id !== eventId),
        })),

      pruneDisabledEvents: (enabledIds) =>
        set((state) => {
          const allowed = new Set(enabledIds);
          const filtered = state.selectedEventIds.filter((id) => allowed.has(id));
          if (filtered.length === state.selectedEventIds.length) return state;
          return { selectedEventIds: filtered };
        }),

      clearSelection: () =>
        set({
          selectedEventIds: [],
        }),

      openReviewModal: () => set({ isReviewModalOpen: true }),
      closeReviewModal: () => set({ isReviewModalOpen: false }),

      getTotalAmount: () => {
        const { selectedEventIds, participantType } = get();
        const liveEvents = useConfigStore.getState().events;
        return calculateValidatedTotal(selectedEventIds, participantType === 'internal', liveEvents);
      },
    }),
    {
      name: 'genovate-event-selection-v3',
      partialize: (state) => ({
        participantType: state.participantType,
        selectedEventIds: state.selectedEventIds,
      }),
    }
  )
);
