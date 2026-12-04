import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Calendar,
  Compass,
  FlaskConical,
  Info,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  AgentMessage,
  MissionDifficulty,
  NextBestMove,
  ProjectArtifact,
  ProofMission,
  SkillGapAnalysis,
  SkillTruthSummary,
  StudentProfile,
} from '../types/career';
import { computeRoadmapProgress } from '../utils/careerHelpers';

interface CareerAgentViewProps {
  profile: StudentProfile;
  truthSummary: SkillTruthSummary;
  gapAnalysis: SkillGapAnalysis | null;
  completedRoadmapMilestones: string[];
  missions: ProofMission[];
  projects: ProjectArtifact[];
  nextBestMove: NextBestMove | null;
  messages: AgentMessage[];
  loadingNextMove: boolean;
  sendingMessage: boolean;
  error: string | null;
  onRefreshNextMove: () => void;
  onSendMessage: (text: string) => Promise<void>;
  onClearChat: () => void;
  onLaunchMission: (skill: string, difficulty: MissionDifficulty) => void;
}

export const CareerAgentView: React.FC<CareerAgentViewProps> = ({
  profile,
  truthSummary,
  gapAnalysis,
  completedRoadmapMilestones,
  missions,
  projects,
  nextBestMove,
  messages,
  loadingNextMove,
  sendingMessage,
  error,
  onRefreshNextMove,
  onSendMessage,
  onClearChat,
  onLaunchMission,
}) => {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sendingMessage]);

  const completedCount = missions.filter((m) => m.status === 'completed').length;
  const roadmapProgress = computeRoadmapProgress(
    gapAnalysis?.personalRoadmap,
    completedRoadmapMilestones
  );

  const starterPrompts = [
    'Build my personalized weekly action plan for this week',
    `What are my biggest skill gaps right now for ${profile.targetCareer || 'my target career'}?`,
    'Which claimed skill should I prove first with a practical project?',
    'Given my roadmap progress and completed missions, what is my next best move?',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sendingMessage) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Personal AI Career Agent</h1>
          <p className="mt-1 text-sm text-slate-400">
            Grounded in your live Skill Truth Engine ({truthSummary.claimed.length} claimed ·{' '}
            {truthSummary.demonstrated.length} demonstrated · {truthSummary.projectBacked.length} project-backed), career goals, and roadmap progress.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Chat
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left/Top: Adaptive Next Best Move Brief & Context Snapshot */}
        <div className="xl:col-span-4 space-y-4">
          <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-violet-400" />
                <h2 className="font-display text-sm font-semibold text-white">
                  Adaptive Next Best Move
                </h2>
              </div>
              <button
                type="button"
                onClick={onRefreshNextMove}
                disabled={loadingNextMove || !profile.targetCareer.trim()}
                aria-label="Refresh Next Best Move"
                className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingNextMove ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {loadingNextMove ? (
              <div className="space-y-2.5 animate-pulse" aria-busy="true">
                <div className="h-4 w-3/4 rounded bg-slate-800" />
                <div className="h-3 w-full rounded bg-slate-800/80" />
                <div className="h-3 w-5/6 rounded bg-slate-800/80" />
              </div>
            ) : nextBestMove ? (
              <div className="space-y-3">
                <div className="text-xs font-medium text-violet-300">
                  Target Skill: {nextBestMove.recommendedSkill} · {nextBestMove.recommendedDifficulty}
                </div>
                <div className="font-display text-sm font-semibold text-white">
                  {nextBestMove.headline}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {nextBestMove.whyUsefulNow}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {nextBestMove.currentGapObservation}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onLaunchMission(
                      nextBestMove.recommendedSkill,
                      nextBestMove.recommendedDifficulty
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  Launch Mission for {nextBestMove.recommendedSkill}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Compute your Next Best Move to get a live recommendation tailored to your current evidence and roadmap progress.
                </p>
                <button
                  type="button"
                  onClick={onRefreshNextMove}
                  disabled={!profile.targetCareer.trim()}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                >
                  Compute Next Best Move
                </button>
              </div>
            )}
          </section>

          <section className="rounded-xl bg-[#0D1528] border border-slate-800/80 p-5 space-y-3">
            <h3 className="text-xs font-semibold text-slate-300">Agent Context Snapshot</h3>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Target Role</dt>
                <dd className="text-slate-200 font-medium text-right">{profile.targetCareer || 'Not set'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Strengths</dt>
                <dd className="text-slate-200 text-right">
                  {profile.strengths && profile.strengths.length > 0
                    ? profile.strengths.slice(0, 2).join(', ')
                    : 'Not added'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Claimed Skills</dt>
                <dd className="font-mono text-slate-200 tabular-nums">{truthSummary.claimed.length}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Demonstrated Skills</dt>
                <dd className="font-mono text-blue-300 tabular-nums">{truthSummary.demonstrated.length}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Completed Missions</dt>
                <dd className="font-mono text-slate-200 tabular-nums">{completedCount}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Portfolio Artifacts</dt>
                <dd className="font-mono text-violet-300 tabular-nums">{projects.length}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Roadmap Progress</dt>
                <dd className="font-mono text-emerald-300 tabular-nums">
                  {roadmapProgress.totalCount > 0
                    ? `${roadmapProgress.completedCount}/${roadmapProgress.totalCount} (${roadmapProgress.percentage}%)`
                    : 'Run Gap Analysis'}
                </dd>
              </div>
            </dl>
            {profile.goals && (
              <div className="pt-2 border-t border-slate-800/70 text-xs">
                <div className="font-semibold text-slate-300 mb-1">Career Goal</div>
                <p className="text-slate-400 leading-relaxed line-clamp-3">{profile.goals}</p>
              </div>
            )}
          </section>
        </div>

        {/* Right: Interactive Conversation */}
        <div className="xl:col-span-8 flex flex-col rounded-xl bg-[#0D1528] border border-slate-800/90 min-h-[540px] max-h-[72vh]">
          <div
            aria-live="polite"
            aria-relevant="additions"
            className="flex-1 overflow-y-auto p-5 space-y-5"
          >
            {messages.length === 0 ? (
              <div className="py-8 space-y-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="font-display text-base font-semibold text-white">
                      Ask your CareerOS PROOF Agent
                    </div>
                    <p className="text-sm text-slate-400 max-w-xl leading-relaxed">
                      I read your saved profile, strengths, goals, roadmap milestones, Skill Truth Engine evidence, and completed builds—and can generate a concrete weekly action plan whenever you ask.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => onSendMessage(prompt)}
                      disabled={sendingMessage}
                      className="text-left rounded-lg border border-slate-800 bg-[#080E1C] p-3.5 text-xs text-slate-300 hover:border-blue-500/40 hover:text-white transition-colors leading-relaxed"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl p-4 space-y-3 ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-[#080E1C] border border-slate-800 text-slate-200'
                    }`}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>

                    {msg.role === 'assistant' &&
                      msg.identifiedGaps &&
                      msg.identifiedGaps.length > 0 && (
                        <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-300">
                          <span className="font-semibold text-amber-300">Gaps Noted: </span>
                          {msg.identifiedGaps.join(' · ')}
                        </div>
                      )}

                    {msg.role === 'assistant' &&
                      msg.weeklyActionPlan &&
                      msg.weeklyActionPlan.length > 0 && (
                        <div className="rounded-lg bg-[#0D1528] border border-blue-500/30 p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300">
                              <Calendar className="h-3.5 w-3.5" />
                              Personalized Weekly Action Plan
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                              <Info className="h-3 w-3 text-blue-400" />
                              AI Study Plan
                            </span>
                          </div>
                          <div className="divide-y divide-slate-800/70">
                            {msg.weeklyActionPlan.map((step, i) => (
                              <div key={i} className="py-2 first:pt-0 last:pb-0 space-y-1 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-mono font-semibold text-violet-300">
                                    {step.dayOrWindow}
                                  </span>
                                  <span className="text-slate-400">{step.focusArea}</span>
                                </div>
                                <p className="text-slate-200 leading-relaxed">{step.task}</p>
                                <p className="text-slate-400">
                                  <span className="font-semibold text-slate-300">Output: </span>
                                  {step.expectedOutput}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    {msg.role === 'assistant' && msg.recommendedNextMission && (
                      <div className="rounded-lg bg-[#0D1528] border border-violet-500/30 p-3.5 space-y-2">
                        <div className="text-xs font-semibold text-violet-300">
                          Recommended Practical Mission · {msg.recommendedNextMission.difficulty}
                        </div>
                        <div className="text-sm font-semibold text-white">
                          {msg.recommendedNextMission.title}
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {msg.recommendedNextMission.whyUseful}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onLaunchMission(
                              msg.recommendedNextMission!.skill,
                              msg.recommendedNextMission!.difficulty
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-md bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500 transition-colors whitespace-nowrap"
                        >
                          <FlaskConical className="h-3.5 w-3.5" />
                          Generate Mission: {msg.recommendedNextMission.skill}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {sendingMessage && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#080E1C] border border-slate-800 px-4 py-3 text-xs text-slate-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
                  Evaluating your Skill Truth Engine, roadmap &amp; crafting plan...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-slate-800/80 flex items-center gap-3 bg-[#0A1020] rounded-b-xl"
          >
            <label htmlFor="agent-chat-input" className="sr-only">
              Ask your AI Career Agent a question or request a weekly action plan
            </label>
            <input
              id="agent-chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your skill gaps, weekly plan, or internship readiness..."
              className="flex-1 rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || sendingMessage}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
