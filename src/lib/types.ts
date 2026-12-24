export type SkillLevel = "Beginner" | "Intermediate" | "Advanced" | "Expert";

export interface UserSkill {
  id: string;
  name: string;
  category: "Frontend" | "Backend" | "Data & AI" | "Cloud & DevOps" | "Core CS";
  level: SkillLevel;
  score: number; // 0 - 100
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  location: string;
  currentRole: string;
  targetRole: string;
  yearsExperience: number;
  bio: string;
  skills: UserSkill[];
  updatedAt: string;
}

export interface SkillGapItem {
  skillName: string;
  category: UserSkill["category"];
  currentScore: number;
  requiredScore: number;
  gap: number;
  priority: "Critical" | "High" | "Moderate" | "Met";
  status: "Missing" | "Needs Improvement" | "Proficient";
}

export interface SkillGapReport {
  targetRole: string;
  overallReadiness: number;
  totalRequired: number;
  proficientCount: number;
  gapsCount: number;
  items: SkillGapItem[];
  generatedAt: string;
}

export interface LearningModule {
  id: string;
  title: string;
  skillTarget: string;
  provider: string;
  durationHours: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  phase: "Foundation" | "Core Mastery" | "Applied Project";
  description: string;
  completed: boolean;
}

export interface LearningPathwayData {
  targetRole: string;
  totalModules: number;
  completedModules: number;
  estimatedHoursRemaining: number;
  modules: LearningModule[];
}

export interface JobRecommendationItem {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: "Remote" | "Hybrid" | "On-site";
  salaryRange: string;
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
  postedAgo: string;
  summary: string;
  saved: boolean;
}

export interface JobRecommendationsData {
  targetRole: string;
  jobs: JobRecommendationItem[];
}
