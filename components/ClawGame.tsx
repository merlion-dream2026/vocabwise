'use client'

import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useGameSync } from '@/lib/GameSyncContext'
import { playSfx, playCorrectSound, playWrongSound } from '@/lib/gameSound'
import { speak as speakWord } from '@/lib/speak'
import { starsFor } from '@/lib/topicMastery'
import {
  buildClawQuestions, clawScorePct, clawSpeed, clawLayout, clampClaw, plushUnder, plushFont, overBasket, slideStep, shuffle,
  CLAW_CHOICES, MAX_FRAME_S, type ArcadeWord, type ClawGeo, type ClawQuestion,
} from '@/lib/arcadeGames'
import { buzz } from '@/components/ChunkyUI'
import Confetti from '@/components/Confetti'
import GameResultScreen from '@/components/GameResultScreen'
import { ArcadeStage, StageHud, StageModal, StageButton, enterFullscreen } from '@/components/games/ArcadeStage'
import { Cabinet, ClawHead, Plush, PLUSHES, CLAW_STYLES } from '@/components/games/ClawScene'
import { fitText } from '@/components/games/fitText'
import WordIcon from '@/components/WordIcon'

type Topic = { id: string; name: string; emoji: string; color: string; words: ArcadeWord[] }
type Props = { topic: Topic; level: string; backUrl: string }
type Phase = 'ready' | 'play' | 'answer' | 'review' | 'done'
type Tip = 'grab' | 'drop' | 'miss'
type Item = { x: number; y: number; scale: number; hidden: boolean }
type Tween = { t0: number; ms: number; step: (p: number) => void; done: () => void }

const TIPS: Record<Tip, string> = {
  grab: 'Đưa càng tới bạn thú cầm từ đúng rồi bấm GẮP',
  drop: 'Đưa thú bông tới giỏ rồi bấm THẢ',
  miss: 'Trượt rồi! Đưa càng lên trên đầu bạn thú nhé',
}
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
const castPlushes = () => shuffle(PLUSHES.map((_, i) => i)).slice(0, CLAW_CHOICES)
const say = (w: string) => speakWord(w, { rate: 0.85 })

