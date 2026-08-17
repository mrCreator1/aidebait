"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { debaters } from "@/lib/debaters"
import type { Message, DebatePhase, DebaterPosition, DebateRound, TTSVoice } from "@/types/debate"
import { generateDebateResponse, generateOpeningStatement, generateIntroduction } from "@/lib/services/openai"
import { formatTime } from "@/lib/utils/text-utils"

// Import components
import DebateSetupPanel from "./DebateStage/DebateSetupPanel"
import DebatePodium from "./DebateStage/DebatePodium"
import SpeechBubble from "./DebateStage/SpeechBubble"
import DebateControls from "./DebateStage/DebateControls"
import DebateTranscript from "./DebateStage/DebateTranscript"
import AudioElements from "./DebateStage/AudioElements"

// Import hooks
import { useClapping } from "@/hooks/useClapping"
import { useTTS } from "@/hooks/useTTS"

export default function DebateStage() {
  // State for debaters and debate configuration
  const [leftDebater, setLeftDebater] = useState("socrates")
  const [rightDebater, setRightDebater] = useState("plato")
  const [topic, setTopic] = useState("")
  const [rules, setRules] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [isDebating, setIsDebating] = useState(true)
  const [isPaused, setIsPaused] = useState(false)
  const [userInput, setUserInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const [enableTTS, setEnableTTS] = useState(true)
  const [debateStarted, setDebateStarted] = useState(false)
  const [leftVoice, setLeftVoice] = useState<TTSVoice>("onyx")
  const [rightVoice, setRightVoice] = useState<TTSVoice>("echo")
  const [moderatorVoice, setModeratorVoice] = useState<TTSVoice>("alloy")
  const [emotionLevel, setEmotionLevel] = useState(65) // 0-100 scale for emotion intensity
  const [firstSpeaker, setFirstSpeaker] = useState<DebaterPosition>("left")
  const [openingStatementTime, setOpeningStatementTime] = useState(45) // minimum: 30 seconds
  const [closingStatementTime, setClosingStatementTime] = useState(45) // minimum: 30 seconds
  const [debateRounds, setDebateRounds] = useState<DebateRound[]>([
    { id: "1", type: "rebuttal", timeLimit: 45 }, // minimum: 30 seconds
    { id: "2", type: "qa", timeLimit: 45 }, // minimum: 30 seconds
  ])
  const [currentRound, setCurrentRound] = useState(0)
  const [showModeratorMessages, setShowModeratorMessages] = useState(true)
  const [currentSpeakerInRound, setCurrentSpeakerInRound] = useState<"first" | "second">("first")
  const [debateTranscript, setDebateTranscript] = useState<string>("")
  const [showTranscript, setShowTranscript] = useState(false)
  const [openDiscussionTimeLimit, setOpenDiscussionTimeLimit] = useState(60) // minimum: 30 seconds
  const [canInterrupt, setCanInterrupt] = useState(false)
  const [customIntros, setCustomIntros] = useState(false)
  const [leftIntro, setLeftIntro] = useState("")
  const [rightIntro, setRightIntro] = useState("")
  const [introductionsComplete, setIntroductionsComplete] = useState(false)
  const [systemMessage, setSystemMessage] = useState<string | null>(null)
  const [customModeratorIntro, setCustomModeratorIntro] = useState(false)
  const [moderatorIntroText, setModeratorIntroText] = useState("")
  const [currentPhase, setCurrentPhase] = useState<DebatePhase>("setup")
  const [openingStatementsComplete, setOpeningStatementsComplete] = useState(false)
  const [waitingForModerator, setWaitingForModerator] = useState(false)

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const moderatorMessagesTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const systemMessageTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Custom hooks
  const { isClapping, introClappingRef, closeClappingRef, playClapping } = useClapping({ enableTTS })

  const {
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
  } = useTTS({
    enableTTS,
    isPaused,
    messages,
    setMessages,
    emotionLevel,
    moderatorVoice,
    leftDebater,
    rightDebater,
    leftVoice,
    rightVoice,
  })

  // Scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Auto-hide moderator messages after a delay
  useEffect(() => {
    if (moderatorMessagesTimeoutRef.current) {
      clearTimeout(moderatorMessagesTimeoutRef.current)
    }

    if (messages.length > 0 && messages[messages.length - 1].sender === "moderator" && showModeratorMessages) {
      moderatorMessagesTimeoutRef.current = setTimeout(() => {
        setShowModeratorMessages(false)
      }, 5000) // Hide after 5 seconds
    }

    return () => {
      if (moderatorMessagesTimeoutRef.current) {
        clearTimeout(moderatorMessagesTimeoutRef.current)
      }
    }
  }, [messages, showModeratorMessages])

  // Auto-hide system messages after a delay
  useEffect(() => {
    if (systemMessageTimeoutRef.current) {
      clearTimeout(systemMessageTimeoutRef.current)
    }

    if (systemMessage) {
      systemMessageTimeoutRef.current = setTimeout(() => {
        setSystemMessage(null)
      }, 5000) // Hide after 5 seconds
    }

    return () => {
      if (systemMessageTimeoutRef.current) {
        clearTimeout(systemMessageTimeoutRef.current)
      }
    }
  }, [systemMessage])

  // Update transcript when messages change
  useEffect(() => {
    if (messages.length > 0) {
      const transcript = messages
        .map((msg) => {
          if (msg.sender === "moderator") {
            return `Moderator: ${msg.content}\n`
          } else if (debaters[msg.sender]) {
            return `${debaters[msg.sender].name}: ${msg.content}\n`
          } else {
            return `Unknown Speaker: ${msg.content}\n`
          }
        })
        .join("\n")

      setDebateTranscript(transcript)
    }
  }, [messages])

  // Helper function to add moderator messages
  const addModeratorMessage = async (content: string) => {
    const messageId = Date.now().toString()
    const moderatorMessage: Message = {
      id: messageId,
      content,
      sender: "moderator",
      timestamp: new Date(),
      displayedContent: enableTTS ? "" : content,
    }

    setMessages((prev) => [...prev, moderatorMessage])
    setShowModeratorMessages(true)

    // Speak the moderator text if TTS is enabled
    if (enableTTS) {
      try {
        await speakModeratorText(messageId, content)
      } catch (error) {
        console.error("Moderator TTS error:", error)
        // If TTS fails, display the full text immediately
        setMessages((prev) => prev.map((msg) => (msg.id === messageId ? { ...msg, displayedContent: content } : msg)))
      }
    }

    return messageId
  }

  // Helper function to add system messages
  const addSystemMessage = (content: string) => {
    setSystemMessage(content)
  }

  const getDebaterName = (debaterId: string): string => {
    if (!debaterId) {
      console.warn(`Missing debater ID`)
      return "the other debater"
    }

    if (!debaters[debaterId]) {
      console.warn(`Invalid debater ID: ${debaterId}`)
      return "the other debater"
    }

    return debaters[debaterId].name
  }

  const startDebate = async () => {
    if (!topic || !leftDebater || !rightDebater) return

    // Create user interaction context for audio
    if (audioRef.current) {
      try {
        // Try to play and immediately pause a silent audio to establish user interaction
        await initializeAudioContext()
      } catch (e) {
        console.log("Audio context setup failed, continuing without audio:", e)
      }
    }

    setDebateStarted(true)
    setIsDebating(true)
    setMessages([])
    setAudioQueue([])
    setCurrentPhase("introductions")
    setOpeningStatementsComplete(false)
    setWaitingForModerator(false)
    setShowModeratorMessages(true)
    setShowTranscript(false)
    setIntroductionsComplete(false)

    // Start with introductions
    startIntroductions()
  }

  const startIntroductions = async () => {
    setCurrentPhase("introductions")

    // Skip the welcome message and go straight to introducing the first debater
    const firstDebater = firstSpeaker === "left" ? leftDebater : rightDebater
    const firstIntroId = Date.now().toString() + 1

    let firstIntroContent = ""
    if (customIntros && firstSpeaker === "left" && leftIntro) {
      firstIntroContent = leftIntro
    } else if (customIntros && firstSpeaker === "right" && rightIntro) {
      firstIntroContent = rightIntro
    } else {
      // Generate introduction
      try {
        firstIntroContent = await generateIntroduction(firstDebater)
      } catch (error) {
        console.error("Error generating introduction:", error)
        firstIntroContent = `On my left, ${debaters[firstDebater].name}, a renowned philosopher.`
      }
    }

    const firstIntroMessage: Message = {
      id: firstIntroId,
      content: firstIntroContent,
      sender: "moderator",
      timestamp: new Date(),
      isIntroduction: true,
      displayedContent: enableTTS ? "" : firstIntroContent,
    }

    // Start with the first introduction directly
    setMessages([firstIntroMessage])

    if (enableTTS) {
      try {
        console.log("Speaking first introduction")
        await speakModeratorText(firstIntroId, firstIntroContent)
        await playClapping("intro")
        await new Promise((resolve) => setTimeout(resolve, 250))
      } catch (error) {
        console.error("Error with first introduction TTS:", error)
      }
    }

    // Now introduce the second debater
    const secondDebater = firstSpeaker === "left" ? rightDebater : leftDebater
    const secondIntroId = Date.now().toString() + 2

    let secondIntroContent = ""
    if (customIntros && firstSpeaker === "right" && leftIntro) {
      secondIntroContent = leftIntro
    } else if (customIntros && firstSpeaker === "left" && rightIntro) {
      secondIntroContent = rightIntro
    } else {
      // Generate introduction
      try {
        secondIntroContent = await generateIntroduction(secondDebater)
      } catch (error) {
        console.error("Error generating introduction:", error)
        secondIntroContent = `On my right, ${debaters[secondDebater].name}, a distinguished thinker.`
      }
    }

    const secondIntroMessage: Message = {
      id: secondIntroId,
      content: secondIntroContent,
      sender: "moderator",
      timestamp: new Date(),
      isIntroduction: true,
      displayedContent: enableTTS ? "" : secondIntroContent,
    }

    setMessages((prev) => [...prev, secondIntroMessage])

    if (enableTTS) {
      try {
        await speakModeratorText(secondIntroId, secondIntroContent)
        await playClapping("intro")
        await new Promise((resolve) => setTimeout(resolve, 250))
      } catch (error) {
        console.error("Error with second introduction TTS:", error)
      }
    }

    // After both introductions, set flag to true
    setIntroductionsComplete(true)

    // Now announce the topic separately after both introductions
    const topicAnnouncementId = Date.now().toString() + 3
    const topicAnnouncementContent = `The topic for today's debate is "${topic}". ${debaters[firstSpeaker === "left" ? leftDebater : rightDebater].name} will begin with the opening statement.`

    const topicAnnouncementMessage: Message = {
      id: topicAnnouncementId,
      content: topicAnnouncementContent,
      sender: "moderator",
      timestamp: new Date(),
      displayedContent: enableTTS ? "" : topicAnnouncementContent,
    }

    setMessages((prev) => [...prev, topicAnnouncementMessage])

    if (enableTTS) {
      try {
        await speakModeratorText(topicAnnouncementId, topicAnnouncementContent)
      } catch (error) {
        console.error("Error with topic announcement TTS:", error)
      }
    }

    // Explicitly transition to opening statements with minimal delay
    console.log("Transitioning to opening statements phase")
    setTimeout(() => {
      startOpeningStatements()
    }, 200)
  }

  // Start opening statements phase
  const startOpeningStatements = () => {
    setCurrentPhase("openings")

    // Add moderator instruction for opening statements
    const moderatorInstruction: Message = {
      id: Date.now().toString(),
      content: `We'll begin with opening statements from each debater.`,
      sender: "moderator",
      timestamp: new Date(),
      displayedContent: `We'll begin with opening statements from each debater.`,
    }

    setMessages((prev) => [...prev, moderatorInstruction])

    // Generate opening statement for first speaker
    const firstDebater = firstSpeaker === "left" ? leftDebater : rightDebater
    generateOpeningStatementForDebater(firstDebater)
  }

  const generateOpeningStatementForDebater = async (debater: string) => {
    setIsLoading(true)

    try {
      const response = await generateOpeningStatement({
        debater,
        opponent: debater === leftDebater ? rightDebater : leftDebater,
        topic,
        rules,
        emotionLevel,
        timeLimit: openingStatementTime,
      })

      if (response) {
        const messageId = Date.now().toString()
        const newMessage: Message = {
          id: messageId,
          content: response,
          sender: debater,
          timestamp: new Date(),
          isOpening: true,
          displayedContent: enableTTS ? "" : response, // Only show text immediately if TTS is disabled
        }

        setMessages((prev) => [...prev, newMessage])

        // Speak the text if TTS is enabled
        await speakText(response, debater, messageId, openingStatementTime)

        // If this was the first speaker, add transitional message and then generate opening for second speaker
        if (debater === (firstSpeaker === "left" ? leftDebater : rightDebater)) {
          // Add transitional moderator message
          const transitionId = Date.now().toString()
          const secondDebater = firstSpeaker === "left" ? rightDebater : leftDebater
          const transitionContent = `Thank you, ${getDebaterName(debater)}. Now, let's hear the opening statement from ${getDebaterName(secondDebater)}.`

          const transitionMessage: Message = {
            id: transitionId,
            content: transitionContent,
            sender: "moderator",
            timestamp: new Date(),
            displayedContent: enableTTS ? "" : transitionContent,
          }

          setMessages((prev) => [...prev, transitionMessage])

          // Speak the transition if TTS is enabled
          if (enableTTS) {
            await speakModeratorText(transitionId, transitionContent)
          }

          // Wait a moment before generating the next opening statement
          setTimeout(() => {
            generateOpeningStatementForDebater(firstSpeaker === "left" ? rightDebater : leftDebater)
          }, 250)
        } else {
          // Second opening finished — continue the original flow into structured rounds
          setTimeout(() => {
            completeOpeningStatements()
          }, 250)
        }
      }
    } catch (error) {
      console.error("Error generating opening statement:", error)
      addSystemMessage("Error generating opening statement. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  // Complete opening statements and transition to debate phase
  const completeOpeningStatements = async () => {
    setOpeningStatementsComplete(true)
    setCurrentPhase("debate")
    setCurrentRound(0)
    setCurrentSpeakerInRound("first")

    // Add moderator instruction for debate phase
    const moderatorInstructionId = Date.now().toString()
    const moderatorInstruction = `Thank you for your opening statements. We'll now begin the structured debate rounds.`

    await addModeratorMessage(moderatorInstruction)

    // Start the first round with the second speaker from opening statements
    const firstRoundSpeaker = firstSpeaker === "left" ? rightDebater : leftDebater

    setTimeout(() => {
      const roundType = debateRounds[0]?.type
      let moderatorPrompt = `Round 1: ${roundType === "rebuttal" ? "Rebuttal" : "Q&A"}. `

      if (roundType === "rebuttal") {
        moderatorPrompt += `${getDebaterName(firstRoundSpeaker)}, please present your argument.`
      } else {
        moderatorPrompt += `${getDebaterName(firstRoundSpeaker)}, please ask a question to ${getDebaterName(firstRoundSpeaker === leftDebater ? rightDebater : leftDebater)}.`
      }

      addModeratorMessage(moderatorPrompt)

      if (roundType === "rebuttal") {
        generateResponseForDebater(firstRoundSpeaker, moderatorPrompt)
      } else {
        generateQuestionForDebater(firstRoundSpeaker, firstRoundSpeaker === leftDebater ? rightDebater : leftDebater)
      }
    }, 250)
  }

  const generateResponseForDebater = async (debater: string, moderatorPrompt: string) => {
    if (!isDebating || isPaused) return

    // Validate that debater is a valid ID
    if (!debaters[debater]) {
      console.error("Invalid debater ID:", debater)
      addSystemMessage("Error: Invalid debater configuration. Please reset the debate.")
      return
    }

    setIsLoading(true)
    setWaitingForModerator(false)

    try {
      // Get the current round configuration
      const roundConfig = debateRounds[currentRound] || debateRounds[0]
      const timeLimit = currentPhase === "open" ? openDiscussionTimeLimit : roundConfig.timeLimit

      // Determine the next speaker (with validation)
      const nextSpeaker = debater === leftDebater ? rightDebater : leftDebater

      // Validate next speaker exists
      if (!debaters[nextSpeaker]) {
        console.error("Invalid next debater ID:", nextSpeaker)
        addSystemMessage("Error: Invalid debater configuration. Please reset the debate.")
        return
      }

      const response = await generateDebateResponse({
        messages,
        currentSpeaker: debater,
        nextSpeaker,
        topic,
        rules,
        moderatorPrompt:
          currentPhase === "qa"
            ? `Respond directly to ${getDebaterName(debater === leftDebater ? rightDebater : leftDebater)}'s question. Address them directly, not the moderator.`
            : currentPhase === "open"
              ? `Respond to the moderator's question. Address the moderator directly, not the other debater.`
              : moderatorPrompt,
        emotionLevel,
        timeLimit,
        roundType: roundConfig.type,
        round: currentRound + 1,
        totalRounds: debateRounds.length,
      })

      if (response) {
        const messageId = Date.now().toString()
        const newMessage: Message = {
          id: messageId,
          content: response,
          sender: debater,
          timestamp: new Date(),
          displayedContent: enableTTS ? "" : response, // Only show text immediately if TTS is disabled
          originalQuestion: moderatorPrompt, // Store the original question
        }

        setMessages((prev) => [...prev, newMessage])

        // Speak the text if TTS is enabled
        await speakText(response, debater, messageId, timeLimit)

        // After response, wait for moderator input again if in open round
        if (currentPhase === "open") {
          setWaitingForModerator(true)
        }
      }
    } catch (error) {
      console.error("Error generating message:", error)
      addSystemMessage("Error generating response. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const generateQuestionForDebater = async (asker: string, target: string) => {
    if (!isDebating || isPaused) return

    // Validate that both asker and target are valid debater IDs
    if (!debaters[asker] || !debaters[target]) {
      console.error("Invalid debater IDs:", { asker, target })
      addSystemMessage("Error: Invalid debater configuration. Please reset the debate.")
      return
    }

    setIsLoading(true)
    setWaitingForModerator(false)

    try {
      // Generate a question from one debater to another
      const response = await generateDebateResponse({
        messages,
        currentSpeaker: asker,
        nextSpeaker: target,
        topic,
        rules,
        moderatorPrompt: `Ask a question to ${debaters[target].name}`,
        emotionLevel,
        timeLimit: debateRounds[currentRound]?.timeLimit || 45,
        roundType: "qa",
        round: currentRound + 1,
        totalRounds: debateRounds.length,
        isQuestion: true,
      })

      if (response) {
        const messageId = Date.now().toString()
        const newMessage: Message = {
          id: messageId,
          content: response,
          sender: asker,
          timestamp: new Date(),
          displayedContent: enableTTS ? "" : response,
        }

        setMessages((prev) => [...prev, newMessage])

        // Speak the text if TTS is enabled
        await speakText(response, asker, messageId, debateRounds[currentRound]?.timeLimit)

        // After the question is asked, generate an answer from the target
        setTimeout(() => {
          generateResponseForDebater(target, response)
        }, 250)
      }
    } catch (error) {
      console.error("Error generating question:", error)
      addSystemMessage("Error generating question. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  // Helper function to advance to next round or phase
  const advanceToNextRoundOrPhase = () => {
    if (currentRound < debateRounds.length - 1) {
      // Move to next round
      setCurrentRound((prev) => prev + 1)
      setCurrentSpeakerInRound("first")

      // For the first round after opening statements (rebuttal round),
      // the speaker who went second in opening statements should go first in rebuttals
      const nextSpeaker =
        currentRound === 0
          ? firstSpeaker === "left"
            ? rightDebater
            : leftDebater // First rebuttal speaker
          : messages.filter((m) => m.sender !== "moderator").pop()?.sender === leftDebater
            ? rightDebater
            : leftDebater // Alternate for subsequent rounds

      // Add moderator message for next round
      setTimeout(() => {
        const roundType = debateRounds[currentRound + 1]?.type
        const roundNumber = currentRound + 2 // +1 for zero-index, +1 for next round

        let moderatorPrompt = `We're now moving to round ${roundNumber}: ${
          roundType === "rebuttal" ? "Rebuttal" : "Q&A"
        }. `

        if (roundType === "rebuttal") {
          moderatorPrompt += `${getDebaterName(nextSpeaker)}, please respond to ${getDebaterName(
            nextSpeaker === leftDebater ? rightDebater : leftDebater,
          )}'s opening statement.`
        } else {
          moderatorPrompt += `${getDebaterName(nextSpeaker)}, please ask a question to ${getDebaterName(
            nextSpeaker === leftDebater ? rightDebater : leftDebater,
          )}.`
        }

        addModeratorMessage(moderatorPrompt)

        // Ensure we wait for the moderator message to be processed
        setTimeout(() => {
          if (roundType === "rebuttal") {
            generateResponseForDebater(nextSpeaker, moderatorPrompt)
          } else {
            generateQuestionForDebater(nextSpeaker, nextSpeaker === leftDebater ? rightDebater : leftDebater)
          }
        }, 300)
      }, 250)
    } else if (currentPhase !== "open") {
      // All structured rounds complete, move to open round
      startOpenRound()
    }
  }

  // Start the open round
  const startOpenRound = () => {
    setCurrentPhase("open")

    // Add moderator instruction for open round
    const moderatorInstruction = `Open discussion. I will question either speaker. ${formatTime(openDiscussionTimeLimit)} each. When you are ready, end the debate.`

    addModeratorMessage(moderatorInstruction)
    setWaitingForModerator(true)
  }

  // End the debate and move to closing statements
  const endDebate = () => {
    // Add a transitional message before starting closing statements
    const transitionId = Date.now().toString()
    const transitionMessage = `We've had a fascinating discussion. It's now time to conclude our debate with closing statements from both speakers.`

    addModeratorMessage(transitionMessage).then(() => {
      startClosingStatements()
    })
  }

  const startClosingStatements = () => {
    setCurrentPhase("closing")

    // Add moderator instruction for closing statements
    const moderatorInstruction = `We've reached the end of our debate. Let's hear closing statements from our debaters.`

    addModeratorMessage(moderatorInstruction)

    // The second speaker from opening statements gets to give the first closing statement
    const firstClosingSpeaker = firstSpeaker === "left" ? rightDebater : leftDebater

    // Generate closing statement for first speaker
    setTimeout(() => {
      generateClosingStatement(firstClosingSpeaker)
    }, 250)
  }

  const generateClosingStatement = async (debater: string) => {
    setIsLoading(true)
    setWaitingForModerator(false)

    try {
      // Use the same function but indicate it's a closing statement
      const response = await generateOpeningStatement({
        debater,
        opponent: debater === leftDebater ? rightDebater : leftDebater,
        topic,
        rules,
        emotionLevel,
        timeLimit: closingStatementTime,
        isClosing: true,
      })

      if (response) {
        const messageId = Date.now().toString()
        const newMessage: Message = {
          id: messageId,
          content: response,
          sender: debater,
          timestamp: new Date(),
          displayedContent: enableTTS ? "" : response,
        }

        setMessages((prev) => [...prev, newMessage])

        // Speak the text if TTS is enabled
        await speakText(response, debater, messageId, closingStatementTime)

        // If this was the first speaker, generate closing for second speaker next
        if (debater === (firstSpeaker === "left" ? rightDebater : leftDebater)) {
          // Add a transitional moderator message
          const transitionId = Date.now().toString()
          const transitionMessage = `Thank you, ${getDebaterName(debater)}. Now, let's hear the closing statement from ${getDebaterName(firstSpeaker === "left" ? leftDebater : rightDebater)}.`

          await addModeratorMessage(transitionMessage)

          setTimeout(() => {
            generateClosingStatement(firstSpeaker === "left" ? leftDebater : rightDebater)
          }, 400)
        } else {
          // This was the second speaker, play final clapping and conclude
          await playClapping("close")

          // Add final message
          const finalMessageId = Date.now().toString()
          const finalMessage = `This concludes our debate between ${debaters[leftDebater].name} and ${debaters[rightDebater].name} on "${topic}". Thank you for listening.`

          await addModeratorMessage(finalMessage)

          // Play final round of applause
          await playClapping("close")

          // Show completion screen
          setCurrentPhase("complete")
          setShowTranscript(true)
        }
      }
    } catch (error) {
      console.error("Error generating closing statement:", error)
      addSystemMessage("Error generating closing statement. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleUserInput = async () => {
    if (!userInput.trim() || !isDebating) return

    const messageId = Date.now().toString()
    const moderatorMessage: Message = {
      id: messageId,
      content: userInput,
      sender: "moderator",
      timestamp: new Date(),
      displayedContent: enableTTS ? "" : userInput,
    }

    setMessages((prev) => [...prev, moderatorMessage])
    setUserInput("")
    setShowModeratorMessages(true)

    // Speak the moderator text if TTS is enabled
    if (enableTTS) {
      try {
        // Display the moderator message prominently during open dialog
        if (currentPhase === "open") {
          setSystemMessage(`Moderator: ${userInput}`)
        }

        await speakModeratorText(messageId, userInput)
      } catch (error) {
        console.error("Moderator TTS error:", error)
        // If TTS fails, display the full text immediately
        setMessages((prev) => prev.map((msg) => (msg.id === messageId ? { ...msg, displayedContent: userInput } : msg)))
      }
    } else if (currentPhase === "open") {
      // Even without TTS, display the message prominently
      setSystemMessage(`Moderator: ${userInput}`)
    }

    // Parse the moderator input to determine who should speak next
    const lowerInput = userInput.toLowerCase()
    const leftDebaterName = debaters[leftDebater]?.name.toLowerCase() || ""
    const rightDebaterName = debaters[rightDebater]?.name.toLowerCase() || ""

    // Check if the moderator is addressing a specific debater
    if (lowerInput.includes(leftDebaterName) || (lowerInput.includes("left") && !lowerInput.includes("right"))) {
      await generateResponseForDebater(leftDebater, userInput)
    } else if (
      lowerInput.includes(rightDebaterName) ||
      (lowerInput.includes("right") && !lowerInput.includes("left"))
    ) {
      await generateResponseForDebater(rightDebater, userInput)
    } else {
      // If no specific debater is addressed, alternate from the last speaker
      const lastMessage = messages.filter((m) => m.sender !== "moderator").pop()
      const nextSpeaker =
        lastMessage && debaters[lastMessage.sender]
          ? lastMessage.sender === leftDebater
            ? rightDebater
            : leftDebater
          : leftDebater
      await generateResponseForDebater(nextSpeaker, userInput)
    }
  }

  const askDebater = async (debater: string) => {
    if (!isDebating || !waitingForModerator) return

    // Create a question based on the user input or use a default
    const question = userInput.trim() ? userInput : `${getDebaterName(debater)}, please respond to the last point.`

    // Add the moderator message
    await addModeratorMessage(question)
    setUserInput("")

    // Generate the response - in open discussion, debaters should address the moderator
    await generateResponseForDebater(debater, question)
  }

  const togglePause = () => {
    const newPausedState = !isPaused
    setIsPaused(newPausedState)

    if (newPausedState) {
      // Pause audio when debate is paused
      if (audioRef.current) {
        audioRef.current.pause()
      }
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.pause()
      }

      // Pause text display
      // if (textDisplayInterval) {
      //   clearInterval(textDisplayInterval)
      // }
    } else {
      // Resume audio when debate is resumed
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.resume()
      }
      if (audioRef.current && isPlayingAudio) {
        // This user interaction can help establish audio context
        audioRef.current.play().catch((err) => {
          console.error("Error resuming audio:", err)
          setAudioWarningShown(true)
        })
      }

      // Resume text display if needed
      if (currentlyPlayingMessageId && audioQueue.length > 0) {
        const currentItem = audioQueue[0]
        startProgressiveTextDisplay(currentItem.messageId, currentItem.text)
      }
    }
  }

  const resetDebate = () => {
    // First pause everything
    setIsPaused(true)

    // Clear audio
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ""
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }

    // Clear text display interval
    // if (textDisplayInterval) {
    //   clearInterval(textDisplayInterval)
    //   setTextDisplayInterval(null)
    // }

    // Reset all state
    setIsDebating(false)
    setMessages([])
    setDebateStarted(false)
    setAudioQueue([])
    setIsPlayingAudio(false)
    setCurrentPhase("setup")
    setOpeningStatementsComplete(false)
    setWaitingForModerator(false)
    setCurrentlyPlayingMessageId(null)
    setCurrentRound(0)
    setShowModeratorMessages(true)
    setShowTranscript(false)
    setCurrentSpeakerInRound("first")
    setIntroductionsComplete(false)
    setSystemMessage(null)

    // Finally, unpause
    setIsPaused(false)
  }

  const askRandomQuestion = async () => {
    if (!isDebating || !waitingForModerator) return

    const randomQuestions = [
      `${debaters[leftDebater].name}, could you elaborate on your last point?`,
      `${debaters[rightDebater].name}, how does your philosophy address modern problems?`,
      `${debaters[leftDebater].name}, what's the strongest counterargument to your position?`,
      `${debaters[rightDebater].name}, how would you respond to ${debaters[leftDebater].name}'s last argument?`,
      `${debaters[leftDebater].name}, can you provide a concrete example of your theory in practice?`,
      `${debaters[rightDebater].name}, do you see any common ground with ${debaters[leftDebater].name}'s position?`,
    ]

    const randomQuestion = randomQuestions[Math.floor(Math.random() * randomQuestions.length)]
    setUserInput(randomQuestion)

    // Immediately ask the question
    const targetDebater = randomQuestion.toLowerCase().includes(debaters[leftDebater].name.toLowerCase())
      ? leftDebater
      : rightDebater

    await askDebater(targetDebater)
  }

  const getDebaterAvatar = (debaterId: string) => {
    return `/avatars/${debaterId}.png`
  }

  const downloadTranscript = () => {
    const blob = new Blob([debateTranscript || ""], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "debate-transcript.txt"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col h-screen">
      {/* System message banner at the top */}
      {systemMessage && (
        <div className="fixed top-0 left-0 right-0 bg-amber-500 text-black p-2 text-center z-50 animate-fadeIn">
          {systemMessage}
        </div>
      )}

      {/* Audio elements for clapping sounds */}
      <AudioElements introClappingRef={introClappingRef} closeClappingRef={closeClappingRef} />

      {!debateStarted ? (
        <DebateSetupPanel
          leftDebater={leftDebater}
          setLeftDebater={setLeftDebater}
          rightDebater={rightDebater}
          setRightDebater={setRightDebater}
          topic={topic}
          setTopic={setTopic}
          rules={rules}
          setRules={setRules}
          enableTTS={enableTTS}
          setEnableTTS={setEnableTTS}
          leftVoice={leftVoice}
          setLeftVoice={setLeftVoice}
          rightVoice={rightVoice}
          setRightVoice={setRightVoice}
          moderatorVoice={moderatorVoice}
          setModeratorVoice={setModeratorVoice}
          emotionLevel={emotionLevel}
          setEmotionLevel={setEmotionLevel}
          firstSpeaker={firstSpeaker}
          setFirstSpeaker={setFirstSpeaker}
          openingStatementTime={openingStatementTime}
          setOpeningStatementTime={setOpeningStatementTime}
          closingStatementTime={closingStatementTime}
          setClosingStatementTime={setClosingStatementTime}
          debateRounds={debateRounds}
          setDebateRounds={setDebateRounds}
          customIntros={customIntros}
          setCustomIntros={setCustomIntros}
          leftIntro={leftIntro}
          setLeftIntro={setLeftIntro}
          rightIntro={rightIntro}
          setRightIntro={setRightIntro}
          customModeratorIntro={customModeratorIntro}
          setCustomModeratorIntro={setCustomModeratorIntro}
          moderatorIntroText={moderatorIntroText}
          setModeratorIntroText={setModeratorIntroText}
          startDebate={startDebate}
          isPreviewPlaying={isPreviewPlaying}
          previewVoice={previewVoice}
          initializeAudioContext={initializeAudioContext}
          audioWarningShown={audioWarningShown}
          openDiscussionTimeLimit={openDiscussionTimeLimit}
          setOpenDiscussionTimeLimit={setOpenDiscussionTimeLimit}
        />
      ) : currentPhase === "complete" ? (
        <DebateTranscript
          debateTranscript={debateTranscript}
          resetDebate={resetDebate}
          downloadTranscript={downloadTranscript}
          leftDebater={leftDebater}
          rightDebater={rightDebater}
          debaters={debaters}
          topic={topic}
        />
      ) : (
        <>
          {/* System messages banner at the top of the stage */}
          <div className="fixed top-0 left-0 right-0 z-40 pointer-events-none">
            {/* We're removing the moderator messages display here as requested */}
          </div>

          <DebateControls
            topic={topic}
            currentPhase={currentPhase}
            currentRound={currentRound}
            debateRounds={debateRounds}
            isPaused={isPaused}
            togglePause={togglePause}
            resetDebate={resetDebate}
            waitingForModerator={waitingForModerator}
            askRandomQuestion={askRandomQuestion}
            enableTTS={enableTTS}
            isPlayingAudio={isPlayingAudio}
            audioRef={audioRef}
            setAudioWarningShown={setAudioWarningShown}
            playClapping={playClapping}
            isClapping={isClapping}
            leftDebater={leftDebater}
            rightDebater={rightDebater}
            debaters={debaters}
          />

          <div className="flex-grow relative overflow-hidden">
            {/* Debate stage background */}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-800 to-slate-900 rounded-lg overflow-hidden">
              {/* Stage platform */}
              <div className="absolute bottom-0 left-0 right-0 h-1/4 bg-gradient-to-t from-slate-700 to-transparent" />
              {/* Pause overlay */}
              {isPaused && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-30">
                  <div className="bg-slate-800 p-4 rounded-lg shadow-lg">
                    <h2 className="text-2xl font-bold text-white mb-2">Debate Paused</h2>
                    <Button onClick={togglePause} className="w-full">
                      Resume
                    </Button>
                  </div>
                </div>
              )}

              {/* Left podium with interrupt button */}
              <DebatePodium
                debater={leftDebater}
                debaters={debaters}
                isSpeaking={
                  isPlayingAudio &&
                  currentlyPlayingMessageId &&
                  messages.find((m) => m.id === currentlyPlayingMessageId)?.sender === leftDebater
                }
                isLoading={
                  isLoading &&
                  currentPhase === "openings" &&
                  !messages.some((m) => m.sender === leftDebater && m.isOpening)
                }
                isWaiting={
                  isLoading &&
                  currentPhase === "debate" &&
                  messages.length > 0 &&
                  messages[messages.length - 1].sender === "moderator"
                }
                interruptDebater={() => {}}
                currentPhase={currentPhase}
                messages={messages}
                currentlyPlayingMessageId={currentlyPlayingMessageId}
                interrupt={() => {}}
                position="left"
              />

              {/* Right podium with interrupt button */}
              <DebatePodium
                debater={rightDebater}
                debaters={debaters}
                isSpeaking={
                  isPlayingAudio &&
                  currentlyPlayingMessageId &&
                  messages.find((m) => m.id === currentlyPlayingMessageId)?.sender === rightDebater
                }
                isLoading={
                  isLoading &&
                  currentPhase === "openings" &&
                  messages.some((m) => m.sender === leftDebater && m.isOpening) &&
                  !messages.some((m) => m.sender === rightDebater && m.isOpening)
                }
                isWaiting={
                  isLoading &&
                  currentPhase === "debate" &&
                  messages.length > 0 &&
                  messages[messages.length - 1].sender === "moderator"
                }
                interruptDebater={() => {}}
                currentPhase={currentPhase}
                messages={messages}
                currentlyPlayingMessageId={currentlyPlayingMessageId}
                interrupt={() => {}}
                position="right"
              />

              {/* Add prominent End Debate button in the center of the stage during open discussion */}
              {currentPhase === "open" && waitingForModerator && (
                <div className="absolute bottom-1/4 left-1/2 transform -translate-x-1/2 z-20">
                  <Button
                    variant="destructive"
                    size="lg"
                    onClick={endDebate}
                    className="px-8 py-6 text-lg font-bold shadow-lg bg-red-600 hover:bg-red-700"
                  >
                    End Debate
                  </Button>
                </div>
              )}
            </div>

            {/* Current speech bubble - positioned to never overlap avatars */}
            <SpeechBubble
              messages={messages}
              currentlyPlayingMessageId={currentlyPlayingMessageId}
              leftDebater={leftDebater}
              rightDebater={rightDebater}
            />
          </div>

          {/* Moderator controls */}
          <div className="mt-4 bg-slate-800 p-4 rounded-lg border border-slate-700">
            {waitingForModerator && (currentPhase === "debate" || currentPhase === "open") && (
              <div className="mb-2 flex justify-center space-x-4">
                <Button variant="outline" size="sm" onClick={() => askDebater(leftDebater)}>
                  Ask {debaters[leftDebater].name}
                </Button>
                <Button variant="outline" size="sm" onClick={() => askDebater(rightDebater)}>
                  Ask {debaters[rightDebater].name}
                </Button>
              </div>
            )}
            <div className="flex items-center">
              <input
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder={
                  currentPhase === "introductions"
                    ? "Introductions in progress..."
                    : currentPhase === "openings"
                      ? "Opening statements in progress..."
                      : currentPhase === "closing"
                        ? "Closing statements in progress..."
                        : "Ask a question or direct a debater to respond..."
                }
                className="flex-grow bg-slate-700 border-slate-600 text-white"
                onKeyDown={(e) => e.key === "Enter" && handleUserInput()}
                disabled={
                  !isDebating ||
                  isPaused ||
                  currentPhase === "introductions" ||
                  currentPhase === "openings" ||
                  currentPhase === "closing" ||
                  !waitingForModerator
                }
              />
              <Button
                onClick={handleUserInput}
                disabled={
                  !isDebating ||
                  isPaused ||
                  currentPhase === "introductions" ||
                  currentPhase === "openings" ||
                  currentPhase === "closing" ||
                  !waitingForModerator
                }
                className="ml-2"
              >
                Send
              </Button>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              {currentPhase === "introductions"
                ? "Introductions in progress. You'll be able to moderate once they're complete."
                : currentPhase === "openings"
                  ? "Opening statements in progress. You'll be able to moderate once they're complete."
                  : currentPhase === "closing"
                    ? "Closing statements in progress. The debate is concluding."
                    : waitingForModerator
                      ? "As the moderator, direct questions to either debater by mentioning their name or using the buttons above."
                      : "Please wait for the current speaker to finish..."}
            </div>
          </div>
        </>
      )}

      {/* Hidden audio element for TTS */}
      <audio ref={audioRef} className="hidden" />
      <div ref={messagesEndRef} />
    </div>
  )
}
