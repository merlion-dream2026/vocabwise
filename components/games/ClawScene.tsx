import { memo, type ReactNode } from 'react'

// Scenery for 🧸 Gắp thú bông: the violet claw-machine cabinet, the claw, and eight plush animals
// drawn here (our own designs — no licensed characters). Decoration only: the game moves things by
// writing `transform` on the wrappers. Keep it cheap to composite: no filter shadows, no animated
// box-shadow.

export const CLAW_STYLES = `
  .cl-pit::after { content: ''; position: absolute; inset: 0; z-index: 9; pointer-events: none;
    background: linear-gradient(115deg, #fff6 0 16%, #fff0 16% 21%, #fff3 21% 25%, #fff0 25%) }
  .cl-prong { transition: transform .2s; transform-box: view-box; transform-origin: 50px 34px }
  .cl-open .cl-prong-l { transform: rotate(24deg) }
  .cl-open .cl-prong-r { transform: rotate(-24deg) }
  .cl-word { border: 3px solid var(--plush); border-bottom-width: 5px }
  [data-aim] > .cl-word { border-color: #F59E0B; box-shadow: 0 0 0 4px #FCD34D }
  .cl-basket { background: repeating-linear-gradient(90deg, #D9924A 0 12px, #C97F38 12px 24px) }
  .cl-hint { animation: clHint .7s infinite alternate }
  @keyframes clHint { from { opacity: 1 } to { opacity: .35 } }
  @media (prefers-reduced-motion: reduce) { .cl-hint { animation: none } }
`

/** The cabinet behind everything: violet panel with a ring of light bulbs. */
export function Cabinet() {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(#7C5CD6,#5B3CB4_60%,#4A2D9C)]" aria-hidden>
      <div className="absolute inset-[5px] rounded-[26px] border-[7px] border-dotted border-[#FCD34D] opacity-55" />
    </div>
  )
}

export function ClawHead({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block" overflow="visible" aria-hidden>
      <g fill="#94A3B8" stroke="#64748B" strokeWidth="3">
        <path className="cl-prong cl-prong-l" d="M46 34C18 46 14 68 24 94L36 84C29 68 34 56 52 46Z" />
        <path className="cl-prong cl-prong-r" d="M54 34C82 46 86 68 76 94L64 84C71 68 66 56 48 46Z" />
      </g>
      <rect x="36" y="0" width="28" height="30" rx="7" fill="#F472B6" />
      <circle cx="50" cy="36" r="14" fill="#E2E8F0" stroke="#64748B" strokeWidth="3" />
    </svg>
  )
}

// ── Plush animals ───────────────────────────────────────────────────────────────────────────────
const INK = '#2E1A5E'

const Eyes = ({ fill = INK }: { fill?: string }) => (
  <>
    <g fill={fill}><circle cx="43" cy="44" r="5.5" /><circle cx="77" cy="44" r="5.5" /></g>
    <g fill="#fff"><circle cx="45" cy="42" r="2" /><circle cx="79" cy="42" r="2" /></g>
  </>
)
const Smile = ({ y = 59 }: { y?: number }) => <path d={`M53 ${y}q7 7 14 0`} fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
const Nose = ({ fill = INK }: { fill?: string }) => <ellipse cx="60" cy="53" rx="5" ry="3.5" fill={fill} />

const FLUFF = Array.from({ length: 16 }, (_, i) => {
  const a = (i * Math.PI) / 8
  return { cx: 60 + 40 * Math.cos(a), cy: 46 + 34 * Math.sin(a) }
})

type Species = { name: string; main: string; light: string; head?: string; ears: ReactNode; face: ReactNode }

/** [main colour, light colour] drawn into ears (behind the head) and face (on top of it). */
const species = (name: string, main: string, light: string, draw: (c: string, l: string) => { ears: ReactNode; face: ReactNode; head?: string }): Species =>
  ({ name, main, light, ...draw(main, light) })

