import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Search, Users, CheckCircle2, Clock, ArrowRight, ScanLine } from 'lucide-react';
import { useConfigStore, useRegistrationStore, useAttendanceStore } from '../../store';
import Button from '../../components/ui/Button';

export default function CoordinatorEvents() {
  const { events } = useConfigStore();
  const { participants } = useRegistrationStore();
  const { records } = useAttendanceStore();

  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || 'event-01');
  const [searchQuery, setSearchQuery] = useState('');

  const currentEvent = events.find((e) => e.id === selectedEventId) || events[0];

  // Participants registered for current event
  const registeredParticipants = participants.filter((p) =>
    p.registeredEvents.includes(currentEvent.id)
  );

  const filteredParticipants = registeredParticipants.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.college.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.registrationId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.attendanceCode && p.attendanceCode.includes(searchQuery))
  );

  const checkInCount = records.filter((r) => r.eventId === currentEvent.id).length;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-white">Event Roster & Attendance Control</h1>
          <p className="text-xs text-gray-400 mt-1">
            Participant lists and check-in audits across all {events.length} symposium event slots
          </p>
        </div>

        <Button as={Link} to="/coordinator/attendance" variant="primary" size="sm" className="gap-2">
          <ScanLine className="w-4 h-4" /> Go to Scanner Terminal
        </Button>
      </div>

      {/* Event Selector Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        {events.map((ev) => (
          <button
            key={ev.id}
            onClick={() => setSelectedEventId(ev.id)}
            className={`px-4 py-2 rounded-xl text-xs font-mono whitespace-nowrap transition-all border ${
              selectedEventId === ev.id
                ? 'bg-cyan-500/10 border-cyan-400 text-cyan-400 font-bold shadow-[0_0_15px_rgba(34,211,238,0.2)]'
                : 'bg-[#121212] border-white/5 text-gray-400 hover:text-white'
            }`}
          >
            Slot #{ev.number}: {ev.title}
          </button>
        ))}
      </div>

      {/* Selected Event Details Banner */}
      <div className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-cyan-400 uppercase">
              {currentEvent.category}
            </span>
            <span className="text-xs font-mono text-gray-400">Slot {currentEvent.number} of {events.length}</span>
          </div>
          <h2 className="font-heading text-2xl font-bold text-white">{currentEvent.title}</h2>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <span className="text-xs font-mono text-gray-400 block">Registered</span>
            <span className="text-xl font-mono font-bold text-white">{registeredParticipants.length}</span>
          </div>
          <div>
            <span className="text-xs font-mono text-gray-400 block">Checked In</span>
            <span className="text-xl font-mono font-bold text-[#39ff14]">{checkInCount}</span>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search participants by name, institution, Reg ID, or 5-digit code..."
          className="w-full bg-[#121212] border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-xs text-white placeholder-gray-500 focus:border-cyan-400 transition-colors"
        />
      </div>

      {/* Participant Roster Table */}
      <div className="p-6 rounded-3xl bg-[#0f0f0f] border border-white/5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-gray-400 font-mono uppercase text-[11px]">
              <th className="pb-3 px-3">Reg ID</th>
              <th className="pb-3 px-3">Participant Name</th>
              <th className="pb-3 px-3">College & Dept</th>
              <th className="pb-3 px-3">Category</th>
              <th className="pb-3 px-3">5-Digit Code</th>
              <th className="pb-3 px-3">Attendance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filteredParticipants.map((part) => {
              const isCheckedIn = records.some(
                (r) => r.participantId === part.id && r.eventId === currentEvent.id
              );
              return (
                <tr key={part.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-white">{part.registrationId}</td>
                  <td className="py-3 px-3 font-medium text-white">{part.name}</td>
                  <td className="py-3 px-3 text-gray-400">
                    <div>{part.college}</div>
                    <div className="text-[10px] text-gray-500">{part.department}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/5 text-gray-300">
                      {part.type}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono text-cyan-400 font-bold">
                    {part.attendanceCode || '-----'}
                  </td>
                  <td className="py-3 px-3">
                    {isCheckedIn ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-[11px] font-mono">
                        <CheckCircle2 className="w-3 h-3" /> Checked In
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-gray-400 text-[11px] font-mono">
                        <Clock className="w-3 h-3" /> Pending
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredParticipants.length === 0 && (
          <div className="text-center py-8 text-gray-500 text-xs">
            No participants found enrolled for this event matching your query.
          </div>
        )}
      </div>
    </div>
  );
}
