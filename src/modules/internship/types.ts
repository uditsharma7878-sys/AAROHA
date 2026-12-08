export type InternshipApplicationStatus =
  | "pending"
  | "in_review"
  | "approved"
  | "rejected"
  | "withdrawn";

export interface InternshipApplicationRecord {
  id: string;
  userId: string;
  applicantName: string;
  institution: string;
  degreeProgram: string;
  yearOfStudy: string;
  statementSummary: string;
  status: InternshipApplicationStatus;
  reviewNote: string;
  batchCode: string | null;
  mentorLabel: string | null;
  documentPath: string | null;
  documentMime: string | null;
  documentSizeBytes: number | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InternshipNotificationRecord {
  id: string;
  userId: string;
  applicationId: string | null;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: readonly { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

export interface InternshipLearningModule {
  id: string;
  order: number;
  title: string;
  durationMinutes: number;
  summary: string;
  objectives: readonly string[];
  readingBody: string;
  referenceLinks: readonly { label: string; url: string; note: string }[];
  quiz: readonly QuizQuestion[];
  assignmentPrompt: string;
}

export interface ModuleProgressRecord {
  moduleId: string;
  readingCompleted: boolean;
  quizScore: number;
  quizTotal: number;
  quizPassed: boolean;
  updatedAt: string | null;
}

export interface AssignmentSubmissionRecord {
  id: string;
  userId: string;
  moduleId: string;
  responseText: string;
  status: "submitted" | "reviewed";
  submittedAt: string;
  updatedAt: string;
}

export interface SimulationOption {
  id: string;
  label: string;
  isEthicalBestPractice: boolean;
  feedback: string;
  ethicsPrinciple: string;
}

export interface FictionalCaseSimulation {
  id: string;
  title: string;
  fictionalNotice: string;
  setting: string;
  vignette: string;
  dilemmaQuestion: string;
  options: readonly SimulationOption[];
}

export interface SimulationAttemptRecord {
  id: string;
  userId: string;
  simulationId: string;
  selectedOptionId: string;
  reflectionNote: string;
  isEthicalBestPractice: boolean;
  createdAt: string;
}

export type CommunityTopic =
  | "ethics"
  | "study_notes"
  | "case_discussion"
  | "research_methods";

export interface CommunityCommentRecord {
  id: string;
  postId: string;
  authorUserId: string;
  authorDisplayName: string;
  body: string;
  isHidden: boolean;
  createdAt: string;
}

export interface CommunityPostRecord {
  id: string;
  authorUserId: string;
  authorDisplayName: string;
  topic: CommunityTopic;
  title: string;
  body: string;
  isHidden: boolean;
  createdAt: string;
  comments: CommunityCommentRecord[];
  reactionCounts: { helpful: number; insightful: number };
  viewerReactions: ("helpful" | "insightful")[];
}

export interface CertificateEligibilityResult {
  eligible: boolean;
  completedModules: number;
  totalModules: number;
  passedQuizzes: number;
  submittedAssignments: number;
  completedSimulations: number;
  totalSimulations: number;
  missingItems: string[];
}

export interface InternshipCertificateRecord {
  id: string;
  userId: string;
  certificateCode: string;
  recipientName: string;
  programTitle: string;
  batchCode: string | null;
  nonAccreditationNotice: string;
  issuedAt: string;
  revokedAt: string | null;
}
