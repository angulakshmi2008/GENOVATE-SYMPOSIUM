import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Star, User, Calendar, Download } from 'lucide-react';
import { useConfigStore } from '../../store';
import Button from '../../components/ui/Button';

export default function AdminFeedback() {
  const { feedbacks } = useConfigStore();

  const avgRating = useMemo(() => {
    if (feedbacks.length === 0) return 0;
    const total = feedbacks.reduce((acc, f) => acc + f.overallRating, 0);
    return (total / feedbacks.length).toFixed(1);
  }, [feedbacks]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-white">Participant Feedback & Ratings</h1>
        <p className="text-xs text-gray-400 mt-1">
          Post-event surveys, hospitality reviews, and academic recommendations submitted by participants
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-white/5">
          <span className="text-xs font-mono text-gray-400 uppercase">Average Rating</span>
          <div className="font-display text-4xl font-bold text-[#39ff14] mt-1 flex items-center gap-2">
            {avgRating} <span className="text-lg text-gray-500 font-normal">/ 5.0</span>
          </div>
          <span className="text-[11px] text-gray-500 mt-1 block">Across all reviews</span>
        </div>

        <div className="p-6 rounded-2xl bg-[#0d0d0d] border border-white/5">
          <span className="text-xs font-mono text-gray-400 uppercase">Total Submissions</span>
          <div className="font-display text-4xl font-bold text-white mt-1">
            {feedbacks.length}
          </div>
          <span className="text-[11px] text-gray-500 mt-1 block">Feedback responses received</span>
        </div>
      </div>

      {/* Feedback Feed */}
      <div className="space-y-4">
        {feedbacks.map((fb) => (
          <div key={fb.id} className="p-6 rounded-2xl bg-[#0f0f0f] border border-white/5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center font-bold text-white text-xs uppercase">
                  {fb.participantName.slice(0, 2)}
                </div>
                <div>
                  <h4 className="font-heading font-bold text-sm text-white">{fb.participantName}</h4>
                  <span className="text-[10px] font-mono text-gray-500">
                    {new Date(fb.submittedAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Stars */}
              <div className="flex items-center gap-1 text-[#39ff14]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < fb.overallRating ? 'fill-[#39ff14] text-[#39ff14]' : 'text-gray-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed font-light pl-11">
              "{fb.comments}"
            </p>

            {fb.suggestions && (
              <div className="pl-11 pt-2 border-t border-white/5 text-[11px] text-gray-400">
                <strong className="text-gray-300 font-mono">Suggestions:</strong> {fb.suggestions}
              </div>
            )}
          </div>
        ))}

        {feedbacks.length === 0 && (
          <div className="p-12 text-center rounded-3xl bg-[#0f0f0f] border border-white/5 text-gray-500 text-xs">
            No participant feedback submissions recorded yet.
          </div>
        )}
      </div>
    </div>
  );
}
