import { shuffle, distractors, questionCount, type ArcadeWord } from './shared'

// ─── 🧸 Claw machine ───────────────────────────────────────────────────────────────────────────
// 10 questions, alternating vi / listen. Four plush animals each hold an English word: slide the
// claw over the right one, grab it, carry it to the basket and let go — the drop is the answer. No
// clock, no hearts, no retakes: score = right / total. Missing a grab or dropping an animal outside
// the basket costs nothing. The geometry and the slide physics live here so they can be tested.

export const CLAW_QUESTIONS = 10
export const CLAW_CHOICES = 4

/** Slide speed in pit widths per second (slower = easier). */
export const CLAW_SPEED: Record<string, number> = {
  seeker: 1.2, starter: 1.275, ranger: 1.35, explorer: 1.425, scholar: 1.5, master: 1.575,
}
export const clawSpeed = (level: string) => CLAW_SPEED[level] ?? CLAW_SPEED.starter

/** vi: icon + Vietnamese meaning on the sign · listen: only the spoken English word. */
export type ClawQuestion = { target: ArcadeWord; choices: ArcadeWord[]; kind: 'vi' | 'listen' }

export function buildClawQuestions(words: ArcadeWord[]): ClawQuestion[] {
  return shuffle(words).slice(0, questionCount(words, CLAW_QUESTIONS)).map((target, i) => ({
    target,
    kind: i % 2 ? 'listen' : 'vi',
    choices: shuffle([target, ...distractors(words, target, CLAW_CHOICES - 1)]),
  }))
}

export function clawScorePct(correct: number, total: number): number {
  if (!(total > 0)) return 0
  return Math.max(0, Math.min(100, Math.round((100 * correct) / total)))
}

// ── Geometry (px inside the glass pit) ──────────────────────────────────────────────────────────
export type ClawGeo = {
  W: number; H: number; tall: boolean
  rail: number                     // height of the rail at the top
  rest: number                     // rope length with the claw pulled up
  claw: number                     // claw size (square)
  plushW: number; plushH: number
  homes: { x: number; y: number }[] // centre x / top y of each animal
  step: number                     // how much higher the raised animals sit (portrait only)
  basketW: number; basketH: number; basketX: number
  reach: number                    // how far off-centre the claw may be and still grab
}

/** Portrait puts the animals on two levels, so each gets about a third of the width for its word. */
export function clawLayout(W: number, H: number, tall: boolean): ClawGeo {
  const rail = Math.max(8, H * 0.035)
  const basketW = W * (tall ? 0.2 : 0.14)
  let xs: number[], plushW: number, plushH: number, step = 0
  if (tall) {
    plushW = W * 0.35
    plushH = Math.min(plushW * 1.02, H * 0.34)
    xs = [0.235, 0.39, 0.6, 0.78].map((v) => v * W)
    step = plushH * 1.02
  } else {
    const left = basketW + W * 0.04
    const slot = (W - left) / CLAW_CHOICES
    plushW = Math.min(slot - 12, 210)
    plushH = Math.min(plushW * 1.05, H * 0.47)
    xs = Array.from({ length: CLAW_CHOICES }, (_, i) => left + slot * (i + 0.5))
  }
  return {
    W, H, tall, rail, rest: rail + H * 0.03, claw: Math.min(plushH * 0.5, 90), plushW, plushH, step,
    homes: xs.map((x, i) => ({ x, y: H - plushH - 4 - (i % 2 === 0 ? step : 0) })),
    basketW, basketH: Math.min(H * 0.3, basketW * 1.05), basketX: basketW / 2 + 6,
    reach: tall ? W * 0.09 : (xs[1] - xs[0]) * 0.42,
  }
}

/** Keeps the claw between the basket and the right wall. */
export const clampClaw = (g: ClawGeo, x: number) => Math.max(g.basketX, Math.min(g.W - g.claw * 0.6, x))

/** The animal the claw would grab at `x` (the nearest one in reach), or null. */
export function plushUnder(g: ClawGeo, x: number, count = CLAW_CHOICES): number | null {
  let best: number | null = null
  g.homes.slice(0, count).forEach((h, i) => {
    const d = Math.abs(h.x - x)
    if (d < g.reach && (best === null || d < Math.abs(g.homes[best].x - x))) best = i
  })
  return best
}

export const overBasket = (g: ClawGeo, x: number) => x < g.basketW + 6 - (g.tall ? g.basketW * 0.1 : 0)

/** Font size for an animal's word: its longest part must fit on one line, never split mid-word. */
export function plushFont(g: ClawGeo, word: string): number {
  const n = Math.max(...word.split(' ').map((p) => p.length))
  return Math.max(10, Math.min(g.plushH * 0.21, (g.plushW - (n > 14 ? 12 : 20)) / (n * 0.6)))
}

// ── Slide physics ───────────────────────────────────────────────────────────────────────────────
const APPROACH = 13.5   // how firmly the claw homes in on a tapped spot
const SMOOTHING = 27    // how quickly the speed follows the wanted speed
export const MAX_FRAME_S = 0.034

export type Slide = { x: number; vel: number; target: number | null }

/** One frame of sliding: `dir` (held arrow) wins over a tapped `target`; speed eases in and out. */
export function slideStep(g: ClawGeo, s: Slide, dir: number, speed: number, dt: number): Slide {
  const max = g.W * speed
  let target = dir ? null : s.target
  const want = dir ? dir * max : target !== null ? Math.max(-max, Math.min(max, (target - s.x) * APPROACH)) : 0
  let vel = s.vel + (want - s.vel) * (1 - Math.exp(-dt * SMOOTHING))
  const free = s.x + vel * dt
  let x = clampClaw(g, free)
  if (x !== free) vel = 0
  if (target !== null && Math.abs(target - x) < 0.6) { x = target; target = null; vel = 0 }
  else if (!dir && target === null && Math.abs(vel) < 6) vel = 0
  return { x, vel, target }
}
