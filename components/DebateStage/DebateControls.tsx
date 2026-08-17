"use client"

import type { RefObject } from "react"
import { Button } from "@/components/ui/button"
import type { Debater, DebatePhase, DebateRound } from "@/types/debate"

type Props = {
  topic: string
  currentPhase: DebatePhase
  currentRound: number
  debateRounds: DebateRound[]
  isPaused: boolean
  togglePause: () => void
  resetDebate: () => void
  waitingForModerator: boolean
  askRandomQuestion: () => void
  enableTTS: boolean
  isPlayingAudio: boolean
  audioRef: RefObject<HTMLAudioElement | null>
  setAudioWarningShown: (v: boolean) => void
  playClapping: (kind: "intro" | "close") => void
  isClapping: boolean
  leftDebater: string
  rightDebater: string
  debaters: Record<string, Debater>
}

export default function DebateControls({
  topic,
  currentPhase,
  currentRound,
  debateRounds,
  isPaused,
  togglePause,
  resetDebate,
  waitingForModerator,
  askRandomQuestion,
  enableTTS,
  isPlayingAudio,
  playClapping,
  isClapping,
}: Props) {
  const round = debateRounds[currentRound]
  const phaseLabel =
    currentPhase === "debate" && round
      ? `Round ${currentRound + 1}: ${round.type === "qa" ? "Q&A" : "Rebuttal"}`
      : currentPhase === "openings"
        ? "Opening..."
        : currentPhase === "introductions"
          ? "Introductions"
          : currentPhase === "open"
            ? "Open Discussion"
            : currentPhase === "closing"
              ? "Closing..."
              : currentPhase

  return (
    <div className="flex items-center justify-between gap-3 bg-slate-800/80 border border-slate-700 rounded-lg px-4 py-3 mb-3">
      <div className="min-w-0">
        <div className="text-xs uppercase tracking-wide text-slate-400">Topic</div>
        <div className="text-white font-medium truncate">{topic}</div>
      </div>
      <div className="text-xs uppercase tracking-wide text-amber-300 shrink-0">Phase: {phaseLabel}</div>
      <div className="flex items-center gap-2 shrink-0">
        {waitingForModerator && currentPhase === "open" && (
          <Button variant="outline" size="sm" onClick={askRandomQuestion}>
            Random question
          </Button>
        )}
        <Button variant="secondary" size="sm" onClick={togglePause}>
          {isPaused ? "Resume" : "Pause"}
        </Button>
        <Button variant="outline" size="sm" onClick={resetDebate}>
          Reset
        </Button>
        {enableTTS && (
          <span className={`text-xs ${isPlayingAudio ? "text-emerald-400" : "text-slate-500"}`}>
            {isPlayingAudio ? "▶ Audio" : "Audio"}
          </span>
        )}
        <Button
          size="sm"
          disabled={isPaused || isClapping}
          onClick={() => playClapping("close")}
          className="bg-amber-600 hover:bg-amber-500 text-white"
        >
          Applause
        </Button>
      </div>
    </div>
  )
}
