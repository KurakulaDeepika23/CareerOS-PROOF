import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Info,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { TARGET_CAREER_OPTIONS } from '../data/sampleStudent';
import type {
  CareerDiscoveryResult,
  SkillTruthSummary,
  StudentProfile,
} from '../types/career';
import { validateStudentProfileInput } from '../utils/careerHelpers';

interface ProfileEditorProps {
  profile: StudentProfile;
  truthSummary: SkillTruthSummary;
  careerDiscovery: CareerDiscoveryResult | null;
  discoveringCareers: boolean;
  discoveryError: string | null;
  onSaveProfile: (updated: StudentProfile) => void;
  onDiscoverCareers: (overrideProfile?: StudentProfile) => Promise<void> | void;
  onSelectDiscoveredCareer: (careerTitle: string) => void;
  onContinueToGaps: () => void;
}

const ACADEMIC_YEAR_OPTIONS = [
  'Year 1 (First-Year Undergraduate)',
  'Year 2 (Sophomore)',
  'Year 3 (Junior)',
  'Year 4 (Final Year)',
];

export const ProfileEditor: React.FC<ProfileEditorProps> = ({
  profile,
  truthSummary,
  careerDiscovery,
  discoveringCareers,
  discoveryError,
  onSaveProfile,
  onDiscoverCareers,
  onSelectDiscoveredCareer,
  onContinueToGaps,
}) => {
  const [name, setName] = useState(profile.name);
  const [degree, setDegree] = useState(profile.degree);
  const [academicYear, setAcademicYear] = useState(profile.academicYear);
  const [targetCareer, setTargetCareer] = useState(profile.targetCareer);
  const [customCareer, setCustomCareer] = useState(
    TARGET_CAREER_OPTIONS.includes(profile.targetCareer) ? '' : profile.targetCareer
  );
  const [interests, setInterests] = useState<string[]>(profile.interests ?? []);
  const [strengths, setStrengths] = useState<string[]>(profile.strengths ?? []);
  const [goals, setGoals] = useState<string>(profile.goals ?? '');
  const [claimedSkills, setClaimedSkills] = useState<string[]>(profile.claimedSkills ?? []);

  const [interestInput, setInterestInput] = useState('');
  const [strengthInput, setStrengthInput] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(profile.name);
    setDegree(profile.degree);
    setAcademicYear(profile.academicYear);
    setTargetCareer(profile.targetCareer);
    setCustomCareer(TARGET_CAREER_OPTIONS.includes(profile.targetCareer) ? '' : profile.targetCareer);
    setInterests(profile.interests ?? []);
    setStrengths(profile.strengths ?? []);
    setGoals(profile.goals ?? '');
    setClaimedSkills(profile.claimedSkills ?? []);
  }, [profile]);

  const effectiveTargetCareer = targetCareer === '__custom__' ? customCareer.trim() : targetCareer;

  const handleAddInterest = () => {
    const clean = interestInput.trim();
    if (!clean) return;
    if (!interests.some((i) => i.toLowerCase() === clean.toLowerCase())) {
      setInterests([...interests, clean]);
    }
    setInterestInput('');
  };

  const handleRemoveInterest = (item: string) => {
    setInterests(interests.filter((i) => i !== item));
  };

  const handleAddStrength = () => {
    const clean = strengthInput.trim();
    if (!clean) return;
    if (!strengths.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setStrengths([...strengths, clean]);
    }
    setStrengthInput('');
  };

  const handleRemoveStrength = (item: string) => {
    setStrengths(strengths.filter((s) => s !== item));
  };

  const handleAddSkill = () => {
    const clean = skillInput.trim();
    if (!clean) return;
    if (!claimedSkills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setClaimedSkills([...claimedSkills, clean]);
    }
    setSkillInput('');
  };

  const handleRemoveSkill = (item: string) => {
    setClaimedSkills(claimedSkills.filter((s) => s !== item));
  };

  const buildDraftProfile = (): StudentProfile => ({
    ...profile,
    name: name.trim(),
    degree: degree.trim(),
    academicYear,
    targetCareer: effectiveTargetCareer || profile.targetCareer,
    interests,
    strengths,
    goals: goals.trim(),
    claimedSkills,
    updatedAt: new Date().toISOString(),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const validation = validateStudentProfileInput({
      name,
      degree,
      targetCareer: effectiveTargetCareer,
    });
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    onSaveProfile(buildDraftProfile());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const isCustomSelected =
    targetCareer === '__custom__' || !TARGET_CAREER_OPTIONS.includes(targetCareer);

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Student Profile &amp; Career Discovery
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Define your academic baseline, strengths, career goals, and claimed skills, or discover best-fit engineering paths.
          </p>
        </div>
        {savedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400"
          >
            <CheckCircle2 className="h-4 w-4" />
            Profile saved locally
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-950/30 p-3.5 text-sm text-rose-200"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl bg-[#0D1528] border border-slate-800/90 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="student-name" className="block text-xs font-semibold text-slate-300">
              Full Name
            </label>
            <input
              id="student-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Rohan Kulkarni"
              className="w-full rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="student-degree" className="block text-xs font-semibold text-slate-300">
              Engineering Degree / Major
            </label>
            <input
              id="student-degree"
              type="text"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="e.g., B.Tech Computer Science & Engineering"
              className="w-full rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="academic-year" className="block text-xs font-semibold text-slate-300">
              Academic Year
            </label>
            <select
              id="academic-year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white focus:border-blue-500"
            >
              {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="target-career" className="block text-xs font-semibold text-slate-300">
              Target Career Role
            </label>
            <select
              id="target-career"
              value={isCustomSelected ? '__custom__' : targetCareer}
              onChange={(e) => setTargetCareer(e.target.value)}
              className="w-full rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white focus:border-blue-500"
            >
              {TARGET_CAREER_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
              <option value="__custom__">Other (Specify Custom Role)</option>
            </select>
          </div>
        </div>

        {isCustomSelected && (
          <div className="space-y-1.5">
            <label htmlFor="custom-career" className="block text-xs font-semibold text-slate-300">
              Custom Target Career
            </label>
            <input
              id="custom-career"
              type="text"
              value={customCareer}
              onChange={(e) => setCustomCareer(e.target.value)}
              placeholder="e.g., Autonomous Systems Firmware Engineer"
              className="w-full rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
            />
          </div>
        )}

        {/* Career Goals */}
        <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
          <label htmlFor="career-goals" className="block text-xs font-semibold text-slate-300">
            Short- &amp; Long-Term Career Goals
          </label>
          <textarea
            id="career-goals"
            rows={2}
            value={goals}
            onChange={(e) => setGoals(e.target.value)}
            placeholder="e.g., Build 3 portfolio projects in my first year and qualify for a summer software engineering internship."
            className="w-full rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
          />
        </div>

        {/* Strengths */}
        <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
          <label htmlFor="strength-input" className="block text-xs font-semibold text-slate-300">
            Personal &amp; Engineering Strengths
          </label>
          <div className="flex gap-2">
            <input
              id="strength-input"
              type="text"
              value={strengthInput}
              onChange={(e) => setStrengthInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddStrength();
                }
              }}
              placeholder="e.g., Structured Debugging, Fast Prototyping, Team Documentation"
              className="flex-1 rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleAddStrength}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Strength
            </button>
          </div>
          {strengths.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {strengths.map((item) => (
                <div
                  key={item}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-700/80 bg-[#080E1C] px-2.5 py-1 text-xs text-slate-200"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveStrength(item)}
                    aria-label={`Remove strength ${item}`}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Add strengths you bring to engineering teams (used for Career Discovery and Roadmap guidance).
            </p>
          )}
        </div>

        {/* Interests */}
        <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
          <label htmlFor="interest-input" className="block text-xs font-semibold text-slate-300">
            Technical Interests
          </label>
          <div className="flex gap-2">
            <input
              id="interest-input"
              type="text"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddInterest();
                }
              }}
              placeholder="e.g., Distributed Systems, Robotics, Open Source"
              className="flex-1 rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleAddInterest}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Interest
            </button>
          </div>
          {interests.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {interests.map((item) => (
                <div
                  key={item}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-700/80 bg-[#080E1C] px-2.5 py-1 text-xs text-slate-200"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveInterest(item)}
                    aria-label={`Remove interest ${item}`}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No interests added yet.</p>
          )}
        </div>

        {/* Claimed Skills */}
        <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <label htmlFor="skill-input" className="block text-xs font-semibold text-slate-300">
              Existing Claimed Skills
            </label>
            <span className="text-xs text-slate-400">
              Enters Skill Truth Engine as Claimed only — never auto-marked Demonstrated.
            </span>
          </div>
          <div className="flex gap-2">
            <input
              id="skill-input"
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="e.g., Python, Git, C++, REST APIs, React"
              className="flex-1 rounded-lg border border-slate-700/90 bg-[#080E1C] px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Claimed Skill
            </button>
          </div>
          {claimedSkills.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {claimedSkills.map((skill) => {
                const isProven =
                  truthSummary.demonstrated.some((s) => s.toLowerCase() === skill.toLowerCase()) ||
                  truthSummary.projectBacked.some((s) => s.toLowerCase() === skill.toLowerCase());
                return (
                  <div
                    key={skill}
                    className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs ${
                      isProven
                        ? 'border-blue-500/40 bg-blue-500/10 text-blue-200'
                        : 'border-slate-700/80 bg-[#080E1C] text-slate-200'
                    }`}
                  >
                    <span>{skill}</span>
                    <span className="text-[11px] text-slate-400">
                      {isProven ? '· Proven' : '· Claimed'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove skill ${skill}`}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Add skills you have been introduced to in coursework or self-study.
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
          >
            Save Student Profile
          </button>

          <button
            type="button"
            onClick={onContinueToGaps}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Continue to Skill Gap Analysis
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>

      {/* AI Career Discovery Section */}
      <section
        aria-labelledby="career-discovery-heading"
        className="rounded-xl bg-[#0D1528] border border-slate-800/90 p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-violet-400" />
              <h2 id="career-discovery-heading" className="font-display text-lg font-semibold text-white">
                AI Career Discovery
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Explore personalized engineering career paths matched to your degree, academic year, interests, strengths, and proven skills.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void onDiscoverCareers(buildDraftProfile())}
            disabled={discoveringCareers}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {discoveringCareers ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {discoveringCareers
              ? 'Discovering Career Paths...'
              : careerDiscovery
              ? 'Refresh Career Recommendations'
              : 'Discover Personalized Career Paths'}
          </button>
        </div>

        {discoveryError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-950/30 p-3.5 text-sm text-rose-200"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{discoveryError}</span>
          </div>
        )}

        {discoveringCareers && (
          <div className="space-y-3 animate-pulse" aria-busy="true">
            <div className="h-4 w-2/3 rounded bg-slate-800" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-36 rounded-lg bg-slate-800/60" />
              <div className="h-36 rounded-lg bg-slate-800/60" />
            </div>
          </div>
        )}

        {!discoveringCareers && !careerDiscovery && (
          <p className="text-sm text-slate-400 leading-relaxed">
            Unsure which engineering specialization fits you best? Click &ldquo;Discover Personalized Career Paths&rdquo; to compare tailored career matches and set any path as your active target career.
          </p>
        )}

        {!discoveringCareers && careerDiscovery && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-lg border border-blue-500/25 bg-blue-950/25 p-3.5 text-xs text-blue-200 leading-relaxed">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-400" />
              <div>
                <span className="font-semibold text-white">AI-Generated Career Recommendations: </span>
                {careerDiscovery.disclaimer}
              </div>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">{careerDiscovery.summary}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {careerDiscovery.recommendations.map((rec) => {
                const isCurrentTarget =
                  rec.title.trim().toLowerCase() === effectiveTargetCareer.trim().toLowerCase();
                return (
                  <article
                    key={rec.title}
                    className={`flex flex-col justify-between rounded-xl border p-5 space-y-4 ${
                      isCurrentTarget
                        ? 'bg-[#101B34] border-blue-500/50'
                        : 'bg-[#080E1C] border-slate-800/90'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-violet-300">{rec.fitLevel}</span>
                        {isCurrentTarget && (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Active Target
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-base font-semibold text-white">
                        {rec.title}
                      </h3>

                      <p className="text-xs text-slate-300 leading-relaxed">{rec.whyItFits}</p>

                      <div className="space-y-1 text-xs pt-1">
                        <div>
                          <span className="font-semibold text-slate-300">Core Skills: </span>
                          <span className="text-slate-400">{rec.keySkillsRequired.join(' · ')}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-300">Suggested Qualification: </span>
                          <span className="text-slate-400">{rec.recommendedQualification}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-blue-300">First-Year Action: </span>
                          <span className="text-slate-300">{rec.firstYearAction}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800/70">
                      <button
                        type="button"
                        onClick={() => onSelectDiscoveredCareer(rec.title)}
                        disabled={isCurrentTarget}
                        className={`w-full rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          isCurrentTarget
                            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 cursor-default'
                            : 'bg-blue-600 text-white hover:bg-blue-500'
                        }`}
                      >
                        {isCurrentTarget ? 'Selected as Target Career' : 'Set as Target Career'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
