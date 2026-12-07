import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Plus, Trash2, CheckCircle2, User, Phone, Mail, Calendar, X } from 'lucide-react';
import { useConfigStore } from '../../store';
import Button from '../../components/ui/Button';
import type { Coordinator } from '../../types';

export default function AdminCoordinators() {
  const { coordinators, addCoordinator, removeCoordinator, events } = useConfigStore();
  const [modalOpen, setModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    assignedEventIds: [] as string[],
  });

  const toggleEventAssign = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      assignedEventIds: prev.assignedEventIds.includes(id)
        ? prev.assignedEventIds.filter((item) => item !== id)
        : [...prev.assignedEventIds, id],
    }));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email) return;

    addCoordinator({
      id: `coord-${Date.now()}`,
      userId: `user-coord-${Date.now()}`,
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      assignedEventIds: formData.assignedEventIds,
    });

    setFormData({ name: '', email: '', phone: '', assignedEventIds: [] });
    setModalOpen(false);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-white">Event Coordinator Staffing</h1>
          <p className="text-xs text-gray-400 mt-1">
            Delegate station scanning permissions and event-level authorization to student and faculty coordinators
          </p>
        </div>

        <Button onClick={() => setModalOpen(true)} variant="primary" size="sm" className="gap-2">
          <Plus className="w-4 h-4" /> Add Coordinator Station
        </Button>
      </div>

      {/* Coordinators Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {coordinators.map((c) => (
          <div
            key={c.id}
            className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold uppercase text-sm">
                  {c.name.slice(0, 2)}
                </div>
                <button
                  onClick={() => removeCoordinator(c.id)}
                  className="p-1.5 rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  title="Revoke Coordinator Access"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <h3 className="font-heading text-xl font-bold text-white">{c.name}</h3>
              <div className="space-y-1 text-xs text-gray-400 mt-2 font-mono">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-gray-500" />
                  <span>{c.email}</span>
                </div>
                {c.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-gray-500" />
                    <span>{c.phone}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-white/5">
                <span className="text-[10px] font-mono uppercase text-gray-500 block mb-2">
                  Assigned Event Stations ({c.assignedEventIds.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {c.assignedEventIds.map((eid) => {
                    const ev = events.find((e) => e.id === eid);
                    return (
                      <span
                        key={eid}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-gray-300"
                      >
                        {ev?.title || eid}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {coordinators.length === 0 && (
        <div className="p-12 text-center rounded-3xl bg-[#0f0f0f] border border-white/5">
          <Shield className="w-10 h-10 text-cyan-400/40 mx-auto mb-3" />
          <h3 className="font-heading text-lg font-bold text-white mb-1">No Coordinators Enrolled</h3>
          <p className="text-xs text-gray-400 max-w-sm mx-auto mb-6">
            Create coordinator access accounts to grant volunteers mobile QR scanner rights for specific events.
          </p>
          <Button onClick={() => setModalOpen(true)} variant="primary" size="sm">
            Enroll First Coordinator
          </Button>
        </div>
      )}

      {/* Add Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 max-w-lg w-full relative space-y-6 my-8">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-6 right-6 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-mono uppercase text-cyan-400">Security Clearance</span>
              <h3 className="font-heading text-2xl font-bold text-white">Add Event Coordinator</h3>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Sangeetha Priya"
                  className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                  Official Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="coord@simats.com"
                  className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="9876543210"
                  className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-2">
                  Assign Authorized Event Stations
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 rounded-xl bg-[#141414] border border-white/5 custom-scrollbar">
                  {events.map((ev) => {
                    const isSelected = formData.assignedEventIds.includes(ev.id);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => toggleEventAssign(ev.id)}
                        className={`p-2 rounded-lg text-left text-xs border transition-colors truncate ${
                          isSelected
                            ? 'bg-cyan-500/20 border-cyan-400 text-white'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        {ev.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-gray-300 text-xs font-mono"
                >
                  Cancel
                </button>
                <Button type="submit" variant="primary" className="flex-1 justify-center">
                  Authorize & Issue Console Access
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
