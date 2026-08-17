import { NextResponse } from "next/server"
import { chatComplete, figureCard } from "@/lib/server/openai"

export async function POST(req: Request) {
  try {
    const { debaterId } = (await req.json()) as { debaterId?: string }
    if (!debaterId) {
      return NextResponse.json({ error: "debaterId required" }, { status: 400 })
    }
    const figure = figureCard(debaterId)
    const system = `You are a theatrical debate moderator. One sentence, then stop. No topic. No biography dump. Sound like a hall announcer who has taste.`
    const text = await chatComplete(
      system,
      `Introduce ${figure.name} (${figure.era}). Hint at how they fight: ${figure.rhetoricalMoves}`,
      80,
    )
    return NextResponse.json({ text })
  } catch (error) {
    const message = error instanceof Error ? error.message : "introduction failed"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
