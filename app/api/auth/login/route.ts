import { NextResponse } from "next/server"
import { setSessionCookie, verifyLogin } from "@/lib/auth"

export async function POST(req: Request) {
  try {
    const { email, password } = (await req.json()) as { email?: string; password?: string }
    const user = verifyLogin(email || "", password || "")
    if (!user) return NextResponse.json({ error: "Wrong email or password" }, { status: 401 })
    await setSessionCookie(user)
    return NextResponse.json({ email: user.email, role: user.role })
  } catch (error) {
    const message = error instanceof Error ? error.message : "login failed"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
