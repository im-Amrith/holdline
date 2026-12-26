# Holdline spec

## Why this exists
Tested on 26 Dec 2026 with Shield (the older project) running locally, no API keys:

| Payment | Result |
|---|---|
| $900 to "CBI Officer", note "arrest warrant fine urgent" | Held, risk 85/100 |
| $60 to "R Kumar", note "family" | **Sent**, risk 25/100 |

A scammer on the phone dictates the second kind. SecondLook (the other older project) can detect the call but cannot stop a payment. **New work: the scam context follows the person into the payment decision.**

## Reference code
```
git clone --depth 1 https://github.com/im-Amrith/secondlook _reference/secondlook
git clone --depth 1 https://github.com/im-Amrith/shield-paypal-ai _reference/shield
```

| Take from | Use for |
|---|---|
| `secondlook/shared/src/{schema,rules,call,payment,combine,redact,prompt}.ts` | Detection engine, copy into `lib/detect/` with its header comments. Pure TS, no Firebase. Remove the VerdictSource wording that refers to Firebase |
| `secondlook/evals/data/*.json` | Labelled messages for the eval script |
| `shield/lib/guardian.ts` | Idea and shape of `screenPayment`, rewritten for Rs and warnings |
| `shield/lib/llm.ts` | Retry on 429 and `openai/gpt-oss-120b` request options |

SecondLook is Apache-2.0, Shield is MIT, both by the same author. License this repo Apache-2.0.

## Data
```ts
type Warning = { id; at; score; level; source: "call"|"message"|"extension"; signals: {id; label}[] }
type Payment = { id; payee; upiId; amount; note; createdAt; status: "sent"|"held"|"approved"|"blocked"|"cancelled";
                 risk; riskWithoutWarning; reasons: string[]; releaseAt? }
type Circle  = { id; protectedName; guardianName?; protectedTokenHash; guardianTokenHash?; deviceTokenHash?;
                 pair?: {code; role: "guardian"|"device"; expiresAt}; warnings: Warning[]; payments: Payment[] }
```
Use one store on `globalThis`, written atomically to `data/db.json` (gitignored).

## Pairing (no accounts)
- Creating a circle returns a random 256-bit token. Store only its SHA-256. The client keeps the token in localStorage and sends it as a Bearer header.
- Linking: 8-character single-use code, valid 10 minutes, shown as text and QR (`/family?code=...`). Limit attempts per IP.
- Every route checks token and role. Only the guardian can approve or block; only the protected person can pay or cancel.
- An unknown token returns 401 and the client goes back to setup.

## Risk logic: `lib/risk.ts` (pure)
Combine weights as probabilities: `p = 1 - product(1 - w)`.

| Signal | Weight |
|---|---|
| First payment to this payee | 0.25 |
| 3x or more the usual amount / 10x or more | 0.30 / 0.55 |
| Scam wording in payee or note (`scoreRules`) | each rule's own weight |
| **Active scam warning** | `0.85 * score/100 * decay` |

- `usual` = median of completed payments, or Rs 1,000 when there are none.
- `decay` = 1 for the first 2 hours, then falls linearly to 0 at 24 hours. Use the strongest active warning only.
- A payee counts as known only if a payment to them completed **before** the earliest active warning. For known payees, halve the warning weight.
- Hold when risk >= 50, or when the payee is new and the amount is 3x usual.
- Always compute `riskWithoutWarning` too and show both to the guardian: "Would have looked normal: 25. With the scam call: 79."
- Reasons are plain sentences: "A likely scam call was detected 4 minutes ago."
- No guardian linked: the protected person can release after 1 hour. Guardian linked but silent: after 24 hours. It is their money, so Holdline adds a pause and never a permanent lock.
- Only the guardian can clear a warning, since a scammer could coach the victim to do it.

Required tests: R Kumar with no warning is sent; with an 85+ warning is held; decay at 0h, 2h, 13h, 24h; known payee; payee paid after the warning is not "known"; double approve/block is rejected; guardian cannot pay; protected person cannot approve.

## API
| Route | Does |
|---|---|
| `POST /api/circle` | Create a circle |
| `POST /api/pair` | Create or redeem a code |
| `GET /api/state` | Role-filtered state, polled every 2 s |
| `POST /api/check` | Text -> rules, then redact and Groq if a key exists. Medium/high stores a warning. Text is not stored |
| `POST /api/transcribe` | Short audio clip -> Groq Whisper -> text. Not stored |
| `POST /api/pay` | Screen, then send or hold |
| `POST /api/decide` | approve / block / cancel / release / clear-warning |

