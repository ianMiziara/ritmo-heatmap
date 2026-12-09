export type Role = "personal" | "aluno";
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
  weeklyGoal?: number;
  inactivityDays?: number;
}
export const muscleGroups = [
  "peito",
  "costas",
  "ombro",
  "bíceps",
  "tríceps",
  "quadríceps",
  "posterior",
  "glúteos",
  "panturrilha",
  "abdômen",
  "antebraço",
  "trapézio",
  "cardio",
] as const;
export type MuscleGroup = (typeof muscleGroups)[number];
export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  videoUrl?: string;
  notes?: string;
}
export interface PlannedExercise {
  id: string;
  exerciseId: string;
  sets: number;
  reps: string;
  restSeconds?: number;
  suggestedLoad?: number;
  notes?: string;
}
export interface WorkoutDay {
  id: string;
  label: string;
  muscleGroups: MuscleGroup[];
  exercises: PlannedExercise[];
  cardio?: { required: boolean; minutes?: number; notes?: string };
}
export interface WorkoutPlan {
  id: string;
  studentId: string;
  name: string;
  split: "AB" | "ABC" | "ABCD" | "ABCDE" | "custom";
  days: WorkoutDay[];
  active: boolean;
  createdAt: string;
}
export interface ExerciseLog {
  plannedExerciseId: string;
  skipped: boolean;
  sets?: { reps?: number; load?: number }[];
  note?: string;
}
export interface WorkoutLog {
  recordedAt?: string;
  id: string;
  studentId: string;
  planId: string;
  dayId: string;
  date: string;
  status: "concluido" | "parcial" | "nao_realizado";
  exerciseLogs: ExerciseLog[];
  cardioDone: boolean;
  cardioMinutes?: number;
  effort?: 1 | 2 | 3 | 4 | 5;
  studentNote?: string;
  trainerComment?: string;
}
export interface ProgressCheckin {
  id: string;
  studentId: string;
  month: string;
  weight?: number;
  measures?: Record<string, number>;
  photos: { front?: string; side?: string; back?: string };
  note?: string;
}
export interface Database {
  users: User[];
  exercises: Exercise[];
  plans: WorkoutPlan[];
  logs: WorkoutLog[];
  checkins: ProgressCheckin[];
}
