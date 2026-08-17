"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"

type User = { email: string; role: string; createdAt: string }

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([])
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<"user" | "admin">("user")
  const [error, setError] = useState("")
  const [me, setMe] = useState<string>("")

  const load = async () => {
    const res = await fetch("/api/admin/users")
    const data = (await res.json()) as { users?: User[]; error?: string }
    if (!res.ok) {
      setError(data.error || "Admin only")
      return
    }
    setUsers(data.users || [])
  }

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setMe(d.user?.email || ""))
    load()
  }, [])

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, role }),
    })
    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      setError(data.error || "Could not create")
      return
    }
    setEmail("")
    setPassword("")
    setRole("user")
    load()
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-amber-400/80">aidebait</p>
          <h1 className="text-2xl font-bold">Accounts</h1>
          <p className="text-slate-400 text-sm">{me}</p>
        </div>
        <a href="/" className="text-amber-300 text-sm underline">Back to stage</a>
      </div>
      <form onSubmit={create} className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4">
        <h2 className="font-medium">Create account</h2>
        <input className="w-full bg-slate-950 border border-slate-600 rounded-md px-3 py-2" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="w-full bg-slate-950 border border-slate-600 rounded-md px-3 py-2" placeholder="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <select className="w-full bg-slate-950 border border-slate-600 rounded-md px-3 py-2" value={role} onChange={(e) => setRole(e.target.value as "user" | "admin")}>
          <option value="user">user</option>
          <option value="admin">admin</option>
        </select>
        {error && <p className="text-amber-300 text-sm">{error}</p>}
        <Button type="submit">Add account</Button>
      </form>
      <div className="rounded-xl border border-slate-700 divide-y divide-slate-800">
        {users.map((u) => (
          <div key={u.email} className="px-4 py-3 flex justify-between text-sm">
            <span>{u.email}</span>
            <span className="text-slate-400">{u.role}</span>
          </div>
        ))}
      </div>
    </main>
  )
}
