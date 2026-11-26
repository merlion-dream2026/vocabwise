# CLAUDE.md — VocabWise

Prefs: `~/.claude/CLAUDE.md` + `~/ANDIE Personal/Claude/CLAUDE.md`. Chi tiết từng phần (bảng gating, data, routes, API, DB, scripts) → **`docs/claude-notes.md`** (đọc mục liên quan khi đụng tới).

## App
vocabwise.id.vn · Next.js 16 App Router (React 19) · TS · Tailwind · Supabase · Vercel. Auth: custom JWT (jose) + bcrypt, cookie `vk_session`. Env mẫu: `.env.example`.
3 phần: Phonics · **Daily** (code/route = `/kids`, biến `kids_full` — UI luôn ghi "Daily") · Academic (`/vocabwise`, bảng `vw_`).

## Lệnh
| | |
|---|---|
| Check rẻ per-edit | `npx tsc --noEmit` |
| Full gate trước commit | `npx tsc --noEmit && npm run lint && npm run test && npm run build` |
| Dev | `npm run dev` (port 3001) |
| E2E | `npm run e2e` (Playwright) |

**CI:** `.github/workflows/test.yml` chỉ chạy test + lint (không tsc/build) → giữ tsc + build local. Mỗi push `main` = 1 Vercel deploy ~100MB (quota 10GB team free) → commit local, push 1 lần cuối đợt khi Andie bảo.

## Gói + gating
- Giá, số bé, quota AI: **nguồn duy nhất `lib/plans.ts`**. Gating: **nguồn duy nhất `lib/planUtils.ts`** (bảng đầy đủ trong notes).
- Gate ở server bằng DB tươi (`getFamilyProfile()`), **không** dựa `session.plan` (JWT 30 ngày, có thể stale) hay UI ẩn. Client fetch `/api/auth/me` với `cache: 'no-store'`.
- ⚠️ `canAccessMyWords()`/`canAccessSRS()` luôn `true` — limit thật ở `getMyWordsLimit()`/`getSRSLimit()`.
- Plan values: `free · 1month · 3months · 6months · vip`. VIP: `plan_end_date` null, không trong `PAID_PLANS`, dùng `isVipPlan()` — code tự tính hết hạn phải xử lý VIP. Hết hạn = chỉ xem, không chặn đăng nhập.

## Data — gotchas
- Daily: **sửa `/data/words/{level}.json` rồi chạy `node scripts/split-words-per-topic.js`**; không sửa file tách `/data/words/{level}/{topicId}.json`. Runtime không đọc `/data/words.json`.
- Word Plans `/data/word-plans/*.csv` = nguồn duy nhất — **đọc CSV trước khi tạo/sửa JSON content**.
- Icon từ: luôn qua `WordIcon`, không in `{w.emoji}`. KHÔNG chạy lại `scripts/patch-emojis*`.
- Phonics / Word Stress: đọc qua API có gate, **không import JSON vào client component**.
- Mascot: chỉ thêm ảnh qua map `lib/mascots.ts`, không hardcode path.

## Bảo mật / API
- Helper `lib/api.ts`: `serverError(err)` (không trả `error.message`), `hasBearer()` cho cron, `isAdminRequest()`. Supabase service-role: chỉ import từ `lib/supabaseServer.ts`.
- Đổi/reset mật khẩu → `bumpSessionVersion()`; token mới nhúng `sv`. Token có `kind` family/admin.
- Login không lộ SĐT tồn tại (mọi lỗi cùng 1 câu). Username = SĐT digits, lowercase. `vw_user_*_progress.family_id` là TEXT, không UUID.
- Email/push không pushy (giới hạn 1 email chăm sóc/3 ngày). **Thêm loại email mới → hỏi Andie trước.**

---
*Cập nhật: 26/11/2026*
