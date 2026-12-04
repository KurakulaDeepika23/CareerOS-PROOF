import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const PRIMARY_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;
const ATTEMPT_TIMEOUT_MS = 15000;

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function parseErrorCodeAndMessage(err: unknown): { code?: number; statusText?: string; rawMessage: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const errObj = err as { status?: number; code?: number } | null;
  let code = typeof errObj?.status === 'number' ? errObj.status : typeof errObj?.code === 'number' ? errObj.code : undefined;
  let statusText: string | undefined;
  let rawMessage = raw;

  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const inner = parsed?.error ?? parsed;
      if (typeof inner?.code === 'number') code = inner.code;
      if (typeof inner?.status === 'string') statusText = inner.status;
      if (typeof inner?.message === 'string') rawMessage = inner.message;
    } catch {
      // Keep original string if not valid JSON
    }
  }

  return { code, statusText, rawMessage };
}

export function isRetryableTransientError(err: unknown): boolean {
  const { code, statusText, rawMessage } = parseErrorCodeAndMessage(err);
  const combined = `${code ?? ''} ${statusText ?? ''} ${rawMessage}`.toUpperCase();
  return (
    code === 503 ||
    code === 429 ||
    code === 500 ||
    code === 502 ||
    code === 504 ||
    combined.includes('UNAVAILABLE') ||
    combined.includes('RESOURCE_EXHAUSTED') ||
    combined.includes('HIGH DEMAND') ||
    combined.includes('OVERLOADED') ||
    combined.includes('TIMED OUT') ||
    combined.includes('FETCH FAILED')
  );
}

export function extractErrorDetails(err: unknown): { status: number; message: string } {
  const { code, statusText, rawMessage } = parseErrorCodeAndMessage(err);
  const upper = `${code ?? ''} ${statusText ?? ''} ${rawMessage}`.toUpperCase();

  if (rawMessage.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: rawMessage };
  }
  if (
    code === 403 ||
    code === 400 ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID')
  ) {
    return {
      status: 400,
      message: 'Gemini API key issue detected. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (code === 429 || upper.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment and try again.',
    };
  }
  if (
    code === 503 ||
    upper.includes('UNAVAILABLE') ||
    upper.includes('HIGH DEMAND') ||
    upper.includes('OVERLOADED') ||
    upper.includes('TIMED OUT')
  ) {
    return {
      status: 503,
      message: 'The AI service is temporarily experiencing high demand. Please wait a few seconds and try again.',
    };
  }
  if (code === 404 || upper.includes('NOT_FOUND')) {
    return {
      status: 502,
      message: 'The configured AI model is temporarily unavailable. Please try again shortly.',
    };
  }

  const safeMessage = rawMessage.trim().startsWith('{')
    ? 'The AI service encountered a temporary error. Please try again.'
    : rawMessage || 'An unexpected AI service error occurred. Please try again.';

  return { status: 500, message: safeMessage };
}

