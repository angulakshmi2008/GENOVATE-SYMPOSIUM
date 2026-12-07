import { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Trophy, Plus, CheckCircle2, Trash2 } from 'lucide-react';
import { useConfigStore } from '../../store';
import Button from '../../components/ui/Button';

interface PublishedResult {
  id: string;
  category: 'event';
  title: string;
  firstPlace: string;
  secondPlace: string;
  thirdPlace: string;
  publishedAt: string;
}

export default function AdminResults() {
  const { events } = useConfigStore();

  const [resultsList, setResultsList] = useState<PublishedResult[]>([
    {
      id: 'res-1',
      category: 'event',
      title: 'Event 01 (Technical)',
      firstPlace: 'Aravind Subramanian (SIMATS Engineering)',
      secondPlace: 'Divya Ramesh (Anna University)',
      thirdPlace: 'Rohan Mehra (SRM Institute)',
      publishedAt: new Date().toISOString(),
    },
  ]);

  const [form, setForm] = useState({
    title: events[0]?.title || 'Event 01',
    category: 'event' as const,
    firstPlace: '',
    secondPlace: '',
    thirdPlace: '',
  });

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstPlace.trim()) return;

    setResultsList([
      ...resultsList,
      {
        id: `res-${Date.now()}`,
        category: form.category,
        title: form.title,
        firstPlace: form.firstPlace.trim(),
        secondPlace: form.secondPlace.trim() || 'TBA',
        thirdPlace: form.thirdPlace.trim() || 'TBA',
        publishedAt: new Date().toISOString(),
      },
    ]);

    setForm({
      title: events[0]?.title || 'Event 01',
      category: 'event',
      firstPlace: '',
      secondPlace: '',
      thirdPlace: '',
    });
  };

  const handleDelete = (id: string) => {
    setResultsList(resultsList.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-white">Symposium Results Publishing</h1>
        <p className="text-xs text-gray-400 mt-1">
          Publish podium winners and commendations directly to the public record
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Publish Form */}
        <div className="lg:col-span-5 p-6 sm:p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 space-y-4">
          <h3 className="font-heading text-xl font-bold text-white">Announce Winners</h3>

          <form onSubmit={handlePublish} className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">
                Select Event Slot
              </label>
              <select
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-xs"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.title}>
                    Slot #{ev.number}: {ev.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-amber-400 mb-1">
                1st Place / Gold Champion
              </label>
              <input
                type="text"
                value={form.firstPlace}
                onChange={(e) => setForm({ ...form, firstPlace: e.target.value })}
                placeholder="Participant / Team Name & College"
                className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-xs focus:border-amber-400"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-gray-300 mb-1">
                2nd Place / Silver Runner-up
              </label>
              <input
                type="text"
                value={form.secondPlace}
                onChange={(e) => setForm({ ...form, secondPlace: e.target.value })}
                placeholder="Participant / Team Name & College"
                className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-xs focus:border-gray-400"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-amber-700 mb-1">
                3rd Place / Bronze
              </label>
              <input
                type="text"
                value={form.thirdPlace}
                onChange={(e) => setForm({ ...form, thirdPlace: e.target.value })}
                placeholder="Participant / Team Name & College"
                className="w-full px-4 py-2 rounded-xl bg-[#141414] border border-white/10 text-white text-xs focus:border-amber-700"
              />
            </div>

            <Button type="submit" variant="primary" className="w-full justify-center">
              Publish Results to Bulletin
            </Button>
          </form>
        </div>

        {/* Published Results Feed */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-heading text-xl font-bold text-white">Live Published Results</h3>

          {resultsList.map((res) => (
            <div key={res.id} className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#39ff14]">
                    {res.category.toUpperCase()} WINNERS
                  </span>
                  <h4 className="font-heading font-bold text-lg text-white">{res.title}</h4>
                </div>
                <button
                  onClick={() => handleDelete(res.id)}
                  className="p-1.5 rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs font-mono pt-2 border-t border-white/5">
                <div className="flex items-center gap-2 text-amber-400">
                  <Award className="w-4 h-4" /> <strong>1st:</strong> {res.firstPlace}
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <Award className="w-4 h-4" /> <strong>2nd:</strong> {res.secondPlace}
                </div>
                <div className="flex items-center gap-2 text-amber-700">
                  <Award className="w-4 h-4" /> <strong>3rd:</strong> {res.thirdPlace}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
