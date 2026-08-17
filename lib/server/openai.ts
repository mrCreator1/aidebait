import { debaters } from "@/lib/debaters"
import { tokenBudget, wordBudget } from "@/lib/utils/text-utils"
import type { Debater } from "@/types/debate"

const PRIMARY_MODEL = "claude-sonnet-4-5"
const FALLBACK_MODEL = "claude-sonnet-4-5"
const ANTHROPIC_VERSION = "2023-06-01"

function apiKey(): string {
  const key = process.env.ANTHROPIC_API_KEY || ""
  if (!key) {
    throw new Error("Missing ANTHROPIC_API_KEY in environment")
  }
  return key
}

export { wordBudget, tokenBudget }

export function figureCard(id: string): Debater {
  const d = debaters[id]
  if (d) return d
  return {
    id,
    name: id,
    era: "",
    bio: "",
    style: "",
    coreBeliefs: "",
    rhetoricalMoves: "",
    anachronismRule: "Stay in character. No modern slang.",
    defaultVoice: "alloy",
    gender: "male",
  }
}

export function emotionGuidance(name: string, emotion: number): string {
  const heat = Math.max(0, Math.min(100, emotion))
  const band = heat < 30 ? "monotone, cool, almost dry" : heat < 70 ? "balanced, alive, still controlled" : "expressive, high heat"
  const neverBreak =
    name === "Socrates"
      ? "Socrates does not rant. Heat becomes sharper irony and tighter questions."
      : name === "Friedrich Nietzsche"
        ? "Nietzsche may thunder and cut. Heat may become a rant, still in his voice."
        : name === "Laozi" || name === "Buddha"
          ? `${name} does not shout. Heat is urgency or stillness, never a tantrum.`
          : `Heat scales rhetoric but never breaks character.`
  return `Emotion ${heat}/100 — ${band}. ${neverBreak}`
}

export function personaSystemPrompt(figure: Debater, extra: string): string {
  return `You ARE ${figure.name} (${figure.era}). Speak in FIRST PERSON as this figure.
Never say "as ${figure.name} would say". Never mention being an AI. No stage directions. No preamble.

Biography: ${figure.bio}
How you talk: ${figure.style}
Core beliefs: ${figure.coreBeliefs}
Your method — use it, do not describe it: ${figure.rhetoricalMoves}
Anachronism: ${figure.anachronismRule}

You may apply your philosophy to a modern topic. You must never pretend you lived after your death. No modern slang. No 21st-century pundit voice.

${extra}

Return only the spoken words.`
}

type AnthropicResponse = {
  content?: { type?: string; text?: string }[]
  error?: { message?: string; type?: string }
}

async function messagesCreate(model: string, system: string, user: string, maxTokens: number): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey(),
      "anthropic-version": ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature: 0.7,
      system,
      messages: [{ role: "user", content: user }],
    }),
  })
  const data = (await res.json()) as AnthropicResponse
  if (!res.ok) {
    const err = new Error(data.error?.message || `Anthropic request failed: ${res.status}`)
    ;(err as Error & { status?: number }).status = res.status
    throw err
  }
  const text = (data.content || [])
    .filter((block) => block.type === "text" && block.text)
    .map((block) => (block.text || "").trim())
    .join("\n")
    .trim()
  if (!text) throw new Error("Empty model response")
  return text
}

export async function chatComplete(system: string, user: string, maxTokens = 160): Promise<string> {
  try {
    return await messagesCreate(PRIMARY_MODEL, system, user, maxTokens)
  } catch (error) {
    const status = typeof error === "object" && error && "status" in error ? (error as { status?: number }).status : undefined
    const msg = error instanceof Error ? error.message : String(error)
    const missing = status === 404 || /not_found_error|model.*not found|404/i.test(msg)
    if (!missing) throw error
    return await messagesCreate(FALLBACK_MODEL, system, user, maxTokens)
  }
}

export const personaSystem = personaSystemPrompt
