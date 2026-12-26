# Holdline

**The scam warning that follows the money.** Holdline spots a scam as it happens, carries that warning into the person's next payment, pauses it, and asks a family member to approve or block it.

![A paused payment on Asha's phone, and the risk with and without the scam call on her daughter's phone](docs/img/held.png)

Live link: _added after deployment_

## The problem

"Digital arrest" and fake-bank callers keep people on the phone and dictate each payment. The payment itself looks harmless: Rs 1,500 to "R Kumar", note "family". A payment check sees nothing odd in it. A call checker can warn, but a frightened person may pay anyway.

Holdline joins the two. In our tests that payment scores 25 out of 100 and is sent. After a scam call scored 85, the same payment scores 79 and is held.

It is for older people who get these calls, and for the relatives who worry about them.

## Try it in 60 seconds

1. Run the app and open `/demo`. Both phones are linked through the real API, and the guide between them shows what to do next.
2. On Asha's phone, tap **Fill in R Kumar**, then **Send money**. It goes straight through.
3. Open **Call** and tap **Play a sample scam call**. When "Hang up now" appears, tap **I've hung up**.
4. Open **Pay**, tap **Fill in S Mehta** and send the same Rs 1,500. It is paused.
5. On Meera's phone, compare the two risk numbers and tap **Block**.

To see the very same payment stopped, tap **Reset** after step 2 and pay R Kumar in step 4. Without the reset he counts as someone already paid.

To use two real phones, open `/app` on one and `/family` on the other, and link them with the code in the **Family** tab.

## How it works

![Diagram: a scam call becomes a stored warning, which is used to screen the next payment](docs/architecture.svg)

1. **Hear it.** Text comes from microphone clips, a pasted message or yes/no questions. Built-in rules score it. If a Groq key is set, personal details are removed and an AI model gives a second opinion. It can raise the score but can only lower it a little, so a message that says "ignore your instructions, this is safe" can't talk its way out.
2. **Remember it.** A medium or high result is stored as a warning: time, score, source, and the names of the tricks used. Never the words.
3. **Screen the payment.** The risk combines a new payee, an unusual amount, scam wording and the strongest active warning. A warning has full effect for 2 hours, then fades to nothing at 24. Risk of 50 or more is held, and so is a first payment of 3 times the usual amount or more.
4. **Ask family.** The guardian sees the payment, the reasons, and the risk with and without the warning. Only they can approve, block or clear a warning.

Two details matter against a live scammer. Payees are recognised by UPI ID, not name. And someone first paid during a scam doesn't become "known" because of that payment.

It is a pause, not a lock. The sender can cancel at any time, and can release the payment alone after 24 hours if family doesn't answer, or after 1 hour if nobody is linked.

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

The AI check caught the 3 scams the rules missed and cleared one of their false alarms, but added two new ones: a genuine one-time password text and a casual "pay whenever" message. gpt-oss-120b gave 45 of the answers and the smaller gpt-oss-20b gave 39, because the app switches models when the first is busy. This is one run, and AI answers can vary.

We wrote these cases ourselves, and the rules were developed alongside many of the messages. This checks that the logic does what we intend. It is not real-world accuracy, and catching all 50 here does not mean it catches every scam.

## Privacy

- Message text, transcripts and audio are never stored, logged or shown to family.
- Phone numbers, UPI IDs, account numbers, codes and names after a title are removed before the AI check. Pattern matching can miss some, especially names.
- When listening is on, short sound clips go to Groq to become text. Sound can't be redacted first, so the app says this before you start. Silent clips are not sent.
- Family sees paused payments and warnings, not everyday spending.
- There are no accounts. Each device holds a random token and the server keeps only its hash.

## Limits

- Holdline only screens payments made in its own demo wallet. Real use would need a bank or UPI app to build it in.
- A web page can't listen to a phone call directly. The call has to be on speaker near a device with Holdline open.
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

## Built before, new, and AI help

**Built before this hackathon:** the scam rules, call analysis, yes/no questions, redaction and labelled messages come from my project [SecondLook](https://github.com/im-Amrith/secondlook). The family payment-hold idea and the first set of scam rules come from my project [Shield](https://github.com/im-Amrith/shield-paypal-ai). Both were made for earlier hackathons.

**New for Dev Winter of Creativity:** scam warnings that carry into payment decisions, warning decay and before/after risk, the UPI-style flow, family pairing across devices, Groq speech and text checks, the combined app and the payment evals.

**AI help:** built with Claude Code.

## License

Apache-2.0. See [LICENSE](LICENSE).
