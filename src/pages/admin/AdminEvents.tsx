import { useEffect, useState } from 'react';
import { Edit3, Plus, X, AlertCircle, CheckCircle2, Power } from 'lucide-react';
import { useConfigStore } from '../../store';
import Button from '../../components/ui/Button';
import {
  fetchAdminEvents,
  createAdminEvent,
  updateAdminEvent,
  mapPublicEventsToStore,
  type AdminEventInput,
  type PublicEventRecord,
} from '../../lib/api';
import { formatOfficialDate } from '../../lib/dateUtils';

interface EventFormState {
  id?: string;
  title: string;
  classification: 'technical' | 'non_technical';
  category: string;
  eventDate: string;
  timing: string;
  shortDescription: string;
  fullDescription: string;
  rulesText: string;
  instructionsText: string;
  feeAmount: string;
  isTeam: boolean;
  minTeamMembers: string;
  maxTeamMembers: string;
  teamSize: string;
  venue: string;
  duration: string;
  coordinatorName: string;
  coordinatorPhone: string;
  registrationEnabled: boolean;
}

const EMPTY_FORM: EventFormState = {
  title: '',
  classification: 'technical',
  category: 'Technical',
  eventDate: '2027-02-02',
  timing: '',
  shortDescription: '',
  fullDescription: '',
  rulesText: '',
  instructionsText: '',
  feeAmount: '100',
  isTeam: false,
  minTeamMembers: '1',
  maxTeamMembers: '1',
  teamSize: '',
  venue: '',
  duration: '',
  coordinatorName: '',
  coordinatorPhone: '',
  registrationEnabled: true,
};

function recordToForm(ev: PublicEventRecord): EventFormState {
  return {
    id: ev.id,
    title: ev.title,
    classification: ev.classification,
    category: ev.category,
    eventDate: ev.eventDate || '',
    timing: ev.timing || '',
    shortDescription: ev.shortDescription,
    fullDescription: ev.fullDescription,
    rulesText: (ev.rules || []).join('\n'),
    instructionsText: (ev.instructions || []).join('\n'),
    feeAmount: String(ev.feeAmount ?? 0),
    isTeam: ev.isTeam,
    minTeamMembers: String(ev.minTeamMembers ?? 1),
    maxTeamMembers: String(ev.maxTeamMembers ?? 1),
    teamSize: ev.teamSize || '',
    venue: ev.venue || '',
    duration: ev.duration || '',
    coordinatorName: ev.coordinatorName || '',
    coordinatorPhone: ev.coordinatorPhone || '',
    registrationEnabled: ev.registrationEnabled,
  };
}

function formToPayload(form: EventFormState): AdminEventInput {
  const minM = Math.max(1, Number.parseInt(form.minTeamMembers, 10) || (form.isTeam ? 2 : 1));
  const maxM = Math.max(minM, Number.parseInt(form.maxTeamMembers, 10) || minM);
  const fee = Math.max(0, Number.parseInt(form.feeAmount, 10) || 0);
  const rules = form.rulesText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const instructions = form.instructionsText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    ...(form.id ? { id: form.id } : {}),
    title: form.title.trim(),
    classification: form.classification,
    category:
      form.category.trim() ||
      (form.classification === 'technical' ? 'Technical' : 'Non-Technical'),
    eventDate: form.eventDate.trim() || null,
    timing: form.timing.trim() || null,
    shortDescription: form.shortDescription.trim(),
    fullDescription: form.fullDescription.trim(),
    rules,
    instructions,
    feeAmount: fee,
    isTeam: form.isTeam,
    minTeamMembers: form.isTeam ? minM : 1,
    maxTeamMembers: form.isTeam ? maxM : 1,
    teamSize: form.teamSize.trim() || null,
    venue: form.venue.trim() || null,
    duration: form.duration.trim() || null,
    coordinatorName: form.coordinatorName.trim() || null,
    coordinatorPhone: form.coordinatorPhone.trim() || null,
    registrationEnabled: form.registrationEnabled,
  };
}

