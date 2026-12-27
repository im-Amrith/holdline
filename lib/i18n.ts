// English is the key; Hindi is looked up. Anything missing falls back to English.
export type Lang = "en" | "hi";

const SIGNALS: Record<string, string> = {
  "Asks for a payment with no protection": "ऐसा भुगतान माँगना जो वापस नहीं हो सकता",
  "Asks for a code or password": "OTP, कोड या पासवर्ड माँगना",
  "Overpayment or refund-the-difference": "ज़्यादा पैसे भेजकर वापस माँगना",
  "Gift cards or crypto": "गिफ़्ट कार्ड या क्रिप्टो",
  "Claims to be police, court or government": "पुलिस, कोर्ट या सरकारी अफ़सर होने का दावा",
  "Claims to be police, court, bank or government": "पुलिस, कोर्ट, बैंक या सरकारी अफ़सर होने का दावा",
  "Prize or lottery": "इनाम या लॉटरी",
  "Romance and money": "प्यार की बातें और पैसे",
  "Threat to cut a service": "सेवा बंद करने की धमकी",
  "Easy-money job offer": "आसान कमाई वाली नौकरी",
  "Suspicious link": "संदिग्ध लिंक",
  "Third-party \"agent\" or courier": "अनजान एजेंट या कूरियर",
  "Pay upfront / fee first": "पहले फ़ीस या पैसे माँगना",
  "Pressure to act fast": "जल्दी करने का दबाव",
  "Moves you to another app": "दूसरे ऐप पर ले जाना",
  "Can't meet or be checked": "मिलने या जाँच से बचना",
  "Too good to be true": "बहुत ज़्यादा फ़ायदे का लालच",
  "Tells you to keep it secret": "बात छिपाने को कहना",
  "\"Digital arrest\" or video-call custody": "\"डिजिटल अरेस्ट\" या वीडियो कॉल पर रोके रखना",
  "Says your account will be blocked": "खाता बंद होने की धमकी",
  "Asks you to move money to a \"safe\" account": "\"सुरक्षित\" खाते में पैसे भेजने को कहना",
  "Asks you to install an app or share your screen": "ऐप डालने या स्क्रीन दिखाने को कहना",
  "Asks you to send money": "पैसे भेजने को कहना",
  "Asks you to send or move money": "पैसे भेजने को कहना",
  "Asks for a code or an app": "कोड माँगना या ऐप डलवाना",
  "Someone on a call is telling you to pay": "कॉल पर कोई पैसे भेजने को कह रहा है",
};
export const signalHi = (label: string) => SIGNALS[label] ?? label;

