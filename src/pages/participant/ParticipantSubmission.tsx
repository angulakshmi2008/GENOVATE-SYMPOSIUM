import { useState } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, Link as LinkIcon, FileText, CheckCircle2, AlertCircle, Code2, Globe } from 'lucide-react';
import { useAuthStore, useRegistrationStore, useConfigStore } from '../../store';
import Button from '../../components/ui/Button';

export default function ParticipantSubmission() {
  const { user } = useAuthStore();
  const { participants } = useRegistrationStore();
  const { submissions, addSubmission, events } = useConfigStore();

  const participant = participants.find((p) => p.userId === user?.id) || participants[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [githubLink, setGithubLink] = useState('');
  const [liveLink, setLiveLink] = useState('');
  const [eventId, setEventId] = useState(events[0]?.id || 'event-01');
  const [pptFileName, setPptFileName] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState(false);

  if (!participant) {
    return <div className="p-8 text-center text-gray-400">Participant record not found.</div>;
  }

  const userSubmissions = submissions.filter((s) => s.participantId === participant.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    addSubmission({
      id: `sub-${Date.now()}`,
      participantId: participant.id,
      participantName: participant.name,
      projectTitle: title.trim(),
      description: description.trim(),
      githubLink: githubLink.trim() || null,
      liveLink: liveLink.trim() || null,
      pptUrl: pptFileName ? `uploads/${pptFileName}` : null,
      submittedAt: new Date().toISOString(),
      eventId,
    });

    setTitle('');
    setDescription('');
    setGithubLink('');
    setLiveLink('');
    setPptFileName(null);
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 4000);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-white">Project & Presentation Submissions</h1>
        <p className="text-xs text-gray-400 mt-1">
          Upload project repositories, slide decks, and live prototype URLs for technical review
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Deliverable submitted successfully to the symposium repository.
        </div>
      )}

      {/* Submission Form */}
      <form onSubmit={handleSubmit} className="p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 space-y-6">
        <h3 className="font-heading text-xl font-bold text-white">New Project Upload</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">
              Project Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. CRISPR-Cas9 Target Predictor"
              className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-gray-600 text-sm focus:border-[#39ff14]/50 transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">
              Associated Event Slot
            </label>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-sm focus:border-[#39ff14]/50 transition-colors"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({ev.category})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">
            Abstract / Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief overview of algorithm, dataset, and bioinformatics application..."
            className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-gray-600 text-sm focus:border-[#39ff14]/50 transition-colors"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5 flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5" /> GitHub Repository URL
            </label>
            <input
              type="url"
              value={githubLink}
              onChange={(e) => setGithubLink(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-gray-600 text-sm focus:border-[#39ff14]/50 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" /> Live Demonstration URL (Optional)
            </label>
            <input
              type="url"
              value={liveLink}
              onChange={(e) => setLiveLink(e.target.value)}
              placeholder="https://my-app.vercel.app"
              className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-gray-600 text-sm focus:border-[#39ff14]/50 transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">
            Attach Presentation Deck (PPTX / PDF)
          </label>
          <input
            type="file"
            accept=".pdf,.ppt,.pptx"
            onChange={(e) => setPptFileName(e.target.files?.[0]?.name || null)}
            className="text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-mono file:bg-white/10 file:text-white hover:file:bg-white/20"
          />
          {pptFileName && (
            <p className="text-xs text-[#39ff14] font-mono mt-1">Attached: {pptFileName}</p>
          )}
        </div>

        <Button type="submit" variant="primary" className="w-full justify-center">
          Submit Project Deliverables
        </Button>
      </form>

      {/* Past Submissions */}
      {userSubmissions.length > 0 && (
        <div className="p-8 rounded-3xl bg-[#0f0f0f] border border-white/5 space-y-4">
          <h3 className="font-heading text-xl font-bold text-white">Your Submitted Projects</h3>
          <div className="space-y-3">
            {userSubmissions.map((sub) => {
              const ev = events.find((e) => e.id === sub.eventId);
              return (
                <div
                  key={sub.id}
                  className="p-4 rounded-xl bg-[#141414] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-[10px] font-mono uppercase text-[#39ff14]">
                      {ev?.title || sub.eventId}
                    </span>
                    <h4 className="font-heading font-bold text-white text-base">{sub.projectTitle}</h4>
                    <p className="text-xs text-gray-400 line-clamp-1">{sub.description}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    {sub.githubLink && (
                      <a
                        href={sub.githubLink}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-gray-300"
                      >
                        GitHub
                      </a>
                    )}
                    {sub.liveLink && (
                      <a
                        href={sub.liveLink}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-gray-300"
                      >
                        Live App
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
