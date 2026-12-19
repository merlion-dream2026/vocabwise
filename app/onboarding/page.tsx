'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { cta } from '@/components/ChunkyUI'
import Image from 'next/image'
import Mascot, { useMascotCharacter } from '@/components/Mascot'
import { DEFAULT_MASCOT, DUO_WAVE_SCENE } from '@/lib/mascots'
import { playSfx } from '@/lib/gameSound'
import { getVoiceLang, playMascotLines, setVoiceLang, stopMascotVoice, type VoiceLang } from '@/lib/mascotVoice'

type Section = 'kids' | 'academic' | 'phonics' | null

const WELCOME_LINES = ['rocky-hello', 'bubi-hello', 'rocky-features', 'bubi-next']
const READY_LINE = { kids: 'daily', academic: 'academic', phonics: 'phonics' } as const

const STEPS = ['Chào mừng', 'Chọn phần học', 'Bắt đầu thôi!']

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep]       = useState(0)
  const [section, setSection] = useState<Section>(null)
  const [lang, setLang]       = useState<VoiceLang>('vi')
  const speaker = useMascotCharacter() ?? DEFAULT_MASCOT

  useEffect(() => {
    setLang(getVoiceLang())
    return stopMascotVoice
  }, [])

  // Step 0 stays silent until the "Nghe" tap (autoplay is blocked before the first tap); every later sound rides on a tap.
  function go(next: number) {
    playSfx(next === 2 ? 'ready' : 'swoosh')
    setStep(next)
    if (next === 1) playMascotLines([`${speaker}-choose`], { delayMs: 300, lang })
    else if (next === 2 && section) playMascotLines([`${speaker}-ready-${READY_LINE[section]}`], { delayMs: 700, lang })
    else stopMascotVoice()
  }

  function switchLang(l: VoiceLang) {
    setVoiceLang(l)
    setLang(l)
    const line = step === 0 ? WELCOME_LINES : step === 1 ? [`${speaker}-choose`] : section ? [`${speaker}-ready-${READY_LINE[section]}`] : []
    playMascotLines(line, { lang: l })
  }

  function pick(s: Exclude<Section, null>) {
    playSfx('pop')
    setSection(s)
  }

  function finish(dest: string) {
    localStorage.setItem('onboarding_done', '1')
    stopMascotVoice()
    router.push(dest)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 flex flex-col">
      {/* Progress bar */}
      <div className="h-1.5 bg-gray-100 w-full">
        <div
          className="h-full bg-gradient-to-r from-purple-400 to-indigo-500 transition-all duration-500 rounded-full"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      <div className="flex justify-end px-4 pt-3">
        <div role="radiogroup" aria-label="Giọng đọc" className="flex rounded-full border-2 border-slate-200 bg-white p-0.5 text-xs font-bold">
          {(['vi', 'en'] as const).map(l => (
            <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => switchLang(l)}
              className={`rounded-full px-3 py-1 ${lang === l ? 'bg-purple-500 text-white' : 'text-slate-500'}`}>
              {l === 'vi' ? '🇻🇳 Tiếng Việt' : '🇬🇧 English'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-6 max-w-md mx-auto w-full">

        {/* Step 0 — Welcome */}
        {step === 0 && (
          <div className="flex flex-col items-center text-center gap-6 w-full">
            <Image src={DUO_WAVE_SCENE.src} alt="Rocky và Bubi vẫy tay chào bạn" width={DUO_WAVE_SCENE.width} height={DUO_WAVE_SCENE.height}
              priority sizes="(max-width: 448px) 100vw, 400px" className="h-auto w-full rounded-3xl" />
            <button type="button" onClick={() => playMascotLines(WELCOME_LINES, { lang })}
              className="-mt-2 rounded-full border-2 border-b-[4px] border-sky-200 border-b-sky-400 bg-sky-50 px-4 py-2 text-sm font-bold text-sky-700 active:translate-y-0.5 active:border-b-2">
              🔊 Nghe Rocky &amp; Bubi chào bạn
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Chào mừng đến VocabWise!</h1>
              <p className="text-gray-500 text-base leading-relaxed">
                App học tiếng Anh song ngữ Việt–Anh.<br />
                Hãy để chúng tôi hướng dẫn bạn trong 30 giây.
              </p>
            </div>
            <div className="bg-white rounded-3xl p-5 w-full text-left space-y-3 border-2 border-slate-200 border-b-[4px] border-b-slate-300">
              {[
                { icon: '🔤', title: 'Phonics IPA', desc: 'Luyện phát âm chuẩn IPA quốc tế · mọi lứa tuổi' },
                { icon: '📖', title: 'VocabWise Daily', desc: 'Từ vựng hàng ngày · Pre-A1 → C2 · song ngữ Việt–Anh' },
                { icon: '🎓', title: 'VocabWise Academic', desc: 'Từ vựng học thuật IELTS/SAT · A1 → C2' },
                { icon: '🎤', title: 'Phát âm cùng AI', desc: '🇻🇳🇬🇧 Song ngữ Việt–Anh · AI chấm điểm ngay lập tức' },
              ].map(f => (
                <div key={f.title} className="flex items-start gap-3">
                  <span className="text-2xl flex-shrink-0">{f.icon}</span>
                  <div>
                    <p className="font-bold text-gray-800 text-sm">{f.title}</p>
                    <p className="text-gray-400 text-xs">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => go(1)}
              className={cta('purple')}
            >
              Tiếp theo →
            </button>
          </div>
        )}

        {/* Step 1 — Choose section */}
        {step === 1 && (
          <div className="flex flex-col items-center text-center gap-6 w-full">
            <Mascot shot="pose-think" size={200} priority className="mi-pop rounded-3xl shadow-md ring-4 ring-white" />
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-1">Bạn muốn học gì trước?</h2>
              <p className="text-gray-400 text-sm">Có thể đổi bất cứ lúc nào</p>
            </div>
            <div className="w-full space-y-3">
              <button
                onClick={() => pick('kids')}
                className={`w-full rounded-3xl border-2 p-4 text-left transition-[transform,border-width] active:translate-y-0.5 active:border-b-2 ${
                  section === 'kids'
                    ? 'border-purple-400 border-b-[4px] border-b-purple-500 bg-purple-50'
                    : 'border-slate-200 border-b-[4px] border-b-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-4xl">👶</span>
                  <div>
                    <p className="font-bold text-gray-800">Daily</p>
                    <p className="text-gray-400 text-xs mt-0.5">Dành cho trẻ em · Pre-A1 đến C1-C2 · 21–22 trò chơi/chủ đề</p>
                  </div>
                  {section === 'kids' && <span className="ml-auto text-purple-500 text-xl">✓</span>}
                </div>
              </button>

              <button
                onClick={() => pick('academic')}
                className={`w-full rounded-3xl border-2 p-4 text-left transition-[transform,border-width] active:translate-y-0.5 active:border-b-2 ${
                  section === 'academic'
                    ? 'border-indigo-400 border-b-[4px] border-b-indigo-500 bg-indigo-50'
                    : 'border-slate-200 border-b-[4px] border-b-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-4xl">📚</span>
                  <div>
                    <p className="font-bold text-gray-800">VocabWise Academic</p>
                    <p className="text-gray-400 text-xs mt-0.5">Dành cho teen & người lớn · A1 đến C2 · IELTS/SAT-ready</p>
                  </div>
                  {section === 'academic' && <span className="ml-auto text-indigo-500 text-xl">✓</span>}
                </div>
              </button>

              <button
                onClick={() => pick('phonics')}
                className={`w-full rounded-3xl border-2 p-4 text-left transition-[transform,border-width] active:translate-y-0.5 active:border-b-2 ${
                  section === 'phonics'
                    ? 'border-green-400 border-b-[4px] border-b-green-500 bg-green-50'
                    : 'border-slate-200 border-b-[4px] border-b-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-4xl">🔊</span>
                  <div>
                    <p className="font-bold text-gray-800">Luyện phát âm · Phonics IPA</p>
                    <p className="text-gray-400 text-xs mt-0.5">Mọi lứa tuổi · 9 cấp độ · 57 bài · AI chấm phát âm</p>
                  </div>
                  {section === 'phonics' && <span className="ml-auto text-green-500 text-xl">✓</span>}
                </div>
              </button>
            </div>

            <div className="flex gap-3 w-full">
              <button
                onClick={() => go(0)}
                className={cta('slate', 'flex-1')}
              >
                ← Quay lại
              </button>
              <button
                onClick={() => section && go(2)}
                disabled={!section}
                className={cta('indigo', 'flex-[2]')}
              >
                Tiếp theo →
              </button>
            </div>
          </div>
        )}

        {/* Step 2 — Quick tips + go */}
        {step === 2 && (
          <div className="flex flex-col items-center text-center gap-6 w-full">
            <Mascot shot="pose-cheer" size={200} priority className="mi-pop rounded-3xl shadow-md ring-4 ring-white" />
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-1">Sẵn sàng rồi!</h2>
              <p className="text-gray-400 text-sm">Một vài mẹo để học hiệu quả</p>
            </div>

            <div className="bg-white rounded-3xl p-5 w-full text-left space-y-3 border-2 border-slate-200 border-b-[4px] border-b-slate-300">
              {(section === 'kids'
                ? [
                    { icon: '📖', tip: 'Bắt đầu với Flashcard để ghi nhớ từ mới' },
                    { icon: '🎮', tip: 'Chơi ít nhất 3 game mỗi chủ đề để nhận 🏆' },
                    { icon: '🔄', tip: 'Ôn lại từ cũ trong Daily Review mỗi ngày' },
                  ]
                : section === 'phonics'
                ? [
                    { icon: '🔊', tip: 'Học từng âm IPA chuẩn quốc tế · 9 cấp độ từ cơ bản đến nâng cao' },
                    { icon: '🎤', tip: 'Luyện nói cùng AI — nhận điểm phát âm ngay lập tức' },
                    { icon: '📈', tip: 'Hoàn thành bài học trước → mở khoá bài tiếp theo' },
                  ]
                : [
                    { icon: '📄', tip: 'Đọc passage → học glossary → làm bài tập' },
                    { icon: '⭐', tip: 'Đạt 80% → topic được đánh dấu "mastered"' },
                    { icon: '🔄', tip: 'Review theo lịch SRS để nhớ lâu hơn' },
                  ]
              ).map(({ icon, tip }) => (
                <div key={tip} className="flex items-start gap-3">
                  <span className="text-xl flex-shrink-0">{icon}</span>
                  <p className="text-gray-600 text-sm leading-relaxed">{tip}</p>
                </div>
              ))}
            </div>

            <div className="w-full space-y-3">
              <button
                onClick={() => finish(section === 'academic' ? '/vocabwise' : '/kids')}
                className={cta('purple')}
              >
                {section === 'academic' ? '📚 Vào VocabWise Academic' : section === 'phonics' ? '🔊 Vào Phonics IPA' : '📖 Vào Daily'}
              </button>
              <button
                onClick={() => finish('/dashboard')}
                className="w-full text-gray-400 text-sm font-bold py-2"
              >
                Xem tất cả tính năng →
              </button>
            </div>
          </div>
        )}

        {/* Step dots */}
        <div className="flex gap-2 mt-8">
          {STEPS.map((_, i) => (
            <div key={i} className={`rounded-full transition-all duration-300 ${
              i === step ? 'w-6 h-2 bg-purple-500' : i < step ? 'w-2 h-2 bg-purple-300' : 'w-2 h-2 bg-gray-200'
            }`} />
          ))}
        </div>
      </div>
    </div>
  )
}
