import type { AppLocale } from "@/i18n/routing";

export type AssessmentKey =
  "stress_load" | "emotional_heaviness" | "rest_burnout";

export type ReflectionBand = "steady" | "elevated" | "heavy";

export interface AssessmentQuestion {
  id: string;
  prompt: Record<AppLocale, string>;
}

export interface AssessmentDefinition {
  key: AssessmentKey;
  title: Record<AppLocale, string>;
  purpose: Record<AppLocale, string>;
  disclaimer: Record<AppLocale, string>;
  questions: readonly AssessmentQuestion[];
  maxScore: number;
}

export const FREQUENCY_OPTIONS: ReadonlyArray<{
  value: number;
  label: Record<AppLocale, string>;
}> = [
  {
    value: 0,
    label: { en: "Not at all", hi: "बिल्कुल नहीं", mr: "अजिबात नाही" },
  },
  {
    value: 1,
    label: { en: "A few days", hi: "कुछ दिन", mr: "काही दिवस" },
  },
  {
    value: 2,
    label: {
      en: "More than half the days",
      hi: "आधे से अधिक दिन",
      mr: "अर्ध्याहून अधिक दिवस",
    },
  },
  {
    value: 3,
    label: {
      en: "Nearly every day",
      hi: "लगभग हर दिन",
      mr: "जवळजवळ दररोज",
    },
  },
];

/**
 * Original, non-diagnostic self-reflection check-ins written specifically for
 * AAROH to encourage gentle awareness and timely professional referral when needed.
 */
