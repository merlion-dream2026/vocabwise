'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useGameSync } from '@/lib/GameSyncContext'
import dynamic from 'next/dynamic'
import GameSoundToggle from '@/components/GameSoundToggle'

const FlashcardViewer    = dynamic(() => import('@/components/FlashcardViewer'),    { ssr: false })
const ListenGame         = dynamic(() => import('@/components/ListenGame'),          { ssr: false })
const MatchGame          = dynamic(() => import('@/components/MatchGame'),           { ssr: false })
const MemoryGame         = dynamic(() => import('@/components/MemoryGame'),          { ssr: false })
const BubbleGame         = dynamic(() => import('@/components/BubbleGame'),          { ssr: false })
const SpellGame          = dynamic(() => import('@/components/SpellGame'),           { ssr: false })
const QuizGame           = dynamic(() => import('@/components/QuizGame'),            { ssr: false })
const GapFillGame        = dynamic(() => import('@/components/GapFillGame'),         { ssr: false })
const TypingGame         = dynamic(() => import('@/components/TypingGame'),          { ssr: false })
const TrueFalseGame      = dynamic(() => import('@/components/TrueFalseGame'),       { ssr: false })
const FillLetterGame     = dynamic(() => import('@/components/FillLetterGame'),      { ssr: false })
const DefinitionMatchGame = dynamic(() => import('@/components/DefinitionMatchGame'), { ssr: false })
const SentenceOrderGame  = dynamic(() => import('@/components/SentenceOrderGame'),   { ssr: false })
const SpeakGame          = dynamic(() => import('@/components/SpeakGame'),           { ssr: false })
const SpeedRoundGame     = dynamic(() => import('@/components/SpeedRoundGame'),      { ssr: false })
const RocketGame         = dynamic(() => import('@/components/RocketGame'),          { ssr: false })
const WhackGame          = dynamic(() => import('@/components/WhackGame'),           { ssr: false })
const FishingGame        = dynamic(() => import('@/components/FishingGame'),         { ssr: false })
const PlaneGame          = dynamic(() => import('@/components/PlaneGame'),           { ssr: false })
const FrogGame           = dynamic(() => import('@/components/FrogGame'),            { ssr: false })
const RaceGame           = dynamic(() => import('@/components/RaceGame'),            { ssr: false })
const TrainGame          = dynamic(() => import('@/components/TrainGame'),           { ssr: false })
const TreasureGame       = dynamic(() => import('@/components/TreasureGame'),        { ssr: false })
const BasketGame         = dynamic(() => import('@/components/BasketGame'),          { ssr: false })
const JumpGame           = dynamic(() => import('@/components/JumpGame'),            { ssr: false })
const PenaltyGame        = dynamic(() => import('@/components/PenaltyGame'),         { ssr: false })
const ClawGame           = dynamic(() => import('@/components/ClawGame'),            { ssr: false })
const SentenceGame       = dynamic(() => import('@/components/SentenceGame'),        { ssr: false })

type Child = { id: string; name: string; emoji: string; level: string }

export default function GamePage() {
  const router = useRouter()
  const { initGameSync } = useGameSync()
  const { childId, level, topicId, game } = useParams<{ childId: string; level: string; topicId: string; game: string }>()
  const [ready, setReady] = useState(false)
  const [child, setChild] = useState<Child | null>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [topic, setTopic] = useState<any>(null)

  const backUrl = `/dashboard/${childId}/${level}/${topicId}`

  useEffect(() => {
    // No connection → back to the topic page, which explains it.
    if (!navigator.onLine) { router.push(backUrl); return }

    Promise.all([
      fetch(`/api/children/${childId}`).then(r => r.ok ? r.json() : null),
      fetch(`/api/sync/${childId}?level=${level}`).then(r => r.json()).catch(() => null),
      fetch(`/api/words/${level}/${topicId}`).then(r => r.ok ? r.json() : null).catch(() => null),
    ]).then(([found, syncData, foundTopic]) => {
      if (!found) { router.push('/kids'); return }
      if (!foundTopic) { router.push(backUrl); return }
      initGameSync(childId, level, syncData, topicId, foundTopic.name)
      setChild(found)
      setTopic(foundTopic)
      setReady(true)
    })
  }, [childId, level, topicId, backUrl, router, initGameSync])

  if (!ready || !child || !topic) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-50">
      <p className="text-gray-400 font-bold">Đang tải...</p>
    </div>
  )

  const isSimpleLevel = ['seeker', 'starter', 'ranger'].includes(level)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const props = { topic: topic as any, level, backUrl }

  function renderGame() {
    switch (game) {
      case 'flashcard':
        return <FlashcardViewer {...props} isStarter={isSimpleLevel} />
      case 'listen':
        return <ListenGame {...props} isStarter={isSimpleLevel} />
      case 'match':
        return <MatchGame {...props} />
      case 'memory':
        return <MemoryGame {...props} />
      case 'bubble':
        return <BubbleGame {...props} />
      case 'spell':
        return <SpellGame {...props} />
      case 'quiz':
        return <QuizGame {...props} />
      case 'gapfill':
        return <GapFillGame {...props} />
      case 'typing':
        return <TypingGame {...props} />
      case 'truefalse':
        return <TrueFalseGame {...props} />
      case 'fillletter':
        return <FillLetterGame {...props} />
      case 'definitionmatch':
        return <DefinitionMatchGame {...props} />
      case 'sentenceorder':
        return <SentenceOrderGame {...props} isStarter={isSimpleLevel} />
      case 'speak':
        return <SpeakGame {...props} isStarter={isSimpleLevel} />
      case 'speedround':
        return <SpeedRoundGame {...props} />
      case 'rocket':
        return <RocketGame {...props} />
      case 'whack':
        return <WhackGame {...props} />
      case 'fishing':
        return <FishingGame {...props} />
      case 'plane':
        return <PlaneGame {...props} />
      case 'frog':
        return <FrogGame {...props} />
      case 'race':
        return <RaceGame {...props} />
      case 'train':
        return <TrainGame {...props} />
      case 'treasure':
        return <TreasureGame {...props} />
      case 'basket':
        return <BasketGame {...props} />
      case 'jump':
        return <JumpGame {...props} />
      case 'penalty':
        return <PenaltyGame {...props} />
      case 'claw':
        return <ClawGame {...props} />
      case 'sentence':
        return <SentenceGame {...props} />
      default:
        router.push(backUrl)
        return null
    }
  }

  return (
    <>
      {renderGame()}
      {/* Arcade games carry their own sound button in the HUD (the corner one would cover answers on a phone). */}
      {!['rocket', 'whack', 'fishing', 'plane', 'frog', 'race', 'train', 'treasure', 'basket', 'jump', 'penalty', 'claw', 'bubble', 'memory'].includes(game) && <GameSoundToggle />}
    </>
  )
}