const HI: Record<string, string> = {
  ...SIGNALS,
  // Shared
  Call: "कॉल", Check: "जाँच", Pay: "भुगतान", Family: "परिवार", Sections: "भाग",
  Yes: "हाँ", No: "नहीं", "Not sure": "पक्का नहीं", Done: "ठीक है", Stop: "रोकें", "Go back": "वापस जाएँ", Close: "बंद करें",
  "Read aloud": "पढ़कर सुनाएँ", "Stop reading": "पढ़ना बंद करें",
  "Can't reach Holdline. Trying again.": "Holdline से संपर्क नहीं हो रहा। फिर कोशिश कर रहे हैं।",
  "Opening Holdline": "Holdline खुल रहा है",
  // Status band
  "Scam warning is on": "धोखाधड़ी की चेतावनी चालू है", "Be careful today": "आज सावधान रहें", "No scam warnings": "कोई चेतावनी नहीं",
  "From a call, {ago}. Risky payments will pause.": "कॉल से, {ago}। जोखिम वाले भुगतान रुकेंगे।",
  "From a message, {ago}. Risky payments will pause.": "मैसेज से, {ago}। जोखिम वाले भुगतान रुकेंगे।",
  // Call tab
  "Is a call worrying you?": "क्या कोई कॉल आपको परेशान कर रहा है?", "Start listening": "सुनना शुरू करें",
  "Put the call on speaker first. Short clips are sent to Groq to turn speech into text. Holdline does not keep them.": "पहले कॉल को स्पीकर पर रखें। आवाज़ को लिखने के लिए छोटे टुकड़े Groq को भेजे जाते हैं। Holdline इन्हें नहीं रखता।",
  "Answer questions instead": "इसके बजाय सवालों के जवाब दें", "Answer {n} quick questions": "{n} छोटे सवालों के जवाब दें",
  "Listening is off because the speech service isn't set up here.": "सुनना बंद है, क्योंकि यहाँ आवाज़ की सेवा चालू नहीं है।",
  "Play a sample scam call": "धोखाधड़ी का नमूना कॉल सुनें", "Made up, but its warning can still pause your payments.": "यह बनाया हुआ है, फिर भी इसकी चेतावनी भुगतान रोक सकती है।",
  "Playing a sample call": "नमूना कॉल चल रहा है", "Listening to your call": "आपका कॉल सुन रहे हैं",
  "Put the call on speaker. What the caller says will show here.": "कॉल को स्पीकर पर रखें। सामने वाले की बात यहाँ दिखेगी।",
  "Question {n} of {all}": "सवाल {n} / {all}", "Scam signs": "धोखे के संकेत",
  "Hang up now": "अभी फ़ोन काटें", "Call {name}": "{name} को फ़ोन करें", "Call my family": "परिवार को फ़ोन करें", "I've hung up": "मैंने फ़ोन काट दिया", "I already paid": "मैंने पैसे भेज दिए हैं",
  "Is someone on the phone or a video call telling you to make this payment?": "क्या फ़ोन या वीडियो कॉल पर कोई यह पैसे भेजने को कह रहा है?",
  "Do they say they're from the police, CBI, customs, a court, or your bank?": "क्या वे खुद को पुलिस, CBI, कस्टम, कोर्ट या बैंक का बताते हैं?",
  "Do they say you're under arrest, or that you must stay on a video call?": "क्या वे कहते हैं कि आप गिरफ़्तार हैं, या वीडियो कॉल पर बने रहना होगा?",
  "Did they tell you not to tell your family, or not to hang up?": "क्या उन्होंने परिवार को न बताने या फ़ोन न काटने को कहा?",
  "Are they asking you to send money, or move it to a \"safe\" account?": "क्या वे पैसे भेजने, या \"सुरक्षित\" खाते में डालने को कह रहे हैं?",
  "Are they asking for an OTP, PIN or password, or to install an app?": "क्या वे OTP, PIN या पासवर्ड माँग रहे हैं, या ऐप डालने को कह रहे हैं?",
  "Are they rushing you, or threatening something bad if you don't act now?": "क्या वे जल्दी करा रहे हैं, या डरा रहे हैं कि अभी न किया तो बुरा होगा?",
  "There is no such thing as a \"digital arrest\". Real police never arrest anyone on a video call. Hang up.": "\"डिजिटल अरेस्ट\" जैसा कुछ नहीं होता। असली पुलिस वीडियो कॉल पर किसी को गिरफ़्तार नहीं करती। फ़ोन काट दें।",
  "No police, court or bank ever asks you to move money to a \"safe\" account. Don't transfer anything.": "पुलिस, कोर्ट या बैंक कभी \"सुरक्षित\" खाते में पैसे भेजने को नहीं कहते। कुछ भी न भेजें।",
  "Never tell anyone a code, OTP, PIN or password, not even someone who says they're from the bank.": "OTP, PIN, कोड या पासवर्ड किसी को न बताएँ, बैंक का बताने वाले को भी नहीं।",
  "Don't install any app or share your screen because a caller asked you to.": "कॉल करने वाले के कहने पर कोई ऐप न डालें और स्क्रीन न दिखाएँ।",
  "Someone on the phone is telling you to pay. That's how most scams work. Hang up first, then decide.": "फ़ोन पर कोई पैसे भेजने को कह रहा है। ज़्यादातर धोखे ऐसे ही होते हैं। पहले फ़ोन काटें, फिर सोचें।",
  "They told you to keep it secret or stay on the call. That's how scammers stop anyone warning you. You can hang up.": "उन्होंने बात छिपाने या कॉल पर रहने को कहा। ठग ऐसे ही मदद रोकते हैं। आप फ़ोन काट सकते हैं।",
  "Real police, CBI, customs and courts never ask for money on a call.": "असली पुलिस, CBI, कस्टम और कोर्ट फ़ोन पर पैसे नहीं माँगते।",
  "Nobody real asks to be paid in gift cards or crypto. Don't buy any.": "कोई असली संस्था गिफ़्ट कार्ड या क्रिप्टो नहीं माँगती। न ख़रीदें।",
  "Don't send money while you're on this call. Hang up and check first.": "इस कॉल के दौरान पैसे न भेजें। फ़ोन काटें और पहले पता करें।",
  "Services and banks don't cut you off over a phone call. Hang up and call the number on your bill or card.": "बैंक या कंपनी फ़ोन पर सेवा बंद नहीं करती। फ़ोन काटें और बिल या कार्ड पर लिखा नंबर मिलाएँ।",
  "They're rushing you. Scammers rush. You're allowed to slow down and hang up.": "वे जल्दी करा रहे हैं। ठग यही करते हैं। आप रुक सकते हैं और फ़ोन काट सकते हैं।",
  // Check tab
  "Is this message a scam?": "क्या यह मैसेज धोखा है?", "Paste or type the message here": "मैसेज यहाँ डालें या लिखें", "Check this message": "यह मैसेज जाँचें", Checking: "जाँच रहे हैं",
  "Use a screenshot": "स्क्रीनशॉट इस्तेमाल करें", "Reading the picture": "तस्वीर पढ़ रहे हैं", "Choose a picture": "तस्वीर चुनें", Cancel: "रद्द करें",
  "Before you choose a picture": "तस्वीर चुनने से पहले",
  "The whole picture goes to an AI service (Groq) to read the words. We can't hide names or numbers in it first. Holdline does not keep the picture.": "शब्द पढ़ने के लिए पूरी तस्वीर AI सेवा (Groq) को भेजी जाती है। हम पहले उसमें से नाम या नंबर नहीं छिपा सकते। Holdline तस्वीर नहीं रखता।",
  "Screenshots need the AI service, which is off here. You can type the message instead.": "स्क्रीनशॉट के लिए AI सेवा चाहिए, जो यहाँ बंद है। आप मैसेज लिख सकते हैं।",
  "This is what we read. Fix anything that looks wrong.": "हमने यह पढ़ा। कुछ ग़लत हो तो ठीक करें।",
  "No strong scam signs": "धोखे के पक्के संकेत नहीं मिले", "Be careful with this": "इससे सावधान रहें", "This looks like a scam": "यह धोखा लगता है",
  "Holdline will be extra careful with your payments for the next day.": "अगले एक दिन Holdline आपके भुगतान पर ज़्यादा ध्यान देगा।",
  "Your message was not saved.": "आपका मैसेज सेव नहीं हुआ।",
  "Checked with built-in rules and AI.": "पहले से बने नियमों और AI से जाँचा।", "Checked with built-in rules only.": "सिर्फ़ पहले से बने नियमों से जाँचा।",
  "This has clear signs of a scam. Don't reply, don't pay, and don't tap any link.": "इसमें धोखे के साफ़ संकेत हैं। जवाब न दें, पैसे न भेजें, और किसी लिंक पर न दबाएँ।",
  "This has some warning signs. Check with someone you trust before you do anything.": "इसमें कुछ चेतावनी के संकेत हैं। कुछ भी करने से पहले किसी भरोसेमंद से पूछें।",
  "We didn't find the usual scam signs. If it asks for money, check with the person first.": "हमें आम संकेत नहीं मिले। अगर पैसे माँगे गए हैं, तो पहले उस व्यक्ति से पूछ लें।",
  "Hang up now. Real police never arrest anyone on a video call. Call a family member, and report it at cybercrime.gov.in or 1930.": "अभी फ़ोन काटें। असली पुलिस वीडियो कॉल पर गिरफ़्तार नहीं करती। परिवार को फ़ोन करें, और cybercrime.gov.in या 1930 पर बताएँ।",
  "Don't share any code, PIN or password. Stop replying and call your bank on the number on your card.": "कोई कोड, PIN या पासवर्ड न बताएँ। जवाब देना बंद करें और कार्ड पर लिखे नंबर पर बैंक को फ़ोन करें।",
  "Don't send money, share codes or click links. Check with the person or company on a number you already know, and tell someone you trust.": "पैसे न भेजें, कोड न बताएँ, लिंक न खोलें। पहले से मालूम नंबर पर पता करें, और किसी भरोसेमंद को बताएँ।",
  "Be careful. Don't pay or share any codes until you've checked directly, using a number you find yourself.": "सावधान रहें। खुद ढूँढे हुए नंबर पर पता किए बिना पैसे न भेजें और कोड न बताएँ।",
  "No strong scam signals found. If anything still feels off, ask someone you trust before you pay.": "धोखे के पक्के संकेत नहीं मिले। फिर भी शक हो, तो पैसे भेजने से पहले किसी भरोसेमंद से पूछें।",
  // Pay tab
  "Send money": "पैसे भेजें", "Demo wallet. No real money moves.": "यह डेमो है। असली पैसे नहीं जाते।", "Fill in {name}": "{name} भरें",
  "Who are you paying?": "किसे पैसे भेज रहे हैं?", "Their UPI ID": "उनकी UPI ID", "Amount in rupees": "रकम (रुपये)", "Note (optional)": "नोट (ज़रूरी नहीं)",
  "Your payments": "आपके भुगतान", "The Guardian Agent is checking": "Guardian Agent जाँच कर रहा है",
  "One question before this goes": "भेजने से पहले एक सवाल", "One question": "एक सवाल", "Take your time. Nobody should be telling you what to answer.": "आराम से जवाब दें। कोई और आपको जवाब न बताए।",
  "Your money is still in your account.": "आपके पैसे अभी आपके खाते में हैं।", "Cancel this payment": "यह भुगतान रद्द करें", "Back to payments": "भुगतान पर वापस",
  "We've paused this payment": "हमने यह भुगतान रोक दिया है", "We've asked {name} to check it. You don't need to do anything.": "हमने {name} से देखने को कहा है। आपको कुछ करने की ज़रूरत नहीं।",
  "No family member is linked yet. Take a moment and ask someone you trust.": "अभी परिवार का कोई जुड़ा नहीं है। थोड़ा रुकें और किसी भरोसेमंद से पूछें।",
  "Send it anyway": "फिर भी भेजें", "If nobody answers, you can send it yourself {when}.": "कोई जवाब न दे, तो आप खुद {when} भेज सकते हैं।", "today at {time}": "आज {time} बजे", "tomorrow at {time}": "कल {time} बजे",
  "Payment sent": "पैसे भेज दिए", "{name} approved it": "{name} ने मंज़ूरी दी", "{name} blocked it": "{name} ने रोक दिया", "Payment cancelled": "भुगतान रद्द हुआ", "Your family member": "आपके परिवार",
  "{amount} went to {name}.": "{name} को {amount} गए।", "{amount} did not go to {name}. Your money is safe.": "{name} को {amount} नहीं गए। आपके पैसे सुरक्षित हैं।", "Demo wallet. No real money moved.": "यह डेमो है। असली पैसे नहीं गए।",
  "Was this a scam? Get help now": "क्या यह धोखा था? अभी मदद लें",
  Sent: "भेजा", Paused: "रुका", "Approved and sent": "मंज़ूर, भेजा गया", Blocked: "रोका गया", Cancelled: "रद्द", "Needs your answer": "आपका जवाब चाहिए",
  // Already paid
  "If you already paid": "अगर पैसे भेज दिए हैं", "Act now. The sooner you report it, the better the chance of stopping the money.": "अभी करें। जितनी जल्दी बताएँगे, पैसे रुकने की उम्मीद उतनी ज़्यादा।",
  "Call 1930": "1930 पर फ़ोन करें", "India's cybercrime helpline.": "भारत की साइबर अपराध हेल्पलाइन।",
  "Call your bank": "अपने बैंक को फ़ोन करें", "Use the number on your card or passbook. Ask them to stop or dispute the payment.": "कार्ड या पासबुक पर लिखा नंबर मिलाएँ। भुगतान रोकने या शिकायत दर्ज करने को कहें।",
  "Report it online": "ऑनलाइन शिकायत करें", "Open cybercrime.gov.in": "cybercrime.gov.in खोलें",
  "Use this complaint draft": "यह शिकायत का मसौदा इस्तेमाल करें", "Filled in from this payment and its warning, not written by AI. Add the transaction number and check every line.": "यह इस भुगतान और चेतावनी से भरा गया है, AI ने नहीं लिखा। लेन-देन नंबर जोड़ें और हर लाइन देख लें।",
  "Which payment?": "कौन-सा भुगतान?", "Another payment": "कोई और भुगतान", "Copy the draft": "मसौदा कॉपी करें", Copied: "कॉपी हो गया",
  "Holdline doesn't file anything for you and can't promise the money comes back.": "Holdline आपकी ओर से शिकायत दर्ज नहीं करता, और पैसे वापस मिलने का वादा नहीं कर सकता।",
  "This demo payment moved no real money. Don't report it.": "इस डेमो में असली पैसे नहीं गए। इसकी शिकायत न करें।",
  // Family tab
  "{name} is looking out for you": "{name} आपका ध्यान रख रहे हैं", "If a payment looks risky, {name} is asked first. They see the payment and why it was paused, never your calls or messages.": "भुगतान में जोखिम लगे तो पहले {name} से पूछा जाता है। उन्हें भुगतान और रुकने की वजह दिखती है, आपके कॉल या मैसेज नहीं।",
  "Link a family member": "परिवार के किसी सदस्य को जोड़ें", "Pick someone you trust. They'll be asked before a risky payment goes out. Never do this because a caller told you to.": "किसी भरोसेमंद को चुनें। जोखिम वाला भुगतान जाने से पहले उनसे पूछा जाएगा। किसी कॉल करने वाले के कहने पर ऐसा न करें।",
  "On their phone, open Holdline, choose \"I'm the family member\" and type:": "उनके फ़ोन पर Holdline खोलें, \"I'm the family member\" चुनें और यह लिखें:",
  "Works once, until {time}.": "सिर्फ़ एक बार चलेगा, {time} तक।", "Get a code": "कोड लें", "Their phone number (optional)": "उनका फ़ोन नंबर (ज़रूरी नहीं)", "For the call button on the warning screen. It stays on this phone.": "चेतावनी वाली स्क्रीन के कॉल बटन के लिए। यह इसी फ़ोन पर रहता है।",
  // Guardian
  "{name} needs you": "{name} को आपकी ज़रूरत है", "One payment is waiting for your answer.": "एक भुगतान आपके जवाब का इंतज़ार कर रहा है।", "{n} payments are waiting for your answer.": "{n} भुगतान आपके जवाब का इंतज़ार कर रहे हैं।",
  "{name} may be talking to a scammer": "{name} शायद किसी ठग से बात कर रहे हैं", "Warning {ago}. Give them a call.": "चेतावनी {ago}। उन्हें फ़ोन करें।", "All quiet for {name}": "{name} के लिए सब ठीक है",
  "Nothing to decide right now": "अभी कुछ तय नहीं करना है", "If a payment looks risky, it will wait here for you. Keep this page open.": "जोखिम वाला भुगतान यहाँ आपका इंतज़ार करेगा। यह पेज खुला रखें।", "Notify me about paused payments": "भुगतान रुकने पर मुझे बताएँ",
  "Scam warnings": "धोखाधड़ी की चेतावनियाँ", "Phone call, {ago}": "फ़ोन कॉल, {ago}", "Message, {ago}": "मैसेज, {ago}", "It was a false alarm": "यह ग़लत चेतावनी थी", "You see the tricks that were used, never what was said.": "आपको चालें दिखती हैं, बातचीत नहीं।", "Earlier paused payments": "पहले रोके गए भुगतान",
  "Ask {name}": "{name} से पूछें", "What the Guardian Agent did": "Guardian Agent ने क्या किया", "Chosen by AI": "AI ने चुना", "Built-in rules": "पहले से बने नियम", "Still checking": "अभी जाँच रहे हैं", "Waiting for {name} to answer.": "{name} के जवाब का इंतज़ार है।",
  "AI can't approve payments. Only you can.": "AI भुगतान मंज़ूर नहीं कर सकता। सिर्फ़ आप कर सकते हैं।",
  "Have you spoken to {name} yourself?": "क्या आपने खुद {name} से बात की है?", "Yes, approve and send": "हाँ, मंज़ूर करें और भेजें", "Not yet": "अभी नहीं", Block: "रोकें", Approve: "मंज़ूर करें", "Note: {note}": "नोट: {note}", "to": "किसे:",
  "Would have looked normal": "आम दिन पर जोखिम", "With the scam call": "धोखे के कॉल के बाद", "With the scam message": "धोखे के मैसेज के बाद", Risk: "जोखिम", "Out of 100. Paused from {n}.": "100 में से। {n} से ऊपर रुकता है।", "Out of 100. Paused because it is a large first payment.": "100 में से। पहली बार में बड़ी रकम है, इसलिए रोका।", "Out of 100. The number was low. The answer to the agent's question paused it.": "100 में से। अंक कम था। Agent के सवाल के जवाब से यह रुका।",
  "People you trust": "जिन पर आप भरोसा करते हैं", "up to {amount}": "{amount} तक", "Stop trusting": "भरोसा हटाएँ",
  "Don't pause {name} for a warning again, up to {amount}": "चेतावनी होने पर भी {name} को {amount} तक न रोकें",
  "Why it was paused": "क्यों रोका गया",
};

