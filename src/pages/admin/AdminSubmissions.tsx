import { motion } from 'framer-motion';
import { UploadCloud, Code2, Globe, FileText, Calendar, User, ExternalLink } from 'lucide-react';
import { useConfigStore } from '../../store';

export default function AdminSubmissions() {
  const { submissions, events } = useConfigStore();

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-white">Project Deliverable Submissions</h1>
        <p className="text-xs text-gray-400 mt-1">
          Review participant code repositories, live deployed projects, and technical slide presentations
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {submissions.map((sub) => {
          const ev = events.find((e) => e.id === sub.eventId);
          return (
            <div
              key={sub.id}
              className="p-6 rounded-3xl bg-[#0f0f0f] border border-white/5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#39ff14] uppercase">
                    {ev?.title || sub.eventId}
                  </span>
                  <span className="text-[10px] font-mono text-gray-500">
                    {new Date(sub.submittedAt).toLocaleDateString('en-IN')}
                  </span>
                </div>

                <h3 className="font-heading text-xl font-bold text-white">{sub.projectTitle}</h3>
                <p className="text-xs text-gray-400 mt-1 line-clamp-3 leading-relaxed font-light">
                  {sub.description}
                </p>

                <div className="mt-3 text-xs font-mono text-gray-400">
                  By: <strong className="text-white">{sub.participantName}</strong>
                </div>
              </div>

              {/* Links */}
              <div className="pt-4 border-t border-white/5 flex flex-wrap gap-2 text-xs font-mono">
                {sub.githubLink && (
                  <a
                    href={sub.githubLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 transition-colors"
                  >
                    <Code2 className="w-3.5 h-3.5 text-white" /> Code Repo <ExternalLink className="w-3 h-3 text-gray-500" />
                  </a>
                )}

                {sub.liveLink && (
                  <a
                    href={sub.liveLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-400 transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5" /> Live Prototype <ExternalLink className="w-3 h-3 text-gray-500" />
                  </a>
                )}

                {sub.pptUrl && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-amber-400">
                    <FileText className="w-3.5 h-3.5" /> Deck Uploaded
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {submissions.length === 0 && (
        <div className="p-12 text-center rounded-3xl bg-[#0f0f0f] border border-white/5 text-gray-500 text-xs">
          No participant project submissions recorded yet.
        </div>
      )}
    </div>
  );
}
