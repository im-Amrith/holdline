# Holdline spec

Holdline carries a scam warning from a phone call into the person's next payment, and brings in family before the money leaves.

## The gap
A payment check sees only the payment. Rs 1,500 to "R Kumar", note "family", looks normal and scores 25 out of 100, even when a scammer on the phone dictated it. A call checker sees only the call, and a frightened person may pay anyway. Holdline joins the two.

## Flow
1. **Detect.** Rules score a call, message or screenshot. With a Groq key, AI gives a second opinion on redacted text.
2. **Remember.** A medium or high score becomes a warning: time, score, source and tricks. Never the words.
3. **Screen.** Payment risk combines new payee, unusual amount, scam wording and the warning, which fades over 24 hours. 50 or more is paused.
4. **Investigate.** If a warning is active or the rules paused the payment, the Guardian Agent runs.
5. **Ask family.** The guardian sees the briefing, the agent's steps and the reasons, then blocks or approves.

## Guardian Agent
| | |
|---|---|
| Runs when | A warning is active, or the rules paused the payment. Everyday and trusted payments skip it. |
| Can look up | The warning, payee history, usual amount, scam wording in the name and note |
| Can do | Ask the sender one question from a fixed list, brief family in English and Hindi |
| Can't do | Approve, release, clear a warning, or undo a pause made by the rules. No such tool exists. |
| Budget | 3 model requests per payment, 8 seconds a run. Then the built-in steps take over and the log says so. |
| Privacy | People are [SENDER] and [PAYEE]. The UPI ID isn't sent. The note is redacted first, which can miss a name. |

The answer is judged in code. A risky answer or "not sure" pauses the payment. Text from the model is rejected if it calls a payment safe or genuine, has a link, or contains a number that wasn't in the facts.

## Permissions
| Action | Protected person | Family |
|---|---|---|
| Pay, answer, cancel | Yes | No |
| Release after the wait | Yes | No |
| Approve, block, clear a warning, trust a payee | No | Yes |

## Not included
Real bank or UPI connections, listening inside a call without speaker mode, accounts, languages beyond English and Hindi.
