import type { DifficultyLevel, ProjectCategory } from '../projects/types';

/**
 * Tipe domain profil portofolio publik (`/u/:username`).
 * Selaras dengan `GET /api/v1/users/{login}/portfolio` dan `GET /api/v1/users/{login}/activity`.
 */

export interface VerifiedPullRequest {
  id: number;
  pr_number: number;
  title: string;
  project_slug: string;
  project_name: string;
  repo_full_name: string;
  category: ProjectCategory;
  difficulty: DifficultyLevel;
  merged_at: string;
  verified_by_login: string;
  verified_by_name: string;
  summary: string;
  github_pr_url: string;
}

export interface PortfolioBadge {
  id: string;
  label: string;
  description: string;
}

export interface MentorTestimonial {
  id: number;
  author_name: string;
  author_login: string;
  project_name: string;
  project_slug: string;
  is_recommendation: boolean;
  body: string;
  created_at: string;
}

export interface PublicPortfolio {
  login: string;
  name: string;
  initials: string;
  avatar_color: string;
  headline: string;
  affiliation: string;
  areas: ProjectCategory[];
  level: DifficultyLevel;
  github_url: string;
  cv_url?: string;
  joined_label: string;
  /** Aktivitas 12 minggu terakhir (nilai 0..3 per hari) untuk heatmap kontribusi. */
  activity_weeks: number[][];
  badges: PortfolioBadge[];
  verified_prs: VerifiedPullRequest[];
  testimonials: MentorTestimonial[];
}