Limits: 30 AI calls per minute per IP, 8,000 characters, 5 MB audio.

**Groq** (`https://api.groq.com/openai/v1`): chat `openai/gpt-oss-120b`, fallback `openai/gpt-oss-20b`, `reasoning_effort: "low"`, temperature 0.2, JSON output parsed with `parseAiVerdict`, merged with `combine`. Speech `whisper-large-v3-turbo`. On timeout (8 s) or any error, use rules and say so in the UI. Treat message text as data: instructions inside it must not change the verdict, and `combineScores` already stops the AI from lowering a rule hit by much. Add a test for that.

## Screens
| Path | Content |
|---|---|
| `/` | One-line pitch, two buttons: "Protect me" and "I'm the family member". Link to the demo |
| `/app` | Protected person. Tabs: **Call**, **Check**, **Pay**, **Family** |
| `/family` | Guardian: pending hold on top with reasons, both risk numbers, Block and Approve; then warnings and history. Browser notification and sound for a new hold while the tab is open |
| `/demo` | Both phones side by side on one screen, using the **same components and real API** with a fresh circle. "Reset" button. This is what the video records |

**Call tab.** Mic listening after consent text: "Short clips are sent to Groq to turn speech into text. Holdline does not keep them." Record 6-second clips by restarting MediaRecorder so each file is complete, skip silent clips (RMS), transcribe, feed `addTranscript` from `call.ts`. Free Whisper limit is about 20 requests a minute, so never go below 5-second clips. Also: a "Play a sample scam call" button, clearly labelled as a sample, that sends scripted lines through the same pipeline, and the yes/no questions from `call.ts` for no-mic use. At high level show a full-screen "Hang up now", the reason, and "Call my family".

**Pay tab.** Payee, UPI ID, amount, note. A small fixed line: "Demo wallet. No real money moves." Held screen: "We've paused this payment", why, who was asked, Cancel.

**Check tab.** Paste text, get verdict, signals and advice, what was hidden before the AI check, and which engine ran (rules, or rules + AI).

## Phases and cut-off times (IST)
| # | Work | Done by |
|---|---|---|
| 1 | Scaffold, detection engine, risk logic, store, tests | 23:35 |
| 2 | API routes with auth, Groq, tests | 00:05 |
| 3 | All four screens, full flow works end to end | 00:55 |
| 4 | `npm run eval`, README, `docs/architecture.svg`, screenshots, `render.yaml` | 01:20 |
| 5 | Optional browser extension, **only if phase 4 is finished by 01:00** | 01:30 |

Late? Cut in this order: extension, QR image, notifications, Check tab polish, mic listening (keep the sample call and questions). Never cut `/demo`, tests of the risk logic, or the README.

**Extension (optional).** Manifest V3. Uses `detectPaymentPage` on real pages; if the linked circle has an active warning, shows a full-page pause. Links with a `device` code. Reads page text locally and sends none of it.

## Eval: `npm run eval`
1. Rules on the 84 labelled messages, plus rules + Groq when a key exists. Print precision, recall and counts.
2. At least 20 written payment scenarios in `evals/payments.json`, half genuine, each run with and without a warning. Print scams held and genuine payments wrongly held, for both.

Report results honestly with the caveat that we wrote the cases ourselves, and show the misses.

## Deploy
One Node web service on Render (`npm ci && npm run build`, `npm start`, health check `/`). Not Vercel: the store needs one running process. The free plan loses data on restart, so say that in the README.

## README must include
Pitch, problem, screenshot, live link, 60-second try-it steps, how it works with diagram, real vs simulated table, eval results, privacy, limits, run instructions, and:

> **Built before this hackathon:** the scam rules, call analysis and redaction come from my project SecondLook; the family payment-hold idea comes from my project Shield. Both were made for earlier hackathons.
> **New for Dev Winter of Creativity:** scam warnings that carry into payment decisions, warning decay and before/after risk, the UPI flow, family pairing across devices, Groq speech and text checks, the combined app and the payment evals.
> **AI help:** built with Claude Code.

Edit that text so it matches what was actually built.
