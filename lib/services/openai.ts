import type { Message } from "@/types/debate"

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.text().catch(() => res.statusText)
    throw new Error(err || `Request failed: ${res.status}`)
  }
  return (await res.json()) as T
}

export async function generateIntroduction(debaterId: string): Promise<string> {
  const data = await postJson<{ text: string }>("/api/introduction", { debaterId })
  return data.text
}

export async function generateOpeningStatement(params: {
  debater: string
  opponent: string
  topic: string
  rules: string
  emotionLevel: number
  timeLimit: number
  isClosing?: boolean
}): Promise<string> {
  const data = await postJson<{ text: string }>("/api/opening", params)
  return data.text
}

export async function generateDebateResponse(params: {
  messages: Message[]
  currentSpeaker: string
  nextSpeaker: string
  topic: string
  rules: string
  moderatorPrompt: string
  emotionLevel: number
  timeLimit: number
  roundType: "rebuttal" | "qa"
  round: number
  totalRounds: number
  isQuestion?: boolean
}): Promise<string> {
  const payload = {
    ...params,
    messages: params.messages.map((m) => ({
      id: m.id,
      content: m.content,
      sender: m.sender,
      timestamp: m.timestamp,
      isIntroduction: m.isIntroduction,
      isOpening: m.isOpening,
      originalQuestion: m.originalQuestion,
    })),
  }
  const data = await postJson<{ text: string }>("/api/debate", payload)
  return data.text
}
