"use client"

import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { debaters, voicesFor, voiceForDebater } from "@/lib/debaters"
import { formatTime } from "@/lib/utils/text-utils"
import type { DebateRound, DebaterPosition, TTSVoice } from "@/types/debate"

const VOICES: { id: TTSVoice; label: string }[] = [
  { id: "alloy", label: "Eve (Grok)" },
  { id: "nova", label: "Ara (Grok)" },
  { id: "echo", label: "Rex (Grok)" },
  { id: "onyx", label: "Leo (Grok)" },
  { id: "fable", label: "Sal (Grok)" },
  { id: "shimmer", label: "Sal alt (Grok)" },
]
const ids = Object.keys(debaters)

type Props = {
  leftDebater: string
  setLeftDebater: (id: string) => void
  rightDebater: string
  setRightDebater: (id: string) => void
  topic: string
  setTopic: (v: string) => void
  rules: string
  setRules: (v: string) => void
  enableTTS: boolean
  setEnableTTS: (v: boolean) => void
  leftVoice: TTSVoice
  setLeftVoice: (v: TTSVoice) => void
  rightVoice: TTSVoice
  setRightVoice: (v: TTSVoice) => void
  moderatorVoice: TTSVoice
  setModeratorVoice: (v: TTSVoice) => void
  emotionLevel: number
  setEmotionLevel: (v: number) => void
  firstSpeaker: DebaterPosition
  setFirstSpeaker: (v: DebaterPosition) => void
  openingStatementTime: number
  setOpeningStatementTime: (v: number) => void
  closingStatementTime: number
  setClosingStatementTime: (v: number) => void
  debateRounds: DebateRound[]
  setDebateRounds: (v: DebateRound[] | ((prev: DebateRound[]) => DebateRound[])) => void
  customIntros: boolean
  setCustomIntros: (v: boolean) => void
  leftIntro: string
  setLeftIntro: (v: string) => void
  rightIntro: string
  setRightIntro: (v: string) => void
  customModeratorIntro: boolean
  setCustomModeratorIntro: (v: boolean) => void
  moderatorIntroText: string
  setModeratorIntroText: (v: string) => void
  startDebate: () => void
  isPreviewPlaying: boolean
  previewVoice: (voice: TTSVoice) => void
  initializeAudioContext: () => void
  audioWarningShown: boolean
  openDiscussionTimeLimit: number
  setOpenDiscussionTimeLimit: (v: number) => void
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs uppercase tracking-[0.18em] text-slate-400">{label}</span>
      {children}
    </label>
  )
}

const inputClass =
  "w-full bg-slate-950/70 border border-slate-600 rounded-md px-3 py-2 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
const selectClass = inputClass

function AvatarCard({
  id,
  position,
  begins,
  onBegin,
  voice,
  setVoice,
  enableTTS,
  previewVoice,
  isPreviewPlaying,
}: {
  id: string
  position: "Left" | "Right"
  begins: boolean
  onBegin: () => void
  voice: TTSVoice
  setVoice: (v: TTSVoice) => void
  enableTTS: boolean
  previewVoice: (v: TTSVoice) => void
  isPreviewPlaying: boolean
}) {
  const d = debaters[id]
  return (
    <div className="relative rounded-xl border border-slate-700 bg-slate-900/70 p-5 text-center shadow-inner">
      <div className="text-xs uppercase tracking-[0.2em] text-slate-400 mb-3">{position} Debater</div>
      <div className="relative inline-block">
        <button
          type="button"
          onClick={onBegin}
          className={`absolute -top-3 left-1/2 -translate-x-1/2 z-10 text-[11px] px-2 py-0.5 rounded-full border ${
            begins
              ? "bg-amber-500 text-slate-950 border-amber-400"
              : "bg-slate-950 text-slate-300 border-slate-600"
          }`}
        >
          {d?.name} begins
        </button>
        <div
          className="w-32 h-32 rounded-full overflow-hidden border-4 bg-slate-800 mx-auto"
          style={{ borderColor: d?.color || "#475569" }}
        >
          <img src={`/avatars/${id}.png`} alt={d?.name || id} className="w-full h-full object-cover" />
        </div>
      </div>
      {enableTTS && (
        <div className="mt-3 flex gap-2">
          <select className={selectClass} value={voice} onChange={(e) => setVoice(e.target.value as TTSVoice)}>
            {voicesFor(id).map((vid) => {
              const v = VOICES.find((x) => x.id === vid) || { id: vid, label: vid }
              return (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              )
            })}
          </select>
          <Button type="button" variant="outline" size="sm" disabled={isPreviewPlaying} onClick={() => previewVoice(voice)}>
            Preview
          </Button>
        </div>
      )}
    </div>
  )
}

