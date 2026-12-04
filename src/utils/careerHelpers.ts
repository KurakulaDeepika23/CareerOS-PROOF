import type {
  CareerOSState,
  PersonalCareerRoadmap,
  StudentProfile,
} from '../types/career';
import { createSampleCareerState } from '../data/sampleStudent';

export interface ProfileValidationResult {
  valid: boolean;
  error: string | null;
}

export function validateStudentProfileInput(input: {
  name: string;
  degree: string;
  targetCareer: string;
}): ProfileValidationResult {
  if (!input.name.trim()) {
    return {
      valid: false,
      error: 'Please enter your name so your Living Skill Passport can be personalized.',
    };
  }
  if (!input.degree.trim()) {
    return {
      valid: false,
      error: 'Please specify your engineering degree or major.',
    };
  }
  if (!input.targetCareer.trim()) {
    return {
      valid: false,
      error: 'Please select or enter a target career role.',
    };
  }
  return { valid: true, error: null };
}

/**
 * Backward-compatible normalizer for profiles/states saved in older versions of localStorage.
 */
export function normalizeCareerOSState(raw: unknown): CareerOSState {
  const fallback = createSampleCareerState();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const candidate = raw as Partial<CareerOSState> & {
    profile?: Partial<StudentProfile>;
  };

  if (!candidate.profile) {
    return fallback;
  }

  const normalizedProfile: StudentProfile = {
    name: typeof candidate.profile.name === 'string' ? candidate.profile.name : '',
    degree:
      typeof candidate.profile.degree === 'string'
        ? candidate.profile.degree
        : 'B.Tech / B.E. Engineering',
    academicYear:
      typeof candidate.profile.academicYear === 'string'
        ? candidate.profile.academicYear
        : 'Year 1 (First-Year Undergraduate)',
    targetCareer:
      typeof candidate.profile.targetCareer === 'string'
        ? candidate.profile.targetCareer
        : 'Full-Stack Software Engineer',
    interests: Array.isArray(candidate.profile.interests)
      ? candidate.profile.interests.filter((x): x is string => typeof x === 'string')
      : [],
    strengths: Array.isArray(candidate.profile.strengths)
      ? candidate.profile.strengths.filter((x): x is string => typeof x === 'string')
      : [],
    goals: typeof candidate.profile.goals === 'string' ? candidate.profile.goals : '',
    claimedSkills: Array.isArray(candidate.profile.claimedSkills)
      ? candidate.profile.claimedSkills.filter((x): x is string => typeof x === 'string')
      : [],
    avatarUrl:
      typeof candidate.profile.avatarUrl === 'string'
        ? candidate.profile.avatarUrl
        : undefined,
    updatedAt:
      typeof candidate.profile.updatedAt === 'string'
        ? candidate.profile.updatedAt
        : new Date().toISOString(),
  };

  return {
    isSampleMode: Boolean(candidate.isSampleMode),
    profile: normalizedProfile,
    careerDiscovery: candidate.careerDiscovery ?? null,
    gapAnalysis: candidate.gapAnalysis ?? null,
    completedRoadmapMilestones: Array.isArray(candidate.completedRoadmapMilestones)
      ? candidate.completedRoadmapMilestones.filter((x): x is string => typeof x === 'string')
      : [],
    missions: Array.isArray(candidate.missions) ? candidate.missions : [],
    projects: Array.isArray(candidate.projects) ? candidate.projects : [],
    nextBestMove: candidate.nextBestMove ?? null,
    agentMessages: Array.isArray(candidate.agentMessages) ? candidate.agentMessages : [],
  };
}

export function computeRoadmapProgress(
  roadmap: PersonalCareerRoadmap | undefined,
  completedMilestoneIds: string[]
): { completedCount: number; totalCount: number; percentage: number } {
  const milestones = roadmap?.milestones ?? [];
  const totalCount = milestones.length;
  if (totalCount === 0) {
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }
  const completedSet = new Set(completedMilestoneIds);
  const completedCount = milestones.filter((m) => completedSet.has(m.id)).length;
  return {
    completedCount,
    totalCount,
    percentage: Math.round((completedCount / totalCount) * 100),
  };
}
