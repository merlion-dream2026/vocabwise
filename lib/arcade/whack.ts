import { shuffle, distractors, heartScorePct, type ArcadeWord } from './shared'

// ─── 🔨 Whack-a-mole ───────────────────────────────────────────────────────────────────────────
// 8 questions: a Vietnamese meaning on the sign board, critters pop out of 6 holes holding English
// words — 4 words per question (the answer + 3 decoys), 3–4 critters out at once (by level) — whack the right
// one. 3 hearts for the whole game: a wrong whack or a question's 15s running out costs one. A
// timed-out question goes to the back of the queue — 8 right answers clear it.

export const WHACK_QUESTIONS = 8
export const WHACK_DECOYS = 3
export const WHACK_HEARTS = 3
export const WHACK_SECONDS = 15
export const WHACK_HOLES = 6

/** How long a critter stays up, the pause between pops, and how many can be up at once.
 *  Kids must READ the word before whacking, and seeker/starter players can be 6–7: the first levels
 *  get long, calm pops (≈4s readable, 3 critters max); speed only builds up from explorer on. */
export type WhackPace = { upMs: number; gapMs: number; maxUp: number }
export const WHACK_PACE: Record<string, WhackPace> = {
  seeker:   { upMs: 4500, gapMs: 1000, maxUp: 3 },
  starter:  { upMs: 4000, gapMs: 900,  maxUp: 3 },
  ranger:   { upMs: 3500, gapMs: 800,  maxUp: 3 },
  explorer: { upMs: 3000, gapMs: 700,  maxUp: 3 },
  scholar:  { upMs: 2600, gapMs: 550,  maxUp: 4 },
  master:   { upMs: 2300, gapMs: 450,  maxUp: 4 },
}
export const whackPace = (level: string) => WHACK_PACE[level] ?? WHACK_PACE.starter

export type WhackQuestion = { target: ArcadeWord; decoys: ArcadeWord[] }

export function buildWhackQuestions(words: ArcadeWord[]): WhackQuestion[] {
  return shuffle(words).slice(0, WHACK_QUESTIONS).map((target) => ({ target, decoys: distractors(words, target, WHACK_DECOYS) }))
}

/**
 * Word for the next critter. The target is guaranteed at least every 3rd pop (so nobody waits long)
 * and never shown twice at once; decoys already up are skipped so the holes show different words.
 */
export function nextWhackWord(q: WhackQuestion, popsSinceTarget: number, upWords: string[]): ArcadeWord {
  const targetUp = upWords.includes(q.target.word)
  if (!targetUp && (popsSinceTarget >= 2 || Math.random() < 0.35)) return q.target
  const free = q.decoys.filter((d) => !upWords.includes(d.word))
  const pool = free.length ? free : q.decoys
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : q.target
}

/** 12.5 points per right answer, −15 per heart lost. 8/8 with one slip = 85% (3★), two slips = 70% (2★). */
export const whackScorePct = (correct: number, heartsLost: number, total = WHACK_QUESTIONS) => heartScorePct(correct, total, heartsLost)
