import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Activity, Search, Calendar, CheckCircle2, Clock, Download, ShieldCheck } from 'lucide-react';
import { useAttendanceStore, useConfigStore, useRegistrationStore } from '../../store';
import Button from '../../components/ui/Button';

export default function AdminAttendance() {
  const { records } = useAttendanceStore();
  const { events } = useConfigStore();
  const { participants } = useRegistrationStore();

  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const matchesEvent = selectedEventId === 'all' || r.eventId === selectedEventId;
      const matchesSearch =
        r.participantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.registrationId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.attendanceCode.includes(searchQuery);
      return matchesEvent && matchesSearch;
    });
  }, [records, selectedEventId, searchQuery]);

  const handleExportCSV = () => {
    const headers = ['Record ID,Reg ID,Participant Name,Event Title,Attendance Code,Check-in Time,Verified By,Method'];
    const rows = filtered.map((r) =>
      [
        r.id,
        r.registrationId,
        `"${r.participantName}"`,
        `"${r.eventTitle}"`,
        r.attendanceCode,
        r.checkedInAt,
        `"${r.checkedInBy}"`,
        r.method,
      ].join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `GENOVATE27-Attendance-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-white">Central Attendance Audit Logs</h1>
          <p className="text-xs text-gray-400 mt-1">
            Real-time feed of optical QR scans and 5-digit manual validations across all event stations
          </p>
        </div>

        <Button onClick={handleExportCSV} variant="dark" size="sm" className="gap-2">
          <Download className="w-4 h-4" /> Export Attendance Logs ({filtered.length})
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-[#0f0f0f] border border-white/5 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search participant name, Reg ID, or 5-digit code..."
            className="w-full bg-[#141414] border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:border-purple-400"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <span className="text-xs font-mono text-gray-400 uppercase">Event Station:</span>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="bg-[#141414] border border-white/10 text-white font-mono text-xs px-3 py-2 rounded-xl focus:border-purple-400"
          >
            <option value="all">All Events ({records.length} records)</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                Slot #{ev.number}: {ev.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Attendance Log Table */}
      <div className="p-6 rounded-3xl bg-[#0f0f0f] border border-white/5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-gray-400 font-mono uppercase text-[10px]">
              <th className="pb-3 px-3">Reg ID</th>
              <th className="pb-3 px-3">Participant Name</th>
              <th className="pb-3 px-3">Event Station</th>
              <th className="pb-3 px-3">Method</th>
              <th className="pb-3 px-3">5-Digit Fallback</th>
              <th className="pb-3 px-3">Timestamp (IST)</th>
              <th className="pb-3 px-3">Verified Desk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="py-3 px-3 font-mono font-bold text-white">{r.registrationId}</td>
                <td className="py-3 px-3 font-medium text-white">{r.participantName}</td>
                <td className="py-3 px-3 text-purple-300 font-mono text-[11px]">{r.eventTitle}</td>
                <td className="py-3 px-3">
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${
                      r.method === 'qr' ? 'bg-[#39ff14]/10 text-[#39ff14]' : 'bg-cyan-500/10 text-cyan-400'
                    }`}
                  >
                    {r.method}
                  </span>
                </td>
                <td className="py-3 px-3 font-mono text-gray-400">{r.attendanceCode}</td>
                <td className="py-3 px-3 font-mono text-gray-400">
                  {new Date(r.checkedInAt).toLocaleString('en-IN', {
                    dateStyle: 'short',
                    timeStyle: 'medium',
                  })}
                </td>
                <td className="py-3 px-3 text-gray-400 text-[11px]">{r.checkedInBy}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="text-center py-10 text-gray-500 text-xs">
            No check-in audit records found for the selected parameters.
          </div>
        )}
      </div>
    </div>
  );
}