export function t(lang: Lang, s: string, v: Record<string, string | number> = {}): string {
  return ((lang === "hi" && HI[s]) || s).replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));
}

/** "4 minutes ago" and the reasons from risk.ts are built in English on the server, so they are matched here. */
const PATTERNS: [RegExp, (m: string[]) => string][] = [
  [/^just now$/, () => "अभी-अभी"],
  [/^(\d+) minutes? ago$/, (m) => `${m[1]} मिनट पहले`],
  [/^(\d+) hours? ago$/, (m) => `${m[1]} घंटे पहले`],
  [/^A (likely|possible) scam (call|message|page) was (?:detected|found) (.+)\.$/, (m) => `${phrase("hi", m[3]!)} ${m[2] === "call" ? "धोखाधड़ी वाला कॉल" : "धोखाधड़ी वाला मैसेज"} ${m[1] === "likely" ? "मिला" : "होने का शक है"}।`],
  [/^(.+) was first paid after the scam warning\.$/, (m) => `${m[1]} को पहली बार चेतावनी के बाद पैसे भेजे गए।`],
  [/^This is the first payment to (.+)\.$/, (m) => `${m[1]} को यह पहला भुगतान है।`],
  [/^The amount is (\d+) times the usual payment\.$/, (m) => `रकम आम भुगतान से ${m[1]} गुना है।`],
  [/^The name or note matches a scam pattern: (.+)\.$/, (m) => `नाम या नोट में धोखे का संकेत: ${signalHi(m[1]!.charAt(0).toUpperCase() + m[1]!.slice(1))}।`],
  [/^(.+) says someone told them to make this payment\.$/, (m) => `${m[1]} ने बताया कि किसी ने यह पैसे भेजने को कहा था।`],
  [/^(.+) doesn't know the person being paid\.$/, (m) => `${m[1]} पैसे पाने वाले को नहीं जानते।`],
  [/^(.+) hasn't spoken to (.+) to confirm this\.$/, (m) => `${m[1]} ने ${m[2]} से बात करके पक्का नहीं किया है।`],
  [/^(.+) says someone asked them to keep this secret\.$/, (m) => `${m[1]} ने बताया कि किसी ने इसे छिपाने को कहा था।`],
  [/^(.+) wasn't sure about this payment\.$/, (m) => `${m[1]} को इस भुगतान के बारे में पक्का नहीं पता।`],
];
export function phrase(lang: Lang, s: string): string {
  if (lang === "en") return s;
  for (const [re, f] of PATTERNS) {
    const m = s.match(re);
    if (m) return f(m);
  }
  return HI[s] ?? s;
}
