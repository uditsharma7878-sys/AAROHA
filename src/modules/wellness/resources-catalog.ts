import type { AppLocale } from "@/i18n/routing";

export type ResourceCategory =
  "stress" | "sleep" | "mindfulness" | "boundaries" | "study";

export interface WellnessResourceItem {
  id: string;
  slug: string;
  locale: AppLocale;
  category: ResourceCategory;
  durationMinutes: number;
  title: string;
  summary: string;
  body: string;
}

/**
 * Baseline localized CMS guides used both for DB migration parity and honest
 * preview rendering when Supabase is not yet connected locally.
 */
export const FALLBACK_CMS_RESOURCES: readonly WellnessResourceItem[] = [
  {
    id: "seed-stress-en",
    slug: "evening-rain-grounding",
    locale: "en",
    category: "stress",
    durationMinutes: 5,
    title: "5-Minute Evening Unwind After Work or Classes",
    summary:
      "Set down leftover mental noise using slow exhalation and physical shoulder release.",
    body: "Sit comfortably with both feet on the floor. Inhale softly for 4 counts, exhale slowly for 6 counts, and notice three ordinary sounds around your home. Longer exhalations tell the nervous system the urgent part of the day can pause.",
  },
  {
    id: "seed-stress-hi",
    slug: "evening-rain-grounding",
    locale: "hi",
    category: "stress",
    durationMinutes: 5,
    title: "काम या पढ़ाई के बाद 5 मिनट का शांत विराम",
    summary: "धीमी साँस छोड़ने और कंधों को ढीला रखने के साथ दिन की थकान कम करें।",
    body: "आराम से बैठें और दोनों पैरों को ज़मीन पर टिकाएँ। 4 गिनती तक गहरी साँस लें और 6 गिनती तक धीरे-धीरे छोड़ें। आसपास की तीन सामान्य आवाज़ों पर ध्यान दें।",
  },
  {
    id: "seed-stress-mr",
    slug: "evening-rain-grounding",
    locale: "mr",
    category: "stress",
    durationMinutes: 5,
    title: "कामानंतर किंवा अभ्यासानंतर ५ मिनिटांचा शांत विसावा",
    summary: "संथ श्वास आणि खांद्यांचा ताण सैल करून दिवसाचा थकवा कमी करा.",
    body: "खुर्चीवर किंवा जमिनीवर आरामात बसा. ४ मोजेपर्यंत श्वास आत घ्या आणि ६ मोजेपर्यंत हळुवार सोडा. आजूबाजूच्या तीन साध्या आवाजांकडे लक्ष द्या.",
  },
  {
    id: "seed-boundaries-en",
    slug: "gentle-family-boundaries",
    locale: "en",
    category: "boundaries",
    durationMinutes: 7,
    title: "Holding Kind Boundaries in Close Indian Households",
    summary:
      "Simple phrases for asking for quiet space without turning conversations into conflict.",
    body: 'Living closely with family can bring warmth alongside expectations. Practicing calm statements such as "I value talking about this—let me take a short walk and reply with a fresh mind" protects both care and personal energy.',
  },
  {
    id: "seed-boundaries-hi",
    slug: "gentle-family-boundaries",
    locale: "hi",
    category: "boundaries",
    durationMinutes: 7,
    title: "परिवार के साथ स्नेहपूर्ण सीमाएँ बनाना",
    summary: "टकराव बढ़ाए बिना अपने लिए शांत समय माँगने के सरल वाक्य।",
    body: 'संयुक्त या नज़दीकी परिवार में अपेक्षाएँ स्वाभाविक हैं। विनम्र वाक्यों जैसे "मैं इस पर ध्यान से बात करना चाहता/चाहती हूँ, मुझे थोड़ी देर शांत रहने दें" से आपसी सम्मान और व्यक्तिगत सुकून दोनों बने रहते हैं।',
  },
  {
    id: "seed-boundaries-mr",
    slug: "gentle-family-boundaries",
    locale: "mr",
    category: "boundaries",
    durationMinutes: 7,
    title: "कुटुंबात आपुलकीने वैयक्तिक मर्यादा जपणे",
    summary: "वाद न घालता स्वतःसाठी शांत वेळ मागण्याची सोपी संवाद पद्धत.",
    body: 'एकत्र कुटुंबात अपेक्षा असणे स्वाभाविक आहे. "मी यावर नक्की बोलेन, फक्त मला थोडा शांत वेळ हवा आहे" अशा शांत वाक्यांमुळे नाते आणि मन दोन्ही जपले जातात.',
  },
  {
    id: "seed-sleep-en",
    slug: "rest-without-guilt",
    locale: "en",
    category: "sleep",
    durationMinutes: 8,
    title: "Wind-Down Ritual When Tomorrow Feels Heavy",
    summary:
      "Unload tomorrow's task list onto paper so your pillow is not your planner.",
    body: "Write down at most three concrete actions for tomorrow on a physical note, then close the notebook. Dim harsh overhead screens 30 minutes before sleep and let your jaw and hands rest heavy against the bed.",
  },
  {
    id: "seed-sleep-hi",
    slug: "rest-without-guilt",
    locale: "hi",
    category: "sleep",
    durationMinutes: 8,
    title: "कल की चिंता भारी लगे तो सोने से पहले की शांति",
    summary:
      "आने वाले कामों को कागज़ पर उतारें ताकि बिस्तर पर दिमाग़ को बोझ न उठाना पड़े।",
    body: "सोने से पहले कल के अधिक से अधिक तीन ज़रूरी काम एक नोटबुक में लिखकर किताब बंद कर दें। स्क्रीन की रोशनी कम करें और गहरी धीमी साँसों पर ध्यान दें।",
  },
  {
    id: "seed-sleep-mr",
    slug: "rest-without-guilt",
    locale: "mr",
    category: "sleep",
    durationMinutes: 8,
    title: "उद्याच्या काळजीत शांत झोपेसाठी संध्याकाळची सवय",
    summary: "उद्याची कामे कागदावर लिहून ठेवा जेणेकरून झोपताना मन मोकळे राहील.",
    body: "झोपण्यापूर्वी उद्याची जास्तीत जास्त तीन कामे वहीत लिहून ती बंद करा. स्क्रीनचा प्रकाश कमी करा आणि जबडा व हात सैल सोडून संथ श्वास घ्या.",
  },
  {
    id: "seed-mindfulness-en",
    slug: "chai-mindful-pause",
    locale: "en",
    category: "mindfulness",
    durationMinutes: 4,
    title: "Mindful Two-Minute Tea Pause",
    summary:
      "Anchor attention in warmth, aroma, and slow posture between afternoon tasks.",
    body: "Set phones face down while holding a warm cup. Feel the temperature against your fingers, notice the steam before taking a sip, and relax both shoulders downward away from your ears.",
  },
  {
    id: "seed-mindfulness-hi",
    slug: "chai-mindful-pause",
    locale: "hi",
    category: "mindfulness",
    durationMinutes: 4,
    title: "दो मिनट का सचेत चाय विराम",
    summary: "दोपहर के कामों के बीच गर्माहट और शांत मुद्रा पर ध्यान केंद्रित करें।",
    body: "फ़ोन को अलग रखकर गर्म कप को हाथों में महसूस करें। घूँट लेने से पहले भाप और खुशबू को देखें तथा दोनों कंधों को नीचे की ओर ढीला छोड़ दें।",
  },
  {
    id: "seed-mindfulness-mr",
    slug: "chai-mindful-pause",
    locale: "mr",
    category: "mindfulness",
    durationMinutes: 4,
    title: "दोन मिनिटांचा सजग चहा विराम",
    summary: "दुपारच्या कामांच्या दरम्यान उबदारपणा आणि शांत श्वासावर लक्ष केंद्रित करा.",
    body: "फोन बाजूला ठेवून गरम कप हातात धरा. घोट घेण्यापूर्वी वाफ आणि सुगंध अनुभवा आणि दोन्ही खांदे खाली सैल सोडा.",
  },
  {
    id: "seed-study-en",
    slug: "exam-pressure-reset",
    locale: "en",
    category: "study",
    durationMinutes: 6,
    title: "Resetting After Exam or Work Comparison",
    summary:
      "Step out of comparison spirals using single-block focus and kind self-talk.",
    body: "When peer or exam pressure spikes, shrink your horizon to the next 25-minute single task. Remind yourself that rest sustains consistency far better than frantic late-night strain.",
  },
  {
    id: "seed-study-hi",
    slug: "exam-pressure-reset",
    locale: "hi",
    category: "study",
    durationMinutes: 6,
    title: "परीक्षा या तुलना के दबाव के बाद शांत शुरुआत",
    summary: "तुलना के चक्र से बाहर निकलकर एक छोटे कदम पर ध्यान दें।",
    body: "जब परीक्षा या काम की तुलना का दबाव बढ़े, तो ध्यान केवल अगले 25 मिनट के एक कार्य पर लाएँ। याद रखें कि संतुलित विश्राम ही निरंतर प्रगति का आधार है।",
  },
  {
    id: "seed-study-mr",
    slug: "exam-pressure-reset",
    locale: "mr",
    category: "study",
    durationMinutes: 6,
    title: "परीक्षा किंवा तुलनेच्या दबावानंतरची शांत सुरुवात",
    summary: "तुलनेच्या चक्रातून बाहेर पडून एका लहान टप्प्यावर लक्ष केंद्रित करा.",
    body: "जेव्हा परीक्षा किंवा कामाच्या तुलनेचा ताण वाढतो, तेव्हा पुढील २५ मिनिटांच्या एकाच कामावर लक्ष केंद्रीत करा. योग्य विश्रांती हीच सातत्याची खरी ताकद असते.",
  },
] as const;
