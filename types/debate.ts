export type DebatePhase =
  | "setup"
  | "introductions"
  | "openings"
  | "debate"
  | "qa"
  | "open"
  | "closing"
  | "complete"

export type DebaterPosition = "left" | "right"

export type TTSVoice = "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer"

export type DebateRound = {
  id: string
  type: "rebuttal" | "qa"
  timeLimit: number
}

export type Message = {
  id: string
  content: string
  sender: string
  timestamp: Date
  displayedContent?: string
  isIntroduction?: boolean
  isOpening?: boolean
  originalQuestion?: string
}

export type Debater = {
  id: string
  name: string
  era: string
  bio: string
  style: string
  coreBeliefs: string
  rhetoricalMoves: string
  anachronismRule: string
  defaultVoice: TTSVoice
  gender: "male" | "female"
  color?: string
}
