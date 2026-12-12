import { shuffle, distractors, heartScorePct, type ArcadeWord } from './shared'

// ─── ✈️ Plane ──────────────────────────────────────────────────────────────────────────────────
// 10 clouds to fly through. Each question: the meaning on top, 3 clouds (answer + 2 decoys) come in
// on 3 lanes; steer the plane into the right lane before they arrive. A wrong cloud costs a heart and
// the question comes back later.

export const PLANE_QUESTIONS = 10
export const PLANE_HEARTS = 3
export const PLANE_LANES = 3
/** Seconds for the clouds to cross the whole screen (they reach the plane at ~70% of it). Long at
 *  the first levels: 6–7-year-olds must read 3 words and steer before the clouds arrive. */
export const PLANE_FLY_SECONDS: Record<string, number> = {
  seeker: 12, starter: 11, ranger: 9, explorer: 6.5, scholar: 6, master: 5.5,
}
export const planeFlySeconds = (level: string) => PLANE_FLY_SECONDS[level] ?? 7

export type PlaneQuestion = { target: ArcadeWord; lanes: ArcadeWord[] }

export function buildPlaneQuestions(words: ArcadeWord[]): PlaneQuestion[] {
  return shuffle(words).slice(0, PLANE_QUESTIONS).map((target) => ({
    target, lanes: shuffle([target, ...distractors(words, target, PLANE_LANES - 1)]),
  }))
}

export const planeScorePct = (correct: number, heartsLost: number, total = PLANE_QUESTIONS) => heartScorePct(correct, total, heartsLost)
