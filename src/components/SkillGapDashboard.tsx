import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  FlaskConical,
  GraduationCap,
  Info,
  Loader2,
  Map,
  RefreshCw,
  ShieldAlert,
  Target,
} from 'lucide-react';
import type {
  LearningRecommendation,
  MissionDifficulty,
  SkillGapAnalysis,
  SkillTruthSummary,
  StudentProfile,
} from '../types/career';
import { computeRoadmapProgress } from '../utils/careerHelpers';

interface SkillGapDashboardProps {
  profile: StudentProfile;
  truthSummary: SkillTruthSummary;
  gapAnalysis: SkillGapAnalysis | null;
  completedRoadmapMilestones: string[];
  loading: boolean;
  error: string | null;
  onRunAnalysis: () => void;
  onToggleMilestone: (milestoneId: string) => void;
  onGenerateMissionForSkill: (skill: string, difficulty: MissionDifficulty) => void;
  onGoToProfile: () => void;
}

const STATUS_LABEL_MAP: Record<
  'missing' | 'claimed_only' | 'demonstrated' | 'project_backed',
  { label: string; textClass: string; barClass: string }
> = {
  missing: {
    label: 'Missing',
    textClass: 'text-rose-300',
    barClass: 'bg-rose-500/80',
  },
  claimed_only: {
    label: 'Claimed Only (Unproven)',
    textClass: 'text-amber-300',
    barClass: 'bg-amber-500/80',
  },
  demonstrated: {
    label: 'Demonstrated',
    textClass: 'text-blue-300',
    barClass: 'bg-blue-500',
  },
  project_backed: {
    label: 'Project-Backed',
    textClass: 'text-violet-300',
    barClass: 'bg-violet-500',
  },
};

type ResourceFilter = 'All' | LearningRecommendation['resourceType'];
const RESOURCE_FILTERS: ResourceFilter[] = [
  'All',
  'Course',
  'Learning Resource',
  'Practical Project',
];