export default function AdminEvents() {
  const { setEvents } = useConfigStore();
  const [eventsList, setEventsList] = useState<PublicEventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);

  const syncStore = (records: PublicEventRecord[]) => {
    setEventsList(records);
    setEvents(mapPublicEventsToStore(records, useConfigStore.getState().events));
  };

  useEffect(() => {
    let active = true;
    fetchAdminEvents()
      .then((records) => {
        if (!active) return;
        syncStore(records);
        setError(null);
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || 'Unable to load events from MySQL database.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openCreateModal = () => {
    setError(null);
    setNotice(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEditModal = (ev: PublicEventRecord) => {
    setError(null);
    setNotice(null);
    setForm(recordToForm(ev));
    setModalOpen(true);
  };

  const handleToggleEnabled = async (ev: PublicEventRecord) => {
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const payload = formToPayload({
        ...recordToForm(ev),
        registrationEnabled: !ev.registrationEnabled,
      });
      const updated = await updateAdminEvent({ ...payload, id: ev.id });
      syncStore(updated);
      setNotice(
        `${ev.title} is now ${!ev.registrationEnabled ? 'enabled' : 'disabled'} for registration.`
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to update event status.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const payload = formToPayload(form);
      const updated = form.id
        ? await updateAdminEvent({ ...payload, id: form.id })
        : await createAdminEvent(payload);
      syncStore(updated);
      setModalOpen(false);
      setNotice(form.id ? `Updated "${payload.title}" in database.` : `Added "${payload.title}" to database.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to save event changes to database.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-white">Events Manager</h1>
          <p className="text-xs text-gray-400 mt-1">
            Add, edit, price, and enable or disable Technical and Non-Technical events. Changes save directly to MySQL and update the live site immediately.
          </p>
        </div>

        <Button
          onClick={openCreateModal}
          variant="primary"
          size="sm"
          className="gap-2 shrink-0"
          disabled={loading}
        >
          <Plus className="w-4 h-4" /> Add New Event
        </Button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="p-12 rounded-2xl bg-[#0f0f0f] border border-white/5 text-center text-xs font-mono text-gray-400">
          Loading persistent events from MySQL...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {eventsList.map((ev) => (
            <div
              key={ev.id}
              className={`p-6 rounded-2xl bg-[#0f0f0f] border flex flex-col justify-between relative overflow-hidden ${
                ev.registrationEnabled ? 'border-white/10' : 'border-amber-500/30 opacity-80'
              }`}
            >
              <div className="absolute top-2 right-4 font-display text-6xl font-black text-white/[0.03] pointer-events-none select-none">
                {String(ev.number).padStart(2, '0')}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#39ff14] uppercase">
                    {ev.classification === 'technical' ? 'Technical' : 'Non-Technical'} • {ev.category}
                  </span>
                  <span className="text-xs font-mono text-white font-semibold">₹{ev.feeAmount}</span>
                </div>

                <h3 className="font-heading text-xl font-bold text-white mb-1">{ev.title}</h3>
                {ev.shortDescription && (
                  <p className="text-xs text-gray-400 line-clamp-2 mb-4 leading-relaxed">
                    {ev.shortDescription}
                  </p>
                )}

                <div className="space-y-1.5 text-[11px] font-mono text-gray-400 pt-3 border-t border-white/5 mt-3">
                  <div className="flex justify-between gap-2">
                    <span>Schedule Date:</span>
                    <span className="text-white text-right">{formatOfficialDate(ev.eventDate) || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Timing:</span>
                    <span className="text-white text-right">{ev.timing || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Participation:</span>
                    <span className="text-white">
                      {ev.isTeam ? `Team (${ev.minTeamMembers}–${ev.maxTeamMembers})` : ev.teamSize || 'Configurable'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Rules:</span>
                    <span className="text-white">{ev.rules.length} item(s)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Registration:</span>
                    <span className={ev.registrationEnabled ? 'text-[#39ff14]' : 'text-amber-400'}>
                      {ev.registrationEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleEnabled(ev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-mono border cursor-pointer transition-colors ${
                    ev.registrationEnabled
                      ? 'border-white/10 text-gray-300 hover:border-amber-400 hover:text-amber-300'
                      : 'border-[#39ff14]/40 text-[#39ff14] hover:bg-[#39ff14]/10'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{ev.registrationEnabled ? 'Disable' : 'Enable'}</span>
                </button>

                <Button
                  onClick={() => openEditModal(ev)}
                  variant="dark"
                  size="sm"
                  className="gap-1.5 text-xs"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#39ff14]" /> Edit Event
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 max-w-2xl w-full relative space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-6 right-6 text-gray-400 hover:text-white cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-mono uppercase text-[#39ff14]">
                {form.id ? `Editing ${form.id}` : 'Create New Event'}
              </span>
              <h3 className="font-heading text-2xl font-bold text-white">
                {form.id ? 'Edit Event Details' : 'Add Event'}
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                  Event Name *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                    Category *
                  </label>
                  <select
                    value={form.classification}
                    onChange={(e) => {
                      const nextClass = e.target.value === 'non_technical' ? 'non_technical' : 'technical';
                      setForm({
                        ...form,
                        classification: nextClass,
                        category: nextClass === 'technical' ? 'Technical' : 'Non-Technical',
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                  >
                    <option value="technical">Technical</option>
                    <option value="non_technical">Non-Technical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                    Category Tag
                  </label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Workshop, Case Study"
                    className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                    Registration Fee (INR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50000}
                    value={form.feeAmount}
                    onChange={(e) => setForm({ ...form, feeAmount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                    Schedule Date (YYYY-MM-DD)
                  </label>
                  <input
                    type="date"
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                    Event Timing
                  </label>
                  <input
                    type="text"
                    value={form.timing}
                    onChange={(e) => setForm({ ...form, timing: e.target.value })}
                    placeholder="e.g. 9:00 AM–10:30 AM or After Group Dance"
                    className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                    Participation Type
                  </label>
                  <select
                    value={form.isTeam ? 'team' : 'individual'}
                    onChange={(e) => {
                      const isTeam = e.target.value === 'team';
                      setForm({
                        ...form,
                        isTeam,
                        minTeamMembers: isTeam ? (Number(form.minTeamMembers) < 2 ? '2' : form.minTeamMembers) : '1',
                        maxTeamMembers: isTeam ? (Number(form.maxTeamMembers) < 2 ? '2' : form.maxTeamMembers) : '1',
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                  >
                    <option value="individual">Individual</option>
                    <option value="team">Team</option>
                  </select>
                </div>

                {form.isTeam ? (
                  <>
                    <div>
                      <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                        Min Team Size
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={form.minTeamMembers}
                        onChange={(e) => setForm({ ...form, minTeamMembers: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                        Max Team Size
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={form.maxTeamMembers}
                        onChange={(e) => setForm({ ...form, maxTeamMembers: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                        required
                      />
                    </div>
                  </>
                ) : (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                      Team / Participation Label (optional)
                    </label>
                    <input
                      type="text"
                      value={form.teamSize}
                      onChange={(e) => setForm({ ...form, teamSize: e.target.value })}
                      placeholder="Leave empty if configurable"
                      className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                  Short Description
                </label>
                <input
                  type="text"
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                  placeholder="Optional concise summary"
                  className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                  Full Description
                </label>
                <textarea
                  rows={3}
                  value={form.fullDescription}
                  onChange={(e) => setForm({ ...form, fullDescription: e.target.value })}
                  placeholder="Optional detailed overview"
                  className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                  Event Rules (one rule per line)
                </label>
                <textarea
                  rows={3}
                  value={form.rulesText}
                  onChange={(e) => setForm({ ...form, rulesText: e.target.value })}
                  placeholder="Enter one rule per line"
                  className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                  Participant Instructions (one instruction per line)
                </label>
                <textarea
                  rows={2}
                  value={form.instructionsText}
                  onChange={(e) => setForm({ ...form, instructionsText: e.target.value })}
                  placeholder="Enter one instruction per line"
                  className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                    Venue
                  </label>
                  <input
                    type="text"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                    Coordinator Name
                  </label>
                  <input
                    type="text"
                    value={form.coordinatorName}
                    onChange={(e) => setForm({ ...form, coordinatorName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-mono text-gray-300 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.registrationEnabled}
                  onChange={(e) => setForm({ ...form, registrationEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#39ff14]"
                />
                <span>Enable event for participant registration</span>
              </label>

              <div className="flex gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-gray-300 text-xs font-mono cursor-pointer"
                >
                  Cancel
                </button>
                <Button type="submit" variant="primary" className="flex-1 justify-center" disabled={saving}>
                  {saving ? 'Saving to Database...' : form.id ? 'Save Event Changes' : 'Create Event'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
