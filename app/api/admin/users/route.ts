import { NextResponse } from "next/server"
import { createUser, getSession, listUsers } from "@/lib/auth"

async function admin() {
  const session = await getSession()
  if (!session || session.role !== "admin") return null
  return session
}

export async function GET() {
  if (!(await admin())) return NextResponse.json({ error: "admin only" }, { status: 403 })
  return NextResponse.json({ users: listUsers() })
}

export async function POST(req: Request) {
  if (!(await admin())) return NextResponse.json({ error: "admin only" }, { status: 403 })
  try {
    const body = (await req.json()) as { email?: string; password?: string; role?: "admin" | "user" }
    const user = createUser(body.email || "", body.password || "", body.role === "admin" ? "admin" : "user")
    return NextResponse.json({ user })
  } catch (error) {
    const message = error instanceof Error ? error.message : "create failed"
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
