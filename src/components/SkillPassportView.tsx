import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  FolderGit2,
  Info,
  Plus,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type {
  ProjectArtifact,
  ProofMission,
  SkillTruthSummary,
  StudentProfile,
} from '../types/career';

interface SkillPassportViewProps {
  profile: StudentProfile;
  truthSummary: SkillTruthSummary;
  missions: ProofMission[];
  projects: ProjectArtifact[];
  isSampleMode: boolean;
  onAddStandaloneProject: (project: Omit<ProjectArtifact, 'id' | 'createdAt'>) => void;
  onEditProfile: () => void;
  onGoToMissions: () => void;
}

export const SkillPassportView: React.FC<SkillPassportViewProps> = ({
  profile,
  truthSummary,
  missions,
  projects,
  isSampleMode,
  onAddStandaloneProject,
  onEditProfile,
  onGoToMissions,
}) => {
  const [showAddProject, setShowAddProject] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectLink, setProjectLink] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [imgError, setImgError] = useState(false);

  const completedMissions = missions.filter((m) => m.status === 'completed');

  const totalUniqueSkills = truthSummary.entries.length;
  const provenRatio =
    totalUniqueSkills > 0
      ? Math.round((truthSummary.demonstrated.length / totalUniqueSkills) * 100)
      : 0;
  const projectRatio =
    totalUniqueSkills > 0
      ? Math.round((truthSummary.projectBacked.length / totalUniqueSkills) * 100)
      : 0;

  const initials = profile.name
    ? profile.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'ST';

  const handleProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || (!description.trim() && !projectLink.trim())) return;
    const parsedSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsedSkills.length === 0) return;

    onAddStandaloneProject({
      title: title.trim(),
      description: description.trim(),
      projectLink: projectLink.trim(),
      skills: parsedSkills,
    });
    setTitle('');
    setDescription('');
    setProjectLink('');
    setSkillsText('');
    setShowAddProject(false);
  };

  return (
    <div className="space-y-8">
      {/* Passport Identity Banner */}
      <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 lg:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {profile.avatarUrl && !imgError && isSampleMode ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name || 'Engineering student portrait'}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-18 w-18 rounded-xl object-cover border border-slate-700/80 shrink-0"
              />
            ) : (
              <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/30 to-violet-600/30 border border-blue-500/30 font-display text-xl font-bold text-white">
                {initials}
              </div>
            )}

            <div className="space-y-1">
              <div className="text-xs font-medium text-blue-400">
                Living Skill Passport{isSampleMode ? ' · Sample Profile' : ''}
              </div>
              <h1 className="font-display text-2xl font-bold text-white">
                {profile.name || 'Unnamed Student'}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-300">
                <span>{profile.degree || 'Engineering Undergraduate'}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>{profile.academicYear}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-violet-300 font-medium">
                  Target: {profile.targetCareer || 'Not set'}
                </span>
              </div>
              {profile.interests.length > 0 && (
                <div className="text-xs text-slate-400 pt-0.5">
                  Interests: {profile.interests.join(' · ')}
                </div>
              )}
              {profile.strengths && profile.strengths.length > 0 && (
                <div className="text-xs text-slate-400">
                  Strengths: {profile.strengths.join(' · ')}
                </div>
              )}
              {profile.goals && (
                <div className="text-xs text-slate-300 pt-0.5 max-w-2xl">
                  Goal: {profile.goals}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => setShowAddProject((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500 transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Portfolio Project
            </button>
          </div>
        </div>

        {/* Learning Progress Strip */}
        <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Demonstrated Verification Rate</span>
              <span className="font-mono font-semibold text-blue-300 tabular-nums">
                {truthSummary.demonstrated.length} / {totalUniqueSkills} ({provenRatio}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={provenRatio}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Demonstrated verification rate"
              className="h-2 w-full rounded-sm bg-slate-800 overflow-hidden"
            >
              <div className="h-full bg-blue-500 transition-all" style={{ width: `${provenRatio}%` }} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Project-Backed Skill Rate</span>
              <span className="font-mono font-semibold text-violet-300 tabular-nums">
                {truthSummary.projectBacked.length} / {totalUniqueSkills} ({projectRatio}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={projectRatio}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Project-backed skill rate"
              className="h-2 w-full rounded-sm bg-slate-800 overflow-hidden"
            >
              <div className="h-full bg-violet-500 transition-all" style={{ width: `${projectRatio}%` }} />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-[#080E1C] border border-slate-800/80 px-4 py-2.5">
            <div className="text-xs text-slate-400">Completed Proof Missions</div>
            <div className="font-mono text-lg font-bold text-white tabular-nums">
              {completedMissions.length}
            </div>
          </div>
        </div>
      </section>

      {/* Optional Add Independent Project Form */}
      {showAddProject && (
        <form
          onSubmit={handleProjectSubmit}
          className="rounded-xl bg-[#0D1528] border border-violet-500/35 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Log Project Portfolio Evidence
              </h2>
              <p className="text-xs text-slate-400">
                Attach a real project you built to move linked skills into the Project-Backed category.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddProject(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="proj-title" className="block text-xs font-semibold text-slate-300">
                Project Title
              </label>
              <input
                id="proj-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Campus Bus Tracker REST API"
                className="w-full rounded-lg border border-slate-700 bg-[#080E1C] px-3.5 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-skills" className="block text-xs font-semibold text-slate-300">
                Skills Evidenced (comma-separated)
              </label>
              <input
                id="proj-skills"
                type="text"
                required
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="e.g., JavaScript, SQL, REST APIs"
                className="w-full rounded-lg border border-slate-700 bg-[#080E1C] px-3.5 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-link" className="block text-xs font-semibold text-slate-300">
              Repository or Live URL
            </label>
            <input
              id="proj-link"
              type="url"
              value={projectLink}
              onChange={(e) => setProjectLink(e.target.value)}
              placeholder="https://github.com/username/project"
              className="w-full rounded-lg border border-slate-700 bg-[#080E1C] px-3.5 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-desc" className="block text-xs font-semibold text-slate-300">
              Implementation Summary
            </label>
            <textarea
              id="proj-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize architecture, stack, and what you tested..."
              className="w-full rounded-lg border border-slate-700 bg-[#080E1C] px-3.5 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 transition-colors"
          >
            Save Project Evidence
          </button>
        </form>
      )}

      {/* Three-Tier Skill Truth Engine Columns */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Skill Truth Engine Ledger
            </h2>
            <p className="text-sm text-slate-400">
              Claimed skills remain strictly separated from Demonstrated and Project-Backed skills.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <Info className="h-3.5 w-3.5 text-blue-400" />
            AI Mission Evaluations provide guidance, not official certification.
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Column 1: Claimed */}
          <div className="rounded-xl bg-[#0D1528] border border-slate-800/80 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-200">Claimed Skills</h3>
                <p className="text-xs text-slate-400">Entered in profile · Unverified</p>
              </div>
              <span className="font-mono text-sm font-bold text-slate-300 tabular-nums">
                {truthSummary.claimed.length}
              </span>
            </div>
            {truthSummary.claimed.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No claimed skills listed yet.</p>
            ) : (
              <ul className="space-y-2">
                {truthSummary.claimed.map((skill) => {
                  const isAlsoProven = truthSummary.demonstrated.some(
                    (d) => d.toLowerCase() === skill.toLowerCase()
                  );
                  return (
                    <li
                      key={skill}
                      className="flex items-center justify-between rounded-lg bg-[#080E1C] border border-slate-800/70 px-3 py-2 text-sm"
                    >
                      <span className="text-slate-200">{skill}</span>
                      <span className="text-[11px] text-slate-400">
                        {isAlsoProven ? 'Claimed + Proven' : 'Needs Mission'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Column 2: Demonstrated */}
          <div className="rounded-xl bg-[#0D1528] border border-blue-500/25 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <div>
                <h3 className="font-display text-sm font-semibold text-blue-300">
                  Demonstrated Skills
                </h3>
                <p className="text-xs text-slate-400">Passed practical Proof Missions</p>
              </div>
              <span className="font-mono text-sm font-bold text-blue-400 tabular-nums">
                {truthSummary.demonstrated.length}
              </span>
            </div>
            {truthSummary.demonstrated.length === 0 ? (
              <div className="py-4 space-y-3">
                <p className="text-xs text-slate-400">
                  No demonstrated skills yet. Complete a practical Proof Mission to verify a skill.
                </p>
                <button
                  type="button"
                  onClick={onGoToMissions}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  Go to Proof Missions
                </button>
              </div>
            ) : (
              <ul className="space-y-2">
                {truthSummary.demonstrated.map((skill) => (
                  <li
                    key={skill}
                    className="flex items-center justify-between rounded-lg bg-[#080E1C] border border-blue-500/25 px-3 py-2 text-sm"
                  >
                    <span className="text-white font-medium">{skill}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-blue-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mission Proof
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Column 3: Project-Backed */}
          <div className="rounded-xl bg-[#0D1528] border border-violet-500/25 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <div>
                <h3 className="font-display text-sm font-semibold text-violet-300">
                  Project-Backed Skills
                </h3>
                <p className="text-xs text-slate-400">Substantiated by submitted projects</p>
              </div>
              <span className="font-mono text-sm font-bold text-violet-400 tabular-nums">
                {truthSummary.projectBacked.length}
              </span>
            </div>
            {truthSummary.projectBacked.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                Submit a project artifact via Proof Missions or Add Portfolio Project above.
              </p>
            ) : (
              <ul className="space-y-2">
                {truthSummary.projectBacked.map((skill) => (
                  <li
                    key={skill}
                    className="flex items-center justify-between rounded-lg bg-[#080E1C] border border-violet-500/25 px-3 py-2 text-sm"
                  >
                    <span className="text-white font-medium">{skill}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-violet-300">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Artifact Backed
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Completed Missions & Project Portfolio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Completed Missions */}
        <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-blue-400" />
              <h2 className="font-display text-base font-semibold text-white">Completed Missions</h2>
            </div>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {completedMissions.length} Total
            </span>
          </div>

          {completedMissions.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">
              Completed Proof Missions and their AI evaluation summaries will appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {completedMissions.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg bg-[#080E1C] border border-slate-800/80 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      {m.targetSkills.join(', ')} · {m.difficulty}
                      {m.isSample ? ' · Sample' : ''}
                    </span>
                    <span className="text-emerald-400 font-medium">
                      {m.evaluation?.verdict || 'Completed'}
                    </span>
                  </div>
                  <div className="font-display text-sm font-semibold text-white">{m.title}</div>
                  {m.evaluation?.summary && (
                    <p className="text-xs text-slate-400 leading-relaxed">{m.evaluation.summary}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Project Portfolio */}
        <section className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-violet-400" />
              <h2 className="font-display text-base font-semibold text-white">Project Portfolio</h2>
            </div>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {projects.length} Artifacts
            </span>
          </div>

          {projects.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">
              Submitted Proof Mission builds and standalone projects appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-lg bg-[#080E1C] border border-slate-800/80 p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-display text-sm font-semibold text-white">
                        {proj.title}
                      </div>
                      <div className="text-xs text-violet-300 mt-0.5">
                        Skills: {proj.skills.join(' · ')}
                        {proj.isSample ? ' · Sample' : ''}
                      </div>
                    </div>
                    {proj.projectLink && (
                      <a
                        href={proj.projectLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 shrink-0"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Link
                      </a>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{proj.description}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
