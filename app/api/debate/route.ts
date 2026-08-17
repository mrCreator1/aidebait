import { NextResponse } from "next/server"
import { chatComplete, figureCard, personaSystem, wordBudget } from "@/lib/server/openai"
import { debaters } from "@/lib/debaters"

type IncomingMessage = {
  content?: string
  sender?: string
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      messages?: IncomingMessage[]
      currentSpeaker?: string
      nextSpeaker?: string
      topic?: string
      rules?: string
      moderatorPrompt?: string
      emotionLevel?: number
      timeLimit?: number
      roundType?: "rebuttal" | "qa"
      round?: number
      totalRounds?: number
      isQuestion?: boolean
    }
    if (!body.currentSpeaker || !body.topic) {
      return NextResponse.json({ error: "currentSpeaker and topic required" }, { status: 400 })
    }
    const speaker = figureCard(body.currentSpeaker)
    const opponent = figureCard(body.nextSpeaker || "")
    const words = wordBudget(body.timeLimit || 30)
    const emotion = Math.max(0, Math.min(100, body.emotionLevel ?? 50))
    const history = (body.messages || [])
      .slice(-8)
      .map((m) => {
        const name =
          m.sender === "moderator"
            ? "Moderator"
            : debaters[m.sender || ""]?.name || m.sender || "Unknown"
        return `${name}: ${m.content || ""}`
      })
      .join("\n")

    const mode = body.isQuestion
      ? `Ask ONE pointed question to ${opponent.name} in YOUR method. Do not answer it. Do not give a speech.`
      : body.roundType === "qa"
        ? `Answer ${opponent.name}'s last question in YOUR method. Address them by name. One move, then stop.`
        : `Rebut ${opponent.name}'s last point. Answer THAT point, not a generic essay.`

    const heat =
      emotion < 30
        ? "Cool and exact. Almost no rhetoric."
        : emotion > 75
          ? "High heat, still in character. Never break your method (Socrates still questions; Laozi still refuses to force)."
          : "Firm, alive, still precise."

    const extra = `DEBATE: vs ${opponent.name} on "${body.topic}".
Round ${body.round || 1}/${body.totalRounds || 1} (${body.roundType || "rebuttal"}).
${mode}
${heat}
Hard cap: ${words} words. One idea. No preamble.
${body.rules ? `House rules: ${body.rules}` : ""}`

    const text = await chatComplete(
      personaSystem(speaker, extra),
      `Moderator: ${body.moderatorPrompt || "Continue."}\n\nRecent transcript:\n${history || "(none)"}\n\nSpeak now as ${speaker.name}.`,
      Math.min(260, 40 + words * 2),
    )
    return NextResponse.json({ text })
  } catch (error) {
    const message = error instanceof Error ? error.message : "debate failed"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
