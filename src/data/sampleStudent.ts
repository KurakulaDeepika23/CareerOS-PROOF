import type { CareerOSState } from '../types/career';

export const TARGET_CAREER_OPTIONS = [
  'Full-Stack Software Engineer',
  'AI / Machine Learning Engineer',
  'Cloud & DevOps Engineer',
  'Embedded & Robotics Engineer',
  'Cybersecurity Engineer',
  'Data Systems Engineer',
];

export const SAMPLE_AVATAR_PATH = '/src/assets/images/avatar_engineering_student_1796312107853.jpg';

export function createSampleCareerState(): CareerOSState {
  return {
    isSampleMode: true,
    profile: {
      name: 'Ananya Deshmukh',
      degree: 'B.Tech in Computer Science & Engineering',
      academicYear: 'Year 1 (First-Year Undergraduate)',
      targetCareer: 'Full-Stack Software Engineer',
      interests: ['Web Architecture', 'Developer Tools', 'APIs & Automation'],
      strengths: ['Structured Problem Solving', 'Fast Prototyping', 'Clear Technical Notes'],
      goals:
        'Build 3 verified web engineering projects during my first year and become ready for a summer software engineering internship.',
      claimedSkills: [
        'HTML & CSS',
        'Python Basics',
        'Git & GitHub',
        'JavaScript',
        'SQL',
        'React',
      ],
      avatarUrl: SAMPLE_AVATAR_PATH,
      updatedAt: '2026-11-28T09:30:00.000Z',
    },
    careerDiscovery: null,
    gapAnalysis: null,
    completedRoadmapMilestones: [],
    missions: [
      {
        id: 'sample-mission-1',
        title: 'Build a Responsive Engineering Study Log with Semantic HTML & CSS Grid',
        targetSkills: ['HTML & CSS'],
        difficulty: 'Starter',
        estimatedTime: '2.5 hours',
        objective:
          'Demonstrate practical mastery of semantic HTML5 structure, CSS Grid layout, and accessible responsive design without relying on component frameworks.',
        instructions: [
          'Create an index.html file using semantic landmarks (header, main, section, article, footer).',
          'Build a multi-column weekly engineering study log using CSS Grid that collapses cleanly to a single column on mobile viewports.',
          'Ensure WCAG AA text contrast and keyboard-accessible focus states on all interactive controls.',
          'Host the project on GitHub Pages or document the repository structure and layout decisions.',
        ],
        expectedOutcome:
          'A live or repository-hosted responsive study log page with clean semantic markup and responsive CSS Grid layout.',
        evaluationCriteria: [
          'Proper use of semantic HTML5 landmarks rather than nested generic divs',
          'Responsive CSS Grid layout adapting smoothly from 375px mobile to 1280px desktop',
          'Accessible color contrast and keyboard focus styling',
          'Clear documentation explaining layout trade-offs',
        ],
        status: 'completed',
        createdAt: '2026-11-25T14:00:00.000Z',
        isSample: true,
        submission: {
          description:
            'Built a semantic HTML5 engineering study log featuring CSS Grid template areas for desktop sidebars and a media query collapse below 768px. Included keyboard focus-visible outlines and high-contrast slate tokens.',
          projectLink: 'https://github.com/sample-student/semantic-study-log',
          submittedAt: '2026-11-26T16:15:00.000Z',
        },
        evaluation: {
          verdict: 'Strong Proof',
          passed: true,
          summary:
            'Sample Record: The submission demonstrates practical semantic HTML5 structure and responsive CSS Grid execution with concrete accessibility considerations.',
          strengths: [
            'Clear separation between layout grid areas and semantic article containers',
            'Explicit keyboard accessibility with focus-visible styling',
          ],
          improvements: [
            'Add automated Lighthouse accessibility audit screenshots to the repository README',
          ],
          criteriaAssessment: [
            {
              criterion: 'Proper use of semantic HTML5 landmarks',
              status: 'Met',
              note: 'Uses header, main, and article elements appropriately.',
            },
            {
              criterion: 'Responsive CSS Grid layout',
              status: 'Met',
              note: 'Desktop template areas adapt below 768px.',
            },
          ],
          demonstratedSkillsEarned: ['HTML & CSS'],
          projectBackedSkillsEarned: ['HTML & CSS'],
          disclaimer:
            'Sample AI Evaluation Feedback — Illustrative starter record only. Not an official academic or industry certification.',
          evaluatedAt: '2026-11-26T16:16:00.000Z',
        },
      },
    ],
    projects: [
      {
        id: 'sample-project-1',
        title: 'Engineering Study Log Web Interface',
        description:
          'Sample Portfolio Entry: Semantic HTML5 and CSS Grid study tracker built to prove responsive layout fundamentals.',
        projectLink: 'https://github.com/sample-student/semantic-study-log',
        skills: ['HTML & CSS'],
        sourceMissionId: 'sample-mission-1',
        createdAt: '2026-11-26T16:16:00.000Z',
        isSample: true,
      },
    ],
    nextBestMove: null,
    agentMessages: [],
  };
}

export function createBlankCareerState(): CareerOSState {
  return {
    isSampleMode: false,
    profile: {
      name: '',
      degree: 'B.Tech / B.E. Engineering',
      academicYear: 'Year 1 (First-Year Undergraduate)',
      targetCareer: 'Full-Stack Software Engineer',
      interests: [],
      strengths: [],
      goals: '',
      claimedSkills: [],
      updatedAt: new Date().toISOString(),
    },
    careerDiscovery: null,
    gapAnalysis: null,
    completedRoadmapMilestones: [],
    missions: [],
    projects: [],
    nextBestMove: null,
    agentMessages: [],
  };
}
