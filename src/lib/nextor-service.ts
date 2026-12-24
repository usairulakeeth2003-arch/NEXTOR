import {
  fetchRlsAdminWorkspaces,
  fetchRlsCompletedModules,
  fetchRlsSavedJobs,
  fetchRlsUserProfile,
  saveRlsCompletedModule,
  saveRlsJobBookmark,
  saveRlsUserProfile,
} from "./nextor-db";
import {
  JobRecommendationItem,
  JobRecommendationsData,
  LearningModule,
  LearningPathwayData,
  SkillGapItem,
  SkillGapReport,
  UserProfile,
  UserSkill,
} from "./types";

interface RoleBenchmark {
  role: string;
  requirements: Array<{
    skillName: string;
    category: UserSkill["category"];
    requiredScore: number;
  }>;
}

const ROLE_BENCHMARKS: RoleBenchmark[] = [
  {
    role: "Full-Stack TypeScript Engineer",
    requirements: [
      { skillName: "React.js", category: "Frontend", requiredScore: 85 },
      { skillName: "TypeScript", category: "Frontend", requiredScore: 85 },
      { skillName: "Next.js", category: "Backend", requiredScore: 80 },
      { skillName: "Node.js & REST APIs", category: "Backend", requiredScore: 80 },
      { skillName: "PostgreSQL & SQL", category: "Backend", requiredScore: 75 },
      { skillName: "System Design", category: "Core CS", requiredScore: 75 },
      { skillName: "Docker & CI/CD", category: "Cloud & DevOps", requiredScore: 70 },
      { skillName: "Automated Testing", category: "Core CS", requiredScore: 75 },
    ],
  },
  {
    role: "Senior Frontend Architect",
    requirements: [
      { skillName: "React.js", category: "Frontend", requiredScore: 95 },
      { skillName: "TypeScript", category: "Frontend", requiredScore: 90 },
      { skillName: "Next.js", category: "Backend", requiredScore: 85 },
      { skillName: "Web Performance & A11y", category: "Frontend", requiredScore: 85 },
      { skillName: "State Architecture", category: "Frontend", requiredScore: 85 },
      { skillName: "Automated Testing", category: "Core CS", requiredScore: 80 },
    ],
  },
  {
    role: "AI & Cloud Systems Engineer",
    requirements: [
      { skillName: "TypeScript", category: "Frontend", requiredScore: 80 },
      { skillName: "Next.js", category: "Backend", requiredScore: 75 },
      { skillName: "Python & ML Pipelines", category: "Data & AI", requiredScore: 85 },
      { skillName: "LLM Integration & RAG", category: "Data & AI", requiredScore: 85 },
      { skillName: "Docker & CI/CD", category: "Cloud & DevOps", requiredScore: 80 },
      { skillName: "System Design", category: "Core CS", requiredScore: 80 },
    ],
  },
];

const INITIAL_PROFILE: UserProfile = {
  id: "usr_nextor_01",
  fullName: "Akeeth Perera",
  email: "akeeth.perera@nextor.io",
  location: "Colombo / Remote",
  currentRole: "Frontend Developer",
  targetRole: "Full-Stack TypeScript Engineer",
  yearsExperience: 2,
  bio: "Building responsive web interfaces with React and TypeScript, expanding into full-stack Next.js architecture, relational databases, and scalable cloud deployment.",
  skills: [
    { id: "sk_1", name: "React.js", category: "Frontend", level: "Advanced", score: 84 },
    { id: "sk_2", name: "TypeScript", category: "Frontend", level: "Intermediate", score: 74 },
    { id: "sk_3", name: "Next.js", category: "Backend", level: "Intermediate", score: 66 },
    { id: "sk_4", name: "Node.js & REST APIs", category: "Backend", level: "Intermediate", score: 62 },
    { id: "sk_5", name: "PostgreSQL & SQL", category: "Backend", level: "Beginner", score: 45 },
    { id: "sk_6", name: "Automated Testing", category: "Core CS", level: "Beginner", score: 40 },
  ],
  updatedAt: new Date().toISOString(),
};

