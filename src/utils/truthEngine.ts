import type {
  ProjectArtifact,
  ProofMission,
  SkillTruthLedgerEntry,
  SkillTruthSummary,
  StudentProfile,
} from '../types/career';

function normalizeKey(skill: string): string {
  return skill.trim().toLowerCase();
}

/**
 * Skill Truth Engine:
 * Strictly separates CLAIMED, DEMONSTRATED, and PROJECT-BACKED skills.
 * NEVER automatically classifies a claimed skill as demonstrated.
 */
export function computeSkillTruthSummary(
  profile: StudentProfile,
  missions: ProofMission[],
  projects: ProjectArtifact[]
): SkillTruthSummary {
  const map = new Map<
    string,
    {
      displayName: string;
      isClaimed: boolean;
      isDemonstrated: boolean;
      isProjectBacked: boolean;
      missionIds: Set<string>;
      projectIds: Set<string>;
    }
  >();

  const ensureEntry = (rawSkill: string) => {
    const clean = rawSkill.trim();
    const key = normalizeKey(clean);
    if (!key) return null;
    if (!map.has(key)) {
      map.set(key, {
        displayName: clean,
        isClaimed: false,
        isDemonstrated: false,
        isProjectBacked: false,
        missionIds: new Set<string>(),
        projectIds: new Set<string>(),
      });
    }
    return map.get(key)!;
  };

  // 1. CLAIMED: Only marks isClaimed = true. Never touches isDemonstrated or isProjectBacked.
  for (const skill of profile.claimedSkills) {
    const entry = ensureEntry(skill);
    if (entry) {
      entry.isClaimed = true;
    }
  }

  // 2. DEMONSTRATED: Only earned from passed Proof Missions evaluated by AI.
  for (const mission of missions) {
    if (mission.status === 'completed' && mission.evaluation?.passed) {
      for (const skill of mission.evaluation.demonstratedSkillsEarned ?? []) {
        const entry = ensureEntry(skill);
        if (entry) {
          entry.isDemonstrated = true;
          entry.missionIds.add(mission.id);
        }
      }
      for (const skill of mission.evaluation.projectBackedSkillsEarned ?? []) {
        const entry = ensureEntry(skill);
        if (entry) {
          entry.isDemonstrated = true;
          entry.isProjectBacked = true;
          entry.missionIds.add(mission.id);
        }
      }
    }
  }

  // 3. PROJECT-BACKED: Earned from submitted project portfolio artifacts.
  for (const project of projects) {
    const hasSubstance = Boolean(project.description.trim() || project.projectLink.trim());
    if (!hasSubstance) continue;
    for (const skill of project.skills) {
      const entry = ensureEntry(skill);
      if (entry) {
        entry.isProjectBacked = true;
        entry.projectIds.add(project.id);
      }
    }
  }

  const entries: SkillTruthLedgerEntry[] = Array.from(map.values())
    .map((item) => {
      const highestTier = item.isProjectBacked
        ? 'project_backed'
        : item.isDemonstrated
        ? 'demonstrated'
        : 'claimed';

      return {
        skill: item.displayName,
        isClaimed: item.isClaimed,
        isDemonstrated: item.isDemonstrated,
        isProjectBacked: item.isProjectBacked,
        highestTier,
        missionIds: Array.from(item.missionIds),
        projectIds: Array.from(item.projectIds),
      } satisfies SkillTruthLedgerEntry;
    })
    .sort((a, b) => {
      const rank = { project_backed: 3, demonstrated: 2, claimed: 1 };
      return rank[b.highestTier] - rank[a.highestTier] || a.skill.localeCompare(b.skill);
    });

  return {
    claimed: entries.filter((e) => e.isClaimed).map((e) => e.skill),
    demonstrated: entries.filter((e) => e.isDemonstrated).map((e) => e.skill),
    projectBacked: entries.filter((e) => e.isProjectBacked).map((e) => e.skill),
    entries,
  };
}
