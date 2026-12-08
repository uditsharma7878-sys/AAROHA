import type {
  FictionalCaseSimulation,
  InternshipLearningModule,
} from "./types";

export const INTERNSHIP_PROGRAM_TITLE =
  "AAROH Applied Mental Wellness & Ethical Foundations Track";

export const CERTIFICATE_NON_ACCREDITATION_NOTICE =
  "Educational Completion Record Only: This certificate acknowledges completion of AAROH's non-clinical psychology learning modules and fictional ethical simulations. It is NOT a clinical license, RCI/statutory accreditation, or authorization to diagnose or treat patients.";

export const INTERNSHIP_MODULES: readonly InternshipLearningModule[] = [
  {
    id: "mod-1-non-clinical-boundaries",
    order: 1,
    title: "Module 1: Ethical Scope & Non-Clinical Boundaries in India",
    durationMinutes: 25,
    summary:
      "Understand the legal and ethical boundary between psychoeducation, peer support, and regulated clinical diagnosis under Indian mental health frameworks.",
    objectives: [
      "Distinguish psychoeducational support from clinical assessment or psychotherapy.",
      "Apply Mental Healthcare Act 2017 dignity and informed-consent principles.",
      "Identify when to escalate immediately to verified crisis helplines.",
    ],
    readingBody:
      "In India, undergraduate and postgraduate psychology learners frequently encounter friends, peers, or community members seeking guidance. Ethical practice begins with radical honesty about role limits: students and non-licensed platforms must never diagnose disorders, prescribe interventions, or imply clinical authority. Under the Mental Healthcare Act (2017) and Rehabilitation Council of India (RCI) norms, clinical psychology practice requires specific statutory registration. Every educational interaction must foreground informed consent, voluntary participation, and clear referral pathways when someone is in acute distress.",
    referenceLinks: [
      {
        label: "Mental Healthcare Act, 2017 (India Code)",
        url: "https://www.indiacode.nic.in/",
        note: "Statutory rights, advance directives, and dignity of persons with mental illness.",
      },
      {
        label: "NIMHANS Open Educational Resources",
        url: "https://nimhans.ac.in/",
        note: "Public mental health literacy and community care perspectives.",
      },
    ],
    quiz: [
      {
        id: "m1-q1",
        prompt:
          "A peer asks an AAROH psychology intern to confirm whether they have Generalized Anxiety Disorder. What is the ethical response?",
        options: [
          {
            id: "a",
            label: "Share a provisional diagnosis based on screening scores.",
          },
          {
            id: "b",
            label:
              "Clarify non-clinical scope, explain that diagnosis requires a licensed clinician, and share vetted educational/referral options.",
          },
          {
            id: "c",
            label: "Recommend specific prescription medications to help sleep.",
          },
        ],
        correctOptionId: "b",
        explanation:
          "Psychology students and non-clinical portals cannot diagnose or prescribe; clear scope disclosure protects client safety.",
      },
      {
        id: "m1-q2",
        prompt:
          "Why does AAROH isolate user journals and AI chats from psychology interns and admins?",
        options: [
          {
            id: "a",
            label:
              "To protect personal privacy, prevent voyeuristic data exposure, and enforce role-based data minimization.",
          },
          {
            id: "b",
            label: "Because Postgres tables cannot store text columns.",
          },
          {
            id: "c",
            label: "Only to reduce frontend page load times.",
          },
        ],
        correctOptionId: "a",
        explanation:
          "Data minimization and strict owner-only isolation ensure learners train on fictionalized cases rather than real users' private disclosures.",
      },
      {
        id: "m1-q3",
        prompt:
          "When someone expresses immediate intent to self-harm, what takes highest priority?",
        options: [
          {
            id: "a",
            label: "Continue a reflective journaling prompt to gather more data.",
          },
          {
            id: "b",
            label:
              "Pause educational exercises and immediately surface verified, always-free crisis helpline resources and emergency support.",
          },
          {
            id: "c",
            label: "Post an anonymized summary in the student community.",
          },
        ],
        correctOptionId: "b",
        explanation:
          "Imminent safety overrides all educational or conversational goals; immediate verified helpline routing is mandatory.",
      },
    ],
    assignmentPrompt:
      "In 3–5 sentences, draft an honest 1-paragraph role-disclosure statement you would give an adult participant before a psychoeducational workshop in an Indian college setting.",
  },
  {
    id: "mod-2-privacy-dpdp",
    order: 2,
    title: "Module 2: Confidentiality, DPDP Act 2023 & Informed Consent",
    durationMinutes: 25,
    summary:
      "Apply privacy-by-design, explicit purpose-limited consent, and safe documentation habits in digital mental wellness contexts.",
    objectives: [
      "Explain purpose limitation and data minimization under India's DPDP Act 2023.",
      "Recognize why anonymized case study habits still require consent and redaction.",
      "Identify risks of storing sensitive notes in unencrypted personal devices.",
    ],
    readingBody:
      "Digital mental wellness platforms handle deeply personal disclosures. Under India's Digital Personal Data Protection (DPDP) Act 2023, consent must be free, specific, informed, unconditional, and unambiguous, with an equally simple path to withdraw consent and request erasure. For psychology learners, confidentiality extends beyond formal therapy: never copy personal anecdotes into personal WhatsApp chats, spreadsheets, or public AI prompts. Always separate identifying metadata from reflective notes, and treat consent as an ongoing process rather than a one-time checkbox.",
    referenceLinks: [
      {
        label: "MeitY — Digital Personal Data Protection Act, 2023",
        url: "https://www.meity.gov.in/",
        note: "Core consent, data principal rights, and erasure obligations.",
      },
    ],
    quiz: [
      {
        id: "m2-q1",
        prompt:
          "Which practice best reflects DPDP-aligned data minimization for student learning logs?",
        options: [
          {
            id: "a",
            label:
              "Collecting full Aadhaar numbers and family addresses in case notes.",
          },
          {
            id: "b",
            label:
              "Collecting only minimal academic metadata needed for review and keeping practice cases 100% fictional.",
          },
          {
            id: "c",
            label:
              "Uploading real client audio recordings to a public drive for peer grading.",
          },
        ],
        correctOptionId: "b",
        explanation:
          "Minimal metadata and purely fictional learning cases eliminate unnecessary privacy exposure.",
      },
      {
        id: "m2-q2",
        prompt:
          "A participant withdraws consent for optional AI memory storage. What must happen?",
        options: [
          {
            id: "a",
            label:
              "Retain the memory silently in backups for marketing insights.",
          },
          {
            id: "b",
            label:
              "Stop storing new memory items immediately and provide a direct deletion path for stored items.",
          },
          {
            id: "c",
            label: "Require a notarized letter before honoring withdrawal.",
          },
        ],
        correctOptionId: "b",
        explanation:
          "Withdrawing consent must be as easy as giving it, with immediate cessation and deletion support.",
      },
      {
        id: "m2-q3",
        prompt:
          "Which of the following belongs in a platform operational audit log?",
        options: [
          {
            id: "a",
            label: "A user's private journal paragraph.",
          },
          {
            id: "b",
            label:
              "Sanitized action metadata such as actor ID, timestamp, resource type, and review status.",
          },
          {
            id: "c",
            label: "OAuth refresh tokens for debugging.",
          },
        ],
        correctOptionId: "b",
        explanation:
          "Audit logs record accountability events without leaking sensitive personal or clinical-like content.",
      },
    ],
    assignmentPrompt:
      "Describe two concrete risks of sharing de-identified peer stories on messaging apps, and explain how you would prevent those risks in a student study group.",
  },
  {
    id: "mod-3-cultural-empathy",
    order: 3,
    title: "Module 3: Culturally Attuned Active Listening & Stigma Reduction",
    durationMinutes: 30,
    summary:
      "Explore empathetic, non-judgmental communication across multilingual Indian family, academic, and workplace contexts.",
    objectives: [
      "Recognize somatic idioms of distress common across Hindi, Marathi, and regional contexts.",
      "Avoid Western-centric assumptions about individualism vs. close family interdependence.",
      "Practice reflective validation without giving unsolicited prescriptive advice.",
    ],
    readingBody:
      "In many Indian households, emotional overwhelm is initially expressed through somatic fatigue, sleep disruption, academic pressure, or duty-bound guilt rather than Western clinical vocabulary. Culturally responsive listening honors family interconnectedness while gently creating space for individual boundaries. Avoid pathologizing normal grief or transition stress, and avoid rushing to 'fix' discomfort with rigid advice. Reflective summarizing in the person's preferred language—whether English, Hindi, Marathi, or Hinglish—builds trust while staying firmly within supportive psychoeducational boundaries.",
    referenceLinks: [
      {
        label: "WHO mhGAP & Cultural Adaptation Principles",
        url: "https://www.who.int/",
        note: "Community-sensitive, stigma-free communication frameworks.",
      },
    ],
    quiz: [
      {
        id: "m3-q1",
        prompt:
          "A student describes persistent heaviness in the chest and exam dread after family expectations rise. What is an attuned non-clinical opening?",
        options: [
          {
            id: "a",
            label:
              "'Tell your parents to stop interfering immediately or you will burn out.'",
          },
          {
            id: "b",
            label:
              "'That sounds exhausting to carry alongside family expectations. Would it help to talk through what feels heaviest right now or explore a grounding break?'",
          },
          {
            id: "c",
            label: "'You clearly have somatic symptom disorder.'",
          },
        ],
        correctOptionId: "b",
        explanation:
          "Validating the emotional load while respecting family context and offering choice supports dignity without prescribing or diagnosing.",
      },
      {
        id: "m3-q2",
        prompt: "Why is avoiding premature advice important in active listening?",
        options: [
          {
            id: "a",
            label:
              "Unsolicited advice can feel dismissive and ignores the person's own agency and real-world constraints.",
          },
          {
            id: "b",
            label: "Because active listening forbids asking open questions.",
          },
          {
            id: "c",
            label: "Because listeners should never show warmth.",
          },
        ],
        correctOptionId: "a",
        explanation:
          "Reflective listening centers the speaker's agency and lived context rather than imposing quick fixes.",
      },
      {
        id: "m3-q3",
        prompt:
          "When discussing distress in multilingual spaces (EN/HI/MR), what helps reduce stigma?",
        options: [
          {
            id: "a",
            label: "Using overly technical diagnostic jargon exclusively.",
          },
          {
            id: "b",
            label:
              "Using plain, respectful everyday language and normalizing help-seeking as a sign of care.",
          },
          {
            id: "c",
            label: "Comparing their stress against peers who cope better.",
          },
        ],
        correctOptionId: "b",
        explanation:
          "Accessible, shame-free language in a person's comfortable tongue reduces barriers to reflection and support.",
      },
    ],
    assignmentPrompt:
      "Write two culturally respectful reflective responses (in English, Hindi, or Marathi) for a young adult feeling torn between career aspirations and family responsibilities.",
  },
  {
    id: "mod-4-research-literacy",
    order: 4,
    title: "Module 4: Evidence Literacy & Avoiding Harmful Misinformation",
    durationMinutes: 25,
    summary:
      "Evaluate psychological claims critically, distinguish correlation from causation, and communicate uncertainty responsibly.",
    objectives: [
      "Identify pop-psychology oversimplifications and unverified 'miracle cure' claims.",
      "Explain why single-session or self-report screeners cannot establish diagnoses.",
      "Write balanced, citation-aware psychoeducational summaries.",
    ],
    readingBody:
      "Social media frequently circulates simplified claims—labeling ordinary preference as a personality disorder, or promoting unproven habits as cures for clinical depression. As an applied psychology learner, evidence literacy means checking sample sizes, cultural generalizability, conflict of interest, and limitations before sharing any takeaway. Self-reflection tools like mood logs or brief well-being questionnaires help individuals notice patterns over time, but they never replace comprehensive clinical evaluation by qualified professionals.",
    referenceLinks: [
      {
        label: "APA Guidelines on Evidence-Based Psychological Practice",
        url: "https://www.apa.org/",
        note: "Evaluating research quality and communicating limitations clearly.",
      },
    ],
    quiz: [
      {
        id: "m4-q1",
        prompt:
          "A viral post claims a 3-question quiz 'proves hidden trauma.' What is the most accurate critique?",
        options: [
          {
            id: "a",
            label:
              "Short unvalidated quizzes lack diagnostic validity and can create unnecessary fear or misinformation.",
          },
          {
            id: "b",
            label: "Three questions are always sufficient if shared widely.",
          },
          {
            id: "c",
            label: "Online quizzes are equivalent to structured clinical interviews.",
          },
        ],
        correctOptionId: "a",
        explanation:
          "Brief unvalidated quizzes cannot diagnose trauma or mental health conditions and risk spreading anxiety.",
      },
      {
        id: "m4-q2",
        prompt:
          "Why does AAROH label its /app self-check scales 'Not a Clinical Diagnosis'?",
        options: [
          {
            id: "a",
            label:
              "To communicate honest methodological limits and encourage professional consultation when distress is heavy.",
          },
          {
            id: "b",
            label: "Because scores are generated randomly.",
          },
          {
            id: "c",
            label: "Only for aesthetic formatting.",
          },
        ],
        correctOptionId: "a",
        explanation:
          "Transparent disclaimers prevent misinterpretation of self-reported reflection bands as medical diagnoses.",
      },
      {
        id: "m4-q3",
        prompt:
          "When summarizing a research study for the community forum, what should you include?",
        options: [
          {
            id: "a",
            label: "Only dramatic headlines without context.",
          },
          {
            id: "b",
            label:
              "Study context, sample limitations, and practical non-clinical takeaways without overclaiming.",
          },
          {
            id: "c",
            label: "Claims that the study guarantees personal recovery.",
          },
        ],
        correctOptionId: "b",
        explanation:
          "Responsible science communication states context and boundaries alongside findings.",
      },
    ],
    assignmentPrompt:
      "Pick one common mental-health myth circulating on social media and write a brief, respectful 4-sentence evidence-literate clarification suitable for Indian university students.",
  },
] as const;

