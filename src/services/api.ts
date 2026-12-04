import type {
  AgentMessage,
  AIEvaluation,
  CareerDiscoveryResult,
  MissionDifficulty,
  NextBestMove,
  ProjectArtifact,
  ProofMission,
  SkillGapAnalysis,
  SkillTruthSummary,
  StudentProfile,
  WeeklyActionItem,
} from '../types/career';

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const rawMsg = typeof data?.error === 'string' ? data.error : '';
    if (rawMsg && !rawMsg.trim().startsWith('{')) {
      throw new Error(rawMsg);
    }
    if (res.status === 503) {
      throw new Error(
        'The AI service is temporarily busy. Please wait a few seconds and try again.'
      );
    }
    if (res.status === 429) {
      throw new Error('AI rate limit reached. Please wait a moment and try again.');
    }
    throw new Error('Something went wrong while contacting the AI service. Please try again.');
  }
  return data as T;
}

export async function discoverCareers(params: {
  profile: StudentProfile;
  skillTruth: SkillTruthSummary;
}): Promise<CareerDiscoveryResult> {
  return postJson<CareerDiscoveryResult>('/api/discover-careers', params);
}

export async function analyzeSkillGaps(params: {
  profile: StudentProfile;
  skillTruth: SkillTruthSummary;
  completedMissions: ProofMission[];
  projects: ProjectArtifact[];
  completedRoadmapMilestones: string[];
}): Promise<SkillGapAnalysis> {
  return postJson<SkillGapAnalysis>('/api/analyze-gaps', params);
}

export async function generateProofMission(params: {
  profile: StudentProfile;
  skillTruth: SkillTruthSummary;
  focusSkill?: string;
  difficulty?: MissionDifficulty;
  recentMissions: ProofMission[];
}): Promise<Omit<ProofMission, 'id' | 'status' | 'createdAt'>> {
  return postJson<Omit<ProofMission, 'id' | 'status' | 'createdAt'>>('/api/missions/generate', params);
}

export async function evaluateMissionEvidence(params: {
  profile: StudentProfile;
  mission: ProofMission;
  submission: { description: string; projectLink: string };
}): Promise<AIEvaluation> {
  return postJson<AIEvaluation>('/api/missions/evaluate', params);
}

export async function fetchNextBestMove(params: {
  profile: StudentProfile;
  skillTruth: SkillTruthSummary;
  gapAnalysis: SkillGapAnalysis | null;
  completedMissions: ProofMission[];
  projects: ProjectArtifact[];
  completedRoadmapMilestones: string[];
}): Promise<NextBestMove> {
  return postJson<NextBestMove>('/api/agent/next-move', params);
}

export interface AgentChatResponse {
  reply: string;
  identifiedGaps: string[];
  recommendedNextMission: {
    skill: string;
    title: string;
    difficulty: MissionDifficulty;
    whyUseful: string;
  };
  weeklyActionPlan?: WeeklyActionItem[];
}

export async function sendAgentMessage(params: {
  message: string;
  history: AgentMessage[];
  profile: StudentProfile;
  skillTruth: SkillTruthSummary;
  gapAnalysis: SkillGapAnalysis | null;
  completedMissions: ProofMission[];
  projects: ProjectArtifact[];
  completedRoadmapMilestones: string[];
}): Promise<AgentChatResponse> {
  return postJson<AgentChatResponse>('/api/agent/chat', params);
}
