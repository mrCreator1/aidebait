"use client"

import { debaters } from "@/lib/debaters"
import type { Message } from "@/types/debate"

type Props = {
  messages: Message[]
  currentlyPlayingMessageId: string | null
  leftDebater: string
  rightDebater: string
}

export default function SpeechBubble({
  messages,
  currentlyPlayingMessageId,
  leftDebater,
  rightDebater,
}: Props) {
  const current =
    messages.find((m) => m.id === currentlyPlayingMessageId) ||
    [...messages].reverse().find((m) => m.sender !== "moderator") ||
    messages[messages.length - 1]

  if (!current) return null

  const text = current.displayedContent ?? current.content
  if (!text) return null

  const isMod = current.sender === "moderator"
  const isLeft = current.sender === leftDebater
  const name = isMod ? "Moderator" : debaters[current.sender]?.name || current.sender
  const color = isMod ? "#cbd5e1" : debaters[current.sender]?.color || "#60a5fa"
  const align = isMod ? "center" : isLeft ? "left" : "right"

  return (
    <div
      className={`absolute z-20 max-w-md pointer-events-none ${
        align === "left"
          ? "left-[28%] top-16 md:top-20"
          : align === "right"
            ? "right-[28%] top-16 md:top-20"
            : "left-1/2 -translate-x-1/2 bottom-28"
      }`}
    >
      <div
        className="border px-5 py-4 shadow-xl backdrop-blur-sm"
        style={{
          borderColor: color,
          background: isMod ? "rgba(15,23,42,0.82)" : "rgba(37,99,235,0.18)",
          borderRadius: isMod ? "1rem" : "0.35rem",
        }}
      >
        <div className="text-xs uppercase tracking-wide mb-1" style={{ color }}>
          {name}
        </div>
        <p className="text-slate-100 text-sm leading-relaxed whitespace-pre-wrap">
          {text}
          <span className="inline-block w-2 h-4 bg-slate-100/80 ml-0.5 align-middle animate-pulse" />
        </p>
      </div>
    </div>
  )
}