export default function ClawGame({ topic, level, backUrl }: Props) {
  const router = useRouter()
  const { recordAnswer, recordActivity, addScore, recordGameResult, flush } = useGameSync()

  const [questions, setQuestions] = useState<ClawQuestion[]>(() => buildClawQuestions(topic.words))
  const [index, setIndex] = useState(0)
  const [plushes, setPlushes] = useState<number[]>(castPlushes)
  const [phase, setPhase] = useState<Phase>('ready')
  const [tip, setTip] = useState<Tip>('grab')
  const [holding, setHolding] = useState(false)
  const [lifted, setLifted] = useState<number | null>(null)   // the animal drawn on top: held or falling
  const [clawOpen, setClawOpen] = useState(true)
  const [verdict, setVerdict] = useState<{ ok: boolean; got: ArcadeWord } | null>(null)
  const [answered, setAnswered] = useState(0)
  const [pile, setPile] = useState<number[]>([])               // animals won so far
  const [wrong, setWrong] = useState<ArcadeWord[]>([])
  const [geo, setGeo] = useState<ClawGeo | null>(null)
  const [iconPx, setIconPx] = useState({ sign: 40, card: 90 })

  // Everything that moves lives in refs: one rAF loop writes `transform` straight to the claw and the
  // animal it carries — no React state per frame.
  const pitRef = useRef<HTMLDivElement>(null)
  const clawRef = useRef<HTMLDivElement>(null)
  const plushRefs = useRef<(HTMLDivElement | null)[]>([])
  const geoRef = useRef<ClawGeo | null>(null)
  const items = useRef<Item[]>([])
  const claw = useRef({ x: -1, rope: 0, vel: 0, target: null as number | null, dir: 0, busy: false, held: null as number | null, aim: null as number | null })
  const tween = useRef<Tween | null>(null)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const recorded = useRef(false)

  const total = questions.length
  const current = questions[index]
  const correct = pile.length
  const scorePct = clawScorePct(correct, total)
  const stars = starsFor(scorePct)

  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => { timers.current.delete(t); fn() }, ms)
    timers.current.add(t)
  }
  const wait = (ms: number) => new Promise<void>((r) => later(r, ms))
  const animate = (ms: number, step: (p: number) => void) =>
    new Promise<void>((done) => { tween.current = { t0: performance.now(), ms, step, done } })
  useEffect(() => () => { timers.current.forEach(clearTimeout) }, [])

  // ── Drawing ──────────────────────────────────────────────────────────────────────────────────
  function putPlush(i: number) {
    const el = plushRefs.current[i], it = items.current[i], g = geoRef.current
    if (!el || !it || !g) return
    el.style.transform = `translate3d(${it.x - g.plushW / 2}px, ${it.y}px, 0) scale(${it.scale})`
    el.style.opacity = it.hidden ? '0' : '1'
  }
  function drawClaw() {
    const c = claw.current, g = geoRef.current
    if (!g || !clawRef.current) return
    clawRef.current.style.transform = `translate3d(${c.x - g.claw / 2}px, ${c.rope - g.H}px, 0)`
    if (c.held !== null) {
      Object.assign(items.current[c.held], { x: c.x, y: c.rope + g.claw * 0.55 })
      putPlush(c.held)
    }
    const aim = !c.busy && c.held === null ? plushUnder(g, c.x, items.current.length) : null
    if (aim !== c.aim) {
      if (c.aim !== null) plushRefs.current[c.aim]?.removeAttribute('data-aim')
      if (aim !== null) plushRefs.current[aim]?.setAttribute('data-aim', '')
      c.aim = aim
    }
  }
  /** Everything at rest in its place (new question, resize, end of a move). */
  function settle() {
    const c = claw.current, g = geoRef.current
    if (!g) return
    c.x = c.x < 0 ? g.W / 2 : clampClaw(g, c.x)
    if (!c.busy) c.rope = g.rest
    items.current.forEach((it, i) => {
      if (i !== c.held && !it.hidden) Object.assign(it, g.homes[i])
      putPlush(i)
    })
    drawClaw()
  }

  useLayoutEffect(() => {
    const pit = pitRef.current
    if (!pit) return
    const measure = () => {
      const W = pit.clientWidth, H = pit.clientHeight
      if (!W || !H) return
      const old = geoRef.current
      const g = clawLayout(W, H, window.innerHeight > window.innerWidth)
      // Rotating the phone keeps the claw at the same relative spot.
      if (old && claw.current.x >= 0) { claw.current.x *= W / old.W; claw.current.target = null }
      geoRef.current = g
      setGeo(g)
      const vmin = Math.min(window.innerWidth, window.innerHeight) / 100
      setIconPx({
        sign: Math.round(Math.max(34, Math.min(84, 9 * vmin))),
        card: window.innerHeight <= 500 ? 54 : Math.round(Math.max(50, Math.min(110, 17 * vmin))),
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(pit)
    return () => ro.disconnect()
  }, [])

  // A new question: four fresh animals at home, the claw open and empty where it was.
  useLayoutEffect(() => {
    items.current = (current?.choices ?? []).map(() => ({ x: 0, y: 0, scale: 1, hidden: false }))
    Object.assign(claw.current, { vel: 0, target: null, dir: 0, busy: false, held: null, aim: null })
    tween.current = null
    settle()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])
  useLayoutEffect(() => {
    settle()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo])

  // ── The one animation loop: either a scripted move (lower, lift, fall) or the child sliding ──
  useEffect(() => {
    if (phase !== 'play') return
    const speed = clawSpeed(level)
    let last = performance.now()
    let raf = requestAnimationFrame(function frame(t) {
      const dt = Math.min(MAX_FRAME_S, Math.max(0, (t - last) / 1000))
      last = t
      const c = claw.current, g = geoRef.current, tw = tween.current
      if (tw) {
        const p = Math.min(1, Math.max(0, (t - tw.t0) / tw.ms))
        tw.step(p)
        if (p >= 1) { tween.current = null; tw.done() }
      } else if (g && !c.busy && (c.dir || c.target !== null || c.vel)) {
        Object.assign(c, slideStep(g, c, c.dir, speed, dt))
        drawClaw()
      }
      raf = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(raf)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, level])

  // ── GẮP / THẢ ────────────────────────────────────────────────────────────────────────────────
  async function act() {
    const c = claw.current, g = geoRef.current
    if (phase !== 'play' || c.busy || !g) return
    buzz()
    Object.assign(c, { busy: true, target: null, vel: 0 })
    if (c.held !== null) return release(c.held, g)

    const i = plushUnder(g, c.x, items.current.length)
    const down = (i !== null ? g.homes[i].y : g.H - g.plushH * 0.6) - g.claw * 0.55
    const x0 = c.x, rope0 = c.rope, x1 = i !== null ? g.homes[i].x : c.x
    playSfx('reel')
    await animate(380, (p) => {
      c.x = x0 + (x1 - x0) * Math.min(1, p * 2.5) // centre over the animal on the way down
      c.rope = rope0 + (down - rope0) * easeInOut(p)
      drawClaw()
    })
    setClawOpen(false)
    playSfx(i !== null ? 'clunk' : 'flip')
    await wait(230)
    if (i !== null) { c.held = i; setLifted(i) }
    playSfx('reel')
    await animate(400, (p) => { c.rope = down + (g.rest - down) * easeInOut(p); drawClaw() })
    c.busy = false
    if (i !== null) { setHolding(true); setTip('drop') } else { setClawOpen(true); setTip('miss') }
    settle()
  }

  async function release(i: number, g: ClawGeo) {
    const c = claw.current, it = items.current[i]
    const inBasket = overBasket(g, c.x)
    c.held = null
    setHolding(false); setClawOpen(true); setTip('grab')
    playSfx('pop')
    const x0 = it.x, y0 = it.y
    const x1 = inBasket ? g.basketX : g.homes[i].x
    const y1 = inBasket ? g.H - g.basketH * 0.8 : g.homes[i].y
    await animate(inBasket ? 420 : 480, (p) => {
      it.x = x0 + (x1 - x0) * p
      it.y = y0 + (y1 - y0) * p * p // falls faster and faster
      if (inBasket) { it.scale = 1 - 0.5 * p; it.hidden = p > 0.85 }
      putPlush(i)
    })
    playSfx('bump')
    setLifted(null)
    if (!inBasket) { c.busy = false; settle(); return } // dropped outside: it just hops back home

    // In the basket = the answer. The claw stays busy until the next question.
    const got = current.choices[i]
    const ok = got.word === current.target.word
    await wait(260)
    if (ok) { playCorrectSound(); setPile((p) => [...p, plushes[i]]) }
    else { playWrongSound(); setWrong((w) => [...w, current.target]) }
    recordAnswer(level, topic.id, current.target, ok)
    setVerdict({ ok, got })
    setAnswered((n) => n + 1)
    await wait(420)
    say(current.target.word)
    await wait(350)
    setPhase('answer')
  }

  // Arrow keys + space / Enter.
  const actRef = useRef(act)
  useEffect(() => { actRef.current = act })
  useEffect(() => {
    if (phase !== 'play') return
    const c = claw.current
    const DIR: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }
    const down = (e: KeyboardEvent) => {
      if (DIR[e.key]) { c.dir = DIR[e.key]; e.preventDefault(); return }
      if (e.key !== ' ' && e.key !== 'Enter') return
      // A focused HUD button (exit, sound, fullscreen) keeps its own Enter / space.
      const btn = (e.target as HTMLElement | null)?.closest?.('button')
      if (btn && !btn.closest('[data-claw-controls]')) return
      e.preventDefault()
      if (!e.repeat) actRef.current()
    }
    const up = (e: KeyboardEvent) => { if (DIR[e.key] === c.dir) c.dir = 0 }
    const stop = () => { c.dir = 0 }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', stop)
    return () => {
      stop()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', stop)
    }
  }, [phase])

  // Tap an animal, the basket or any spot: the claw glides there.
  function tapPit(e: React.PointerEvent<HTMLDivElement>) {
    const c = claw.current, g = geoRef.current
    if (phase !== 'play' || c.busy || !g) return
    const el = e.currentTarget, r = el.getBoundingClientRect()
    const px = e.clientX - r.left - el.clientLeft, py = e.clientY - r.top - el.clientTop
    if (px < g.basketW + 6 && py > g.H - g.basketH * 1.4) { c.target = g.basketX; return }
    let hit: number | null = null
    items.current.forEach((_, i) => {
      const h = g.homes[i]
      if (i === c.held || Math.abs(h.x - px) >= g.plushW / 2 || py <= h.y || py >= h.y + g.plushH) return
      if (hit === null || Math.abs(h.x - px) < Math.abs(g.homes[hit].x - px)) hit = i
    })
    c.target = clampClaw(g, hit !== null ? g.homes[hit].x : px)
  }

  // Listening questions: say the word once the animals are in.
  useEffect(() => {
    if (phase !== 'play' || current?.kind !== 'listen') return
    const t = setTimeout(() => say(current.target.word), 450)
    return () => clearTimeout(t)
  }, [phase, current])

  // Save as soon as the last answer is in, so leaving from the review screen keeps the result.
  useEffect(() => {
    if (total === 0 || answered < total || recorded.current) return
    recorded.current = true
    recordActivity(level)
    addScore(level, correct) // 🟢 recognition tier — 1x XP (see FAQ "XP theo độ khó")
    recordGameResult(level, topic.id, 'claw', scorePct, 100)
    flush()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered])

  function next() {
    setVerdict(null)
    if (index + 1 < total) {
      setPlushes(castPlushes()); setTip('grab'); setIndex(index + 1); setPhase('play')
    } else setPhase(wrong.length ? 'review' : 'done')
  }

  const restart = () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
    recorded.current = false
    claw.current.x = -1
    setQuestions(buildClawQuestions(topic.words))
    setPlushes(castPlushes())
    setIndex(0); setAnswered(0); setPile([]); setWrong([]); setVerdict(null)
    setTip('grab'); setHolding(false); setLifted(null); setClawOpen(true)
    setPhase('ready')
  }
  const exit = () => router.push(backUrl)

  const arrow = (dir: -1 | 1) => {
    const stop = () => { claw.current.dir = 0 }
    return (
      <button type="button" aria-label={dir < 0 ? 'Sang trái' : 'Sang phải'}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); buzz(); claw.current.dir = dir }}
        onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
        className="w-[clamp(64px,13vmin,110px)] rounded-[20px] bg-[#FFFBF0] text-[clamp(22px,5vmin,44px)] font-black text-[#2E1A5E] shadow-[0_6px_0_#C9B98A,0_10px_14px_#0003] active:translate-y-1 active:shadow-[0_2px_0_#C9B98A]">
        {dir < 0 ? '◀' : '▶'}
      </button>
    )
  }

  return (
    <ArcadeStage>
      <style>{CLAW_STYLES}</style>
      {phase === 'done' && stars >= 3 && <Confetti />}
      <Cabinet />

      <StageHud tone="violet" onExit={exit}
        cards={[{ label: 'Thú', value: correct }, { label: 'Câu', value: `${Math.min(index + 1, total)}/${total}` }]} />

      {/* The question. On short portrait screens it stays clear of the HUD buttons on the left. */}
      {current && (
        <div className="absolute left-1/2 top-[4%] z-[15] flex w-max max-w-[50vw] -translate-x-1/2 flex-col items-center gap-[5px] portrait:top-[20.5%] portrait:max-w-[94vw] portrait:[@media(max-height:700px)]:max-w-[calc(100vw-116px)] landscape:[@media(max-height:500px)]:top-[3%]">
          {(() => {
            const sign = 'flex items-center gap-3.5 rounded-[24px] border-[5px] border-[#FCD34D] bg-white px-[clamp(14px,3vmin,30px)] py-[clamp(4px,1.2vmin,14px)] font-black leading-[1.15] text-[#2E1A5E] shadow-[0_6px_14px_#0004]'
            return current.kind === 'listen' ? (
              <button type="button" onClick={() => { buzz(); say(current.target.word) }} className={`${sign} text-[clamp(18px,4.6vmin,42px)]`}>
                <span className="text-[clamp(34px,9vmin,84px)] leading-none" aria-hidden>🔊</span>Nghe và gắp từ đúng
              </button>
            ) : (
              <div className={sign}>
                <span className="shrink-0 leading-none" aria-hidden>
                  <WordIcon word={current.target.word} emoji={current.target.emoji} emojiClass="text-[clamp(34px,9vmin,84px)] leading-none" iconSize={iconPx.sign} />
                </span>
                <span className={fitText(current.target.meaning, ['text-[clamp(18px,4.6vmin,42px)]', 'text-[clamp(17px,3.8vmin,36px)]', 'text-[clamp(15px,3vmin,28px)]'])}>{current.target.meaning}</span>
              </div>
            )
          })()}
          <p className="rounded-full bg-white/85 px-3.5 py-0.5 text-center text-[clamp(13px,2.5vmin,22px)] font-extrabold text-[#2E1A5E] landscape:[@media(max-height:500px)]:hidden" aria-live="polite">{TIPS[tip]}</p>
        </div>
      )}

      {/* The glass pit */}
      <div ref={pitRef} onPointerDown={tapPit}
        className="cl-pit absolute inset-x-[8%] bottom-[21%] top-[28%] overflow-hidden rounded-[24px] border-[7px] border-[#3B2180] bg-[linear-gradient(#EAF2FF,#BFD3FA_75%,#A5BCEB)] shadow-[inset_0_6px_16px_#0002] portrait:inset-x-[3.5%] portrait:bottom-[17%] portrait:top-[36%] landscape:[@media(max-height:500px)]:bottom-[23%] landscape:[@media(max-height:500px)]:top-[24%]">
        {geo && current && (
          <>
            <div className="absolute inset-x-0 top-0 bg-[#3B2180]" style={{ height: geo.rail }} />

            {geo.step > 0 && current.choices.map((c, i) => i % 2 === 0 && (
              <div key={c.word} className="absolute bottom-0 z-[1] rounded-t-[10px] bg-[linear-gradient(90deg,#8FA5DD,#B9C9F3,#8FA5DD)]"
                style={{ left: geo.homes[i].x - geo.plushW * 0.28, width: geo.plushW * 0.56, height: geo.step + 5 }} />
            ))}

            {/* transform / opacity belong to putPlush(), never to these style props */}
            {current.choices.map((c, i) => (
              <div key={`${index}-${c.word}`} ref={(el) => { plushRefs.current[i] = el }}
                className={`absolute left-0 top-0 flex justify-center will-change-transform ${lifted === i ? 'z-[5]' : geo.step > 0 && i % 2 === 0 ? 'z-[2]' : 'z-[3]'}`}
                style={{ width: geo.plushW, height: geo.plushH, '--plush': PLUSHES[plushes[i]].main } as React.CSSProperties}>
                <Plush kind={plushes[i]} className="h-full w-auto" />
                <span className={`cl-word absolute bottom-[9%] grid min-h-[30%] min-w-[62%] max-w-full place-items-center rounded-[13px] bg-[#FFFBF0] py-px text-center font-black leading-[1.02] text-[#2E1A5E] ${Math.max(...c.word.split(' ').map((p) => p.length)) > 14 ? 'px-0.5' : 'px-1.5'}`}
                  style={{ fontSize: plushFont(geo, c.word) }}>{c.word}</span>
              </div>
            ))}

            {/* Animals won, peeking out of the basket */}
            <div className="absolute left-1.5 z-[3] flex justify-center" style={{ width: geo.basketW, height: geo.basketW * 0.5, bottom: geo.basketH - geo.basketW * 0.16 }}>
              {pile.slice(-3).map((k, i) => <Plush key={i} kind={k} className="-mx-[9%] h-full w-auto" />)}
            </div>
            <div className="cl-basket absolute bottom-1 left-1.5 z-[4] flex items-end justify-center rounded-b-2xl rounded-t-lg border-[5px] border-[#92400E]"
              style={{ width: geo.basketW, height: geo.basketH, boxShadow: verdict ? `0 0 0 6px ${verdict.ok ? '#22C55E' : '#EF4444'}` : undefined }}>
              {holding && <span className="cl-hint absolute -inset-[9px] rounded-b-[20px] rounded-t-[14px] border-[5px] border-[#FCD34D]" aria-hidden />}
              <b className="mb-1.5 rounded-lg bg-[#92400E] px-2 text-center text-[clamp(12px,2.3vmin,19px)] font-black leading-tight text-white">THẢ VÀO ĐÂY</b>
            </div>

            {/* The rope is as long as the pit and hangs from above it, so only transform changes */}
            <div ref={clawRef} className={`pointer-events-none absolute left-0 top-0 z-[6] will-change-transform ${clawOpen ? 'cl-open' : ''}`} style={{ width: geo.claw }}>
              <div className="mx-auto w-2 bg-[linear-gradient(90deg,#64748B,#CBD5E1,#64748B)]" style={{ height: geo.H }} />
              <ClawHead size={geo.claw} />
            </div>
          </>
        )}
      </div>

      <div data-claw-controls onContextMenu={(e) => e.preventDefault()}
        className="absolute bottom-[3.5%] left-1/2 z-[12] flex h-[15%] -translate-x-1/2 touch-none items-stretch gap-[clamp(10px,2.5vmin,26px)] [-webkit-touch-callout:none] portrait:h-[11%] landscape:[@media(max-height:500px)]:h-[16%]">
        {arrow(-1)}
        <button type="button" onClick={act}
          className={`w-[clamp(130px,34vmin,300px)] rounded-[20px] text-[clamp(24px,6vmin,52px)] font-black text-[#2E1A5E] active:translate-y-1 ${holding
            ? 'bg-[#4ADE80] shadow-[0_6px_0_#15803D,0_10px_14px_#0003] active:shadow-[0_2px_0_#15803D]'
            : 'bg-[#FACC48] shadow-[0_6px_0_#C28A12,0_10px_14px_#0003] active:shadow-[0_2px_0_#C28A12]'}`}>
          {holding ? 'THẢ' : 'GẮP'}
        </button>
        {arrow(1)}
      </div>

      {phase === 'ready' && (
        <StageModal tone="violet">
          <div className="flex h-[90px] items-end justify-center [@media(max-height:500px)]:h-[72px]" aria-hidden>
            {[1, 2, 3, 4].map((k) => <Plush key={k} kind={k} className="h-[74px] w-auto [@media(max-height:500px)]:h-[54px]" />)}
          </div>
          <h2 className="mt-1 text-3xl font-black sm:text-4xl [@media(max-height:500px)]:text-2xl">🧸 Gắp Thú Bông</h2>
          <p className="mt-2 text-base font-bold sm:text-lg [@media(max-height:500px)]:mt-1 [@media(max-height:500px)]:text-sm">
            Xem nghĩa hoặc nghe từ, đưa càng tới bạn thú cầm từ đúng, bấm <b>GẮP</b>, rồi mang về giỏ và bấm <b>THẢ</b>.
          </p>
          <p className="mx-auto mt-3 w-fit rounded-full bg-violet-200 px-4 py-1 text-sm font-extrabold [@media(max-height:500px)]:mt-1.5">{total} câu · không giới hạn giờ</p>
          <StageButton tone="gold" focus onClick={() => { playSfx('ready'); enterFullscreen(); setPhase('play') }}>▶ Bắt đầu</StageButton>
        </StageModal>
      )}

      {phase === 'answer' && verdict && (
        <StageModal tone="violet">
          <p className="mx-auto w-fit rounded-full bg-violet-200 px-3.5 py-0.5 text-sm font-extrabold">Câu {index + 1}/{total}</p>
          <h2 className={`mt-1 text-[clamp(22px,5.4vmin,36px)] font-black ${verdict.ok ? 'text-green-700' : 'text-red-700'}`}>{verdict.ok ? 'Gắp giỏi lắm! ✔' : 'Chưa đúng rồi!'}</h2>
          {!verdict.ok && <p className="font-bold">Bé gắp <b>{verdict.got.word}</b> = {verdict.got.meaning}. Đáp án là:</p>}
          <div className="my-1 flex justify-center">
            <WordIcon word={current.target.word} emoji={current.target.emoji} emojiClass="text-[clamp(50px,17vmin,110px)] [@media(max-height:500px)]:text-[54px] leading-none" iconSize={iconPx.card} />
          </div>
          <p className="text-[clamp(24px,7vmin,44px)] font-black leading-tight">{current.target.word}</p>
          <p className="font-bold">{current.target.meaning}</p>
          <button type="button" onClick={() => { buzz(); say(current.target.word) }}
            className="mt-2 rounded-full border-2 border-violet-300 bg-white px-4 py-1.5 font-extrabold active:scale-95">🔊 Nghe lại</button>
          <StageButton tone="gold" focus onClick={next}>{index + 1 < total ? 'Câu tiếp →' : 'Xong →'}</StageButton>
        </StageModal>
      )}

      {phase === 'review' && (
        <StageModal tone="violet">
          <h2 className="text-[clamp(22px,5.4vmin,36px)] font-black">Từ cần ôn</h2>
          <p className="font-bold">Bấm vào từng từ để nghe lại nhé</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2.5">
            {wrong.map((w) => (
              <button key={w.word} type="button" onClick={() => { buzz(); say(w.word) }}
                className="flex w-[130px] flex-col items-center rounded-2xl border-[3px] border-[#FCD34D] bg-white p-2 font-black leading-tight active:scale-95">
                <WordIcon word={w.word} emoji={w.emoji} emojiClass="text-[38px] leading-none" iconSize={44} />
                <span className="mt-1 max-w-full break-words">{w.word}</span>
                <span className="text-sm font-bold">{w.meaning} 🔊</span>
              </button>
            ))}
          </div>
          <StageButton tone="gold" focus onClick={() => setPhase('done')}>Xem điểm →</StageButton>
        </StageModal>
      )}

      {phase === 'done' && (
        <StageModal tone="violet">
          <div className="flex flex-col items-center">
            {/* The words to review had their own screen just before this one. */}
            <GameResultScreen
              score={scorePct} total={100} xpEarned={correct} stars={stars} cheer={stars >= 3 ? 'trophy' : 'complete'}
              scoreLine={`Gắp đúng ${correct}/${total} bạn thú 🧸`}
              extra={stars >= 3 ? <>Cao thủ gắp thú! 🏆</> : <>Gắp đúng nhiều hơn nữa để được 3 sao nhé!</>}
              onRestart={restart} onExit={exit}
            />
          </div>
        </StageModal>
      )}
    </ArcadeStage>
  )
}
