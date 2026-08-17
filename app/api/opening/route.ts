import { NextResponse } from "next/server"
import { chatComplete, figureCard, personaSystem, wordBudget } from "@/lib/server/openai"

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      debater?: string
      opponent?: string
      topic?: string
      rules?: string
      emotionLevel?: number
      timeLimit?: number
      isClosing?: boolean
    }
    if (!body.debater || !body.topic) {
      return NextResponse.json({ error: "debater and topic required" }, { status: 400 })
    }
    const speaker = figureCard(body.debater)
    const opponent = figureCard(body.opponent || "")
    const words = wordBudget(body.timeLimit || 30)
    const emotion = Math.max(0, Math.min(100, body.emotionLevel ?? 50))
    const kind = body.isClosing ? "closing statement" : "opening statement"
    const extra = `You are giving a ${kind} against ${opponent.name} on "${body.topic}".
Emotion ${emotion}/100.
${body.isClosing ? "Close the case in YOUR method. One last cut, then stop." : "State your position in YOUR method. One thesis, one reason. No throat-clearing."}
Hard cap: ${words} words.
${body.rules ? `House rules: ${body.rules}` : ""}`
    const text = await chatComplete(
      personaSystem(speaker, extra),
      body.isClosing
        ? `Closing on "${body.topic}". Answer ${opponent.name} and finish.`
        : `Opening on "${body.topic}". Take a side in character.`,
      Math.min(260, 40 + words * 2),
    )
    return NextResponse.json({ text })
  } catch (error) {
    const message = error instanceof Error ? error.message : "opening failed"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