const MODULE_CATALOG: Omit<LearningModule, "completed">[] = [
  {
    id: "mod_ts_adv",
    title: "Advanced TypeScript Patterns & Strict API Contracts",
    skillTarget: "TypeScript",
    provider: "NEXTOR Academy",
    durationHours: 6,
    difficulty: "Intermediate",
    phase: "Foundation",
    description: "Master discriminated unions, generics, type-safe schema validation, and shared frontend/backend DTOs.",
  },
  {
    id: "mod_next_app",
    title: "Next.js App Router, Server Actions & Route Handlers",
    skillTarget: "Next.js",
    provider: "Vercel Engineering Track",
    durationHours: 10,
    difficulty: "Intermediate",
    phase: "Core Mastery",
    description: "Design hybrid RSC + client architectures, streaming boundaries, caching strategies, and typed API routes.",
  },
  {
    id: "mod_node_api",
    title: "Scalable Node.js APIs, Auth & Rate Limiting",
    skillTarget: "Node.js & REST APIs",
    provider: "NEXTOR Backend Lab",
    durationHours: 8,
    difficulty: "Intermediate",
    phase: "Core Mastery",
    description: "Implement structured validation, error handling, JWT/session flows, and resilient service layers.",
  },
  {
    id: "mod_pg_sql",
    title: "PostgreSQL Data Modeling, Indexing & Query Tuning",
    skillTarget: "PostgreSQL & SQL",
    provider: "DataCraft Studio",
    durationHours: 12,
    difficulty: "Beginner",
    phase: "Foundation",
    description: "Model normalized schemas, write efficient joins, analyze EXPLAIN plans, and manage safe migrations.",
  },
  {
    id: "mod_sys_des",
    title: "Practical System Design for Full-Stack Engineers",
    skillTarget: "System Design",
    provider: "Architecture Guild",
    durationHours: 14,
    difficulty: "Advanced",
    phase: "Applied Project",
    description: "Design caching layers, async queues, observability, and fault-tolerant distributed workflows.",
  },
  {
    id: "mod_docker_ci",
    title: "Docker Containers & Automated CI/CD Pipelines",
    skillTarget: "Docker & CI/CD",
    provider: "CloudNative Path",
    durationHours: 9,
    difficulty: "Intermediate",
    phase: "Applied Project",
    description: "Containerize Next.js services with multi-stage Dockerfiles and automate lint, test, and deploy workflows.",
  },
  {
    id: "mod_testing",
    title: "End-to-End & Integration Testing with Vitest & Playwright",
    skillTarget: "Automated Testing",
    provider: "QualityFirst Lab",
    durationHours: 7,
    difficulty: "Beginner",
    phase: "Foundation",
    description: "Cover API route handlers, React hooks, and critical multi-page user journeys with reliable tests.",
  },
  {
    id: "mod_perf_a11y",
    title: "Web Performance, Core Web Vitals & WCAG Accessibility",
    skillTarget: "Web Performance & A11y",
    provider: "Frontend Masters Track",
    durationHours: 8,
    difficulty: "Intermediate",
    phase: "Core Mastery",
    description: "Eliminate layout shifts, optimize bundle splitting, and build keyboard-accessible ARIA widgets.",
  },
  {
    id: "mod_state_arch",
    title: "Enterprise React State Architecture & Server Cache",
    skillTarget: "State Architecture",
    provider: "NEXTOR Academy",
    durationHours: 9,
    difficulty: "Advanced",
    phase: "Applied Project",
    description: "Separate server state from UI state cleanly with optimistic updates and predictable store boundaries.",
  },
  {
    id: "mod_ml_pipe",
    title: "Python Data & ML Inference Pipelines",
    skillTarget: "Python & ML Pipelines",
    provider: "AI Engineering Institute",
    durationHours: 15,
    difficulty: "Intermediate",
    phase: "Core Mastery",
    description: "Build reproducible data preprocessing, embeddings generation, and FastAPI inference endpoints.",
  },
  {
    id: "mod_rag",
    title: "Production LLM Integration, Tool Calling & RAG",
    skillTarget: "LLM Integration & RAG",
    provider: "AI Engineering Institute",
    durationHours: 12,
    difficulty: "Advanced",
    phase: "Applied Project",
    description: "Evaluate retrieval quality, implement structured outputs, and monitor latency and token budgets.",
  },
  {
    id: "mod_react_deep",
    title: "React 19 Concurrent Rendering & Custom Hooks Mastery",
    skillTarget: "React.js",
    provider: "NEXTOR Academy",
    durationHours: 6,
    difficulty: "Intermediate",
    phase: "Foundation",
    description: "Refine component composition, transitions, and rendering performance in large TypeScript apps.",
  },
];