export const PLUSHES: Species[] = [
  species('gấu', '#FB923C', '#FED7AA', (c, l) => ({
    ears: <><g fill={c}><circle cx="28" cy="20" r="16" /><circle cx="92" cy="20" r="16" /></g><g fill={l}><circle cx="28" cy="20" r="8" /><circle cx="92" cy="20" r="8" /></g></>,
    face: <><ellipse cx="60" cy="58" rx="18" ry="13" fill={l} /><Eyes /><Nose /><Smile /></>,
  })),
  species('thỏ', '#F9A8D4', '#FFF1F7', (c, l) => ({
    ears: (
      <>
        <g fill={c}><ellipse cx="38" cy="6" rx="13" ry="32" transform="rotate(-10 38 6)" /><ellipse cx="84" cy="6" rx="13" ry="32" transform="rotate(14 84 6)" /></g>
        <g fill={l}><ellipse cx="38" cy="6" rx="6" ry="22" transform="rotate(-10 38 6)" /><ellipse cx="84" cy="6" rx="6" ry="22" transform="rotate(14 84 6)" /></g>
      </>
    ),
    face: (
      <>
        <g fill="#FB7185"><ellipse cx="32" cy="57" rx="7" ry="4.5" /><ellipse cx="88" cy="57" rx="7" ry="4.5" /></g>
        <Eyes /><Nose fill="#EC4899" /><Smile />
        <g fill="#FACC15"><path d="M76 16L60 7V27Z" /><path d="M80 16L96 7V27Z" /><circle cx="78" cy="16" r="5" /></g>
      </>
    ),
  })),
  species('mèo', '#8B5CF6', '#DDD6FE', (c, l) => ({
    ears: (
      <>
        <g fill={c} stroke={c} strokeWidth="6" strokeLinejoin="round"><path d="M20 38L22 0L52 16Z" /><path d="M100 38L98 0L68 16Z" /></g>
        <g fill={l}><path d="M27 24L28 9L41 17Z" /><path d="M93 24L92 9L79 17Z" /></g>
      </>
    ),
    face: (
      <>
        <path d="M60 12l3.5 7 7.5 1-5.5 5.2 1.4 7.6L60 29.2l-6.9 3.6 1.4-7.6L49 20l7.5-1Z" fill="#FDE047" />
        <Eyes fill="#1E1038" /><Nose fill="#FBCFE8" />
        <path d="M50 59q5 6 10 0q5 6 10 0" fill="none" stroke="#1E1038" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M14 50L30 53M14 61L30 59M106 50L90 53M106 61L90 59" stroke={l} strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  })),
  species('ngựa con', '#67D3F0', '#E0F7FE', (c, l) => ({
    ears: (
      <>
        <path d="M96 12C122 22 120 62 110 88C104 74 98 60 92 50Z" fill="#F472B6" />
        <path d="M100 24C114 36 112 58 106 74C102 62 98 54 94 46Z" fill="#FDE047" />
        <g fill={c}><ellipse cx="28" cy="14" rx="9" ry="17" transform="rotate(-20 28 14)" /><ellipse cx="92" cy="14" rx="9" ry="17" transform="rotate(20 92 14)" /></g>
        <path d="M60 -20L69 14H51Z" fill="#FDE047" stroke="#EAB308" strokeWidth="2" strokeLinejoin="round" />
      </>
    ),
    face: (
      <>
        <path d="M60 8C42 8 30 18 28 34C42 32 54 24 60 8Z" fill="#F472B6" />
        <path d="M62 8C54 20 50 26 42 30C56 30 66 22 70 10Z" fill="#FDE047" />
        <ellipse cx="60" cy="62" rx="23" ry="14" fill={l} />
        <Eyes />
        <g fill={INK}><circle cx="52" cy="59" r="2" /><circle cx="68" cy="59" r="2" /></g>
        <Smile y={65} />
      </>
    ),
  })),
  species('quái vật bông', '#34D399', '#A7F3D0', (c, l) => ({
    ears: (
      <>
        <g fill="#FDE68A" stroke="#F59E0B" strokeWidth="2"><path d="M30 18Q14 8 18 -10Q34 -4 44 12Z" /><path d="M90 18Q106 8 102 -10Q86 -4 76 12Z" /></g>
        <g fill={c}>{FLUFF.map((f, i) => <circle key={i} cx={f.cx} cy={f.cy} r="10" />)}</g>
      </>
    ),
    face: (
      <>
        <ellipse cx="60" cy="50" rx="33" ry="25" fill={l} />
        <Eyes />
        <path d="M44 56H76Q74 72 60 72Q46 72 44 56Z" fill={INK} />
        <path d="M50 56h8l-4 6ZM62 56h8l-4 6Z" fill="#fff" />
      </>
    ),
  })),
  species('gấu trúc', '#475569', '#FFFFFF', (c) => ({
    head: '#F8FAFC',
    ears: <g fill={c}><circle cx="27" cy="18" r="16" /><circle cx="93" cy="18" r="16" /></g>,
    face: (
      <>
        <g fill={c}><ellipse cx="41" cy="45" rx="12" ry="14" transform="rotate(20 41 45)" /><ellipse cx="79" cy="45" rx="12" ry="14" transform="rotate(-20 79 45)" /></g>
        <Eyes fill="#0F172A" /><Nose /><Smile />
      </>
    ),
  })),
  species('cáo', '#F97316', '#FFF7ED', (c, l) => ({
    ears: (
      <>
        <g fill={c} stroke={c} strokeWidth="5" strokeLinejoin="round"><path d="M18 40L14 -4L50 14Z" /><path d="M102 40L106 -4L70 14Z" /></g>
        <g fill="#7C2D12"><path d="M19 14L15 -3L31 6Z" /><path d="M101 14L105 -3L89 6Z" /></g>
      </>
    ),
    face: (
      <>
        <path d="M18 52Q40 44 60 60Q80 44 102 52Q94 83 60 83Q26 83 18 52Z" fill={l} />
        <Eyes /><ellipse cx="60" cy="60" rx="6" ry="4.5" fill={INK} /><Smile y={66} />
      </>
    ),
  })),
  species('khủng long', '#84CC16', '#ECFCCB', (_c, l) => ({
    ears: <g fill="#FB7185" stroke="#FB7185" strokeWidth="4" strokeLinejoin="round"><path d="M24 24L24 4L42 12Z" /><path d="M46 12L60 -10L74 12Z" /><path d="M96 24L96 4L78 12Z" /></g>,
    face: (
      <>
        <ellipse cx="60" cy="62" rx="27" ry="15" fill={l} />
        <Eyes />
        <g fill={INK}><circle cx="54" cy="57" r="2" /><circle cx="66" cy="57" r="2" /></g>
        <Smile y={64} />
      </>
    ),
  })),
]

/** One plush animal (index into PLUSHES), viewBox 120×130; ears may stick out above it. */
export const Plush = memo(function Plush({ kind, className = '' }: { kind: number; className?: string }) {
  const p = PLUSHES[kind]
  return (
    <svg viewBox="0 0 120 130" className={className} overflow="visible" aria-hidden>
      <g fill={p.main}>
        <ellipse cx="60" cy="96" rx="42" ry="30" /><ellipse cx="32" cy="121" rx="17" ry="9" /><ellipse cx="88" cy="121" rx="17" ry="9" />
      </g>
      {p.ears}
      <ellipse cx="60" cy="46" rx="43" ry="37" fill={p.head ?? p.main} {...(p.head ? { stroke: '#CBD5E1', strokeWidth: 2 } : {})} />
      {p.face}
    </svg>
  )
})
