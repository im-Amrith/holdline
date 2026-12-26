# Devpost submission

**Name:** Holdline

**Tagline:** The scam warning that follows the money

**Main theme:** Cybersecurity & Digital Privacy. Also AI & Machine Learning, and Financial Technology.

**Built with:** Next.js, React, TypeScript, Tailwind CSS, Groq, gpt-oss-120b, Whisper, Vitest, Render

**Links:**

- Live app: https://holdline-btdf.onrender.com/demo
- Video: https://youtu.be/i-LLeHVMWmY
- Code: https://github.com/im-Amrith/holdline

---

## The problem

A scammer pretending to be the police calls a 65-year-old. They say she is under "digital arrest", that she must not tell her family, and that she must send Rs 1,500 to "R Kumar" with the note "family".

Nothing about that payment looks wrong. The amount is small and the note is friendly. The danger is in the phone call, and the payment app never heard it.

A scam detector can warn her. But a frightened person who has been told to stay on the line may pay anyway.

## What Holdline does

Holdline carries the warning from the call to the payment.

1. **It spots the scam.** It listens to a call on speaker, checks a pasted message, or asks a few yes/no questions. When the signs are strong, it fills the screen with "Hang up now".
2. **It remembers.** It stores a warning with the time, the score and the tricks used, never the words.
3. **It pauses the payment.** The same Rs 1,500 that would have gone straight through is now held. Her money stays where it is.
4. **It asks her family.** Her daughter sees the payment on her own phone, why it was paused, and the risk with and without the scam call. She taps Block or Approve.

In our test, that payment scores 25 out of 100 on its own and 79 after a scam call scored 85. Holdline pauses payments from 50. In the video the sample call scores higher, so the payment reaches 86.

## Who it is for

Older people who get these calls, and the relatives who worry about them. The app uses large type, few words and one main action per screen. Colour is never the only signal.

## How it works

- **Rules first.** Built-in scam patterns score the text, so checks still work with no AI key.
- **Then AI.** With personal details removed, gpt-oss-120b on Groq gives a second opinion. It can raise the score but only lower it slightly, so a message can't talk the AI out of a scam the rules have caught. If Groq is slow or busy, the app uses the rules and says so.
- **Speech.** Whisper on Groq turns 6-second clips into text. Holdline doesn't keep the clips or the text.
- **Payment risk.** It combines a new payee, an unusual amount, scam wording and the active warning. The warning is at full strength for 2 hours and fades to nothing at 24.
- **Built for a live scammer.** Payees are recognised by UPI ID, not name. Someone first paid during a scam does not become trusted. Only the family member can clear a warning.
- **A pause, not a lock.** It is her money. If family doesn't answer, she can send it herself after 24 hours, or after 1 hour if nobody is linked.

## What makes it different

A payment check sees only the payment, and a scam detector sees only the call. Holdline uses what happened on the call to judge the payment that follows, and shows the family member exactly how much it mattered.

## Results

| 24 written payments | Scams held | Genuine payments held |
|---|---|---|
| No warning | 4 of 12 | 2 of 12 |
| 10 minutes after a scam call | 10 of 12 | 7 of 12 |

The warning catches 6 more scams, and it also pauses 5 more genuine payments. After a strong warning, every payment to someone new waits for family. That is a real cost, and reducing it is the next job.

| 84 labelled messages, 50 scams | Scams caught | False alarms |
|---|---|---|
| Rules only | 47 | 2 of 34 |
| Rules + Groq | 50 | 3 of 34 |

These are small sets. The payment cases were written for this project, and the rules were developed alongside many of the messages. They show that the logic does what is intended, not how accurate it would be in real life. Every miss is listed in the repository.

## Privacy

Message text, transcripts and audio are never stored or shown to family. Family sees paused payments and the names of the tricks used, not everyday spending. There are no accounts or passwords. Two devices are linked with a one-time code.

## Real and simulated

Scam checks, speech to text, payment screening, holds, and linking two devices all work on whatever you type or say. Moving money is simulated, and the app says so. The sample scam call is a script that goes through the same checks as a real one.

## Challenges

- **Holding the right payments.** A warning strong enough to stop a scammer's small payment also stops a genuine one to a new vegetable seller. I chose a short pause that family can end, and I report the cost.
- **Not trusting the AI too much.** While testing a message that told the AI to call it safe, the score held, but the AI's "this is safe" explanation still reached the screen. Now its words are only shown when they agree with the final result.
- **Designing for fear.** The first version showed a page of checkboxes. Now it asks one large question at a time and stops as soon as the answer is clear.

## Status and what's next

This is a working prototype. It only screens payments in its own demo wallet, and nobody outside the project has tested it yet. Listening has been tested with a computer-generated voice, not a real call.

Next:

- Reduce holds on small everyday payments.
- Test it with older people and their families.
- Explore how a bank or UPI app could use the same warning, since they are the ones who can pause real money.

## A new project, built on two earlier ideas

Holdline is a new project, designed and built during Dev Winter of Creativity. It combines the ideas behind two of my earlier hackathon projects, but it is not a merge of the two apps. SecondLook could spot a scam but couldn't stop a payment. Shield could hold a payment but knew nothing about the scam call behind it. Holdline is built around the missing link: **the scam warning follows the person into their next payment.**

**New in Holdline**

- Scam warnings that change the decision on the next payment. Neither earlier project did this.
- Warnings that fade over 24 hours, and risk shown with and without the warning.
- Recognising payees by UPI ID, and not trusting someone first paid during a scam.
- Linking two devices with a one-time code and no accounts, with separate permissions.
- Speech and text checks through Groq, the UPI-style payment flow, the server, all the screens, and the 24 payment cases.

**Reused from my earlier projects**

- From SecondLook: the scam detection code (rules, call analysis, yes/no questions, redaction, AI prompt and score merging), adapted for Holdline, and 32 labelled test messages. It also had earlier versions of call listening, a sample call and family alerts, which I rebuilt here with new code.
- From Shield: the idea of holding a payment for a relative to approve, the starting point for the payment risk formula, the first 16 scam rules, and 52 labelled test messages.

## About the video

The narrator and the caller are computer-generated voices. The app was filmed with AI answers recorded earlier from the live app for the same lines, so it shows real answers but not a live AI connection.

## Who did what

I came up with the project, wrote the specification of what had to be built, managed the work and did the testing. Claude, through Claude Code, wrote most of the code and the evals, and ran automated checks along the way. I was the orchestrator, and Claude was the genius who made it a reality.
