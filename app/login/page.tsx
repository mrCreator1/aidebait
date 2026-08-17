"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setError(data.error || "Could not sign in")
        return
      }
      window.location.href = "/"
    } catch {
      setError("Could not sign in")
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-6">
        <div className="text-center">
          <p className="text-[11px] uppercase tracking-[0.3em] text-amber-400/80">aidebait</p>
          <h1 className="text-2xl font-bold text-white mt-1">Sign in</h1>
          <p className="text-slate-400 text-sm mt-1">Live house only. Ask admin for an account.</p>
        </div>
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-widest text-slate-400">Email</span>
          <input
            className="w-full bg-slate-950 border border-slate-600 rounded-md px-3 py-2 text-white"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-widest text-slate-400">Password</span>
          <input
            className="w-full bg-slate-950 border border-slate-600 rounded-md px-3 py-2 text-white"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="text-amber-300 text-sm">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Opening the house..." : "Enter"}
        </Button>
      </form>
    </main>
  )
}
