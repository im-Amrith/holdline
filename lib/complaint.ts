// The complaint draft for someone who already paid. Filled in by code from stored facts, so nothing
// in it can be invented. Unknown details stay as blanks for the person to complete.
import { signalHi, type Lang } from "./i18n";
import type { Payment, Warning } from "./types";

const BLANK = "____________";

export function complaintDraft(p: Payment | null, warnings: Warning[], lang: Lang): string {
  const when = p ? new Date(p.decidedAt ?? p.createdAt).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" }) : BLANK;
  const amount = p ? `Rs ${p.amount.toLocaleString("en-IN")}` : `Rs ${BLANK}`;
  // Only a warning from the day before the payment, or soon after, belongs in the same complaint.
  const w = p ? warnings.find((x) => Math.abs((p.decidedAt ?? p.createdAt) - x.at) < 86_400_000) : warnings[0];
  const tricks = w ? [...new Set(w.signals.map((s) => s.label))] : [];
  if (lang === "hi")
    return [
      "विषय: ऑनलाइन धोखाधड़ी की शिकायत",
      "",
      `मुझे लगता है कि मेरे साथ धोखा हुआ है। मैंने ${amount} भेजे।`,
      "",
      `तारीख और समय: ${when}`,
      `किसे भेजे: ${p?.payee ?? BLANK}`,
      `उनकी UPI ID: ${p?.upiId ?? BLANK}`,
      `लेन-देन नंबर (UTR): ${BLANK}`,
      `मेरा बैंक: ${BLANK}`,
      `ठग का फ़ोन नंबर: ${BLANK}`,
      ...(w ? ["", `संपर्क कैसे किया: ${w.source === "call" ? "फ़ोन कॉल" : "मैसेज"}`] : []),
      ...(tricks.length ? ["इस्तेमाल की गई चालें:", ...tricks.map((s) => `- ${signalHi(s)}`)] : []),
      "",
      "कृपया इस भुगतान को रोकने और जाँच करने में मदद करें।",
    ].join("\n");
  return [
    "Subject: Complaint about an online payment scam",
    "",
    `I believe I was tricked into sending ${amount}.`,
    "",
    `Date and time: ${when}`,
    `Paid to: ${p?.payee ?? BLANK}`,
    `Their UPI ID: ${p?.upiId ?? BLANK}`,
    `Transaction number (UTR): ${BLANK}`,
    `My bank: ${BLANK}`,
    `Phone number the scammer used: ${BLANK}`,
    ...(w ? ["", `How they reached me: ${w.source === "call" ? "phone call" : "message"}`] : []),
    ...(tricks.length ? ["Tricks they used:", ...tricks.map((s) => `- ${s}`)] : []),
    "",
    "Please help me stop this payment and look into it.",
  ].join("\n");
}
