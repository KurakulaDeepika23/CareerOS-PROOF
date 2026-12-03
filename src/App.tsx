import { useEffect, useMemo, useState } from 'react';
import { Info, Menu, Target } from 'lucide-react';
import { CareerAgentView } from './components/CareerAgentView';
import { JourneyOverview } from './components/JourneyOverview';
import { ProfileEditor } from './components/ProfileEditor';
import { ProofMissionsView } from './components/ProofMissionsView';
import { Sidebar } from './components/Sidebar';
import { SkillGapDashboard } from './components/SkillGapDashboard';
import { SkillPassportView } from './components/SkillPassportView';
import { createBlankCareerState, createSampleCareerState } from './data/sampleStudent';
import {
  analyzeSkillGaps,
  evaluateMissionEvidence,
  fetchNextBestMove,
  generateProofMission,
  sendAgentMessage,
} from './services/api';
import type {
  CareerOSState,
  MissionDifficulty,
  NavTab,
  ProjectArtifact,
  ProofMission,
  StudentProfile,
} from './types/career';
import { computeSkillTruthSummary } from './utils/truthEngine';

const STORAGE_KEY = 'careeros_proof_state_v1';

const TAB_BREADCRUMBS: Record<NavTab, string> = {
  overview: 'Workspace / Journey Overview',
  profile: 'Workspace / Student Profile',
  gaps: 'Workspace / Skill Gap Analyzer',
  missions: 'Workspace / Proof Missions',
  passport: 'Workspace / Living Skill Passport',
  agent: 'Workspace / AI Career Agent',
};

function loadInitialState(): CareerOSState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CareerOSState;
      if (parsed && parsed.profile) {
        return parsed;
      }
    }
  } catch {
    // Fallback to sample student profile
  }
  return createSampleCareerState();
}

