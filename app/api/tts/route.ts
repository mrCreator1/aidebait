import { NextResponse } from "next/server"

const VOICE_MAP: Record<string, string> = {
  alloy: "eve",
  nova: "ara",
  shimmer: "sal",
  echo: "rex",
  onyx: "leo",
  fable: "sal",
  eve: "eve",
  ara: "ara",
  rex: "rex",
  sal: "sal",
  leo: "leo",
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { text?: string; voice?: string; voice_id?: string }
    const text = (body.text || "").trim()
    if (!text) {
      return NextResponse.json({ error: "text required" }, { status: 400 })
    }
    const key = process.env.XAI_API_KEY || ""
    if (!key) {
      return NextResponse.json({ error: "Missing XAI_API_KEY" }, { status: 500 })
    }
    const voiceId = VOICE_MAP[body.voice || body.voice_id || "alloy"] || "eve"
    const res = await fetch("https://api.x.ai/v1/tts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: text.slice(0, 15000),
        voice_id: voiceId,
        language: "en",
        output_format: { codec: "mp3", sample_rate: 24000, bit_rate: 128000 },
      }),
    })
    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: err || `Grok TTS failed: ${res.status}` }, { status: res.status })
    }
    const audio = await res.arrayBuffer()
    return new NextResponse(audio, {
      status: 200,
      headers: {
        "Content-Type": res.headers.get("content-type") || "audio/mpeg",
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "tts failed"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
