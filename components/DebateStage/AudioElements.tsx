"use client"

import type { RefObject } from "react"

type Props = {
  introClappingRef: RefObject<HTMLAudioElement | null>
  closeClappingRef: RefObject<HTMLAudioElement | null>
}

export default function AudioElements({ introClappingRef, closeClappingRef }: Props) {
  return (
    <>
      <audio ref={introClappingRef} src="/applause-intro.mp3" preload="auto" className="hidden" />
      <audio ref={closeClappingRef} src="/applause-close.mp3" preload="auto" className="hidden" />
    </>
  )
}