interface JobCatalogEntry {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: "Remote" | "Hybrid" | "On-site";
  salaryRange: string;
  requiredSkills: string[];
  postedAgo: string;
  summary: string;
}

const JOB_CATALOG: JobCatalogEntry[] = [
  {
    id: "job_1",
    title: "Full-Stack TypeScript Engineer",
    company: "Velox Cloud Systems",
    location: "Singapore / Remote",
    workMode: "Remote",
    salaryRange: "$95k – $125k / yr",
    requiredSkills: ["React.js", "TypeScript", "Next.js", "Node.js & REST APIs", "PostgreSQL & SQL"],
    postedAgo: "2 days ago",
    summary: "Own customer-facing analytics dashboards in React/Next.js alongside typed backend APIs and Postgres.",
  },
  {
    id: "job_2",
    title: "Frontend Engineer (React & Next.js)",
    company: "Kinetix FinTech",
    location: "London / Hybrid",
    workMode: "Hybrid",
    salaryRange: "$90k – $118k / yr",
    requiredSkills: ["React.js", "TypeScript", "Next.js", "Automated Testing"],
    postedAgo: "1 day ago",
    summary: "Build low-latency portfolio workflows with strict TypeScript contracts and automated integration tests.",
  },
  {
    id: "job_3",
    title: "Product Engineer — Platform Core",
    company: "Orbital Workspace",
    location: "Remote (APAC / EU)",
    workMode: "Remote",
    salaryRange: "$105k – $138k / yr",
    requiredSkills: [
      "React.js",
      "TypeScript",
      "Next.js",
      "System Design",
      "Docker & CI/CD",
      "PostgreSQL & SQL",
    ],
    postedAgo: "4 days ago",
    summary: "Architect end-to-end product features from database schema migrations to polished interactive UI.",
  },
  {
    id: "job_4",
    title: "Senior Frontend Architect",
    company: "Aether Design Labs",
    location: "New York / Remote",
    workMode: "Remote",
    salaryRange: "$130k – $160k / yr",
    requiredSkills: ["React.js", "TypeScript", "Next.js", "Web Performance & A11y", "State Architecture"],
    postedAgo: "5 days ago",
    summary: "Lead design-system engineering, accessibility standards, and multi-app Next.js frontend architecture.",
  },
  {
    id: "job_5",
    title: "AI Application Engineer (TypeScript)",
    company: "Synthetix Labs",
    location: "Colombo / Hybrid",
    workMode: "Hybrid",
    salaryRange: "$85k – $115k / yr",
    requiredSkills: ["React.js", "TypeScript", "Next.js", "LLM Integration & RAG", "Node.js & REST APIs"],
    postedAgo: "Today",
    summary: "Connect streaming Next.js interfaces with retrieval pipelines and structured AI workflows.",
  },
];

interface UserWorkspaceState {
  profile: UserProfile;
  completedModuleIds: Set<string>;
  savedJobIds: Set<string>;
}

interface UserIdentitySeed {
  userId: string;
  email?: string;
  fullName?: string;
}

// Module-level server state keyed by authenticated Supabase user ID.
const globalForNextor = globalThis as unknown as {
  nextorWorkspaces?: Map<string, UserWorkspaceState>;
};

function getWorkspace(seed: UserIdentitySeed): UserWorkspaceState {
  if (!globalForNextor.nextorWorkspaces) {
    globalForNextor.nextorWorkspaces = new Map<string, UserWorkspaceState>();
  }

  let state = globalForNextor.nextorWorkspaces.get(seed.userId);
  if (!state) {
    const profile = structuredClone(INITIAL_PROFILE);
    profile.id = seed.userId;
    if (seed.email) profile.email = seed.email;
    if (seed.fullName) profile.fullName = seed.fullName;

    state = {
      profile,
      completedModuleIds: new Set<string>(["mod_react_deep"]),
      savedJobIds: new Set<string>(["job_1"]),
    };
    globalForNextor.nextorWorkspaces.set(seed.userId, state);
  }

  return state;
}

export function getAvailableTargetRoles(): string[] {
  return ROLE_BENCHMARKS.map((b) => b.role);
}

export function isKnownModuleId(moduleId: string): boolean {
  return MODULE_CATALOG.some((m) => m.id === moduleId);
}

export function isKnownJobId(jobId: string): boolean {
  return JOB_CATALOG.some((j) => j.id === jobId);
}

