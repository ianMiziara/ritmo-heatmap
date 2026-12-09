import type {
  User,
  Exercise,
  WorkoutPlan,
  WorkoutLog,
  ProgressCheckin,
} from "./models";
export interface AuthRepository {
  session(): Promise<User | null>;
  login(email: string, password: string): Promise<User>;
  logout(): Promise<void>;
}
export interface UserRepository {
  list(): Promise<User[]>;
  save(user: User): Promise<void>;
}
export interface WorkoutRepository {
  list(studentId?: string): Promise<WorkoutPlan[]>;
  save(plan: WorkoutPlan): Promise<void>;
}
export interface ExerciseRepository {
  list(): Promise<Exercise[]>;
  save(exercise: Exercise): Promise<void>;
}
export interface LogRepository {
  list(studentId?: string): Promise<WorkoutLog[]>;
  save(log: WorkoutLog): Promise<void>;
}
export interface PhotoRepository {
  upload(file: File): Promise<string>;
  resolve(url: string): Promise<string>;
  remove(url: string): Promise<void>;
}
export interface CheckinRepository {
  list(studentId?: string): Promise<ProgressCheckin[]>;
  save(checkin: ProgressCheckin): Promise<void>;
}
