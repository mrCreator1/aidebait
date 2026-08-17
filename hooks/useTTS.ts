"use client"

import { useRef, useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import type { Message, TTSVoice } from "@/types/debate"

type AudioQueueItem = { messageId: string; text: string; voice: TTSVoice }

type UseTTSArgs = {
  enableTTS: boolean
  isPaused: boolean
  messages: Message[]
  setMessages: Dispatch<SetStateAction<Message[]>>
  emotionLevel: number
  moderatorVoice: TTSVoice
  leftDebater: string
  rightDebater: string
  leftVoice: TTSVoice
  rightVoice: TTSVoice
}

function pickBrowserVoice(preferred: TTSVoice): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  const female = /nova|alloy|ara|eve/.test(preferred)
  const scored = voices.map((v) => {
    let score = 0
    const n = `${v.name} ${v.lang}`.toLowerCase()
    if (n.includes("en")) score += 3
    if (female && /(female|samantha|victoria|karen|moira|zira)/.test(n)) score += 5
    if (!female && /(male|daniel|alex|fred|david)/.test(n)) score += 5
    return { v, score }
  })
  scored.sort((a, b) => b.score - a.score)
  return scored[0]?.v || voices[0]
}

export function useTTS({
  enableTTS,
  isPaused,
  setMessages,
  moderatorVoice,
  leftDebater,
  rightDebater,
  leftVoice,
  rightVoice,
}: UseTTSArgs) {
  const [audioQueue, setAudioQueue] = useState<AudioQueueItem[]>([])
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [currentlyPlayingMessageId, setCurrentlyPlayingMessageId] = useState<string | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [audioWarningShown, setAudioWarningShown] = useState(false)
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pausedRef = useRef(isPaused)
  pausedRef.current = isPaused

  const clearProgress = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current)
      progressIntervalRef.current = null
    }
  }

  const completeTextDisplay = (messageId: string) => {
    clearProgress()
    setMessages((prev) =>
      prev.map((msg) => (msg.id === messageId ? { ...msg, displayedContent: msg.content } : msg)),
    )
  }

  const startProgressiveTextDisplay = (messageId: string, text: string, durationMs?: number) => {
    clearProgress()
    const duration = durationMs ?? Math.max(1200, text.split(/\s+/).length * 280)
    const started = Date.now()
    progressIntervalRef.current = setInterval(() => {
      if (pausedRef.current) return
      const progress = Math.min(1, (Date.now() - started) / duration)
      const chars = Math.max(1, Math.floor(text.length * progress))
      setMessages((prev) =>
        prev.map((msg) => (msg.id === messageId ? { ...msg, displayedContent: text.slice(0, chars) } : msg)),
      )
      if (progress >= 1) completeTextDisplay(messageId)
    }, 40)
  }

  const initializeAudioContext = async () => {
    const el = audioRef.current
    if (!el) return
    try {
      el.src =
        "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA="
      await el.play()
      el.pause()
      el.currentTime = 0
    } catch {
      // browsers may block
    }
  }

  const voiceFor = (debaterId: string): TTSVoice => {
    if (debaterId === leftDebater) return leftVoice
    if (debaterId === rightDebater) return rightVoice
    return moderatorVoice
  }

  const fetchGrokSpeech = async (text: string, voice: TTSVoice) => {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice }),
    })
    if (!res.ok) throw new Error("Grok TTS failed")
    return await res.blob()
  }

  const speakBrowser = (text: string, voice: TTSVoice) =>
    new Promise<void>((resolve, reject) => {
      if (typeof window === "undefined" || !window.speechSynthesis) {
        reject(new Error("no speechSynthesis"))
        return
      }
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      const picked = pickBrowserVoice(voice)
      if (picked) utter.voice = picked
      utter.rate = 1.05
      utter.onend = () => resolve()
      utter.onerror = () => reject(new Error("speech error"))
      window.speechSynthesis.speak(utter)
    })

  const playBlob = async (blob: Blob, messageId: string, text: string, timeLimit?: number) => {
    const el = audioRef.current
    if (!el) {
      completeTextDisplay(messageId)
      return
    }
    const url = URL.createObjectURL(blob)
    el.src = url
    setCurrentlyPlayingMessageId(messageId)
    setIsPlayingAudio(true)
    setIsSpeaking(true)
    const durationMs = timeLimit ? Math.min(timeLimit * 1000, text.split(/\s+/).length * 320) : undefined
    startProgressiveTextDisplay(messageId, text, durationMs)
    try {
      await el.play()
      await new Promise<void>((resolve, reject) => {
        const onEnd = () => {
          el.removeEventListener("ended", onEnd)
          el.removeEventListener("error", onErr)
          resolve()
        }
        const onErr = () => {
          el.removeEventListener("ended", onEnd)
          el.removeEventListener("error", onErr)
          reject(new Error("audio element error"))
        }
        el.addEventListener("ended", onEnd)
        el.addEventListener("error", onErr)
      })
    } finally {
      completeTextDisplay(messageId)
      setIsPlayingAudio(false)
      setIsSpeaking(false)
      setCurrentlyPlayingMessageId(null)
      URL.revokeObjectURL(url)
    }
  }

  const speakNow = async (text: string, messageId: string, voice: TTSVoice, timeLimit?: number) => {
    try {
      const blob = await fetchGrokSpeech(text, voice)
      await playBlob(blob, messageId, text, timeLimit)
    } catch {
      setCurrentlyPlayingMessageId(messageId)
      setIsPlayingAudio(true)
      setIsSpeaking(true)
      startProgressiveTextDisplay(messageId, text)
      try {
        await speakBrowser(text, voice)
      } catch {
        setAudioWarningShown(true)
      } finally {
        completeTextDisplay(messageId)
        setIsPlayingAudio(false)
        setIsSpeaking(false)
        setCurrentlyPlayingMessageId(null)
      }
    }
  }

  const speakText = async (text: string, debaterId: string, messageId: string, timeLimit?: number) => {
    if (!enableTTS) {
      completeTextDisplay(messageId)
      return
    }
    const voice = voiceFor(debaterId)
    setAudioQueue((q) => [...q, { messageId, text, voice }])
    try {
      await speakNow(text, messageId, voice, timeLimit)
    } finally {
      setAudioQueue((q) => q.filter((item) => item.messageId !== messageId))
    }
  }

  const speakModeratorText = async (messageId: string, content: string) => {
    if (!enableTTS) {
      completeTextDisplay(messageId)
      return
    }
    setAudioQueue((q) => [...q, { messageId, text: content, voice: moderatorVoice }])
    try {
      await speakNow(content, messageId, moderatorVoice)
    } finally {
      setAudioQueue((q) => q.filter((item) => item.messageId !== messageId))
    }
  }

  const previewVoice = async (voice: TTSVoice) => {
    setIsPreviewPlaying(true)
    try {
      await initializeAudioContext()
      const blob = await fetchGrokSpeech("This is how I will sound on the stage.", voice)
      const el = audioRef.current
      if (!el) return
      const url = URL.createObjectURL(blob)
      el.src = url
      await el.play()
      await new Promise<void>((resolve) => {
        const done = () => {
          el.removeEventListener("ended", done)
          resolve()
        }
        el.addEventListener("ended", done)
        window.setTimeout(done, 8000)
      })
      URL.revokeObjectURL(url)
    } catch {
      try {
        await speakBrowser("This is how I will sound on the stage.", voice)
      } catch {
        setAudioWarningShown(true)
      }
    } finally {
      setIsPreviewPlaying(false)
    }
  }

  return {
    audioQueue,
    setAudioQueue,
    isPlayingAudio,
    setIsPlayingAudio,
    currentlyPlayingMessageId,
    setCurrentlyPlayingMessageId,
    isSpeaking,
    audioWarningShown,
    setAudioWarningShown,
    isPreviewPlaying,
    audioRef,
    speakText,
    speakModeratorText,
    previewVoice,
    initializeAudioContext,
    startProgressiveTextDisplay,
    completeTextDisplay,
  }
}
