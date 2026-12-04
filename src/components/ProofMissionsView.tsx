import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FlaskConical,
  Info,
  Loader2,
  Send,
  ShieldAlert,
} from 'lucide-react';
import type {
  MissionDifficulty,
  ProofMission,
  SkillGapAnalysis,
  SkillTruthSummary,
  StudentProfile,
} from '../types/career';

interface ProofMissionsViewProps {
  profile: StudentProfile;
  truthSummary: SkillTruthSummary;
  gapAnalysis: SkillGapAnalysis | null;
  missions: ProofMission[];
  selectedMissionId: string | null;
  onSelectMission: (id: string) => void;
  onGenerateMission: (focusSkill: string, difficulty: MissionDifficulty) => Promise<void>;
  onSubmitEvidence: (
    missionId: string,
    submission: { description: string; projectLink: string }
  ) => Promise<void>;
  generatingMission: boolean;
  evaluatingMissionId: string | null;
  missionError: string | null;
}

const DIFFICULTIES: MissionDifficulty[] = ['Starter', 'Intermediate', 'Stretch'];

export const ProofMissionsView: React.FC<ProofMissionsViewProps> = ({
  profile,
  truthSummary,
  gapAnalysis,
  missions,
  selectedMissionId,
  onSelectMission,
  onGenerateMission,
  onSubmitEvidence,
  generatingMission,
  evaluatingMissionId,
  missionError,
}) => {
  const suggestedSkills = Array.from(
    new Set([
      ...(gapAnalysis?.missingSkills.map((g) => g.skill) ?? []),
      ...truthSummary.claimed.filter(
        (c) => !truthSummary.demonstrated.some((d) => d.toLowerCase() === c.toLowerCase())
      ),
    ])
  );

  const [focusSkill, setFocusSkill] = useState<string>(suggestedSkills[0] || '');
  const [difficulty, setDifficulty] = useState<MissionDifficulty>('Starter');

  const activeMission =
    missions.find((m) => m.id === selectedMissionId) ?? missions[0] ?? null;

  const [description, setDescription] = useState(activeMission?.submission?.description ?? '');
  const [projectLink, setProjectLink] = useState(activeMission?.submission?.projectLink ?? '');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setDescription(activeMission?.submission?.description ?? '');
    setProjectLink(activeMission?.submission?.projectLink ?? '');
    setLocalError(null);
  }, [activeMission?.id]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await onGenerateMission(focusSkill.trim(), difficulty);
  };

  const handleEvidenceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!activeMission) return;
    if (!description.trim() && !projectLink.trim()) {
      setLocalError('Please provide a project description or a project link before submitting.');
      return;
    }
    await onSubmitEvidence(activeMission.id, {
      description: description.trim(),
      projectLink: projectLink.trim(),
    });
  };

  const isEvaluatingThis = evaluatingMissionId === activeMission?.id;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Proof Missions</h1>
        <p className="mt-1 text-sm text-slate-400">
          Generate personalized practical engineering missions with Gemini AI and submit project evidence to turn claimed skills into demonstrated proof.
        </p>
      </div>

      {/* Mission Generator Bar */}
      <form
        onSubmit={handleGenerate}
        className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="mission-focus-skill" className="block text-xs font-semibold text-slate-300">
              Target Skill to Prove (leave blank for AI recommendation)
            </label>
            <input
              id="mission-focus-skill"
              type="text"
              list="suggested-skills-list"
              value={focusSkill}
              onChange={(e) => setFocusSkill(e.target.value)}
              placeholder={
                suggestedSkills[0]
                  ? `e.g., ${suggestedSkills[0]}`
                  : 'e.g., REST APIs, Git Branching, Python CLI, SQL Joins'
              }
              className="w-full rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
            />
            <datalist id="suggested-skills-list">
              {suggestedSkills.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <span id="difficulty-group-label" className="block text-xs font-semibold text-slate-300">
              Difficulty
            </span>
            <div
              role="group"
              aria-labelledby="difficulty-group-label"
              className="inline-flex rounded-lg bg-[#080E1C] border border-slate-800 p-1"
            >
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-pressed={difficulty === level}
                  onClick={() => setDifficulty(level)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    difficulty === level
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={generatingMission || !profile.targetCareer.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {generatingMission ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FlaskConical className="h-4 w-4" />
            )}
            {generatingMission ? 'Generating Mission...' : 'Generate AI Proof Mission'}
          </button>
        </div>

        {suggestedSkills.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Quick focus from gaps/claims:</span>
            {suggestedSkills.slice(0, 6).map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => setFocusSkill(skill)}
                className={`rounded-md border px-2 py-0.5 transition-colors whitespace-nowrap ${
                  focusSkill === skill
                    ? 'border-blue-500/60 bg-blue-600/15 text-blue-200'
                    : 'border-slate-800 bg-[#080E1C] text-slate-300 hover:border-slate-700'
                }`}
              >
                {skill}
              </button>
            ))}
          </div>
        )}
      </form>

      {(missionError || localError) && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{localError || missionError}</span>
        </div>
      )}

      {/* Main Split: Missions List + Mission Detail & Evidence Submission */}
      {missions.length === 0 ? (
        <div className="rounded-xl bg-[#0D1528] border border-slate-800 p-10 text-center space-y-3">
          <FlaskConical className="mx-auto h-8 w-8 text-violet-400" />
          <h2 className="font-display text-lg font-semibold text-white">No Proof Missions Yet</h2>
          <p className="max-w-md mx-auto text-sm text-slate-400">
            Generate your first personalized Proof Mission above to test a claimed or missing skill in a real mini-build.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Mission Queue */}
          <div className="xl:col-span-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-400 px-1">
              Your Missions ({missions.length})
            </div>
            {missions.map((mission) => {
              const isSelected = activeMission?.id === mission.id;
              return (
                <button
                  key={mission.id}
                  type="button"
                  onClick={() => onSelectMission(mission.id)}
                  className={`w-full text-left rounded-xl border p-4 transition-colors space-y-2 ${
                    isSelected
                      ? 'bg-[#121D36] border-blue-500/50'
                      : 'bg-[#0D1528] border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">
                      {mission.difficulty} · {mission.estimatedTime}
                      {mission.isSample ? ' · Sample' : ''}
                    </span>
                    {mission.status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Passed
                      </span>
                    ) : mission.status === 'needs_revision' ? (
                      <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Needs Revision
                      </span>
                    ) : (
                      <span className="text-blue-400 font-medium">In Progress</span>
                    )}
                  </div>
                  <div className="font-display text-sm font-semibold text-white leading-snug">
                    {mission.title}
                  </div>
                  <div className="text-xs text-slate-400">
                    Skills: {mission.targetSkills.join(', ')}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Mission Specification + Submission + AI Feedback */}
          {activeMission && (
            <div className="xl:col-span-8 space-y-6">
              <div className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-6">
                <div className="space-y-2 pb-5 border-b border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span className="text-violet-300 font-medium">{activeMission.difficulty} Difficulty</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {activeMission.estimatedTime}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Targets: {activeMission.targetSkills.join(', ')}</span>
                    {activeMission.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300">Sample Mission</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {activeMission.title}
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    <span className="font-semibold text-white">Objective: </span>
                    {activeMission.objective}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-slate-300">
                      Step-by-Step Instructions
                    </h3>
                    <ol className="space-y-2 text-sm text-slate-300">
                      {activeMission.instructions.map((step, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-blue-400 mt-0.5 tabular-nums">
                            {i + 1}.
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-semibold text-slate-300">Expected Outcome</h3>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {activeMission.expectedOutcome}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-300">Evaluation Criteria</h3>
                      <ul className="space-y-1.5 text-xs text-slate-400">
                        {activeMission.evaluationCriteria.map((criterion, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-violet-400 mt-0.5">•</span>
                            <span className="leading-relaxed">{criterion}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Evidence Submission Form */}
                <form
                  onSubmit={handleEvidenceSubmit}
                  className="pt-5 border-t border-slate-800/80 space-y-4"
                >
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Submit Mission Evidence
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Provide a clear summary of what you built and/or a repository/live link so Gemini AI can evaluate your proof.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="evidence-description" className="block text-xs font-semibold text-slate-300">
                      Project Description & Implementation Notes
                    </label>
                    <textarea
                      id="evidence-description"
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe what you built, technical choices you made, edge cases tested, and how your work satisfies the evaluation criteria..."
                      className="w-full rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="evidence-link" className="block text-xs font-semibold text-slate-300">
                      Project Link (GitHub Repository, Live Demo, or CodePen/Replit URL)
                    </label>
                    <input
                      id="evidence-link"
                      type="url"
                      value={projectLink}
                      onChange={(e) => setProjectLink(e.target.value)}
                      placeholder="https://github.com/username/project-repo"
                      className="w-full rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="submit"
                      disabled={isEvaluatingThis}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      {isEvaluatingThis ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {isEvaluatingThis
                        ? 'Evaluating Evidence...'
                        : activeMission.evaluation
                        ? 'Resubmit for AI Feedback'
                        : 'Submit Evidence for AI Feedback'}
                    </button>

                    {activeMission.submission?.projectLink && (
                      <a
                        href={activeMission.submission.projectLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open Submitted Link
                      </a>
                    )}
                  </div>
                </form>
              </div>

              {/* AI Evaluation Output */}
              {activeMission.evaluation && (
                <div className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
                    <div>
                      <div className="text-xs font-medium text-slate-400">
                        AI Evidence Review
                      </div>
                      <h3 className="font-display text-lg font-bold text-white mt-0.5">
                        Verdict: {activeMission.evaluation.verdict}
                      </h3>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md border ${
                        activeMission.evaluation.passed
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      {activeMission.evaluation.passed ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <AlertCircle className="h-4 w-4" />
                      )}
                      {activeMission.evaluation.passed ? 'Proof Accepted' : 'Revision Required'}
                    </div>
                  </div>

                  {/* Mandatory AI Feedback Disclaimer */}
                  <div className="flex items-start gap-2.5 rounded-lg border border-blue-500/25 bg-blue-950/25 p-3.5 text-xs text-blue-200 leading-relaxed">
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-400" />
                    <div>
                      <span className="font-semibold text-white">AI Evaluation Feedback — Not Official Certification: </span>
                      {activeMission.evaluation.disclaimer}
                    </div>
                  </div>

                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeMission.evaluation.summary}
                  </p>

                  {/* Skills Earned Notice */}
                  {(activeMission.evaluation.demonstratedSkillsEarned.length > 0 ||
                    activeMission.evaluation.projectBackedSkillsEarned.length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div className="rounded-lg bg-[#080E1C] border border-blue-500/25 p-3.5 space-y-1">
                        <div className="text-xs font-semibold text-blue-300">
                          Demonstrated Skills Updated
                        </div>
                        <div className="text-sm text-white">
                          {activeMission.evaluation.demonstratedSkillsEarned.length > 0
                            ? activeMission.evaluation.demonstratedSkillsEarned.join(', ')
                            : 'None yet'}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#080E1C] border border-violet-500/25 p-3.5 space-y-1">
                        <div className="text-xs font-semibold text-violet-300">
                          Project-Backed Skills Updated
                        </div>
                        <div className="text-sm text-white">
                          {activeMission.evaluation.projectBackedSkillsEarned.length > 0
                            ? activeMission.evaluation.projectBackedSkillsEarned.join(', ')
                            : 'Add a substantive project artifact/link to unlock'}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Criteria Assessment */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold text-slate-300">Criteria Breakdown</h4>
                    <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800/80 bg-[#080E1C]">
                      {activeMission.evaluation.criteriaAssessment.map((item, idx) => (
                        <div key={idx} className="p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="text-xs font-medium text-white">{item.criterion}</div>
                            <div className="text-xs text-slate-400">{item.note}</div>
                          </div>
                          <span
                            className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                              item.status === 'Met'
                                ? 'text-emerald-400'
                                : item.status === 'Partially Met'
                                ? 'text-amber-300'
                                : 'text-rose-300'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Strengths & Improvements */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-emerald-300">Observed Strengths</h4>
                      <ul className="space-y-1.5 text-xs text-slate-300">
                        {activeMission.evaluation.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-emerald-400">+</span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-amber-300">Next Improvements</h4>
                      <ul className="space-y-1.5 text-xs text-slate-300">
                        {activeMission.evaluation.improvements.map((imp, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-amber-400">→</span>
                            <span>{imp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
