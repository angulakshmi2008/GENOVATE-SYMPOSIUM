import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ScanLine,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldAlert,
  Activity,
  Sparkles
} from 'lucide-react';
import { useAuthStore, useConfigStore, useRegistrationStore, useAttendanceStore } from '../../store';
import Button from '../../components/ui/Button';

export default function CoordinatorDashboard() {
  const { user } = useAuthStore();
  const { events, coordinators } = useConfigStore();
  const { participants } = useRegistrationStore();
  const { records } = useAttendanceStore();

  // Find coordinator assignments or fallback to all events for demo
  const coordinatorRecord = coordinators.find((c) => c.userId === user?.id);
  const assignedEvents = coordinatorRecord?.assignedEventIds?.length
    ? events.filter((e) => coordinatorRecord.assignedEventIds.includes(e.id))
    : events.slice(0, 4); // Default to first 4 events for demo coordinator

  // Calculate stats
  const totalRegistered = participants.length;
  const totalCheckedIn = records.length;
  const attendanceRate = totalRegistered > 0 ? Math.round((totalCheckedIn / totalRegistered) * 100) : 0;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-cyan-500/30 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono mb-2 uppercase">
              <Activity className="w-3.5 h-3.5" /> Event Coordinator Desk
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white">
              Welcome, {user?.name || 'Coordinator'}
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              Active Attendance Scanner & Verification Terminal • SIMATS Engineering
            </p>
          </div>

          <Button as={Link} to="/coordinator/attendance" variant="primary" size="lg" className="gap-2">
            <ScanLine className="w-5 h-5" /> Launch QR Scanner
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-white/5">
          <span className="text-xs font-mono text-gray-400 uppercase">Assigned Events</span>
          <div className="font-display text-4xl font-bold text-white mt-1">
            {assignedEvents.length}
          </div>
          <span className="text-[11px] text-gray-500 mt-1 block">Active event stations</span>
        </div>

        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-white/5">
          <span className="text-xs font-mono text-gray-400 uppercase">Total Verified Check-Ins</span>
          <div className="font-display text-4xl font-bold text-[#39ff14] mt-1">
            {totalCheckedIn}
          </div>
          <span className="text-[11px] text-gray-500 mt-1 block">Live attendance records</span>
        </div>

        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-white/5">
          <span className="text-xs font-mono text-gray-400 uppercase">Attendance Ratio</span>
          <div className="font-display text-4xl font-bold text-cyan-400 mt-1">
            {attendanceRate}%
          </div>
          <span className="text-[11px] text-gray-500 mt-1 block">Registered delegates processed</span>
        </div>
      </div>

      {/* Assigned Events List */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/5 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-heading text-xl font-bold text-white">Your Assigned Event Stations</h3>
            <p className="text-xs text-gray-400">Events authorized for your check-in scanner</p>
          </div>
          <Link
            to="/coordinator/events"
            className="text-xs font-mono text-cyan-400 hover:underline flex items-center gap-1"
          >
            All Event Rosters <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {assignedEvents.map((ev) => {
            const eventCheckIns = records.filter((r) => r.eventId === ev.id).length;
            return (
              <div
                key={ev.id}
                className="p-5 rounded-2xl bg-[#141414] border border-white/5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-cyan-400 uppercase">
                      {ev.category}
                    </span>
                    <span className="text-xs font-mono text-gray-500">Slot #{ev.number}</span>
                  </div>
                  <h4 className="font-heading font-bold text-lg text-white">{ev.title}</h4>
                  <p className="text-xs text-gray-400 mt-1 line-clamp-1">{ev.shortDescription}</p>
                </div>

                <div className="mt-6 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-mono">
                  <span className="text-gray-400">Check-ins: <strong className="text-white">{eventCheckIns}</strong></span>
                  <Link
                    to="/coordinator/attendance"
                    className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                  >
                    Open Desk <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
