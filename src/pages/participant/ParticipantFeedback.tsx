import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, MessageSquare, CheckCircle2, AlertCircle, Send } from 'lucide-react';
import { useAuthStore, useRegistrationStore, useConfigStore } from '../../store';
import Button from '../../components/ui/Button';

export default function ParticipantFeedback() {
  const { user } = useAuthStore();
  const { participants } = useRegistrationStore();
  const { addFeedback, feedbacks, events } = useConfigStore();

  const participant = participants.find((p) => p.userId === user?.id) || participants[0];

  const [rating, setRating] = useState<number>(5);
  const [comments, setComments] = useState('');
  const [suggestions, setSuggestions] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!participant) {
    return <div className="p-8 text-center text-gray-400">Participant record not found.</div>;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addFeedback({
      id: `fb-${Date.now()}`,
      participantId: participant.id,
      participantName: participant.name,
      overallRating: rating,
      eventRatings: {},
      comments: comments.trim(),
      suggestions: suggestions.trim(),
      submittedAt: new Date().toISOString(),
    });
    setSubmitted(true);
  };

  return (
    <div className="space-y-8 max-w-2xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-white">Symposium Feedback Desk</h1>
        <p className="text-xs text-gray-400 mt-1">
          Share your evaluation of GENOVATE 2027 technical sessions, coordination, and venue amenities
        </p>
      </div>

      {submitted ? (
        <div className="p-10 rounded-3xl bg-[#0f0f0f] border border-[#39ff14]/30 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-[#39ff14] mx-auto" />
          <h3 className="font-heading text-2xl font-bold text-white">Thank You for Your Feedback!</h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto">
            Your review has been cataloged in the administrative feedback records to enhance future symposium editions.
          </p>
          <div className="pt-4">
            <Button onClick={() => setSubmitted(false)} variant="outline" size="sm">
              Submit Another Response
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-8 rounded-3xl bg-[#0f0f0f] border border-white/10 space-y-6">
          {/* Star Rating */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-2">
              Overall Experience Rating
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 text-2xl transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= rating ? 'fill-[#39ff14] text-[#39ff14]' : 'text-gray-600'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-3 text-xs font-mono text-[#39ff14]">{rating} of 5 Stars</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">
              General Comments & Event Impressions
            </label>
            <textarea
              rows={4}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="How was the organization, technical level of challenges, and judging fairness?"
              className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-gray-600 text-sm focus:border-[#39ff14]/50 transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1.5">
              Suggestions for Future Editions (Optional)
            </label>
            <textarea
              rows={3}
              value={suggestions}
              onChange={(e) => setSuggestions(e.target.value)}
              placeholder="What topics or workshops would you like to see next year?"
              className="w-full px-4 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-gray-600 text-sm focus:border-[#39ff14]/50 transition-colors"
            />
          </div>

          <Button type="submit" variant="primary" className="w-full justify-center">
            Submit Feedback <Send className="w-4 h-4 ml-2" />
          </Button>
        </form>
      )}
    </div>
  );
}