export async function getUserProfile(
  seed: UserIdentitySeed
): Promise<UserProfile> {
  const dbProfile = await fetchRlsUserProfile(seed);
  if (dbProfile) return dbProfile;
  return structuredClone(getWorkspace(seed).profile);
}

export async function updateUserProfile(
  seed: UserIdentitySeed,
  patch: Partial<UserProfile>
): Promise<UserProfile> {
  const dbUpdated = await saveRlsUserProfile(seed.userId, patch);
  if (dbUpdated) return dbUpdated;

  const workspace = getWorkspace(seed);
  const current = workspace.profile;
  const updated: UserProfile = {
    ...current,
    fullName: patch.fullName?.trim() || current.fullName,
    email: patch.email?.trim() || current.email,
    location: patch.location?.trim() || current.location,
    currentRole: patch.currentRole?.trim() || current.currentRole,
    targetRole: patch.targetRole?.trim() || current.targetRole,
    yearsExperience:
      typeof patch.yearsExperience === "number" && !Number.isNaN(patch.yearsExperience)
        ? Math.max(0, Math.min(40, patch.yearsExperience))
        : current.yearsExperience,
    bio: patch.bio !== undefined ? patch.bio : current.bio,
    skills: Array.isArray(patch.skills) ? patch.skills : current.skills,
    updatedAt: new Date().toISOString(),
  };
  workspace.profile = updated;
  return structuredClone(updated);
}

export async function computeSkillGapReport(
  seed: UserIdentitySeed
): Promise<SkillGapReport> {
  const profile = await getUserProfile(seed);
  const benchmark =
    ROLE_BENCHMARKS.find((b) => b.role === profile.targetRole) ?? ROLE_BENCHMARKS[0];

  const skillMap = new Map<string, number>();
  for (const s of profile.skills) {
    skillMap.set(s.name.toLowerCase(), s.score);
  }

  const items: SkillGapItem[] = benchmark.requirements.map((req) => {
    const currentScore = skillMap.get(req.skillName.toLowerCase()) ?? 0;
    const gap = Math.max(0, req.requiredScore - currentScore);

    let status: SkillGapItem["status"] = "Proficient";
    if (currentScore === 0) {
      status = "Missing";
    } else if (gap > 0) {
      status = "Needs Improvement";
    }

    let priority: SkillGapItem["priority"] = "Met";
    if (gap >= 40) priority = "Critical";
    else if (gap >= 20) priority = "High";
    else if (gap > 0) priority = "Moderate";

    return {
      skillName: req.skillName,
      category: req.category,
      currentScore,
      requiredScore: req.requiredScore,
      gap,
      priority,
      status,
    };
  });

  items.sort((a, b) => b.gap - a.gap);

  const proficientCount = items.filter((i) => i.gap === 0).length;
  const totalRequired = items.length;
  const totalRequiredPoints = items.reduce((sum, i) => sum + i.requiredScore, 0);
  const earnedPoints = items.reduce(
    (sum, i) => sum + Math.min(i.currentScore, i.requiredScore),
    0
  );
  const overallReadiness =
    totalRequiredPoints > 0 ? Math.round((earnedPoints / totalRequiredPoints) * 100) : 100;

  return {
    targetRole: benchmark.role,
    overallReadiness,
    totalRequired,
    proficientCount,
    gapsCount: totalRequired - proficientCount,
    items,
    generatedAt: new Date().toISOString(),
  };
}

export async function getLearningPathway(
  seed: UserIdentitySeed
): Promise<LearningPathwayData> {
  const gapReport = await computeSkillGapReport(seed);
  const dbCompleted = await fetchRlsCompletedModules(seed.userId);
  const completedSet = dbCompleted ?? getWorkspace(seed).completedModuleIds;

  const targetSkills = new Set(
    gapReport.items.filter((i) => i.gap > 0).map((i) => i.skillName.toLowerCase())
  );

  const relevant = MODULE_CATALOG.filter((m) =>
    targetSkills.has(m.skillTarget.toLowerCase())
  );

  // Include at least 4 modules so the user always sees a rich structured pathway
  if (relevant.length < 4) {
    const existingIds = new Set(relevant.map((m) => m.id));
    for (const mod of MODULE_CATALOG) {
      if (!existingIds.has(mod.id) && relevant.length < 5) {
        relevant.push(mod);
      }
    }
  }

  const phaseOrder: Record<LearningModule["phase"], number> = {
    Foundation: 1,
    "Core Mastery": 2,
    "Applied Project": 3,
  };

  const modules: LearningModule[] = relevant
    .map((m) => ({
      ...m,
      completed: completedSet.has(m.id),
    }))
    .sort((a, b) => phaseOrder[a.phase] - phaseOrder[b.phase]);

  const completedModules = modules.filter((m) => m.completed).length;
  const estimatedHoursRemaining = modules
    .filter((m) => !m.completed)
    .reduce((sum, m) => sum + m.durationHours, 0);

  return {
    targetRole: gapReport.targetRole,
    totalModules: modules.length,
    completedModules,
    estimatedHoursRemaining,
    modules,
  };
}

