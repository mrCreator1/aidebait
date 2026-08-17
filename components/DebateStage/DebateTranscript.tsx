"use client"

import { Button } from "@/components/ui/button"
import type { Debater } from "@/types/debate"

type Props = {
  debateTranscript: string
  resetDebate: () => void
  downloadTranscript: () => void
  leftDebater: string
  rightDebater: string
  debaters: Record<string, Debater>
  topic: string
}

export default function DebateTranscript({
  debateTranscript,
  resetDebate,
  downloadTranscript,
  leftDebater,
  rightDebater,
  debaters,
  topic,
}: Props) {
  return (
    <div className="flex-1 overflow-auto bg-slate-900 border border-slate-700 rounded-lg p-6">
      <h1 className="text-2xl font-bold text-white mb-1">Debate complete</h1>
      <p className="text-slate-300 mb-4">
        {debaters[leftDebater]?.name} vs {debaters[rightDebater]?.name} on &ldquo;{topic}&rdquo;
      </p>
      <div className="flex gap-2 mb-4">
        <Button onClick={downloadTranscript}>Download transcript</Button>
        <Button variant="outline" onClick={resetDebate}>
          New debate
        </Button>
      </div>
      <pre className="whitespace-pre-wrap text-sm text-slate-200 bg-slate-950/60 border border-slate-800 rounded-md p-4">
        {debateTranscript || "No transcript."}
      </pre>
    </div>
  )
}