export const NON_DIAGNOSTIC_ASSESSMENTS: readonly AssessmentDefinition[] = [
  {
    key: "stress_load",
    title: {
      en: "Daily Pressure & Nervous Tension Reflection",
      hi: "दैनिक दबाव और तनाव आत्म-चिंतन",
      mr: "दैनंदिन ताण आणि मानसिक दडपण तपासणी",
    },
    purpose: {
      en: "Helps you notice how much everyday mental restlessness, deadlines, or household load you have been holding over the past two weeks.",
      hi: "पिछले दो सप्ताहों में दैनिक ज़िम्मेदारियों, पढ़ाई या काम के दबाव को समझने में मदद करता है।",
      mr: "गेल्या दोन आठवड्यांत दैनंदिन जबाबदाऱ्या आणि मानसिक ताण किती जाणवत आहे हे समजण्यास मदत करते.",
    },
    disclaimer: {
      en: "Non-diagnostic reflection only—never an anxiety diagnosis or medical evaluation.",
      hi: "यह केवल गैर-नैदानिक आत्म-चिंतन है—कोई चिकित्सीय निदान नहीं।",
      mr: "ही केवळ स्वयं-चिंतनासाठी गैर-निदानात्मक तपासणी आहे—वैद्यकीय निदान नाही.",
    },
    maxScore: 15,
    questions: [
      {
        id: "sl_1",
        prompt: {
          en: "How often did small daily tasks feel harder to slow down from?",
          hi: "दैनिक कामों से मन को शांत करना कितनी बार कठिन लगा?",
          mr: "दैनंदिन कामांमधून मनाला शांत करणे किती वेळा कठीण वाटले?",
        },
      },
      {
        id: "sl_2",
        prompt: {
          en: "How often did worrying thoughts loop late into the evening?",
          hi: "शाम या रात को चिंता वाले विचार कितनी बार बार-बार आते रहे?",
          mr: "संध्याकाळी किंवा रात्री काळजीचे विचार किती वेळा परत परत आले?",
        },
      },
      {
        id: "sl_3",
        prompt: {
          en: "How often did physical tension (shoulders, jaw, restlessness) stay noticeable?",
          hi: "शारीरिक तनाव (कंधों में जकड़न या बेचैनी) कितनी बार महसूस हुआ?",
          mr: "शारीरिक ताण किंवा अस्वस्थता किती वेळा जाणवली?",
        },
      },
      {
        id: "sl_4",
        prompt: {
          en: "How often did unexpected changes feel overwhelming rather than manageable?",
          hi: "अचानक बदलाव या अपेक्षाएँ कितनी बार भारी लगीं?",
          mr: "अचानक आलेले बदल हाताळणे किती वेळा जड वाटले?",
        },
      },
      {
        id: "sl_5",
        prompt: {
          en: "How often did you feel unable to carve out 15 quiet minutes for yourself?",
          hi: "अपने लिए 15 मिनट शांति से निकालना कितनी बार मुश्किल लगा?",
          mr: "स्वतःसाठी १५ मिनिटे शांत वेळ काढणे किती वेळा अवघड वाटले?",
        },
      },
    ],
  },
  {
    key: "emotional_heaviness",
    title: {
      en: "Mood Energy & Emotional Heaviness Check",
      hi: "मन की ऊर्जा और भावनात्मक भारीपन जाँच",
      mr: "मनःस्थिती आणि भावनिक जडपणा तपासणी",
    },
    purpose: {
      en: "Reflects shifts in quiet joy, motivation, and emotional weight so you can choose supportive habits or seek human care earlier.",
      hi: "उत्साह, प्रेरणा और मन के भारीपन को पहचानने के लिए ताकि समय रहते सहारा मिल सके।",
      mr: "उत्साह, प्रेरणा आणि भावनिक थकवा ओळखण्यासाठी जेणेकरून योग्य आधार घेता येईल.",
    },
    disclaimer: {
      en: "Self-reflection guide only—does not diagnose depression or replace a licensed mental health evaluation.",
      hi: "केवल आत्म-अवलोकन के लिए—यह किसी मानसिक रोग का निदान नहीं करता।",
      mr: "केवळ स्वतःच्या आकलनासाठी—हा कोणताही वैद्यकीय किंवा क्लिनिकल निष्कर्ष नाही.",
    },
    maxScore: 15,
    questions: [
      {
        id: "eh_1",
        prompt: {
          en: "How often did ordinary activities bring less warmth or interest than usual?",
          hi: "सामान्य गतिविधियों में पहले जैसा मन या रुचि न लगना कितनी बार हुआ?",
          mr: "नेहमीच्या आवडीच्या गोष्टींमध्ये पूर्वीइतका रस न वाटणे किती वेळा झाले?",
        },
      },
      {
        id: "eh_2",
        prompt: {
          en: "How often did mornings feel heavy before the day even started?",
          hi: "सुबह दिन शुरू होने से पहले ही मन भारी लगना कितनी बार हुआ?",
          mr: "सकाळी दिवस सुरू होण्यापूर्वीच मन जड वाटणे किती वेळा घडले?",
        },
      },
      {
        id: "eh_3",
        prompt: {
          en: "How often did you feel unusually harsh toward yourself over minor mistakes?",
          hi: "छोटी गलतियों पर खुद से बहुत कठोर होना कितनी बार महसूस हुआ?",
          mr: "छोट्या चुकांवरून स्वतःवर जास्त राग किंवा कठोरपणा किती वेळा वाटला?",
        },
      },
      {
        id: "eh_4",
        prompt: {
          en: "How often did staying connected with friends or family take extra effort?",
          hi: "दोस्तों या परिवार से बात करने में सामान्य से अधिक थकान कितनी बार लगी?",
          mr: "मित्र किंवा कुटुंबाशी बोलताना नेहमीपेक्षा जास्त थकवा किती वेळा जाणवला?",
        },
      },
      {
        id: "eh_5",
        prompt: {
          en: "How often did concentrating on reading, work, or conversations feel foggy?",
          hi: "पढ़ाई, काम या बातचीत में ध्यान लगाने में धुंधलापन कितनी बार लगा?",
          mr: "वाचन, काम किंवा संभाषणावर लक्ष केंद्रित करणे किती वेळा कठीण झाले?",
        },
      },
    ],
  },
  {
    key: "rest_burnout",
    title: {
      en: "Rest Rhythm & Burnout Reflection",
      hi: "आराम की लय और थकान चिंतन",
      mr: "विश्रांतीची लय आणि थकवा तपासणी",
    },
    purpose: {
      en: "Surfaces signs of sustained study/work exhaustion, sleep disruption, and recovery debt.",
      hi: "लगातार काम या पढ़ाई की थकान और नींद में बदलाव को समझने का माध्यम।",
      mr: "सततच्या कामाचा किंवा अभ्यासाचा थकवा आणि झोपेच्या लयीतील बदल तपासण्यासाठी.",
    },
    disclaimer: {
      en: "Educational wellness tool only—not medical sleep advice or clinical diagnosis.",
      hi: "केवल शैक्षिक वेलनेस सहायता—चिकित्सीय परामर्श का विकल्प नहीं।",
      mr: "केवळ वेलनेस मार्गदर्शनासाठी—वैद्यकीय सल्ल्याचा पर्याय नाही.",
    },
    maxScore: 12,
    questions: [
      {
        id: "rb_1",
        prompt: {
          en: "How often did you wake up feeling nearly as tired as when you went to bed?",
          hi: "सुबह उठने पर भी उतनी ही थकान महसूस होना कितनी बार हुआ?",
          mr: "रात्री झोपूनही सकाळी थकवा कायम राहणे किती वेळा जाणवले?",
        },
      },
      {
        id: "rb_2",
        prompt: {
          en: "How often did you push through fatigue without feeling safe taking a pause?",
          hi: "थकान के बावजूद बिना रुके काम करते रहना कितनी बार ज़रूरी लगा?",
          mr: "थकवा असूनही विश्रांती न घेता काम सुरू ठेवणे किती वेळा घडले?",
        },
      },
      {
        id: "rb_3",
        prompt: {
          en: "How often did your sleep schedule shift unpredictably due to screens or worry?",
          hi: "स्क्रीन या चिंता की वजह से नींद का समय कितनी बार बिगड़ा?",
          mr: "स्क्रीन किंवा विचारांमुळे झोपेची वेळ किती वेळा विस्कळीत झाली?",
        },
      },
      {
        id: "rb_4",
        prompt: {
          en: "How often did emotional patience run thin with loved ones at the end of the day?",
          hi: "दिन के अंत में अपनों के साथ धैर्य कम पड़ना कितनी बार महसूस हुआ?",
          mr: "दिवसाच्या शेवटी जवळच्या व्यक्तींशी बोलताना संयम कमी पडणे किती वेळा जाणवले?",
        },
      },
    ],
  },
] as const;

export function scoreAssessment(
  key: AssessmentKey,
  answers: Record<string, number>
): { totalScore: number; band: ReflectionBand } {
  const def = NON_DIAGNOSTIC_ASSESSMENTS.find((item) => item.key === key);
  if (!def) {
    throw new Error(`Unknown assessment: ${key}`);
  }

  let totalScore = 0;
  for (const q of def.questions) {
    const val = Number(answers[q.id] ?? 0);
    const clamped = Number.isFinite(val)
      ? Math.max(0, Math.min(3, Math.round(val)))
      : 0;
    totalScore += clamped;
  }

  const ratio = def.maxScore > 0 ? totalScore / def.maxScore : 0;
  const band: ReflectionBand =
    ratio >= 0.65 ? "heavy" : ratio >= 0.35 ? "elevated" : "steady";

  return { totalScore, band };
}