export async function toggleLearningModule(
  seed: UserIdentitySeed,
  moduleId: string,
  completed: boolean
): Promise<LearningPathwayData> {
  const persisted = await saveRlsCompletedModule(seed.userId, moduleId, completed);
  if (!persisted) {
    const completedSet = getWorkspace(seed).completedModuleIds;
    if (completed) {
      completedSet.add(moduleId);
    } else {
      completedSet.delete(moduleId);
    }
  }
  return getLearningPathway(seed);
}

export async function getJobRecommendations(
  seed: UserIdentitySeed
): Promise<JobRecommendationsData> {
  const profile = await getUserProfile(seed);
  const dbSaved = await fetchRlsSavedJobs(seed.userId);
  const savedSet = dbSaved ?? getWorkspace(seed).savedJobIds;
  const userSkillsMap = new Map<string, number>();

  for (const sk of profile.skills) {
    userSkillsMap.set(sk.name.toLowerCase(), sk.score);
  }

  const jobs: JobRecommendationItem[] = JOB_CATALOG.map((job) => {
    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];
    let weightedScore = 0;

    for (const req of job.requiredSkills) {
      const score = userSkillsMap.get(req.toLowerCase()) ?? 0;
      if (score >= 60) {
        matchedSkills.push(req);
        weightedScore += Math.min(100, score + 15);
      } else if (score > 0) {
        matchedSkills.push(req);
        weightedScore += score;
      } else {
        missingSkills.push(req);
      }
    }

    const rawMatch =
      job.requiredSkills.length > 0
        ? Math.round(weightedScore / job.requiredSkills.length)
        : 75;
    const roleBonus = job.title.toLowerCase().includes(profile.targetRole.toLowerCase().split(" ")[0])
      ? 6
      : 0;

    return {
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      workMode: job.workMode,
      salaryRange: job.salaryRange,
      matchPercentage: Math.min(99, Math.max(35, rawMatch + roleBonus)),
      matchedSkills,
      missingSkills,
      postedAgo: job.postedAgo,
      summary: job.summary,
      saved: savedSet.has(job.id),
    };
  }).sort((a, b) => b.matchPercentage - a.matchPercentage);

  return {
    targetRole: profile.targetRole,
    jobs,
  };
}

export async function toggleSavedJob(
  seed: UserIdentitySeed,
  jobId: string,
  saved: boolean
): Promise<JobRecommendationsData> {
  const persisted = await saveRlsJobBookmark(seed.userId, jobId, saved);
  if (!persisted) {
    const savedSet = getWorkspace(seed).savedJobIds;
    if (saved) {
      savedSet.add(jobId);
    } else {
      savedSet.delete(jobId);
    }
  }
  return getJobRecommendations(seed);
}

export async function getAdminOverview() {
  const rlsWorkspaces = await fetchRlsAdminWorkspaces();
  const workspaces =
    rlsWorkspaces ??
    (globalForNextor.nextorWorkspaces
      ? Array.from(globalForNextor.nextorWorkspaces.values()).map((w) => ({
          userId: w.profile.id,
          fullName: w.profile.fullName,
          email: w.profile.email,
          targetRole: w.profile.targetRole,
          skillCount: w.profile.skills.length,
          completedModules: w.completedModuleIds.size,
          savedJobs: w.savedJobIds.size,
          updatedAt: w.profile.updatedAt,
        }))
      : []);

  return {
    totalActiveWorkspaces: workspaces.length,
    totalBenchmarks: ROLE_BENCHMARKS.length,
    totalModules: MODULE_CATALOG.length,
    totalJobs: JOB_CATALOG.length,
    benchmarks: ROLE_BENCHMARKS.map((b) => ({
      role: b.role,
      requiredSkillCount: b.requirements.length,
      skills: b.requirements.map((r) => `${r.skillName} (${r.requiredScore}%)`),
    })),
    workspaces,
  };
}
