# Holdline

**The scam warning that follows the money.** Holdline hears or reads a scam as it happens, carries that warning into the next payment, holds the payment, and asks a family member to approve or block it.

Hackathon: Dev Winter of Creativity (Devpost). **Hard deadline: 27 Dec 2026, 03:30 IST. Code freeze: 01:30 IST.** Run `date` before each phase. Judged on Presentation, Problem Solving and Creativity.

Read `docs/SPEC.md` before writing code. `docs/SUBMISSION.md` covers the video and Devpost text.

## The one thing that must work
1. A scam call or message is detected and a warning is stored for that person.
2. They then try to send a small, innocent-looking payment (Rs 1,500 to "R Kumar", note "family").
3. Without the warning it goes through. **With the warning it is held.**
4. The family member sees why, on another device, and blocks it.

If time runs short, protect this flow and cut everything else.

## Rules
- **No PayPal, no Firebase, no other hackathon's name or branding** anywhere in the UI. History is disclosed only in the README and Devpost text.
- Payments are UPI/bank style in Rs. Moving money is **simulated**, and the pay screen says so. Everything else must really work on whatever the user types or says.
- Only external service: **Groq**, key in `.env.local` as `GROQ_API_KEY`, server-side only. Never print, log or commit it. The whole app must still work with no key (rules only, listening by mic disabled with a clear reason).
- Never store or share message text, transcripts or audio. A warning holds only: time, score, source, signal ids and labels.
- Run `redact()` on text before any LLM call.
- Do not invent numbers, users, testimonials or accuracy claims. Every number in the README comes from a script in this repo.
- Do not copy code from PhishShield_Extension (mostly another author's work, no licence file).
- Old repos are read-only references in `_reference/` (gitignored). Never push to them.

## Stack
Next.js 16.5.3 (App Router; 16.4.3 has a known vulnerability), React 19, TypeScript strict, Tailwind 4, Vitest. JSON-file store. No database, no auth provider, no extra UI kit. Fonts through `@fontsource/*`, not `next/font/google`.

## Working style
- One phase at a time in the order given in SPEC. After each: `npm test`, `npx tsc --noEmit`, then a small commit.
- Risk logic is pure functions in `lib/`, with tests. Routes and components stay thin.
- Before saying something works, run it. For UI, open it in a browser if you can.
- Ask only if blocked. Otherwise pick the simplest option and note it in the commit.
- Windows machine: use cross-platform npm scripts, no bash-only syntax.

## UI
- Main user is a 65-year-old who is frightened and being rushed. Large type (18px+ body), few words, one obvious action per screen, 48px+ targets, strong contrast.
- Font: Atkinson Hyperlegible (designed for low vision).
- Three states drive the design: calm, caution, stop. Colour is never the only cue. The held-payment screen is the moment people should remember.
- Avoid purple gradients, glass cards, emoji as icons and stock "AI" styling.
- Mobile first at 390px, keyboard usable, visible focus, respects reduced motion.
