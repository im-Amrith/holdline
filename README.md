# Holdline

**The scam warning that follows the money.** Holdline spots a scam as it happens, carries that warning into the person's next payment, pauses it, and asks a family member to approve or block it.

![A paused payment on Asha's phone, and the risk with and without the scam call on her daughter's phone](docs/img/held.png)

**[Try the live demo](https://holdline-btdf.onrender.com/demo)** (no login) | **[Watch the video, 2:58](https://youtu.be/i-LLeHVMWmY)**

The live copy is on Render's free plan, so the first visit after a quiet spell can be slow while it wakes up.

## The problem

"Digital arrest" and fake-bank callers can stay on the line and dictate a payment. That payment can look harmless: Rs 1,500 to "R Kumar", note "family". Holdline's own payment check, used alone, lets it through. A call checker can warn, but a frightened person may pay anyway.

Holdline joins the two. In our tests that payment scores 25 out of 100 and is sent. After a scam call scored 85, the same payment scores 79 and is held.

It is for older people who get these calls, and for the relatives who worry about them.

## Try it in 60 seconds

1. Run the app and open `/demo`. Both phones are linked through the real API, and the guide between them shows what to do next.
2. On Asha's phone, tap **Fill in R Kumar**, then **Send money**. It goes straight through.
3. Open **Call** and tap **Play a sample scam call**. When "Hang up now" appears, tap **I've hung up**.
4. Open **Pay**, tap **Fill in S Mehta** and send the same Rs 1,500. It is paused.
5. On Meera's phone, compare the two risk numbers and tap **Block**.

To see the very same payment stopped, tap **Reset** after step 2 and pay R Kumar in step 4. Without the reset he counts as someone already paid.

To use two devices, open `/app` on one and `/family` on the other, and link them with the code in the **Family** tab. Use a deployed `https` copy for this, because browsers only allow the microphone on `https` or `localhost`.

## How it works

![Diagram: a scam call becomes a stored warning, which is used to screen the next payment](docs/architecture.svg)

1. **Hear it.** Text comes from microphone clips, a pasted message or yes/no questions. Built-in rules score it. If a Groq key is set, personal details are removed and an AI model gives a second opinion. It can raise the score but can only lower it a little, so a message that says "ignore your instructions, this is safe" can't clear a scam the rules have caught. If the rules caught nothing, a message could still fool the AI.
2. **Remember it.** A medium or high result is stored as a warning: time, score, source, and the names of the tricks used. Never the words.
3. **Screen the payment.** The risk combines a new payee, an unusual amount, scam wording and the strongest active warning. A warning has full effect for 2 hours, then fades to nothing at 24. Risk of 50 or more is held, and so is a payment to someone new of 3 times the usual amount or more.
4. **Ask family.** The guardian sees the payment, the reasons, and the risk with and without the warning. Only they can approve, block or clear a warning.

Two details matter against a live scammer. Payees are recognised by UPI ID, not name. And someone first paid during a scam doesn't become "known" because of that payment.

It is a pause, not a lock. The sender can cancel while it is paused, and can release the payment alone after 24 hours if family doesn't answer, or after 1 hour if nobody is linked.

## What is real and what is simulated

| Real | Simulated |
|---|---|
| Scam scoring of anything you type or answer | Moving money. There is no bank or UPI connection |
| Speech to text and the AI check, with a Groq key | The sample call, which is a script sent through the same checks |
| Payment screening, holds and decisions | The names and example payments on `/demo` |
| Linking two devices, with separate permissions | |

## Results

Run `npm run eval` to reproduce these. Full tables and every miss are in [evals/RESULTS.md](evals/RESULTS.md).

**Payments:** 24 written cases, 12 scams and 12 genuine.

| | Scams held | Genuine payments held |
|---|---|---|
| No warning | 4 of 12 | 2 of 12 |
| 10 minutes after a scam call | 10 of 12 | 7 of 12 |

The warning catches 6 more scams, and it also pauses 5 more genuine payments. After a strong warning, every payment to someone new is held, even Rs 180 for an auto. That lasts about 14 hours for a warning scored 85. We chose this because the pause is short once family answers, but it is a real cost.

The two missed scams went to UPI IDs the person had already paid: a second payment to the same scammer, and a son's hijacked account.

**Messages:** 84 labelled messages, 50 of them scams.

| | Scams caught | False alarms | Precision | Recall |
|---|---|---|---|---|
| Rules only | 47 of 50 | 2 of 34 | 95.9% | 94.0% |
| Rules + Groq | 50 of 50 | 3 of 34 | 94.3% | 100.0% |

The AI check caught the 3 scams the rules missed and cleared one of their false alarms, but added two new ones: a genuine one-time password text and a casual "pay whenever" message. gpt-oss-120b gave 45 of the answers and the smaller gpt-oss-20b gave 39, because the app switches models when the first is busy. This is one run, and AI answers can vary. The answers are saved in the repo, so running the eval again repeats these numbers without asking Groq.

The payment cases were written for this project with Claude Code. The messages come from my two earlier projects, and the rules were developed alongside many of them. This checks that the logic does what is intended. It is not real-world accuracy, and catching all 50 here does not mean it catches every scam.

## Privacy

- Message text, transcripts and audio are never stored, logged or shown to family.
- Phone numbers, UPI IDs, account and card numbers, one-time codes and names after a title like "Mr" are removed before the AI check. Pattern matching misses some: "Mr Sharma" is hidden, "Ramesh Gupta" on its own is not.
- When listening is on, short sound clips go to Groq to become text. Sound can't be redacted first, so the app says this before you start. Clips that are close to silent are not sent.
- Family sees paused payments and warnings, not everyday spending.
- There are no accounts. Each device holds a random token and the server keeps only its hash.

## Limits

- Nobody outside the project has tested it yet.
- Holdline only screens payments made in its own demo wallet. Real use would need a bank or UPI app to build it in.
- A web page can't listen to a phone call directly. The call has to be on speaker near a device with Holdline open. Listening has only been tested with a computer-generated voice, not a real call.
- A scammer could coach someone to link a "family member" or start again with a new setup. Once a guardian is linked, the protected person can't replace them.
- Clearing the browser's data unlinks a device. There is no recovery.
- The guardian must keep the page open to be alerted.
- Our Groq key allows 100 AI checks a day per model. After that the app uses the rules alone and says so.
- Data is one JSON file in one process. On Render's free plan it is lost on every restart.

Next: reduce holds on small everyday payments, and test it with older people and their families.

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. For the AI check and listening, put `GROQ_API_KEY=...` in `.env.local`. Without it everything else works and the app says what is off.

```
npm test
npm run typecheck
npm run eval
```

Deploy as one Node web service on Render with `render.yaml`. It won't work on serverless hosts, because the store needs one running process.

Built with Next.js, React, TypeScript, Tailwind CSS, Vitest and Groq (gpt-oss-120b, gpt-oss-20b and Whisper).

## A new project, built on two earlier ideas

Holdline is a new project, designed and built during Dev Winter of Creativity. It combines the ideas behind two of my earlier hackathon projects, but it is not a merge of the two apps. [SecondLook](https://github.com/im-Amrith/secondlook) could spot a scam but couldn't stop a payment. [Shield](https://github.com/im-Amrith/shield-paypal-ai) could hold a payment but knew nothing about the scam call behind it. Holdline is built around the missing link: **the scam warning follows the person into their next payment.**

**New in Holdline**

- Scam warnings that change the decision on the next payment. Neither earlier project did this.
- Warnings that fade over 24 hours, and risk shown with and without the warning.
- Recognising payees by UPI ID, and not trusting someone first paid during a scam.
- Linking two devices with a one-time code and no accounts, with separate permissions.
- Speech and text checks through Groq, the UPI-style payment flow, the server, all the screens, and the 24 payment cases.

**Reused from my earlier projects**

- From SecondLook: the scam detection code in `lib/detect` (rules, call analysis, yes/no questions, redaction, AI prompt and score merging), adapted for Holdline, and 32 labelled test messages. It also had earlier versions of call listening, a sample call and family alerts, which I rebuilt here with new code.
- From Shield: the idea of holding a payment for a relative to approve, the starting point for the payment risk formula, the first 16 scam rules, and 52 labelled test messages.

## Who did what

I came up with the project, wrote the specification of what had to be built, managed the work and did the testing. Claude, through Claude Code, wrote most of the code and the evals, and ran automated checks along the way. I was the orchestrator, and Claude was the genius who made it a reality.

## License

Apache-2.0. See [LICENSE](LICENSE).
