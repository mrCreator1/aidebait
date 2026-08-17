import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const COOKIE = "aidebait_session"
const PUBLIC = ["/login", "/api/auth/login"]

function liveHost(host: string) {
  return host.toLowerCase().includes("aidebate.sandoog.co")
}

function b64urlToBytes(s: string) {
  const pad = "=".repeat((4 - (s.length % 4)) % 4)
  const b64 = (s + pad).replace(/-/g, "+").replace(/_/g, "/")
  const bin = atob(b64)
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function validSession(token: string | undefined, secret: string) {
  if (!token || !token.includes(".")) return false
  const [payload, sig] = token.split(".")
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  )
  const ok = await crypto.subtle.verify("HMAC", key, b64urlToBytes(sig), new TextEncoder().encode(payload))
  if (!ok) return false
  try {
    const json = JSON.parse(new TextDecoder().decode(b64urlToBytes(payload))) as { exp?: number }
    return typeof json.exp === "number" && json.exp > Date.now()
  } catch {
    return false
  }
}

export async function middleware(req: NextRequest) {
  const host = req.headers.get("host") || ""
  if (!liveHost(host) && process.env.REQUIRE_AUTH !== "true") return NextResponse.next()

  const path = req.nextUrl.pathname
  if (PUBLIC.some((p) => path === p || path.startsWith("/_next") || path.startsWith("/avatars") || path.endsWith(".mp3"))) {
    return NextResponse.next()
  }
  if (path.startsWith("/_next") || path === "/favicon.ico") return NextResponse.next()

  const ok = await validSession(req.cookies.get(COOKIE)?.value, process.env.SESSION_SECRET || "aidebait-dev-secret-change-me")
  if (ok) return NextResponse.next()
  if (path.startsWith("/api/")) {
    return NextResponse.json({ error: "login required" }, { status: 401 })
  }
  const url = req.nextUrl.clone()
  url.pathname = "/login"
  url.search = ""
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