export default function DebateSetupPanel(props: Props) {
  const {
    leftDebater,
    setLeftDebater,
    rightDebater,
    setRightDebater,
    topic,
    setTopic,
    rules,
    setRules,
    enableTTS,
    setEnableTTS,
    leftVoice,
    setLeftVoice,
    rightVoice,
    setRightVoice,
    moderatorVoice,
    setModeratorVoice,
    emotionLevel,
    setEmotionLevel,
    firstSpeaker,
    setFirstSpeaker,
    openingStatementTime,
    setOpeningStatementTime,
    closingStatementTime,
    setClosingStatementTime,
    debateRounds,
    setDebateRounds,
    customIntros,
    setCustomIntros,
    leftIntro,
    setLeftIntro,
    rightIntro,
    setRightIntro,
    customModeratorIntro,
    setCustomModeratorIntro,
    moderatorIntroText,
    setModeratorIntroText,
    startDebate,
    isPreviewPlaying,
    previewVoice,
    initializeAudioContext,
    audioWarningShown,
    openDiscussionTimeLimit,
    setOpenDiscussionTimeLimit,
  } = props

  const clampTime = (n: number) => Math.max(30, Math.min(180, n || 30))

  const pickLeft = (id: string) => {
    setLeftDebater(id)
    setLeftVoice(voiceForDebater(id, "onyx"))
  }
  const pickRight = (id: string) => {
    setRightDebater(id)
    setRightVoice(voiceForDebater(id, "echo"))
  }

  return (
    <div className="flex-1 overflow-auto rounded-lg border border-slate-700 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 p-6 space-y-6 shadow-2xl">
      <div className="text-center">
        <p className="text-[11px] uppercase tracking-[0.35em] text-amber-400/80">The house lights dim</p>
        <h1 className="text-4xl font-bold text-white tracking-tight">aidebait</h1>
        <p className="text-slate-400 mt-1">A live stage for the dead. Two minds. One topic. No pundits.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <AvatarCard
            id={leftDebater}
            position="Left"
            begins={firstSpeaker === "left"}
            onBegin={() => setFirstSpeaker("left")}
            voice={leftVoice}
            setVoice={setLeftVoice}
            enableTTS={enableTTS}
            previewVoice={previewVoice}
            isPreviewPlaying={isPreviewPlaying}
          />
          <select className={selectClass} value={leftDebater} onChange={(e) => pickLeft(e.target.value)}>
            {ids.map((id) => (
              <option key={id} value={id} disabled={id === rightDebater}>
                {debaters[id].name}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-400 min-h-[2.5rem]">{debaters[leftDebater]?.era} — {debaters[leftDebater]?.bio}</p>
        </div>
        <div className="space-y-3">
          <AvatarCard
            id={rightDebater}
            position="Right"
            begins={firstSpeaker === "right"}
            onBegin={() => setFirstSpeaker("right")}
            voice={rightVoice}
            setVoice={setRightVoice}
            enableTTS={enableTTS}
            previewVoice={previewVoice}
            isPreviewPlaying={isPreviewPlaying}
          />
          <select className={selectClass} value={rightDebater} onChange={(e) => pickRight(e.target.value)}>
            {ids.map((id) => (
              <option key={id} value={id} disabled={id === leftDebater}>
                {debaters[id].name}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-400 min-h-[2.5rem]">{debaters[rightDebater]?.era} — {debaters[rightDebater]?.bio}</p>
        </div>
      </div>

      <Field label="Debate Topic">
        <input
          className={inputClass}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., The nature of reality."
        />
      </Field>

      <Field label="Debate Rules (optional)">
        <textarea
          className={inputClass}
          rows={2}
          value={rules}
          onChange={(e) => setRules(e.target.value)}
          placeholder="e.g., Each speaker must address the previous point before introducing a new one."
        />
      </Field>

      {enableTTS && (
        <Field label="Moderator voice">
          <div className="flex gap-2">
            <select
              className={selectClass}
              value={moderatorVoice}
              onChange={(e) => setModeratorVoice(e.target.value as TTSVoice)}
            >
              {VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
            <Button type="button" variant="outline" size="sm" disabled={isPreviewPlaying} onClick={() => previewVoice(moderatorVoice)}>
              Preview
            </Button>
          </div>
        </Field>
      )}

      <div className="space-y-3 border border-slate-700 rounded-md p-4 bg-slate-950/40">
        <label className="flex items-center gap-2 text-sm text-slate-200">
          <input
            type="checkbox"
            checked={enableTTS}
            onChange={(e) => {
              setEnableTTS(e.target.checked)
              if (e.target.checked) initializeAudioContext()
            }}
          />
          Enable spoken audio (Grok voice)
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-200">
          <input type="checkbox" checked={customIntros} onChange={(e) => setCustomIntros(e.target.checked)} />
          Use custom debater introductions
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-200">
          <input
            type="checkbox"
            checked={customModeratorIntro}
            onChange={(e) => setCustomModeratorIntro(e.target.checked)}
          />
          Use custom moderator introduction
        </label>
        {audioWarningShown && (
          <p className="text-xs text-amber-300">Audio was blocked. Click anywhere, then try again.</p>
        )}
      </div>

      {customIntros && (
        <div className="grid md:grid-cols-2 gap-3">
          <Field label={`${debaters[leftDebater]?.name} intro`}>
            <textarea className={inputClass} rows={2} value={leftIntro} onChange={(e) => setLeftIntro(e.target.value)} />
          </Field>
          <Field label={`${debaters[rightDebater]?.name} intro`}>
            <textarea className={inputClass} rows={2} value={rightIntro} onChange={(e) => setRightIntro(e.target.value)} />
          </Field>
        </div>
      )}
      {customModeratorIntro && (
        <textarea
          className={inputClass}
          rows={2}
          value={moderatorIntroText}
          onChange={(e) => setModeratorIntroText(e.target.value)}
        />
      )}

      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs uppercase tracking-[0.18em] text-slate-400">Emotional Expression Level</span>
          <span className="text-amber-300 text-sm font-medium">{emotionLevel}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={emotionLevel}
          onChange={(e) => setEmotionLevel(Number(e.target.value))}
          className="w-full accent-amber-400"
        />
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>Monotone</span>
          <span>Balanced</span>
          <span>Expressive</span>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm uppercase tracking-[0.2em] text-slate-400">Debate structure</h2>
        <div className="bg-slate-800/80 border border-slate-700 rounded-md p-3">
          <h3 className="text-slate-200 font-medium mb-2">1. Opening Statements</h3>
          <div className="flex justify-between text-xs text-slate-400">
            <span>Time Limit</span>
            <span>{formatTime(openingStatementTime)}</span>
          </div>
          <input
            type="range"
            min={30}
            max={180}
            step={15}
            value={openingStatementTime}
            onChange={(e) => setOpeningStatementTime(clampTime(Number(e.target.value)))}
            className="w-full accent-amber-400"
          />
        </div>
        <div className="bg-slate-800/80 border border-slate-700 rounded-md p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-slate-200 font-medium">2. Debate Rounds</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setDebateRounds((prev) => [...prev, { id: String(Date.now()), type: "rebuttal", timeLimit: 30 }])
              }
            >
              + Add Round
            </Button>
          </div>
          <div className="space-y-2">
            {debateRounds.map((round, i) => (
              <div key={round.id} className="grid grid-cols-[auto_1fr_1fr_auto] gap-2 items-center">
                <span className="text-slate-400 text-sm w-6">{i + 1}</span>
                <select
                  className={selectClass}
                  value={round.type}
                  onChange={(e) =>
                    setDebateRounds((prev) =>
                      prev.map((r) => (r.id === round.id ? { ...r, type: e.target.value as DebateRound["type"] } : r)),
                    )
                  }
                >
                  <option value="rebuttal">Rebuttal</option>
                  <option value="qa">Q&A</option>
                </select>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Time</span>
                    <span>{formatTime(round.timeLimit)}</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={180}
                    step={15}
                    className="w-full accent-amber-400"
                    value={round.timeLimit}
                    onChange={(e) =>
                      setDebateRounds((prev) =>
                        prev.map((r) => (r.id === round.id ? { ...r, timeLimit: clampTime(Number(e.target.value)) } : r)),
                      )
                    }
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={debateRounds.length <= 1}
                  onClick={() => setDebateRounds((prev) => prev.filter((r) => r.id !== round.id))}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-slate-800/80 border border-slate-700 rounded-md p-3">
          <h3 className="text-slate-200 font-medium mb-1">3. Open Discussion</h3>
          <p className="text-xs text-slate-400 mb-2">
            After structured rounds, you ask either figure anything. Then end the debate.
          </p>
          <div className="flex justify-between text-xs text-slate-400">
            <span>Time Limit Per Response</span>
            <span>{formatTime(openDiscussionTimeLimit)}</span>
          </div>
          <input
            type="range"
            min={30}
            max={180}
            step={15}
            value={openDiscussionTimeLimit}
            onChange={(e) => setOpenDiscussionTimeLimit(clampTime(Number(e.target.value)))}
            className="w-full accent-amber-400"
          />
        </div>
        <div className="bg-slate-800/80 border border-slate-700 rounded-md p-3">
          <h3 className="text-slate-200 font-medium mb-2">4. Closing Statements</h3>
          <div className="flex justify-between text-xs text-slate-400">
            <span>Time Limit</span>
            <span>{formatTime(closingStatementTime)}</span>
          </div>
          <input
            type="range"
            min={30}
            max={180}
            step={15}
            value={closingStatementTime}
            onChange={(e) => setClosingStatementTime(clampTime(Number(e.target.value)))}
            className="w-full accent-amber-400"
          />
        </div>
      </div>

      {enableTTS && (
        <p className="text-xs text-slate-500">
          Note: Audio may require user interaction. If you don&apos;t hear audio, click pause and resume.
        </p>
      )}

      <Button size="lg" className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold" disabled={!topic.trim()} onClick={startDebate}>
        Start Debate
      </Button>
    </div>
  )
}
