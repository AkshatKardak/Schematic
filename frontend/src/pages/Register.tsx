// Register — Multi-step onboarding per DESIGN_SPEC.md
import { useState } from 'react'
import { Link } from 'react-router-dom'

type Step = 1 | 2 | 3

const WHO_OPTIONS  = ['Startup', 'Enterprise', 'Agency', 'Student']
const WHAT_OPTIONS = ['Software', 'Manufacturing', 'Hardware', 'Energy', 'Healthcare', 'Education']

export default function Register() {
  const [step, setStep]            = useState<Step>(1)
  const [who, setWho]              = useState('')
  const [what, setWhat]            = useState<string[]>([])
  const [workspace, setWorkspace]  = useState('')
  const [name, setName]            = useState('')
  const [email, setEmail]          = useState('')
  const [password, setPassword]    = useState('')
  const [loading, setLoading]      = useState(false)

  const toggleWhat = (opt: string) =>
    setWhat((prev) => prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1200))
    setLoading(false)
    // TODO: wire up registration
  }

  return (
    <div className="min-h-screen bg-blueprint-ink flex flex-col">
      {/* Step mini-canvas area */}
      <div className="flex-shrink-0 h-40 md:h-56 flex items-center justify-center relative overflow-hidden" aria-hidden="true">
        <StepCanvas step={step} />
      </div>

      {/* Form card */}
      <div className="flex-1 flex items-start justify-center px-6 pb-16">
        <div className="w-full max-w-lg">
          {/* Progress dots */}
          <div className="flex items-center justify-between mb-10">
            <p className="font-mono text-xs text-chalk-line/40 uppercase tracking-widest">
              Step {step} of 3
            </p>
            <div className="flex gap-2">
              {([1, 2, 3] as Step[]).map((s) => (
                <span
                  key={s}
                  className={`block w-6 h-1 rounded-sm transition-all duration-400 ${
                    s <= step ? 'bg-brass' : 'bg-chalk-line/20'
                  }`}
                />
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="animate-fade-in">
              <h1 className="font-display font-bold text-blueprint-paper text-2xl uppercase tracking-tight mb-8">
                Tell us about yourself.
              </h1>
              <div className="grid grid-cols-2 gap-3">
                {WHO_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setWho(opt)}
                    className={[
                      'min-h-[80px] px-4 py-5 rounded-sm border text-left transition-all duration-200',
                      'font-display font-medium text-sm uppercase tracking-wide',
                      who === opt
                        ? 'border-brass bg-brass/5 text-brass'
                        : 'border-chalk-line/30 text-chalk-line/60 hover:border-chalk-line/60 hover:text-chalk-line',
                    ].join(' ')}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <button
                onClick={() => who && setStep(2)}
                disabled={!who}
                className="btn-brass mt-10 w-full justify-center disabled:opacity-40"
              >
                Continue →
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="animate-fade-in">
              <h1 className="font-display font-bold text-blueprint-paper text-2xl uppercase tracking-tight mb-8">
                What are you explaining?
              </h1>
              <div className="grid grid-cols-2 gap-3">
                {WHAT_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleWhat(opt)}
                    className={[
                      'min-h-[80px] px-4 py-5 rounded-sm border text-left transition-all duration-200',
                      'font-display font-medium text-sm uppercase tracking-wide',
                      what.includes(opt)
                        ? 'border-brass bg-brass/5 text-brass'
                        : 'border-chalk-line/30 text-chalk-line/60 hover:border-chalk-line/60 hover:text-chalk-line',
                    ].join(' ')}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <div className="flex gap-3 mt-10">
                <button onClick={() => setStep(1)} className="btn-ghost flex-1 justify-center">← Back</button>
                <button
                  onClick={() => what.length > 0 && setStep(3)}
                  disabled={what.length === 0}
                  className="btn-brass flex-1 justify-center disabled:opacity-40"
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-fade-in">
              <h1 className="font-display font-bold text-blueprint-paper text-2xl uppercase tracking-tight mb-8">
                Create your workspace.
              </h1>
              <form onSubmit={handleSubmit} className="flex flex-col gap-7" noValidate>
                {[
                  { id: 'workspace', label: 'Workspace name', value: workspace, set: setWorkspace, type: 'text',     placeholder: 'Acme Inc.' },
                  { id: 'name',      label: 'Your name',       value: name,      set: setName,      type: 'text',     placeholder: 'Akshat Kardak' },
                  { id: 'email',     label: 'Email',           value: email,     set: setEmail,     type: 'email',    placeholder: 'you@company.com' },
                  { id: 'password',  label: 'Password',        value: password,  set: setPassword,  type: 'password', placeholder: '••••••••' },
                ].map(({ id, label, value, set, type, placeholder }) => (
                  <div key={id}>
                    <label htmlFor={id} className="label-mono text-chalk-line/40 block mb-2">{label}</label>
                    <input
                      id={id} type={type} value={value} required
                      onChange={(e) => set(e.target.value)}
                      className="input-schematic"
                      placeholder={placeholder}
                    />
                  </div>
                ))}

                <div className="flex gap-3 mt-4">
                  <button type="button" onClick={() => setStep(2)} className="btn-ghost flex-1 justify-center">← Back</button>
                  <button type="submit" disabled={loading} className="btn-brass flex-1 justify-center disabled:opacity-60">
                    {loading ? 'Creating…' : 'Create Workspace →'}
                  </button>
                </div>
              </form>

              <p className="font-body text-sm text-chalk-line/40 mt-6">
                Already have an account?{' '}
                <Link to="/login" className="text-brass hover:text-polished-brass transition-colors duration-200">Sign in →</Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Mini ambient SVG for each step
function StepCanvas({ step }: { step: Step }) {
  const nodes = [
    [[100,60],[200,40],[300,80],[180,120],[250,140]],
    [[60,80],[130,40],[220,60],[300,40],[370,80],[200,120]],
    [[100,70],[200,40],[300,70],[200,110],[150,130],[250,130]],
  ][step - 1]

  const edges = step === 1
    ? []
    : step === 2
    ? [[0,1],[1,2],[2,3],[3,4],[1,5]]
    : [[0,1],[1,2],[2,3],[3,4],[4,5],[0,5],[1,3]]

  return (
    <svg viewBox="0 0 400 160" className="w-full max-w-md opacity-30" aria-hidden="true">
      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={nodes[a][0]} y1={nodes[a][1]}
          x2={nodes[b][0]} y2={nodes[b][1]}
          stroke="#A67C3D" strokeWidth="1"
        />
      ))}
      {nodes.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="5" fill="none" stroke="#C9D6E3" strokeWidth="1.5" />
      ))}
    </svg>
  )
}
