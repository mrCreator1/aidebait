"use client"

import { useRef, useState } from "react"

export function useClapping(_opts?: { enableTTS?: boolean }) {
  const [isClapping, setIsClapping] = useState(false)
  const introClappingRef = useRef<HTMLAudioElement | null>(null)
  const closeClappingRef = useRef<HTMLAudioElement | null>(null)

  const playClapping = async (kind: "intro" | "close") => {
    const el = kind === "intro" ? introClappingRef.current : closeClappingRef.current
    if (!el) return
    try {
      setIsClapping(true)
      el.currentTime = 0
      await el.play()
      await new Promise<void>((resolve) => {
        const done = () => {
          el.removeEventListener("ended", done)
          el.removeEventListener("error", done)
          setIsClapping(false)
          resolve()
        }
        el.addEventListener("ended", done)
        el.addEventListener("error", done)
        window.setTimeout(done, 5000)
      })
    } catch {
      setIsClapping(false)
    }
  }

  return { isClapping, introClappingRef, closeClappingRef, playClapping }
}