function withTimeout<T>(promise: Promise<T>, ms: number, model: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`503 UNAVAILABLE: Request to ${model} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function callGeminiWithRetry<T>(
  runForModel: (model: string) => Promise<T>,
  retriesPerModel = 1
): Promise<T> {
  let lastError: unknown;

  for (const model of FALLBACK_GEMINI_MODELS) {
    for (let attempt = 0; attempt <= retriesPerModel; attempt++) {
      try {
        return await withTimeout(runForModel(model), ATTEMPT_TIMEOUT_MS, model);
      } catch (err) {
        lastError = err;
        const { code, statusText, rawMessage } = parseErrorCodeAndMessage(err);
        const upper = `${code ?? ''} ${statusText ?? ''} ${rawMessage}`.toUpperCase();

        // Auth/config errors should fail fast without retrying
        if (
          upper.includes('API_KEY_INVALID') ||
          upper.includes('PERMISSION_DENIED') ||
          rawMessage.includes('not configured')
        ) {
          throw err;
        }

        // If 404 NOT_FOUND for this model, immediately try next fallback model
        if (code === 404 || upper.includes('NOT_FOUND')) {
          break;
        }

        // Retry transient 503/429/5xx errors with exponential backoff
        if (isRetryableTransientError(err) && attempt < retriesPerModel) {
          await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
          continue;
        }

        // If still failing with 503/429 on this model, try next model in fallback list
        if (isRetryableTransientError(err)) {
          break;
        }

        throw err;
      }
    }
  }

  throw lastError;
}

const app = express();
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, model: PRIMARY_GEMINI_MODEL, fallbackModels: FALLBACK_GEMINI_MODELS });
});

// 0. AI Career Discovery
app.post('/api/discover-careers', async (req, res) => {
  try {
    const { profile, skillTruth } = req.body ?? {};
    if (!profile || (!profile.degree && (!profile.interests || profile.interests.length === 0))) {
      res.status(400).json({
        error: 'Please provide your degree or at least one interest or strength to discover career paths.',
      });
      return;
    }

    const ai = createGeminiClient();

    const prompt = `Recommend 4 personalized engineering/technology career paths tailored to this student.

STUDENT PROFILE:
- Education: ${profile.degree || 'Engineering Undergraduate'} (${profile.academicYear || 'Year 1'})
- Interests: ${(profile.interests || []).join(', ') || 'None specified'}
- Strengths: ${(profile.strengths || []).join(', ') || 'None specified'}
- Career Goals: ${profile.goals || 'Become job-ready early in university'}
- Current Target Career: ${profile.targetCareer || 'Exploring options'}
- Claimed Skills: ${(skillTruth?.claimed || profile.claimedSkills || []).join(', ') || 'None'}
- Demonstrated Skills: ${(skillTruth?.demonstrated || []).join(', ') || 'None'}
- Project-Backed Skills: ${(skillTruth?.projectBacked || []).join(', ') || 'None'}

Rules:
1. Tailor recommendations specifically to their education level (${profile.academicYear || 'Year 1'}), strengths, interests, skills, and career goals.
2. Provide 3 to 4 distinct, realistic career paths with concrete reasons why each fits, key skills required, a relevant starter qualification/certification or coursework milestone, and one practical first-year action.
3. Keep recommendations honest and clearly advisory.`;

    const response = await callGeminiWithRetry((model) =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an engineering career discovery advisor. Return strict JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    fitLevel: {
                      type: Type.STRING,
                      enum: ['Strong Match', 'Good Match', 'Emerging Fit'],
                    },
                    whyItFits: { type: Type.STRING },
                    keySkillsRequired: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    recommendedQualification: { type: Type.STRING },
                    firstYearAction: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'fitLevel',
                    'whyItFits',
                    'keySkillsRequired',
                    'recommendedQualification',
                    'firstYearAction',
                  ],
                },
              },
            },
            required: ['summary', 'recommendations'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({
      ...parsed,
      disclaimer:
        'AI-Generated Career Recommendations — Exploratory guidance based on your profile. Validate paths against verified job listings and academic advisors.',
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const { status, message } = extractErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 1. AI Skill Gap Analyzer, Personal Career Roadmap & Learning/Project Recommendations
app.post('/api/analyze-gaps', async (req, res) => {
  try {
    const { profile, skillTruth, completedMissions, projects, completedRoadmapMilestones } = req.body ?? {};
    if (!profile || !profile.targetCareer) {
      res.status(400).json({ error: 'Student profile and target career are required.' });
      return;
    }

    const ai = createGeminiClient();

    const prompt = `Analyze the career readiness of this engineering student, identify skill gaps, build a step-by-step Personal Career Roadmap, and recommend relevant learning resources and practical projects.

STUDENT PROFILE:
- Name: ${profile.name || 'Student'}
- Degree: ${profile.degree || 'Engineering'}
- Academic Year: ${profile.academicYear || 'Year 1'}
- Interests: ${(profile.interests || []).join(', ') || 'None specified'}
- Strengths: ${(profile.strengths || []).join(', ') || 'None specified'}
- Career Goals: ${profile.goals || 'Become job-ready for internships and entry-level roles'}
- Target Career: ${profile.targetCareer}

SKILL TRUTH ENGINE LEDGER:
- Claimed Skills (self-reported only, NOT verified): ${(skillTruth?.claimed || []).join(', ') || 'None'}
- Demonstrated Skills (passed practical Proof Missions): ${(skillTruth?.demonstrated || []).join(', ') || 'None'}
- Project-Backed Skills (supported by submitted project evidence): ${(skillTruth?.projectBacked || []).join(', ') || 'None'}

COMPLETED MISSIONS COUNT: ${(completedMissions || []).length}
SUBMITTED PROJECTS COUNT: ${(projects || []).length}
COMPLETED ROADMAP MILESTONES: ${(completedRoadmapMilestones || []).length}

Rules:
1. Tailor expectations realistically for a ${profile.academicYear || 'Year 1'} engineering student preparing early to become job-ready for "${profile.targetCareer}".
2. Do NOT treat "Claimed" skills as verified. Highlight where a skill is only claimed vs actually missing vs demonstrated/project-backed.
3. Provide 6 to 8 core target career skills in requiredCoreSkills mapped to: "missing", "claimed_only", "demonstrated", or "project_backed".
4. Provide 4 to 6 actionable missing or unverified skills in missingSkills.
5. In personalRoadmap, provide:
   - 2 to 3 shortTermGoals (next 1–3 months)
   - 2 to 3 longTermGoals (6–18 months)
   - 2 to 3 recommendedQualifications (relevant foundational coursework, vendor/cloud certifications, or verifiable credentials)
   - 4 to 6 sequential step-by-step milestones with stable unique ids (e.g., "milestone-1", "milestone-2"), phase, title, skillsToLearn, qualificationOrCredential, deliverable, and timeframe.
6. In learningRecommendations, provide 5 to 6 concrete recommendations covering Courses, Learning Resources (official docs/books), and Practical Projects aligned directly with their target career and missing/unproven skills.
7. Keep all prose crisp, practical, and clearly advisory.`;

    const response = await callGeminiWithRetry((model) =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an engineering career readiness architect. Respond strictly in JSON matching the requested schema. Focus on verifiable practical competence over passive resume claims.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              readinessSummary: {
                type: Type.STRING,
                description: '2-3 sentence diagnostic summary tailored to the student academic year and target career.',
              },
              targetRoleOverview: {
                type: Type.STRING,
                description: 'Brief summary of what employers expect for an entry-level/intern candidate in this role.',
              },
              requiredCoreSkills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skill: { type: Type.STRING },
                    category: { type: Type.STRING },
                    priority: { type: Type.STRING, enum: ['High', 'Medium', 'Foundational'] },
                    currentStatus: {
                      type: Type.STRING,
                      enum: ['missing', 'claimed_only', 'demonstrated', 'project_backed'],
                    },
                    whyRequired: { type: Type.STRING },
                  },
                  required: ['skill', 'category', 'priority', 'currentStatus', 'whyRequired'],
                },
              },
              missingSkills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skill: { type: Type.STRING },
                    priority: { type: Type.STRING, enum: ['High', 'Medium', 'Foundational'] },
                    gapType: { type: Type.STRING, enum: ['Missing', 'Unproven Claim'] },
                    whyItMatters: { type: Type.STRING },
                    whatToLearnNext: { type: Type.STRING },
                    recommendedFirstProject: { type: Type.STRING },
                    estimatedHours: { type: Type.INTEGER },
                  },
                  required: [
                    'skill',
                    'priority',
                    'gapType',
                    'whyItMatters',
                    'whatToLearnNext',
                    'recommendedFirstProject',
                    'estimatedHours',
                  ],
                },
              },
              nextLearningRoadmap: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phase: { type: Type.STRING },
                    focus: { type: Type.STRING },
                    actionItem: { type: Type.STRING },
                  },
                  required: ['phase', 'focus', 'actionItem'],
                },
              },
              personalRoadmap: {
                type: Type.OBJECT,
                properties: {
                  shortTermGoals: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  longTermGoals: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  recommendedQualifications: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  milestones: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        phase: { type: Type.STRING },
                        title: { type: Type.STRING },
                        skillsToLearn: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        qualificationOrCredential: { type: Type.STRING },
                        deliverable: { type: Type.STRING },
                        timeframe: { type: Type.STRING },
                      },
                      required: [
                        'id',
                        'phase',
                        'title',
                        'skillsToLearn',
                        'qualificationOrCredential',
                        'deliverable',
                        'timeframe',
                      ],
                    },
                  },
                },
                required: [
                  'shortTermGoals',
                  'longTermGoals',
                  'recommendedQualifications',
                  'milestones',
                ],
              },
              learningRecommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    resourceType: {
                      type: Type.STRING,
                      enum: ['Course', 'Learning Resource', 'Practical Project'],
                    },
                    targetSkill: { type: Type.STRING },
                    formatOrProvider: { type: Type.STRING },
                    whyRecommended: { type: Type.STRING },
                    estimatedTime: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'resourceType',
                    'targetSkill',
                    'formatOrProvider',
                    'whyRecommended',
                    'estimatedTime',
                  ],
                },
              },
            },
            required: [
              'readinessSummary',
              'targetRoleOverview',
              'requiredCoreSkills',
              'missingSkills',
              'nextLearningRoadmap',
              'personalRoadmap',
              'learningRecommendations',
            ],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({
      ...parsed,
      recommendationDisclaimer:
        'AI-Suggested Roadmap & Learning Recommendations — Verify course availability and official qualification requirements directly with providers.',
      analyzedAt: new Date().toISOString(),
    });
  } catch (err) {
    const { status, message } = extractErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 2. Generate Personalized Proof Mission
app.post('/api/missions/generate', async (req, res) => {
  try {
    const { profile, skillTruth, focusSkill, difficulty, recentMissions } = req.body ?? {};
    if (!profile || !profile.targetCareer) {
      res.status(400).json({ error: 'Student profile and target career are required to generate a mission.' });
      return;
    }

    const ai = createGeminiClient();
    const recentTitles = (recentMissions || []).map((m: { title?: string }) => m.title).filter(Boolean);

    const prompt = `Generate ONE personalized, practical engineering Proof Mission for this student so they can prove real capability instead of merely claiming skills.

STUDENT PROFILE:
- Name: ${profile.name || 'Student'}
- Degree: ${profile.degree || 'Engineering'}
- Academic Year: ${profile.academicYear || 'Year 1'}
- Interests: ${(profile.interests || []).join(', ') || 'General Engineering'}
- Target Career: ${profile.targetCareer}

CURRENT SKILL TRUTH LEDGER:
- Claimed (unverified): ${(skillTruth?.claimed || []).join(', ') || 'None'}
- Demonstrated: ${(skillTruth?.demonstrated || []).join(', ') || 'None'}
- Project-Backed: ${(skillTruth?.projectBacked || []).join(', ') || 'None'}

MISSION REQUEST PARAMETERS:
- Requested Focus Skill: ${focusSkill || 'Choose the highest-leverage missing or unproven skill for their target career'}
- Requested Difficulty: ${difficulty || 'Starter (appropriate for a motivated first-year engineering student)'}
- Avoid duplicating these existing missions: ${recentTitles.join('; ') || 'None'}

Requirements:
- Make the mission concrete, buildable in 2-6 hours, and directly relevant to "${profile.targetCareer}".
- Include clear step-by-step instructions, a tangible expected outcome (e.g., repo, working script, deployed demo, or documented build), and 4 specific evaluation criteria.`;

    const response = await callGeminiWithRetry((model) =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior engineering mentor designing hands-on Proof Missions. Respond strictly in JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              targetSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              difficulty: { type: Type.STRING, enum: ['Starter', 'Intermediate', 'Stretch'] },
              estimatedTime: { type: Type.STRING },
              objective: { type: Type.STRING },
              instructions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              expectedOutcome: { type: Type.STRING },
              evaluationCriteria: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'title',
              'targetSkills',
              'difficulty',
              'estimatedTime',
              'objective',
              'instructions',
              'expectedOutcome',
              'evaluationCriteria',
            ],
          },
        },
      })
    );

    const mission = JSON.parse((response.text ?? '{}').trim());
    res.json(mission);
  } catch (err) {
    const { status, message } = extractErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 3. Evaluate Submitted Mission Evidence
app.post('/api/missions/evaluate', async (req, res) => {
  try {
    const { profile, mission, submission } = req.body ?? {};
    if (!mission || !submission || (!submission.description?.trim() && !submission.projectLink?.trim())) {
      res.status(400).json({ error: 'Please provide a project description or project link as evidence.' });
      return;
    }

    const ai = createGeminiClient();

    const prompt = `Evaluate a student's submitted evidence for a practical engineering Proof Mission.

STUDENT CONTEXT:
- Academic Year: ${profile?.academicYear || 'Year 1'}
- Target Career: ${profile?.targetCareer || 'Engineering'}

MISSION SPECIFICATION:
- Title: ${mission.title}
- Target Skills: ${(mission.targetSkills || []).join(', ')}
- Difficulty: ${mission.difficulty}
- Objective: ${mission.objective}
- Expected Outcome: ${mission.expectedOutcome}
- Evaluation Criteria:
${(mission.evaluationCriteria || []).map((c: string, i: number) => `${i + 1}. ${c}`).join('\n')}

STUDENT SUBMISSION:
- Project Description / Implementation Notes: ${submission.description || 'Not provided'}
- Project Link / Artifact URL: ${submission.projectLink || 'Not provided'}

Evaluation Rules:
1. Be fair, constructive, and honest—do not rubber-stamp empty, vague, or one-sentence non-answers.
2. If the submission demonstrates genuine technical work addressing the objective and criteria (even at a Year-1 starter level), award "Strong Proof" or "Developing Proof" and list which of the targetSkills are supported as DEMONSTRATED.
3. Only list skills in projectBackedSkillsEarned if the student provided concrete project artifact evidence (substantial project description detailing architecture/implementation AND/OR a valid project/repository link).
4. If the submission is too vague, incomplete, or off-topic, set verdict to "Needs Revision", leave demonstratedSkillsEarned and projectBackedSkillsEarned empty, and give clear actionable revision steps.
5. Note clearly that this is AI evaluation feedback, not official academic or industry certification.`;

    const response = await callGeminiWithRetry((model) =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a rigorous yet supportive engineering reviewer providing AI evaluation feedback (not official certification). Respond strictly in JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: {
                type: Type.STRING,
                enum: ['Strong Proof', 'Developing Proof', 'Needs Revision'],
              },
              passed: { type: Type.BOOLEAN },
              summary: { type: Type.STRING },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              improvements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              criteriaAssessment: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    criterion: { type: Type.STRING },
                    status: { type: Type.STRING, enum: ['Met', 'Partially Met', 'Not Evidenced'] },
                    note: { type: Type.STRING },
                  },
                  required: ['criterion', 'status', 'note'],
                },
              },
              demonstratedSkillsEarned: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              projectBackedSkillsEarned: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              disclaimer: { type: Type.STRING },
            },
            required: [
              'verdict',
              'passed',
              'summary',
              'strengths',
              'improvements',
              'criteriaAssessment',
              'demonstratedSkillsEarned',
              'projectBackedSkillsEarned',
              'disclaimer',
            ],
          },
        },
      })
    );

    const evaluation = JSON.parse((response.text ?? '{}').trim());
    res.json({
      ...evaluation,
      disclaimer:
        evaluation.disclaimer ||
        'AI Evaluation Feedback Only — This assessment provides automated learning guidance and is not an official academic or industry certification.',
      evaluatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const { status, message } = extractErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 4. AI Career Agent - Adaptive Next Best Move Brief
app.post('/api/agent/next-move', async (req, res) => {
  try {
    const { profile, skillTruth, gapAnalysis, completedMissions, projects, completedRoadmapMilestones } = req.body ?? {};
    if (!profile || !profile.targetCareer) {
      res.status(400).json({ error: 'Student profile is required.' });
      return;
    }

    const ai = createGeminiClient();
    const totalMilestones = gapAnalysis?.personalRoadmap?.milestones?.length ?? 0;
    const completedMilestoneCount = Array.isArray(completedRoadmapMilestones)
      ? completedRoadmapMilestones.length
      : 0;

    const prompt = `Determine the single highest-leverage Next Best Move for this student right now, adapting to all their latest evidence and roadmap progress.

PROFILE:
- Name: ${profile.name}
- Degree & Year: ${profile.degree} (${profile.academicYear})
- Target Career: ${profile.targetCareer}
- Interests: ${(profile.interests || []).join(', ') || 'None'}
- Strengths: ${(profile.strengths || []).join(', ') || 'None specified'}
- Career Goals: ${profile.goals || 'Become job-ready'}

SKILL TRUTH ENGINE:
- Claimed Only (unverified): ${(skillTruth?.claimed || []).join(', ') || 'None'}
- Demonstrated (mission-verified): ${(skillTruth?.demonstrated || []).join(', ') || 'None'}
- Project-Backed (portfolio-verified): ${(skillTruth?.projectBacked || []).join(', ') || 'None'}

ROADMAP PROGRESS: ${completedMilestoneCount} of ${totalMilestones} milestones completed
LATEST GAP SUMMARY: ${gapAnalysis?.readinessSummary || 'Not yet analyzed'}
TOP IDENTIFIED GAPS: ${(gapAnalysis?.missingSkills || []).slice(0, 4).map((g: { skill: string }) => g.skill).join(', ') || 'None listed yet'}

COMPLETED MISSIONS (${(completedMissions || []).length}):
${(completedMissions || []).map((m: { title: string; targetSkills?: string[] }) => `- ${m.title} (${(m.targetSkills || []).join(', ')})`).join('\n') || 'None yet'}

PROJECT PORTFOLIO (${(projects || []).length}):
${(projects || []).map((p: { title: string; skills?: string[] }) => `- ${p.title} (${(p.skills || []).join(', ')})`).join('\n') || 'None yet'}

Respond with a clear, personalized Next Best Move recommendation including the exact skill to prove next, a suggested Proof Mission focus, why this move matters specifically given what they have ALREADY proven vs claimed and their career goals, and 2 immediate action steps.`;

    const response = await callGeminiWithRetry((model) =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are the CareerOS PROOF Career Agent. Always reference the student actual evidence state, goals, and roadmap progress. Return strict JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              recommendedSkill: { type: Type.STRING },
              recommendedDifficulty: { type: Type.STRING, enum: ['Starter', 'Intermediate', 'Stretch'] },
              missionIdeaTitle: { type: Type.STRING },
              whyUsefulNow: { type: Type.STRING },
              currentGapObservation: { type: Type.STRING },
              immediateSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'headline',
              'recommendedSkill',
              'recommendedDifficulty',
              'missionIdeaTitle',
              'whyUsefulNow',
              'currentGapObservation',
              'immediateSteps',
            ],
          },
        },
      })
    );

    const nextMove = JSON.parse((response.text ?? '{}').trim());
    res.json({
      ...nextMove,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const { status, message } = extractErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

// 5. AI Career Agent - Interactive Conversation & Weekly Action Plans
app.post('/api/agent/chat', async (req, res) => {
  try {
    const {
      message,
      history,
      profile,
      skillTruth,
      gapAnalysis,
      completedMissions,
      projects,
      completedRoadmapMilestones,
    } = req.body ?? {};
    if (!message || !String(message).trim()) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const ai = createGeminiClient();
    const totalMilestones = gapAnalysis?.personalRoadmap?.milestones?.length ?? 0;
    const completedMilestoneIds = Array.isArray(completedRoadmapMilestones)
      ? completedRoadmapMilestones
      : [];
    const nextPendingMilestone = (gapAnalysis?.personalRoadmap?.milestones ?? []).find(
      (m: { id: string; title: string }) => !completedMilestoneIds.includes(m.id)
    );

    const contextSummary = `LIVE STUDENT STATE (ALWAYS USE THIS TO ADAPT YOUR ADVICE):
- Name: ${profile?.name || 'Student'}
- Degree: ${profile?.degree || 'Engineering'} (${profile?.academicYear || 'Year 1'})
- Target Career: ${profile?.targetCareer || 'Software Engineering'}
- Interests: ${(profile?.interests || []).join(', ') || 'None'}
- Strengths: ${(profile?.strengths || []).join(', ') || 'None specified'}
- Career Goals: ${profile?.goals || 'Become job-ready early'}
- Claimed Skills (NOT yet proven): ${(skillTruth?.claimed || []).join(', ') || 'None'}
- Demonstrated Skills (passed practical Proof Missions): ${(skillTruth?.demonstrated || []).join(', ') || 'None'}
- Project-Backed Skills (verified with project artifacts): ${(skillTruth?.projectBacked || []).join(', ') || 'None'}
- Roadmap Progress: ${completedMilestoneIds.length} of ${totalMilestones} milestones completed${nextPendingMilestone ? ` (Next milestone: ${nextPendingMilestone.title})` : ''}
- Known Skill Gaps: ${(gapAnalysis?.missingSkills || []).map((g: { skill: string; priority: string }) => `${g.skill} (${g.priority})`).join(', ') || 'Run Skill Gap Analyzer for full list'}
- Completed Missions (${(completedMissions || []).length}): ${(completedMissions || []).map((m: { title: string; verdict?: string }) => `${m.title}${m.verdict ? ` [${m.verdict}]` : ''}`).join('; ') || 'None yet'}
- Project Portfolio (${(projects || []).length}): ${(projects || []).map((p: { title: string; skills?: string[] }) => `${p.title} (${(p.skills || []).join(', ')})`).join('; ') || 'None yet'}`;

    const conversationHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .map((m: { role: string; content: string }) => `${m.role === 'user' ? 'Student' : 'Career Agent'}: ${m.content}`)
          .join('\n')
      : '';

    const fullPrompt = `${conversationHistory ? `RECENT CONVERSATION:\n${conversationHistory}\n\n` : ''}STUDENT QUESTION:\n${message}`;

    const response = await callGeminiWithRetry((model) =>
      ai.models.generateContent({
        model,
        contents: fullPrompt,
        config: {
          systemInstruction: `You are the CareerOS PROOF Career Agent mentoring an engineering student.
${contextSummary}

Guidelines:
- Answer the student's question directly using their real profile, strengths, career goals, roadmap progress, and Skill Truth Engine state. Never give generic chatbot boilerplate.
- Explicitly distinguish between Claimed skills vs Demonstrated vs Project-Backed skills.
- Recommend the single best next action, explain WHY it is recommended for their goal (${profile?.targetCareer || 'their target role'}), and include a concrete 3-to-4-step weeklyActionPlan tailored to this week.
- Keep your reply practical, specific, and never claim to issue official certifications or verified job offers.
- Return strict JSON matching the schema.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Clear, personalized response grounded in student profile, goals, and evidence.',
              },
              identifiedGaps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedNextMission: {
                type: Type.OBJECT,
                properties: {
                  skill: { type: Type.STRING },
                  title: { type: Type.STRING },
                  difficulty: { type: Type.STRING, enum: ['Starter', 'Intermediate', 'Stretch'] },
                  whyUseful: { type: Type.STRING },
                },
                required: ['skill', 'title', 'difficulty', 'whyUseful'],
              },
              weeklyActionPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayOrWindow: { type: Type.STRING },
                    focusArea: { type: Type.STRING },
                    task: { type: Type.STRING },
                    expectedOutput: { type: Type.STRING },
                  },
                  required: ['dayOrWindow', 'focusArea', 'task', 'expectedOutput'],
                },
              },
            },
            required: ['reply', 'identifiedGaps', 'recommendedNextMission', 'weeklyActionPlan'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    const { status, message } = extractErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS PROOF server listening on http://localhost:${PORT}`);
  });
}

if (process.env.CAREEROS_TEST_MODE !== '1') {
  startServer();
}
