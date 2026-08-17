"use client"

import type { Debater, DebatePhase, Message } from "@/types/debate"

type Props = {
  debater: string
  debaters: Record<string, Debater>
  isSpeaking?: unknown
  isLoading?: unknown
  isWaiting?: unknown
  interruptDebater?: () => void
  currentPhase?: DebatePhase
  messages?: Message[]
  currentlyPlayingMessageId?: string | null
  interrupt?: () => void
  position: "left" | "right"
}

export default function DebatePodium({
  debater,
  debaters,
  isSpeaking,
  isLoading,
  position,
}: Props) {
  const info = debaters[debater]
  const name = info?.name || debater
  const color = info?.color || "#94a3b8"
  const speaking = Boolean(isSpeaking)
  const loading = Boolean(isLoading)
  const side = position === "left" ? "left-[12%] md:left-[15%]" : "right-[12%] md:right-[15%]"

  return (
    <div className={`absolute bottom-0 ${side} z-10 flex flex-col items-center w-44`}>
      <div
        className={`relative w-36 h-36 rounded-full overflow-hidden border-4 bg-slate-800 transition-all duration-300 ${
          speaking ? "scale-105 border-blue-400 shadow-[0_0_28px_rgba(59,130,246,0.55)]" : "border-slate-600 shadow-lg"
        }`}
        style={{ borderColor: speaking ? "#60a5fa" : "#475569" }}
      >
        <div
          className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-white/90"
          style={{ background: `radial-gradient(circle at 30% 30%, ${color}, #0f172a)` }}
        >
          {name.slice(0, 2).toUpperCase()}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/avatars/${debater}.png`}
          alt={name}
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = "none"
          }}
        />
        {speaking && (
          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-500/90 text-white text-[10px] flex items-center justify-center">
            ▶
          </div>
        )}
      </div>
      <div
        className="mt-2 w-16 h-36 bg-gradient-to-b from-slate-600 to-slate-900 rounded-t-sm border border-slate-500 shadow-2xl flex items-center justify-center"
        style={{ boxShadow: speaking ? `0 0 24px ${color}55` : undefined }}
      >
        <span
          className="text-white text-sm font-semibold tracking-[0.2em] uppercase"
          style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
        >
          {name}
        </span>
      </div>
      <div className="absolute -bottom-1 text-[10px] text-slate-400">
        {speaking ? "Speaking" : loading ? "Preparing..." : info?.era}
      </div>
    </div>
  )
}
