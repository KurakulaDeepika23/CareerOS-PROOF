import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FlaskConical,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Target,
} from 'lucide-react';
import type {
  MissionDifficulty,
  SkillGapAnalysis,
  SkillTruthSummary,
  StudentProfile,
} from '../types/career';

interface SkillGapDashboardProps {
  profile: StudentProfile;
  truthSummary: SkillTruthSummary;
  gapAnalysis: SkillGapAnalysis | null;
  loading: boolean;
  error: string | null;
  onRunAnalysis: () => void;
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

export const SkillGapDashboard: React.FC<SkillGapDashboardProps> = ({
  profile,
  truthSummary,
  gapAnalysis,
  loading,
  error,
  onRunAnalysis,
  onGenerateMissionForSkill,
  onGoToProfile,
}) => {
  const hasProfile = Boolean(profile.name.trim() && profile.targetCareer.trim());

  const coreSkills = gapAnalysis?.requiredCoreSkills ?? [];
  const provenCoreCount = coreSkills.filter(
    (s) => s.currentStatus === 'demonstrated' || s.currentStatus === 'project_backed'
  ).length;
  const claimedOnlyCoreCount = coreSkills.filter((s) => s.currentStatus === 'claimed_only').length;
  const missingCoreCount = coreSkills.filter((s) => s.currentStatus === 'missing').length;
  const totalCoreCount = coreSkills.length;
  const provenPercentage = totalCoreCount > 0 ? Math.round((provenCoreCount / totalCoreCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">AI Skill Gap Analyzer</h1>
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
          {loading ? 'Analyzing Gaps...' : gapAnalysis ? 'Re-Run Gap Analysis' : 'Run AI Skill Gap Analysis'}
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
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="rounded-xl bg-[#0D1528] border border-slate-800 p-6 space-y-4 animate-pulse">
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
              {truthSummary.projectBacked.length} project-backed skills. Run Gemini AI analysis to surface missing skills and prioritize what to learn next.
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
                <div className="h-2.5 w-full overflow-hidden rounded-sm bg-slate-800 flex">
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
                Priority Gaps & What to Learn Next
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

          {/* Learning Roadmap */}
          {gapAnalysis.nextLearningRoadmap.length > 0 && (
            <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-white">
                Sequenced First-Year Learning Roadmap
              </h2>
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
          )}
        </>
      )}
    </div>
  );
};
