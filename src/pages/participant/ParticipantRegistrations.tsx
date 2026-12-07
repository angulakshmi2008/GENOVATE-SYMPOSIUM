import { Calendar, CheckCircle2, Plus } from 'lucide-react';
import { useAuthStore, useRegistrationStore, useConfigStore } from '../../store';

export default function ParticipantRegistrations() {
  const { user } = useAuthStore();
  const { participants, updateParticipant } = useRegistrationStore();
  const { events } = useConfigStore();

  const participant = participants.find((p) => p.userId === user?.id) || participants[0];

  if (!participant) {
    return (
      <div className="p-8 text-center text-gray-400">
        Participant profile not found.
      </div>
    );
  }

  const toggleEvent = (eventId: string) => {
    const updated = participant.registeredEvents.includes(eventId)
      ? participant.registeredEvents.filter((id) => id !== eventId)
      : [...participant.registeredEvents, eventId];
    updateParticipant(participant.id, { registeredEvents: updated });
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-white">My Symposium Registrations</h1>
        <p className="text-xs text-gray-400 mt-1">
          Review and customize your event selections for GENOVATE 2027
        </p>
      </div>

      {/* Summary Profile Strip */}
      <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono text-[#39ff14] uppercase tracking-wider">Registration ID</span>
          <div className="text-xl font-mono font-bold text-white">{participant.registrationId}</div>
        </div>
        <div>
          <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider">Institution</span>
          <div className="text-sm font-medium text-white">{participant.college}</div>
        </div>
        <div>
          <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider">Pass Category</span>
          <div className="text-sm font-medium text-white uppercase">{participant.type}</div>
        </div>
        <div>
          <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider">Status</span>
          <div className="text-sm font-medium text-[#39ff14] uppercase">{participant.registrationStatus}</div>
        </div>
      </div>

      {/* Event Slots Manager */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/5 space-y-6">
        <div>
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-xl font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#39ff14]" /> Symposium Event Slots ({participant.registeredEvents.length} Enrolled)
            </h3>
            <span className="text-xs font-mono text-gray-400">{events.length} Slots Total</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Click any event slot below to enroll or withdraw your participation badge.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {events.map((ev) => {
            const isSelected = participant.registeredEvents.includes(ev.id);
            return (
              <button
                key={ev.id}
                onClick={() => toggleEvent(ev.id)}
                className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#39ff14]/10 border-[#39ff14] text-white'
                    : 'bg-[#141414] border-white/5 text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono uppercase text-gray-400">{ev.category}</span>
                    <span className="text-[10px] font-mono text-gray-500">#{ev.number}</span>
                  </div>
                  <h4 className="font-heading font-bold text-sm text-white">{ev.title}</h4>
                </div>
                <div className="mt-4 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] font-mono">
                  <span>{isSelected ? 'Registered' : 'Available'}</span>
                  {isSelected ? (
                    <span className="text-[#39ff14] font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Enrolled
                    </span>
                  ) : (
                    <span className="text-gray-500 flex items-center gap-1">
                      <Plus className="w-3.5 h-3.5" /> Add
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
