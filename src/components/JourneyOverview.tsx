import React from 'react';
import {
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  Compass,
  FlaskConical,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Target,
  UserCheck,
} from 'lucide-react';
import type {
  CareerOSState,
  MissionDifficulty,
  NavTab,
  SkillTruthSummary,
} from '../types/career';

interface JourneyOverviewProps {
  state: CareerOSState;
  truthSummary: SkillTruthSummary;
  onNavigate: (tab: NavTab) => void;
  onRefreshNextMove: () => void;
  onLaunchMission: (skill: string, difficulty: MissionDifficulty) => void;
  loadingNextMove: boolean;
  nextMoveError: string | null;
}

export const JourneyOverview: React.FC<JourneyOverviewProps> = ({
  state,
  truthSummary,
  onNavigate,
  onRefreshNextMove,
  onLaunchMission,
  loadingNextMove,
  nextMoveError,
}) => {
  const profileComplete = Boolean(
    state.profile.name.trim() && state.profile.degree.trim() && state.profile.targetCareer.trim()
  );
  const gapAnalyzed = Boolean(state.gapAnalysis);
  const hasMissions = state.missions.length > 0;
  const hasSubmittedEvidence = state.missions.some((m) => Boolean(m.submission));
  const hasProvenSkills =
    truthSummary.demonstrated.length > 0 || truthSummary.projectBacked.length > 0;
  const hasNextMove = Boolean(state.nextBestMove) || state.agentMessages.length > 0;

  const journeySteps: Array<{
    step: string;
    title: string;
    description: string;
    done: boolean;
    tab: NavTab;
    actionLabel: string;
  }> = [
    {
      step: '01',
      title: 'Student Profile',
      description: profileComplete
        ? `${state.profile.name} · ${state.profile.targetCareer}`
        : 'Set degree, academic year, target career, and claimed skills.',
      done: profileComplete,
      tab: 'profile',
      actionLabel: profileComplete ? 'Edit Profile' : 'Complete Profile',
    },
    {
      step: '02',
      title: 'Skill Gap Analysis',
      description: gapAnalyzed
        ? `${state.gapAnalysis?.missingSkills.length ?? 0} priority gaps identified for ${state.profile.targetCareer}.`
        : 'Compare current skills against target engineering role requirements.',
      done: gapAnalyzed,
      tab: 'gaps',
      actionLabel: gapAnalyzed ? 'View Gap Report' : 'Run AI Gap Check',
    },
    {
      step: '03',
      title: 'Practical Mission',
      description: hasMissions
        ? `${state.missions.length} mission${state.missions.length === 1 ? '' : 's'} generated to test real application.`
        : 'Generate a personalized Gemini Proof Mission for a missing or claimed skill.',
      done: hasMissions,
      tab: 'missions',
      actionLabel: hasMissions ? 'Open Missions' : 'Generate Mission',
    },
    {
      step: '04',
      title: 'Evidence Submission',
      description: hasSubmittedEvidence
        ? `${state.missions.filter((m) => m.submission).length} submission evaluated with AI rubric feedback.`
        : 'Submit project links or build notes for structured AI feedback.',
      done: hasSubmittedEvidence,
      tab: 'missions',
      actionLabel: 'Submit Evidence',
    },
    {
      step: '05',
      title: 'Skill Passport',
      description: hasProvenSkills
        ? `${truthSummary.demonstrated.length} demonstrated · ${truthSummary.projectBacked.length} project-backed.`
        : 'Build verifiable proof separate from self-reported claims.',
      done: hasProvenSkills,
      tab: 'passport',
      actionLabel: 'Open Passport',
    },
    {
      step: '06',
      title: 'AI Next Best Move',
      description: hasNextMove
        ? state.nextBestMove?.recommendedSkill
          ? `Recommended focus: ${state.nextBestMove.recommendedSkill}`
          : 'Adaptive guidance ready in Career Agent.'
        : 'Get an adaptive recommendation based on your latest evidence.',
      done: hasNextMove,
      tab: 'agent',
      actionLabel: 'Ask Career Agent',
    },
  ];

  const completedStepsCount = journeySteps.filter((s) => s.done).length;

  return (
    <div className="space-y-8">
      {/* Hero Summary Band */}
      <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-xs font-medium text-blue-400">
              First-Year Engineering Readiness Workspace · {completedStepsCount} of 6 Journey Milestones Active
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
              Prove capability with real builds, not unverified resume lists.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              CareerOS PROOF separates skills you merely claim from skills backed by completed practical missions and portfolio artifacts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('gaps')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Target className="h-4 w-4" />
              Analyze Skill Gaps
            </button>
            <button
              type="button"
              onClick={() => onNavigate('missions')}
              className="inline-flex items-center gap-2 rounded-lg border border-violet-500/40 bg-violet-600/15 px-4 py-2.5 text-sm font-semibold text-violet-200 hover:bg-violet-600/25 transition-colors whitespace-nowrap shrink-0"
            >
              <FlaskConical className="h-4 w-4" />
              Start Proof Mission
            </button>
          </div>
        </div>

        {/* Truth Engine 3-Column Metrics */}
        <div className="mt-7 pt-6 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">01. Claimed Skills (Unverified)</span>
              <span className="font-mono text-lg font-bold text-slate-200 tabular-nums">
                {truthSummary.claimed.length}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Self-reported in your profile. Never auto-promoted to demonstrated without evidence.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-blue-300">02. Demonstrated Skills</span>
              <span className="font-mono text-lg font-bold text-blue-400 tabular-nums">
                {truthSummary.demonstrated.length}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Earned by passing practical Proof Missions evaluated against clear technical criteria.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-violet-300">03. Project-Backed Skills</span>
              <span className="font-mono text-lg font-bold text-violet-400 tabular-nums">
                {truthSummary.projectBacked.length}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Substantiated by real project links, architecture notes, and portfolio artifacts.
            </p>
          </div>
        </div>
      </section>

      {/* Complete 6-Step Student Journey */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              End-to-End Readiness Journey
            </h2>
            <p className="text-sm text-slate-400">
              Follow the six-stage loop from baseline profile to verified career evidence.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {journeySteps.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between rounded-xl bg-[#0D1528] border border-slate-800/80 p-5 hover:border-slate-700 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-slate-400 tabular-nums">
                    Step {item.step}
                  </span>
                  {item.done ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Active
                    </span>
                  ) : (
                    <span className="text-slate-400 font-medium">Pending</span>
                  )}
                </div>
                <h3 className="font-display text-base font-semibold text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-800/70">
                <button
                  type="button"
                  onClick={() => onNavigate(item.tab)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap"
                >
                  {item.actionLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* AI Next Best Move Live Panel */}
      <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600/20 border border-violet-500/30 text-violet-300">
              <Compass className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                AI Next Best Move
              </h2>
              <p className="text-xs text-slate-400">
                Personalized recommendation adapting to your profile, skill gaps, and submitted evidence.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefreshNextMove}
            disabled={loadingNextMove || !profileComplete}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {loadingNextMove ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {state.nextBestMove ? 'Refresh Recommendation' : 'Compute Next Best Move'}
          </button>
        </div>

        {nextMoveError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-950/30 p-3.5 text-sm text-rose-200"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{nextMoveError}</span>
          </div>
        )}

        {!profileComplete ? (
          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
            <p className="text-sm text-slate-400">
              Complete your Student Profile first so Gemini AI can compute your personalized Next Best Move.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Set Up Profile
            </button>
          </div>
        ) : loadingNextMove ? (
          <div className="mt-5 space-y-3 animate-pulse">
            <div className="h-5 w-2/3 rounded bg-slate-800" />
            <div className="h-4 w-full rounded bg-slate-800/80" />
            <div className="h-4 w-4/5 rounded bg-slate-800/80" />
          </div>
        ) : state.nextBestMove ? (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <div className="text-xs text-violet-300 font-medium">
                Focus Skill: {state.nextBestMove.recommendedSkill} · Difficulty: {state.nextBestMove.recommendedDifficulty}
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                {state.nextBestMove.headline}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {state.nextBestMove.whyUsefulNow}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Gap Observation: {state.nextBestMove.currentGapObservation}
              </p>
            </div>
            <div className="space-y-4 lg:border-l lg:border-slate-800/80 lg:pl-6">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">Immediate Steps</div>
                <ul className="space-y-1.5 text-xs text-slate-400">
                  {state.nextBestMove.immediateSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono text-blue-400 tabular-nums">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onLaunchMission(
                      state.nextBestMove!.recommendedSkill,
                      state.nextBestMove!.recommendedDifficulty
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  Generate This Mission
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('agent')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Bot className="h-3.5 w-3.5" />
                  Discuss in Agent
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-400">
              Click "Compute Next Best Move" to ask Gemini AI what to prove next based on your current Skill Truth Engine state.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('passport')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap shrink-0"
            >
              <Award className="h-3.5 w-3.5 text-violet-400" />
              View Current Passport
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