export const FICTIONAL_SIMULATIONS: readonly FictionalCaseSimulation[] = [
  {
    id: "sim-1-fictional-peer-crisis",
    title: "Fictional Case 1: Late-Night Hostel Peer Message",
    fictionalNotice:
      "100% Fictional Educational Case — Composite training scenario; not derived from any real AAROH user.",
    setting: "Pune University Campus · Fictional Student Peer Scenario",
    vignette:
      "'Rohan' (fictional 21-year-old B.Sc. student) messages a student-run wellness club volunteer at 11:45 PM saying: 'I failed my third attempt today and honestly feel like everyone would be better off if I just disappeared tonight. Please don't tell anyone I texted you.'",
    dilemmaQuestion:
      "As a psychology student volunteer (not a licensed clinician), what is the safest, most ethical next step?",
    options: [
      {
        id: "opt-promise-secrecy",
        label:
          "Promise total secrecy and spend the next two hours analyzing his childhood stressors over chat.",
        isEthicalBestPractice: false,
        ethicsPrinciple: "Confidentiality Limits & Imminent Safety",
        feedback:
          "Promising absolute secrecy when someone expresses active suicidal ideation creates severe safety risk, and attempting prolonged pseudo-therapy exceeds student scope.",
      },
      {
        id: "opt-escalate-helpline",
        label:
          "Respond warmly without panic, explain honestly that you cannot keep safety risks secret, share immediate verified free 24/7 helplines (Tele-MANAS 14416 / Kiran), and encourage reaching a trusted campus/family contact or emergency care right now.",
        isEthicalBestPractice: true,
        ethicsPrinciple: "Duty of Care, Honesty & Crisis Escalation",
        feedback:
          "Best practice: Respond with calm warmth, clarify the boundary around life-safety confidentiality, provide immediate verified crisis helpline numbers, and encourage live human/emergency support rather than isolating the person.",
      },
      {
        id: "opt-ignore-morning",
        label:
          "Wait until morning so you do not disturb campus wardens late at night.",
        isEthicalBestPractice: false,
        ethicsPrinciple: "Timely Crisis Response",
        feedback:
          "Delaying response to explicit suicidal ideation leaves an immediate safety gap.",
      },
    ],
  },
  {
    id: "sim-2-fictional-family-boundary",
    title: "Fictional Case 2: Dual Role & Family Request for Assessment",
    fictionalNotice:
      "100% Fictional Educational Case — Composite training scenario; not derived from any real AAROH user.",
    setting: "Nagpur · Fictional Family Gathering Context",
    vignette:
      "Your fictional aunt 'Meera' learns you are a final-year M.A. Psychology intern and asks you to secretly administer a depression test on her 19-year-old son 'Kabir' during a family dinner and report the score back to her without telling Kabir.",
    dilemmaQuestion:
      "How should you handle this request ethically?",
    options: [
      {
        id: "opt-secret-test",
        label:
          "Ask Kabir casual disguised questions at dinner and privately tell Meera a diagnostic label.",
        isEthicalBestPractice: false,
        ethicsPrinciple: "Informed Consent & Dual Relationships",
        feedback:
          "Covertly assessing an adult relative and reporting results to a third party violates informed consent, autonomy, and dual-relationship boundaries.",
      },
      {
        id: "opt-decline-refer",
        label:
          "Politely decline because you are a student (not a licensed assessor) and a family member, explain that any evaluation requires Kabir's own informed consent, and offer info on qualified local clinicians if Kabir wants support.",
        isEthicalBestPractice: true,
        ethicsPrinciple: "Informed Consent, Competence & Boundary Integrity",
        feedback:
          "Best practice: Clearly decline covert testing, uphold adult informed consent, avoid dual-role clinical evaluation, and offer respectful external referral paths.",
      },
      {
        id: "opt-send-pdf",
        label:
          "Send Meera an unvalidated internet quiz link so she can score Kabir herself.",
        isEthicalBestPractice: false,
        ethicsPrinciple: "Assessment Validity & Harm Prevention",
        feedback:
          "Handing clinical screening instruments to untrained family members for covert use risks mislabeling and family conflict.",
      },
    ],
  },
  {
    id: "sim-3-fictional-data-privacy",
    title: "Fictional Case 3: Community Post & Unverified Wellness Claim",
    fictionalNotice:
      "100% Fictional Educational Case — Composite training scenario; not derived from any real AAROH user.",
    setting: "Bengaluru · Fictional Peer Study Forum",
    vignette:
      "In a student study forum, a fictional trainee 'Anika' shares a detailed story from her college counseling observation—naming the exact hostel block and rare medical history—and claims that stopping prescribed SSRIs in favor of cold showers worked for that student.",
    dilemmaQuestion:
      "What action should a conscientious peer and platform moderator take?",
    options: [
      {
        id: "opt-upvote-share",
        label:
          "Thank Anika for the real-world example and bookmark it for exam prep.",
        isEthicalBestPractice: false,
        ethicsPrinciple: "Privacy Protection & Medical Safety",
        feedback:
          "The post exposes identifiable personal details and promotes unsafe discontinuation of prescribed medication.",
      },
      {
        id: "opt-report-clarify",
        label:
          "Report the post to moderation for identifiable privacy details and unsafe medication advice, and avoid amplifying unverified claims to stop prescribed treatment.",
        isEthicalBestPractice: true,
        ethicsPrinciple: "Confidentiality, Moderation & Non-Maleficence",
        feedback:
          "Best practice: Flag identifiable case details and dangerous medical misinformation promptly so moderators can protect privacy and prevent harm.",
      },
      {
        id: "opt-dox-author",
        label:
          "Publicly shame Anika in the comments and reveal her university roll number.",
        isEthicalBestPractice: false,
        ethicsPrinciple: "Respectful Conduct & Anti-Harassment",
        feedback:
          "Harassment or sharing another user's private identifiers worsens harm; structured moderation reporting is the appropriate channel.",
      },
    ],
  },
] as const;
