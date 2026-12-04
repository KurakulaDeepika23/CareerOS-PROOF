import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRoadmapProgress,
  normalizeCareerOSState,
  validateStudentProfileInput,
} from '../src/utils/careerHelpers.ts';
import type { PersonalCareerRoadmap } from '../src/types/career.ts';

describe('Profile validation and backward-compatible state normalization', () => {
  it('validates required student profile fields', () => {
    assert.equal(
      validateStudentProfileInput({ name: '   ', degree: 'B.Tech', targetCareer: 'SWE' }).valid,
      false
    );
    assert.equal(
      validateStudentProfileInput({ name: 'Asha', degree: '', targetCareer: 'SWE' }).valid,
      false
    );
    assert.equal(
      validateStudentProfileInput({ name: 'Asha', degree: 'B.Tech', targetCareer: '  ' }).valid,
      false
    );
    assert.deepEqual(
      validateStudentProfileInput({
        name: 'Asha',
        degree: 'B.Tech CSE',
        targetCareer: 'Full-Stack Software Engineer',
      }),
      { valid: true, error: null }
    );
  });

  it('normalizes legacy saved localStorage states missing strengths, goals, discovery, and roadmap milestones', () => {
    const legacySavedState = {
      isSampleMode: false,
      profile: {
        name: 'Kiran Rao',
        degree: 'B.E. Electronics',
        academicYear: 'Year 1 (First-Year Undergraduate)',
        targetCareer: 'Embedded & Robotics Engineer',
        interests: ['Microcontrollers'],
        claimedSkills: ['C', 'Git'],
        updatedAt: '2026-10-01T10:00:00.000Z',
      },
      gapAnalysis: null,
      missions: [
        {
          id: 'm1',
          title: 'Legacy Mission',
          targetSkills: ['C'],
          difficulty: 'Starter',
          estimatedTime: '2h',
          objective: 'Test',
          instructions: ['Do X'],
          expectedOutcome: 'Works',
          evaluationCriteria: ['Clean'],
          status: 'active',
          createdAt: '2026-10-01T10:00:00.000Z',
        },
      ],
      projects: [],
      nextBestMove: null,
      agentMessages: [],
    };

    const normalized = normalizeCareerOSState(legacySavedState);
    assert.equal(normalized.profile.name, 'Kiran Rao');
    assert.deepEqual(normalized.profile.strengths, []);
    assert.equal(normalized.profile.goals, '');
    assert.equal(normalized.careerDiscovery, null);
    assert.deepEqual(normalized.completedRoadmapMilestones, []);
    assert.equal(normalized.missions.length, 1);
  });

  it('falls back safely when raw saved state is invalid or missing profile', () => {
    const fromNull = normalizeCareerOSState(null);
    assert.equal(fromNull.isSampleMode, true);
    assert.ok(fromNull.profile.name.length > 0);
  });

  it('computes personal roadmap milestone progress accurately', () => {
    const roadmap: PersonalCareerRoadmap = {
      shortTermGoals: ['Learn Git'],
      longTermGoals: ['Land internship'],
      recommendedQualifications: ['GitHub Foundations'],
      milestones: [
        {
          id: 'ms-1',
          phase: 'Month 1',
          title: 'Version Control Mastery',
          skillsToLearn: ['Git'],
          qualificationOrCredential: 'Course',
          deliverable: 'Repo',
          timeframe: 'Weeks 1-2',
        },
        {
          id: 'ms-2',
          phase: 'Month 2',
          title: 'REST API Fundamentals',
          skillsToLearn: ['REST APIs'],
          qualificationOrCredential: 'Project',
          deliverable: 'API',
          timeframe: 'Weeks 3-6',
        },
        {
          id: 'ms-3',
          phase: 'Month 3',
          title: 'Database Modeling',
          skillsToLearn: ['SQL'],
          qualificationOrCredential: 'Lab',
          deliverable: 'Schema',
          timeframe: 'Weeks 7-10',
        },
      ],
    };

    assert.deepEqual(computeRoadmapProgress(undefined, ['ms-1']), {
      completedCount: 0,
      totalCount: 0,
      percentage: 0,
    });

    assert.deepEqual(computeRoadmapProgress(roadmap, ['ms-1', 'ms-3', 'non-existent']), {
      completedCount: 2,
      totalCount: 3,
      percentage: 67,
    });

    assert.deepEqual(computeRoadmapProgress(roadmap, ['ms-1', 'ms-2', 'ms-3']), {
      completedCount: 3,
      totalCount: 3,
      percentage: 100,
    });
  });
});
