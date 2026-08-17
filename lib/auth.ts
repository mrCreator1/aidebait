import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto"
import { cookies } from "next/headers"
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "fs"
import { dirname, join } from "path"

export type Role = "admin" | "user"
export type User = { email: string; hash: string; salt: string; role: Role; createdAt: string }
export type Session = { email: string; role: Role; exp: number }

const USERS_PATH = process.env.AIDEBAIT_USERS_PATH || join(process.cwd(), "data", "users.json")
const COOKIE = "aidebait_session"
const DAY = 60 * 60 * 24 * 14

function secret() {
  return process.env.SESSION_SECRET || "aidebait-dev-secret-change-me"
}

function b64url(buf: Buffer | string) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf)
  return b.toString("base64url")
}

export function signSession(session: Session) {
  const payload = b64url(JSON.stringify(session))
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url")
  return `${payload}.${sig}`
}

export function readSessionToken(token: string | undefined | null): Session | null {
  if (!token || !token.includes(".")) return null
  const [payload, sig] = token.split(".")
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url")
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session
    if (!session?.email || session.exp < Date.now()) return null
    return session
  } catch {
    return null
  }
}

function loadUsers(): User[] {
  if (!existsSync(USERS_PATH)) return []
  try {
    return JSON.parse(readFileSync(USERS_PATH, "utf8")) as User[]
  } catch {
    return []
  }
}

function saveUsers(users: User[]) {
  mkdirSync(dirname(USERS_PATH), { recursive: true })
  writeFileSync(USERS_PATH, JSON.stringify(users, null, 2))
}

function hashPassword(password: string, salt: string) {
  return scryptSync(password, salt, 32).toString("hex")
}

export function ensureAdmin() {
  const users = loadUsers()
  const email = (process.env.ADMIN_EMAIL || "admin@aidebate.sandoog.co").toLowerCase()
  const password = process.env.ADMIN_PASSWORD || "admin@12346"
  if (users.some((u) => u.email === email)) return
  const salt = randomBytes(16).toString("hex")
  users.push({
    email,
    salt,
    hash: hashPassword(password, salt),
    role: "admin",
    createdAt: new Date().toISOString(),
  })
  saveUsers(users)
}

export function listUsers() {
  ensureAdmin()
  return loadUsers().map(({ email, role, createdAt }) => ({ email, role, createdAt }))
}

export function createUser(email: string, password: string, role: Role = "user") {
  ensureAdmin()
  const clean = email.trim().toLowerCase()
  if (!clean || !password || password.length < 6) throw new Error("Email and a password of 6+ characters required")
  const users = loadUsers()
  if (users.some((u) => u.email === clean)) throw new Error("That email already exists")
  const salt = randomBytes(16).toString("hex")
  users.push({
    email: clean,
    salt,
    hash: hashPassword(password, salt),
    role,
    createdAt: new Date().toISOString(),
  })
  saveUsers(users)
  return { email: clean, role }
}

export function verifyLogin(email: string, password: string): User | null {
  ensureAdmin()
  const user = loadUsers().find((u) => u.email === email.trim().toLowerCase())
  if (!user) return null
  const got = Buffer.from(hashPassword(password, user.salt), "hex")
  const want = Buffer.from(user.hash, "hex")
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null
  return user
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies()
  return readSessionToken(jar.get(COOKIE)?.value)
}

export async function setSessionCookie(user: User) {
  const token = signSession({
    email: user.email,
    role: user.role,
    exp: Date.now() + DAY * 1000,
  })
  const jar = await cookies()
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: DAY,
  })
}

export async function clearSessionCookie() {
  const jar = await cookies()
  jar.delete(COOKIE)
}

export function liveHost(host: string | null | undefined) {
  return (host || "").toLowerCase().includes("aidebate.sandoog.co")
}
