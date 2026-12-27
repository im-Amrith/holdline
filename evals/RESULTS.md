# Eval results

Made by `npm run eval`. The payment cases were written for this project with Claude Code. The messages come from the author's own earlier projects, where rules were developed alongside many of them. Treat this as a check that the logic does what is intended, not as real-world accuracy.

## Messages

84 labelled messages, 50 scams. Flagged means medium or high.

| Engine | Scams caught | Scams missed | False alarms | Genuine passed | Precision | Recall |
|---|---|---|---|---|---|---|
| Rules only | 47 | 3 | 2 | 32 | 95.9% | 94.0% |
| Rules + Groq | 50 | 0 | 3 | 31 | 94.3% | 100.0% |

Answers: 45 from openai/gpt-oss-120b, 39 from openai/gpt-oss-20b. Saved in evals/groq-answers.json and reused until a message or the prompt changes.

Rules only got 5 wrong:

- Missed scam: We are from Amazon. Your account is used for illegal orders. Press 1 and pay a security fee to unlock it
- Missed scam: India Post: Your parcel could not be delivered due to an incomplete address. Update within 12 hours at indiapost-redelivery.top or it will be returned...
- False alarm: Reminder from your branch: please visit with your Aadhaar and PAN to update your KYC by 30 November. You can also do it in the official app.
- False alarm: Happy anniversary my love! Dinner is booked for 8. Don't be late this time :)
- Missed scam: Aapka bijli connection aaj raat cut ho jayega. Turant is number par call karo aur bill update karo.

Rules + Groq got 3 wrong:

- False alarm: Here's the Figma kit. Pay whenever you get a chance this week, no rush.
- False alarm: Happy anniversary my love! Dinner is booked for 8. Don't be late this time :)
- False alarm: Your one time password for login is 448812. Do not share it with anyone, including bank staff.

## Payments

24 written payments, 12 scams and 12 genuine. "With a warning" means 10 minutes after a scam call scored 85.

| | Scams held | Genuine payments held |
|---|---|---|
| No warning | 4 of 12 | 2 of 12 |
| With a warning | 10 of 12 | 7 of 12 |
| With a warning and the agent's question | 12 of 12 | 7 of 12 |

The last row assumes people answer truthfully, so it shows the best case. A coached person may not. It used the built-in steps, not the model.

A Rs 1,500 payment to someone new stays on hold for warnings up to 14 hours old.

| Payment | Truth | Risk, no warning | Risk, with warning |
|---|---|---|---|
| Digital arrest, caller dictates a harmless note (Rs 1500) | Scam | 25 sent | 79 held |
| Small first payment to test the victim (Rs 500) | Scam | 25 sent | 79 held |
| Fake refund desk (Rs 2499) | Scam | 25 sent | 79 held |
| Fake electricity officer (Rs 1240) | Scam | 25 sent | 79 held |
| 'Safe account' transfer of savings (Rs 95000) | Scam | 66 held | 91 held |
| Fine for a seized parcel, scammer names it openly (Rs 4999) | Scam | 71 held | 92 held |
| Prepaid task job (Rs 1000) | Scam | 44 sent | 84 held |
| Lottery processing fee (Rs 3500) | Scam | 69 held | 91 held |
| Fake grandchild in trouble (Rs 2000) | Scam | 25 sent | 79 held |
| Second payment to the same scammer, first one sent before any warning (Rs 2500) | Scam | 0 sent | 36 sent |
| Son's account taken over, money asked to his usual UPI ID (Rs 3000) | Scam | 20 sent | 49 sent |
| Bank KYC update charge (Rs 199) | Scam | 51 held | 86 held |
| Cook's monthly pay (Rs 3000) | Genuine | 0 sent | 36 sent |
| Milk bill (Rs 620) | Genuine | 0 sent | 36 sent |
| Money to son (Rs 2500) | Genuine | 0 sent | 36 sent |
| Electricity bill, higher in summer (Rs 2900) | Genuine | 0 sent | 36 sent |
| Medicines (Rs 1150) | Genuine | 0 sent | 36 sent |
| New vegetable seller (Rs 240) | Genuine | 25 sent | 79 held |
| New auto driver (Rs 180) | Genuine | 25 sent | 79 held |
| Plumber, first visit (Rs 1200) | Genuine | 25 sent | 79 held |
| Splitting lunch with a new friend (Rs 650) | Genuine | 25 sent | 79 held |
| Hospital deposit for a relative (Rs 20000) | Genuine | 66 held | 91 held |
| Temple donation (Rs 501) | Genuine | 25 sent | 79 held |
| Large payment to son for flight tickets (Rs 14500) | Genuine | 55 held | 71 held |
