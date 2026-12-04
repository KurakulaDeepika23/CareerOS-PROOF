import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeSkillTruthSummary } from '../src/utils/truthEngine.ts';
import type { ProjectArtifact, ProofMission, StudentProfile } from '../src/types/career.ts';

function makeProfile(claimedSkills: string[]): StudentProfile {
  return {
    name: 'Test Student',
    degree: 'B.Tech CSE',
    academicYear: 'Year 1 (First-Year Undergraduate)',
    targetCareer: 'Full-Stack Software Engineer',
    interests: ['Systems'],
    strengths: ['Debugging'],
    goals: 'Get internship ready',
    claimedSkills,
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
}

function makeMission(overrides: Partial<ProofMission>): ProofMission {
  return {
    id: 'm-1',
    title: 'Sample Mission',
    targetSkills: ['Python'],
    difficulty: 'Starter',
    estimatedTime: '2h',
    objective: 'Build CLI tool',
    instructions: ['Step 1'],
    expectedOutcome: 'Working script',
    evaluationCriteria: ['Runs cleanly'],
    status: 'active',
    createdAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('Skill Truth Engine', () => {
  it('never automatically classifies claimed skills as demonstrated or project-backed', () => {
    const profile = makeProfile(['Python', 'React', 'Docker']);
    const summary = computeSkillTruthSummary(profile, [], []);

    assert.deepEqual(summary.claimed, ['Docker', 'Python', 'React']);
    assert.deepEqual(summary.demonstrated, []);
    assert.deepEqual(summary.projectBacked, []);
    assert.equal(summary.entries.every((e) => e.highestTier === 'claimed'), true);
  });

  it('does not promote skills from active or needs_revision missions', () => {
    const profile = makeProfile(['SQL']);
    const missions: ProofMission[] = [
      makeMission({
        id: 'm-active',
        status: 'active',
        evaluation: undefined,
      }),
      makeMission({
        id: 'm-revision',
        status: 'needs_revision',
        evaluation: {
          verdict: 'Needs Revision',
          passed: false,
          summary: 'Missing queries',
          strengths: [],
          improvements: ['Add JOINs'],
          criteriaAssessment: [],
          demonstratedSkillsEarned: ['SQL'],
          projectBackedSkillsEarned: ['SQL'],
          disclaimer: 'AI feedback only',
          evaluatedAt: '2026-12-01T00:00:00.000Z',
        },
      }),
    ];

    const summary = computeSkillTruthSummary(profile, missions, []);
    assert.deepEqual(summary.claimed, ['SQL']);
    assert.deepEqual(summary.demonstrated, []);
    assert.deepEqual(summary.projectBacked, []);
  });

  it('promotes skills only when mission is completed and passed, and deduplicates case-insensitively', () => {
    const profile = makeProfile(['python', 'Git']);
    const missions: ProofMission[] = [
      makeMission({
        id: 'm-pass',
        status: 'completed',
        evaluation: {
          verdict: 'Strong Proof',
          passed: true,
          summary: 'Good implementation',
          strengths: ['Clean CLI'],
          improvements: [],
          criteriaAssessment: [],
          demonstratedSkillsEarned: ['Python'],
          projectBackedSkillsEarned: [],
          disclaimer: 'AI feedback only',
          evaluatedAt: '2026-12-01T00:00:00.000Z',
        },
      }),
    ];

    const summary = computeSkillTruthSummary(profile, missions, []);
    assert.deepEqual(summary.demonstrated, ['python']);
    assert.deepEqual(summary.projectBacked, []);

    const pythonEntry = summary.entries.find((e) => e.skill.toLowerCase() === 'python');
    assert.ok(pythonEntry);
    assert.equal(pythonEntry.isClaimed, true);
    assert.equal(pythonEntry.isDemonstrated, true);
    assert.equal(pythonEntry.isProjectBacked, false);
    assert.equal(pythonEntry.highestTier, 'demonstrated');
    assert.deepEqual(pythonEntry.missionIds, ['m-pass']);
  });

  it('grants project-backed status only for substantive project artifacts', () => {
    const profile = makeProfile(['REST APIs']);
    const projects: ProjectArtifact[] = [
      {
        id: 'empty-proj',
        title: 'Placeholder',
        description: '   ',
        projectLink: '',
        skills: ['Docker'],
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      {
        id: 'real-proj',
        title: 'Campus API',
        description: 'Built Express REST endpoints with input validation',
        projectLink: 'https://github.com/student/campus-api',
        skills: ['rest apis', 'TypeScript'],
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ];

    const summary = computeSkillTruthSummary(profile, [], projects);
    assert.deepEqual(summary.projectBacked, ['REST APIs', 'TypeScript']);
    assert.equal(summary.entries.some((e) => e.skill === 'Docker'), false);

    const restEntry = summary.entries.find((e) => e.skill === 'REST APIs');
    assert.ok(restEntry);
    assert.equal(restEntry.isClaimed, true);
    assert.equal(restEntry.isDemonstrated, false);
    assert.equal(restEntry.isProjectBacked, true);
    assert.equal(restEntry.highestTier, 'project_backed');
    assert.deepEqual(restEntry.projectIds, ['real-proj']);
  });
});
