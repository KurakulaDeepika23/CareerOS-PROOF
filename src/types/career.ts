export type NavTab =
  | 'overview'
  | 'profile'
  | 'gaps'
  | 'missions'
  | 'passport'
  | 'agent';

export type SkillEvidenceTier = 'claimed' | 'demonstrated' | 'project_backed';

export type MissionDifficulty = 'Starter' | 'Intermediate' | 'Stretch';

export interface StudentProfile {
  name: string;
  degree: string;
  academicYear: string;
  targetCareer: string;
  interests: string[];
  strengths: string[];
  goals: string;
  claimedSkills: string[];
  avatarUrl?: string;
  updatedAt: string;
}

export interface CareerRecommendation {
  title: string;
  fitLevel: 'Strong Match' | 'Good Match' | 'Emerging Fit';
  whyItFits: string;
  keySkillsRequired: string[];
  recommendedQualification: string;
  firstYearAction: string;
}

export interface CareerDiscoveryResult {
  summary: string;
  recommendations: CareerRecommendation[];
  disclaimer: string;
  generatedAt: string;
}

export interface RequiredCoreSkill {
  skill: string;
  category: string;
  priority: 'High' | 'Medium' | 'Foundational';
  currentStatus: 'missing' | 'claimed_only' | 'demonstrated' | 'project_backed';
  whyRequired: string;
}

export interface MissingSkillGap {
  skill: string;
  priority: 'High' | 'Medium' | 'Foundational';
  gapType: 'Missing' | 'Unproven Claim';
  whyItMatters: string;
  whatToLearnNext: string;
  recommendedFirstProject: string;
  estimatedHours: number;
}

export interface RoadmapPhase {
  phase: string;
  focus: string;
  actionItem: string;
}

export interface RoadmapMilestone {
  id: string;
  phase: string;
  title: string;
  skillsToLearn: string[];
  qualificationOrCredential: string;
  deliverable: string;
  timeframe: string;
}

export interface PersonalCareerRoadmap {
  shortTermGoals: string[];
  longTermGoals: string[];
  recommendedQualifications: string[];
  milestones: RoadmapMilestone[];
}

export interface LearningRecommendation {
  title: string;
  resourceType: 'Course' | 'Learning Resource' | 'Practical Project';
  targetSkill: string;
  formatOrProvider: string;
  whyRecommended: string;
  estimatedTime: string;
}

export interface SkillGapAnalysis {
  readinessSummary: string;
  targetRoleOverview: string;
  requiredCoreSkills: RequiredCoreSkill[];
  missingSkills: MissingSkillGap[];
  nextLearningRoadmap: RoadmapPhase[];
  personalRoadmap?: PersonalCareerRoadmap;
  learningRecommendations?: LearningRecommendation[];
  recommendationDisclaimer?: string;
  analyzedAt: string;
}

export interface CriterionAssessment {
  criterion: string;
  status: 'Met' | 'Partially Met' | 'Not Evidenced';
  note: string;
}

export interface AIEvaluation {
  verdict: 'Strong Proof' | 'Developing Proof' | 'Needs Revision';
  passed: boolean;
  summary: string;
  strengths: string[];
  improvements: string[];
  criteriaAssessment: CriterionAssessment[];
  demonstratedSkillsEarned: string[];
  projectBackedSkillsEarned: string[];
  disclaimer: string;
  evaluatedAt: string;
}

export interface MissionSubmission {
  description: string;
  projectLink: string;
  submittedAt: string;
}

export interface ProofMission {
  id: string;
  title: string;
  targetSkills: string[];
  difficulty: MissionDifficulty;
  estimatedTime: string;
  objective: string;
  instructions: string[];
  expectedOutcome: string;
  evaluationCriteria: string[];
  status: 'active' | 'completed' | 'needs_revision';
  createdAt: string;
  isSample?: boolean;
  submission?: MissionSubmission;
  evaluation?: AIEvaluation;
}

export interface ProjectArtifact {
  id: string;
  title: string;
  description: string;
  projectLink: string;
  skills: string[];
  sourceMissionId?: string;
  createdAt: string;
  isSample?: boolean;
}

export interface NextBestMove {
  headline: string;
  recommendedSkill: string;
  recommendedDifficulty: MissionDifficulty;
  missionIdeaTitle: string;
  whyUsefulNow: string;
  currentGapObservation: string;
  immediateSteps: string[];
  generatedAt: string;
}

export interface WeeklyActionItem {
  dayOrWindow: string;
  focusArea: string;
  task: string;
  expectedOutput: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  identifiedGaps?: string[];
  recommendedNextMission?: {
    skill: string;
    title: string;
    difficulty: MissionDifficulty;
    whyUseful: string;
  };
  weeklyActionPlan?: WeeklyActionItem[];
  timestamp: string;
}

export interface SkillTruthLedgerEntry {
  skill: string;
  isClaimed: boolean;
  isDemonstrated: boolean;
  isProjectBacked: boolean;
  highestTier: SkillEvidenceTier;
  missionIds: string[];
  projectIds: string[];
}

export interface SkillTruthSummary {
  claimed: string[];
  demonstrated: string[];
  projectBacked: string[];
  entries: SkillTruthLedgerEntry[];
}

export interface CareerOSState {
  isSampleMode: boolean;
  profile: StudentProfile;
  careerDiscovery: CareerDiscoveryResult | null;
  gapAnalysis: SkillGapAnalysis | null;
  completedRoadmapMilestones: string[];
  missions: ProofMission[];
  projects: ProjectArtifact[];
  nextBestMove: NextBestMove | null;
  agentMessages: AgentMessage[];
}