export const SkillGapDashboard: React.FC<SkillGapDashboardProps> = ({
  profile,
  truthSummary,
  gapAnalysis,
  completedRoadmapMilestones,
  loading,
  error,
  onRunAnalysis,
  onToggleMilestone,
  onGenerateMissionForSkill,
  onGoToProfile,
}) => {
  const [resourceFilter, setResourceFilter] = useState<ResourceFilter>('All');

  const hasProfile = Boolean(profile.name.trim() && profile.targetCareer.trim());

  const coreSkills = gapAnalysis?.requiredCoreSkills ?? [];
  const provenCoreCount = coreSkills.filter(
    (s) => s.currentStatus === 'demonstrated' || s.currentStatus === 'project_backed'
  ).length;
  const claimedOnlyCoreCount = coreSkills.filter((s) => s.currentStatus === 'claimed_only').length;
  const missingCoreCount = coreSkills.filter((s) => s.currentStatus === 'missing').length;
  const totalCoreCount = coreSkills.length;
  const provenPercentage = totalCoreCount > 0 ? Math.round((provenCoreCount / totalCoreCount) * 100) : 0;

  const personalRoadmap = gapAnalysis?.personalRoadmap;
  const roadmapProgress = computeRoadmapProgress(personalRoadmap, completedRoadmapMilestones);
  const completedSet = new Set(completedRoadmapMilestones);

  const learningRecommendations = gapAnalysis?.learningRecommendations ?? [];
  const filteredRecommendations =
    resourceFilter === 'All'
      ? learningRecommendations
      : learningRecommendations.filter((rec) => rec.resourceType === resourceFilter);

  return (
    <div className="space-y-6">
      {/* Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Skill Gap Analyzer &amp; Personal Roadmap
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Compares your Skill Truth Engine ledger against real entry-level expectations for{' '}
            <span className="text-slate-200 font-medium">{profile.targetCareer || 'your target role'}</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={loading || !hasProfile}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : gapAnalysis ? (
            <RefreshCw className="h-4 w-4" />
          ) : (
            <Target className="h-4 w-4" />
          )}
          {loading ? 'Analyzing Gaps...' : gapAnalysis ? 'Re-Run Gap & Roadmap' : 'Run AI Skill Gap Analysis'}
        </button>
      </div>

      {!hasProfile && (
        <div className="rounded-xl bg-[#0D1528] border border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-white">Student Profile Needed</h2>
            <p className="text-sm text-slate-400">
              Please fill in your name and target career in Student Profile before running the Skill Gap Analyzer.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToProfile}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            Go to Profile
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="rounded-xl bg-[#0D1528] border border-slate-800 p-6 space-y-4 animate-pulse" aria-busy="true">
          <div className="h-5 w-1/3 rounded bg-slate-800" />
          <div className="h-4 w-5/6 rounded bg-slate-800/80" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="h-24 rounded-lg bg-slate-800/60" />
            <div className="h-24 rounded-lg bg-slate-800/60" />
            <div className="h-24 rounded-lg bg-slate-800/60" />
          </div>
        </div>
      )}

      {!loading && !gapAnalysis && hasProfile && (
        <div className="rounded-xl bg-[#0D1528] border border-slate-800 p-8 text-center space-y-4">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-400">
            <Target className="h-5 w-5" />
          </div>
          <div className="max-w-lg mx-auto space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-white">
              Ready to benchmark against {profile.targetCareer}
            </h2>
            <p className="text-sm text-slate-400">
              You currently have {truthSummary.claimed.length} claimed, {truthSummary.demonstrated.length} demonstrated, and{' '}
              {truthSummary.projectBacked.length} project-backed skills. Run Gemini AI analysis to surface missing skills, build your Personal Career Roadmap, and get learning recommendations.
            </p>
          </div>
          <button
            type="button"
            onClick={onRunAnalysis}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
          >
            <Target className="h-4 w-4" />
            Run AI Skill Gap Analysis
          </button>
        </div>
      )}

      {!loading && gapAnalysis && (
        <>
          {/* Visual Summary & Coverage Bar */}
          <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-2">
                <div className="text-xs font-medium text-blue-400">
                  Target Role Diagnostic · {profile.targetCareer}
                </div>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {gapAnalysis.readinessSummary}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Industry Expectation: {gapAnalysis.targetRoleOverview}
                </p>
              </div>

              <div className="flex flex-col justify-between rounded-lg bg-[#080E1C] border border-slate-800/80 p-4 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-slate-400">Verified Core Coverage</span>
                  <span className="font-mono text-2xl font-bold text-white tabular-nums">
                    {provenPercentage}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={provenPercentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Verified core skill coverage"
                  className="h-2.5 w-full overflow-hidden rounded-sm bg-slate-800 flex"
                >
                  {totalCoreCount > 0 && (
                    <>
                      <div
                        className="h-full bg-blue-500 transition-all"
                        style={{ width: `${(provenCoreCount / totalCoreCount) * 100}%` }}
                        title="Demonstrated or Project-Backed"
                      />
                      <div
                        className="h-full bg-amber-500/80 transition-all"
                        style={{ width: `${(claimedOnlyCoreCount / totalCoreCount) * 100}%` }}
                        title="Claimed Only"
                      />
                    </>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] tabular-nums">
                  <div className="text-blue-300">{provenCoreCount} Proven</div>
                  <div className="text-amber-300 text-center">{claimedOnlyCoreCount} Unproven</div>
                  <div className="text-rose-300 text-right">{missingCoreCount} Missing</div>
                </div>
              </div>
            </div>
          </section>

          {/* Core Role Requirements Matrix */}
          <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Core Target Career Requirements
                </h2>
                <p className="text-xs text-slate-400">
                  Truth status of each core competency required for {profile.targetCareer}.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {coreSkills.length} Core Skills
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 text-xs text-slate-400 bg-[#0A1020]">
                    <th className="py-3 px-6 font-medium">Skill</th>
                    <th className="py-3 px-4 font-medium">Domain</th>
                    <th className="py-3 px-4 font-medium">Priority</th>
                    <th className="py-3 px-4 font-medium">Truth Status</th>
                    <th className="py-3 px-6 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {coreSkills.map((item) => {
                    const meta = STATUS_LABEL_MAP[item.currentStatus];
                    const needsProof =
                      item.currentStatus === 'missing' || item.currentStatus === 'claimed_only';
                    return (
                      <tr key={item.skill} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="font-medium text-white">{item.skill}</div>
                          <div className="text-xs text-slate-400 mt-0.5 max-w-md">{item.whyRequired}</div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">
                          {item.priority}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.textClass}`}>
                            <span className={`h-1.5 w-1.5 rounded-xs ${meta.barClass}`} />
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          {needsProof ? (
                            <button
                              type="button"
                              onClick={() => onGenerateMissionForSkill(item.skill, 'Starter')}
                              className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/40 bg-blue-600/15 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 transition-colors whitespace-nowrap"
                            >
                              <FlaskConical className="h-3.5 w-3.5" />
                              Prove Skill
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Verified
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Detailed Missing & Unproven Skills Breakdown */}
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Priority Gaps &amp; What to Learn Next
              </h2>
              <p className="text-sm text-slate-400">
                Why each missing or unproven skill matters and the fastest practical project to close the gap.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {gapAnalysis.missingSkills.map((gap) => (
                <div
                  key={gap.skill}
                  className="flex flex-col justify-between rounded-xl bg-[#0D1528] border border-slate-800/80 p-5 space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-400">
                          {gap.gapType} · {gap.priority} Priority
                        </div>
                        <h3 className="font-display text-base font-semibold text-white mt-0.5">
                          {gap.skill}
                        </h3>
                      </div>
                      <div className="inline-flex items-center gap-1 text-xs font-mono text-slate-400 tabular-nums shrink-0">
                        <Clock className="h-3.5 w-3.5" />
                        ~{gap.estimatedHours}h
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-xs font-semibold text-slate-300">Why It Matters: </span>
                        <span className="text-slate-400">{gap.whyItMatters}</span>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-blue-300">What to Learn Next: </span>
                        <span className="text-slate-300">{gap.whatToLearnNext}</span>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-violet-300">Starter Build: </span>
                        <span className="text-slate-300">{gap.recommendedFirstProject}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/70 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {gap.gapType === 'Unproven Claim' ? 'Claimed only — needs proof' : 'Not yet in ledger'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onGenerateMissionForSkill(gap.skill, 'Starter')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
                    >
                      <FlaskConical className="h-3.5 w-3.5" />
                      Generate Proof Mission
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Interactive Personal Career Roadmap */}
          {personalRoadmap ? (
            <section
              aria-labelledby="personal-roadmap-heading"
              className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Map className="h-4 w-4 text-blue-400" />
                    <h2 id="personal-roadmap-heading" className="font-display text-lg font-semibold text-white">
                      Personal Career Roadmap
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400">
                    Step-by-step plan tailored to {profile.academicYear} and your career goals. Mark milestones complete as you progress.
                  </p>
                </div>

                <div className="min-w-[200px] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Milestone Progress</span>
                    <span className="font-mono font-semibold text-blue-300 tabular-nums">
                      {roadmapProgress.completedCount}/{roadmapProgress.totalCount} ({roadmapProgress.percentage}%)
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={roadmapProgress.percentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Personal career roadmap milestone completion"
                    className="h-2 w-full rounded-sm bg-slate-800 overflow-hidden"
                  >
                    <div
                      className="h-full bg-blue-500 transition-all"
                      style={{ width: `${roadmapProgress.percentage}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Short-term, Long-term, Qualifications */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-lg bg-[#080E1C] border border-slate-800/80 p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-blue-300">
                    Short-Term Goals (0–3 Months)
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {personalRoadmap.shortTermGoals.map((g, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-blue-400">•</span>
                        <span className="leading-relaxed">{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg bg-[#080E1C] border border-slate-800/80 p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-violet-300">
                    Long-Term Goals (6–18 Months)
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {personalRoadmap.longTermGoals.map((g, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-violet-400">•</span>
                        <span className="leading-relaxed">{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg bg-[#080E1C] border border-slate-800/80 p-4 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-emerald-400" />
                    <h3 className="text-xs font-semibold text-emerald-300">
                      Recommended Qualifications (AI-Suggested)
                    </h3>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {personalRoadmap.recommendedQualifications.map((q, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-400">•</span>
                        <span className="leading-relaxed">{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Interactive Milestones List */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-300">
                  Interactive Learning Milestones
                </h3>
                <div className="space-y-3">
                  {personalRoadmap.milestones.map((milestone, idx) => {
                    const isDone = completedSet.has(milestone.id);
                    const primarySkill = milestone.skillsToLearn[0] || '';
                    return (
                      <div
                        key={milestone.id}
                        className={`rounded-xl border p-4 transition-colors ${
                          isDone
                            ? 'bg-emerald-950/15 border-emerald-500/35'
                            : 'bg-[#080E1C] border-slate-800/80'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => onToggleMilestone(milestone.id)}
                              aria-pressed={isDone}
                              aria-label={
                                isDone
                                  ? `Mark milestone "${milestone.title}" as incomplete`
                                  : `Mark milestone "${milestone.title}" as complete`
                              }
                              className={`mt-0.5 rounded-md p-1 transition-colors shrink-0 ${
                                isDone
                                  ? 'text-emerald-400 hover:text-emerald-300'
                                  : 'text-slate-400 hover:text-blue-400'
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-5 w-5" />
                              ) : (
                                <Circle className="h-5 w-5" />
                              )}
                            </button>

                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                                <span className="font-mono text-violet-300">
                                  0{idx + 1}. {milestone.phase}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{milestone.timeframe}</span>
                                {isDone && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-emerald-400 font-medium">Completed</span>
                                  </>
                                )}
                              </div>

                              <h4
                                className={`font-display text-sm font-semibold ${
                                  isDone ? 'text-emerald-200' : 'text-white'
                                }`}
                              >
                                {milestone.title}
                              </h4>

                              <div className="space-y-1 text-xs text-slate-300">
                                <div>
                                  <span className="font-semibold text-slate-300">Skills to Learn: </span>
                                  <span className="text-slate-400">{milestone.skillsToLearn.join(' · ')}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-300">Credential Target: </span>
                                  <span className="text-slate-400">{milestone.qualificationOrCredential}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-blue-300">Deliverable: </span>
                                  <span className="text-slate-300">{milestone.deliverable}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {primarySkill && (
                            <button
                              type="button"
                              onClick={() => onGenerateMissionForSkill(primarySkill, 'Starter')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 transition-colors whitespace-nowrap shrink-0 self-start"
                            >
                              <FlaskConical className="h-3.5 w-3.5" />
                              Prove {primarySkill}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ) : (
            gapAnalysis.nextLearningRoadmap.length > 0 && (
              <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-white">
                    Sequenced First-Year Learning Roadmap
                  </h2>
                  <span className="text-xs text-slate-400">
                    Click &ldquo;Re-Run Gap &amp; Roadmap&rdquo; above to unlock interactive milestone tracking.
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {gapAnalysis.nextLearningRoadmap.map((phase, idx) => (
                    <div key={idx} className="space-y-1.5 pt-2 border-t border-slate-800/80 md:border-t-0 md:pt-0">
                      <div className="text-xs font-mono text-violet-400">
                        0{idx + 1}. {phase.phase}
                      </div>
                      <div className="text-sm font-semibold text-white">{phase.focus}</div>
                      <p className="text-xs text-slate-400 leading-relaxed">{phase.actionItem}</p>
                    </div>
                  ))}
                </div>
              </section>
            )
          )}

          {/* Learning & Practical Project Recommendations */}
          {learningRecommendations.length > 0 && (
            <section
              aria-labelledby="learning-recs-heading"
              className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-5"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-violet-400" />
                    <h2 id="learning-recs-heading" className="font-display text-lg font-semibold text-white">
                      Recommended Courses, Resources &amp; Projects
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400">
                    Curated next-step courses, documentation, and hands-on projects targeted to your skill gaps.
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Filter learning recommendations"
                  className="inline-flex flex-wrap rounded-lg bg-[#080E1C] border border-slate-800 p-1 gap-1"
                >
                  {RESOURCE_FILTERS.map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      aria-pressed={resourceFilter === filter}
                      onClick={() => setResourceFilter(filter)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        resourceFilter === filter
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg border border-blue-500/25 bg-blue-950/25 p-3.5 text-xs text-blue-200 leading-relaxed">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-400" />
                <div>
                  <span className="font-semibold text-white">AI-Suggested Recommendations: </span>
                  {gapAnalysis.recommendationDisclaimer ||
                    'Suggested by Gemini AI based on your target career and gaps — confirm official course details, pricing, and certification terms directly with providers.'}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredRecommendations.map((rec, idx) => (
                  <article
                    key={`${rec.title}-${idx}`}
                    className="flex flex-col justify-between rounded-xl bg-[#080E1C] border border-slate-800/80 p-5 space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-violet-300">
                          {rec.resourceType} · {rec.formatOrProvider}
                        </span>
                        <span className="font-mono text-slate-400 tabular-nums shrink-0">
                          {rec.estimatedTime}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-semibold text-white">
                        {rec.title}
                      </h3>

                      <p className="text-xs text-slate-300 leading-relaxed">{rec.whyRecommended}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-800/70 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-400">
                        Target Skill: <span className="text-slate-200 font-medium">{rec.targetSkill}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onGenerateMissionForSkill(rec.targetSkill, 'Starter')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 transition-colors whitespace-nowrap shrink-0"
                      >
                        <FlaskConical className="h-3.5 w-3.5" />
                        Practice via Mission
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
