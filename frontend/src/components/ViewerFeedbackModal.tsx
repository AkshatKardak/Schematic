import React, { useState } from 'react'
import { MessageSquare, Star, X, CheckCircle2 } from 'lucide-react'
import { useSubmitPublicFeedback } from '../lib/hooks'

interface Props {
  shareSlug: string
  stageId?: string | null
  onClose: () => void
}

const CATEGORIES: { id: 'useful' | 'confusing' | 'too_slow' | 'missing_info' | 'too_technical'; label: string }[] = [
  { id: 'useful', label: 'Clear & Useful' },
  { id: 'confusing', label: 'Confusing Flow' },
  { id: 'too_slow', label: 'Pacing Too Slow' },
  { id: 'missing_info', label: 'Missing Technical Info' },
  { id: 'too_technical', label: 'Overly Technical' },
]

export default function ViewerFeedbackModal({ shareSlug, stageId, onClose }: Props) {
  const [rating, setRating] = useState<number>(5)
  const [category, setCategory] = useState<'useful' | 'confusing' | 'too_slow' | 'missing_info' | 'too_technical'>('useful')
  const [comment, setComment] = useState<string>('')
  const [submitted, setSubmitted] = useState<boolean>(false)

  const feedbackMutation = useSubmitPublicFeedback(shareSlug)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    feedbackMutation.mutate(
      {
        stage_id: stageId || null,
        rating,
        category,
        comment,
      },
      {
        onSuccess: () => {
          setSubmitted(true)
          setTimeout(() => onClose(), 1500)
        },
      }
    )
  }

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#091B2E] border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center space-x-2">
          <MessageSquare className="w-5 h-5 text-amber-400" />
          <h3 className="text-base font-bold text-white">Viewer Feedback</h3>
        </div>

        {submitted ? (
          <div className="py-8 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <div className="text-sm font-semibold text-white">Thank you for your feedback!</div>
            <div className="text-xs text-slate-400">Your feedback helps improve this technical schematic.</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Rating Stars */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Rate Schematic Clarity</label>
              <div className="flex items-center space-x-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 hover:scale-110 transition"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Category Selectors */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Feedback Category</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-medium transition ${
                      category === cat.id
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Comment */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Detailed Suggestions (Optional)</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What was clear or confusing about this stage?"
                rows={3}
                className="w-full bg-[#050E18] text-slate-100 placeholder-slate-500 text-xs p-2.5 rounded-lg border border-slate-800 focus:outline-none focus:border-amber-500/60 transition resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={feedbackMutation.isPending}
              className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition disabled:opacity-50"
            >
              {feedbackMutation.isPending ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
