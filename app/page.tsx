import DebateStage from "@/components/DebateStage"
import AccountBar from "@/components/AccountBar"

export default function Home() {
  return (
    <main className="min-h-screen p-4">
      <AccountBar />
      <DebateStage />
    </main>
  )
}
