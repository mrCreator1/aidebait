"use client"

import { useEffect, useState } from "react"

export default function AccountBar() {
  const [email, setEmail] = useState<string | null>(null)
  const [role, setRole] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setEmail(d.user?.email || null)
        setRole(d.user?.role || null)
      })
      .catch(() => {})
  }, [])

  if (!email) return null

  return (
    <div className="max-w-7xl mx-auto mb-2 flex justify-end items-center gap-3 text-xs text-slate-400">
      <span>{email}</span>
      {role === "admin" && (
        <a href="/admin" className="text-amber-300 underline">
          Accounts
        </a>
      )}
      <button
        className="underline"
        onClick={async () => {
          await fetch("/api/auth/logout", { method: "POST" })
          window.location.href = "/login"
        }}
      >
        Sign out
      </button>
    </div>
  )
}