export default function App() {
  const [state, setState] = useState<CareerOSState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(
    () => state.missions[0]?.id ?? null
  );

  // Loading & error states
  const [analyzingGaps, setAnalyzingGaps] = useState(false);
  const [gapsError, setGapsError] = useState<string | null>(null);

  const [generatingMission, setGeneratingMission] = useState(false);
  const [evaluatingMissionId, setEvaluatingMissionId] = useState<string | null>(null);
  const [missionError, setMissionError] = useState<string | null>(null);

  const [loadingNextMove, setLoadingNextMove] = useState(false);
  const [nextMoveError, setNextMoveError] = useState<string | null>(null);

  const [sendingAgentMsg, setSendingAgentMsg] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);

  // Persist state in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues silently
    }
  }, [state]);

  // Compute Skill Truth Engine deterministically from state
  const truthSummary = useMemo(
    () => computeSkillTruthSummary(state.profile, state.missions, state.projects),
    [state.profile, state.missions, state.projects]
  );

  const completedMissions = useMemo(
    () => state.missions.filter((m) => m.status === 'completed'),
    [state.missions]
  );

  const handleLoadSample = () => {
    const sample = createSampleCareerState();
    setState(sample);
    setSelectedMissionId(sample.missions[0]?.id ?? null);
    setGapsError(null);
    setMissionError(null);
    setNextMoveError(null);
    setAgentError(null);
  };

  const handleResetBlank = () => {
    const blank = createBlankCareerState();
    setState(blank);
    setSelectedMissionId(null);
    setActiveTab('profile');
    setGapsError(null);
    setMissionError(null);
    setNextMoveError(null);
    setAgentError(null);
  };

  const handleSaveProfile = (updatedProfile: StudentProfile) => {
    setState((prev) => ({
      ...prev,
      isSampleMode: false,
      profile: updatedProfile,
    }));
  };

  const handleRunGapAnalysis = async () => {
    setAnalyzingGaps(true);
    setGapsError(null);
    try {
      const analysis = await analyzeSkillGaps({
        profile: state.profile,
        skillTruth: truthSummary,
        completedMissions,
        projects: state.projects,
      });
      setState((prev) => ({
        ...prev,
        gapAnalysis: analysis,
      }));
    } catch (err) {
      setGapsError(err instanceof Error ? err.message : 'Failed to analyze skill gaps.');
    } finally {
      setAnalyzingGaps(false);
    }
  };

  const handleGenerateMission = async (focusSkill: string, difficulty: MissionDifficulty) => {
    setGeneratingMission(true);
    setMissionError(null);
    setActiveTab('missions');
    try {
      const generated = await generateProofMission({
        profile: state.profile,
        skillTruth: truthSummary,
        focusSkill: focusSkill || undefined,
        difficulty,
        recentMissions: state.missions,
      });
      const newMission: ProofMission = {
        ...generated,
        id: `mission-${Date.now()}`,
        status: 'active',
        createdAt: new Date().toISOString(),
        isSample: false,
      };
      setState((prev) => ({
        ...prev,
        isSampleMode: false,
        missions: [newMission, ...prev.missions],
      }));
      setSelectedMissionId(newMission.id);
    } catch (err) {
      setMissionError(err instanceof Error ? err.message : 'Failed to generate Proof Mission.');
    } finally {
      setGeneratingMission(false);
    }
  };

  const handleRefreshNextMove = async (overrideState?: CareerOSState) => {
    const targetState = overrideState ?? state;
    const summary = computeSkillTruthSummary(
      targetState.profile,
      targetState.missions,
      targetState.projects
    );
    const completed = targetState.missions.filter((m) => m.status === 'completed');

    setLoadingNextMove(true);
    setNextMoveError(null);
    try {
      const move = await fetchNextBestMove({
        profile: targetState.profile,
        skillTruth: summary,
        gapAnalysis: targetState.gapAnalysis,
        completedMissions: completed,
        projects: targetState.projects,
      });
      setState((prev) => ({
        ...prev,
        nextBestMove: move,
      }));
    } catch (err) {
      setNextMoveError(
        err instanceof Error ? err.message : 'Failed to compute Next Best Move.'
      );
    } finally {
      setLoadingNextMove(false);
    }
  };

  const handleSubmitEvidence = async (
    missionId: string,
    submission: { description: string; projectLink: string }
  ) => {
    const mission = state.missions.find((m) => m.id === missionId);
    if (!mission) return;

    setEvaluatingMissionId(missionId);
    setMissionError(null);
    try {
      const evaluation = await evaluateMissionEvidence({
        profile: state.profile,
        mission,
        submission,
      });

      const updatedStatus: ProofMission['status'] = evaluation.passed
        ? 'completed'
        : 'needs_revision';

      const updatedMission: ProofMission = {
        ...mission,
        status: updatedStatus,
        isSample: false,
        submission: {
          ...submission,
          submittedAt: new Date().toISOString(),
        },
        evaluation,
      };

      const nextMissions = state.missions.map((m) =>
        m.id === missionId ? updatedMission : m
      );

      let nextProjects = [...state.projects];
      if (
        evaluation.passed &&
        evaluation.projectBackedSkillsEarned.length > 0
      ) {
        const existingIndex = nextProjects.findIndex(
          (p) => p.sourceMissionId === missionId
        );
        const artifact: ProjectArtifact = {
          id: existingIndex >= 0 ? nextProjects[existingIndex].id : `proj-${Date.now()}`,
          title: mission.title,
          description: submission.description || `Completed Proof Mission: ${mission.objective}`,
          projectLink: submission.projectLink,
          skills: evaluation.projectBackedSkillsEarned,
          sourceMissionId: missionId,
          createdAt: new Date().toISOString(),
          isSample: false,
        };
        if (existingIndex >= 0) {
          nextProjects[existingIndex] = artifact;
        } else {
          nextProjects = [artifact, ...nextProjects];
        }
      }

      const nextStateSnapshot: CareerOSState = {
        ...state,
        isSampleMode: false,
        missions: nextMissions,
        projects: nextProjects,
      };

      setState(nextStateSnapshot);

      // Automatically adapt AI Next Best Move recommendation when new evidence passes
      if (evaluation.passed) {
        void handleRefreshNextMove(nextStateSnapshot);
      }
    } catch (err) {
      setMissionError(err instanceof Error ? err.message : 'Failed to evaluate evidence.');
    } finally {
      setEvaluatingMissionId(null);
    }
  };

  const handleAddStandaloneProject = (
    project: Omit<ProjectArtifact, 'id' | 'createdAt'>
  ) => {
    const newProject: ProjectArtifact = {
      ...project,
      id: `proj-${Date.now()}`,
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    const nextStateSnapshot: CareerOSState = {
      ...state,
      isSampleMode: false,
      projects: [newProject, ...state.projects],
    };
    setState(nextStateSnapshot);
    if (state.profile.targetCareer.trim()) {
      void handleRefreshNextMove(nextStateSnapshot);
    }
  };

  const handleSendAgentMessage = async (text: string) => {
    const userMsg = {
      id: `msg-${Date.now()}-u`,
      role: 'user' as const,
      content: text,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...state.agentMessages, userMsg];
    setState((prev) => ({
      ...prev,
      agentMessages: nextHistory,
    }));

    setSendingAgentMsg(true);
    setAgentError(null);
    try {
      const res = await sendAgentMessage({
        message: text,
        history: nextHistory,
        profile: state.profile,
        skillTruth: truthSummary,
        gapAnalysis: state.gapAnalysis,
        completedMissions,
        projects: state.projects,
      });

      const assistantMsg = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant' as const,
        content: res.reply,
        identifiedGaps: res.identifiedGaps,
        recommendedNextMission: res.recommendedNextMission,
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        agentMessages: [...prev.agentMessages, assistantMsg],
      }));
    } catch (err) {
      setAgentError(err instanceof Error ? err.message : 'Failed to reach AI Career Agent.');
    } finally {
      setSendingAgentMsg(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#070B14] text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        truthSummary={truthSummary}
        isSampleMode={state.isSampleMode}
        onLoadSample={handleLoadSample}
        onResetBlank={handleResetBlank}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070B14]/90 backdrop-blur-md px-5 lg:px-8 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="text-xs sm:text-sm font-medium text-slate-300 truncate">
              {TAB_BREADCRUMBS[activeTab]}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('gaps')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Target className="h-3.5 w-3.5" />
              Skill Gap Check
            </button>
          </div>
        </header>

        {/* Clear Sample Data Identification Banner */}
        {state.isSampleMode && (
          <div className="border-b border-amber-500/20 bg-amber-950/20 px-5 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                <strong>Sample Student Profile Active:</strong> Preloaded with illustrative first-year data ({state.profile.name}) so you can explore immediately.
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetBlank}
              className="text-xs font-semibold text-amber-300 hover:text-white underline underline-offset-2 whitespace-nowrap self-start sm:self-auto"
            >
              Switch to Blank Profile
            </button>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 px-5 lg:px-8 py-6 lg:py-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <JourneyOverview
              state={state}
              truthSummary={truthSummary}
              onNavigate={setActiveTab}
              onRefreshNextMove={() => void handleRefreshNextMove()}
              onLaunchMission={(skill, diff) => void handleGenerateMission(skill, diff)}
              loadingNextMove={loadingNextMove}
              nextMoveError={nextMoveError}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileEditor
              profile={state.profile}
              truthSummary={truthSummary}
              onSaveProfile={handleSaveProfile}
              onContinueToGaps={() => setActiveTab('gaps')}
            />
          )}

          {activeTab === 'gaps' && (
            <SkillGapDashboard
              profile={state.profile}
              truthSummary={truthSummary}
              gapAnalysis={state.gapAnalysis}
              loading={analyzingGaps}
              error={gapsError}
              onRunAnalysis={() => void handleRunGapAnalysis()}
              onGenerateMissionForSkill={(skill, diff) =>
                void handleGenerateMission(skill, diff)
              }
              onGoToProfile={() => setActiveTab('profile')}
            />
          )}

          {activeTab === 'missions' && (
            <ProofMissionsView
              profile={state.profile}
              truthSummary={truthSummary}
              gapAnalysis={state.gapAnalysis}
              missions={state.missions}
              selectedMissionId={selectedMissionId}
              onSelectMission={setSelectedMissionId}
              onGenerateMission={handleGenerateMission}
              onSubmitEvidence={handleSubmitEvidence}
              generatingMission={generatingMission}
              evaluatingMissionId={evaluatingMissionId}
              missionError={missionError}
            />
          )}

          {activeTab === 'passport' && (
            <SkillPassportView
              profile={state.profile}
              truthSummary={truthSummary}
              missions={state.missions}
              projects={state.projects}
              isSampleMode={state.isSampleMode}
              onAddStandaloneProject={handleAddStandaloneProject}
              onEditProfile={() => setActiveTab('profile')}
              onGoToMissions={() => setActiveTab('missions')}
            />
          )}

          {activeTab === 'agent' && (
            <CareerAgentView
              profile={state.profile}
              truthSummary={truthSummary}
              gapAnalysis={state.gapAnalysis}
              missions={state.missions}
              projects={state.projects}
              nextBestMove={state.nextBestMove}
              messages={state.agentMessages}
              loadingNextMove={loadingNextMove}
              sendingMessage={sendingAgentMsg}
              error={agentError || nextMoveError}
              onRefreshNextMove={() => void handleRefreshNextMove()}
              onSendMessage={handleSendAgentMessage}
              onClearChat={() =>
                setState((prev) => ({ ...prev, agentMessages: [] }))
              }
              onLaunchMission={(skill, diff) =>
                void handleGenerateMission(skill, diff)
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}
