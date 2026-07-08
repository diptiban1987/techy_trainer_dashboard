export type Role = "SUPER_ADMIN" | "ADMIN" | "TRAINER";
export type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";
export type TimetableStatus = "PENDING" | "APPROVED" | "REJECTED" | "RETURNED";
export type LectureStatus = "COMPLETED" | "PARTIALLY_COMPLETED" | "CANCELLED" | "HOLIDAY" | "EXAM" | "SPORTS" | "MEETING" | "EMERGENCY" | "OTHER";
export type HolidayType = "NATIONAL" | "STATE" | "SCHOOL" | "SUNDAY" | "FESTIVAL" | "SUMMER_VACATION" | "WINTER_VACATION" | "EXAM" | "EMERGENCY" | "OTHER";
export type TopicStatus = "PENDING" | "COMPLETED" | "SKIPPED" | "CANCELLED" | "REVISION";

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface Course {
  id: string;
  name: string;
  code?: string;
  description?: string;
  isActive: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code?: string;
  courseId: string;
  isActive: boolean;
}

export interface Grade {
  id: string;
  name: string;
  level: number;
  isActive: boolean;
}

export interface Section {
  id: string;
  name: string;
  gradeId: string;
  academicYearId: string;
}

export interface Timetable {
  id: string;
  trainerProfileId: string;
  academicYearId: string;
  courseId: string;
  subjectId: string;
  gradeId: string;
  sectionId: string;
  day: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  remarks?: string;
  status: TimetableStatus;
  isLocked: boolean;
  adminRemarks?: string;
  course?: Course;
  subject?: Subject;
  grade?: Grade;
  section?: Section;
}

export interface Lecture {
  id: string;
  timetableId: string;
  trainerProfileId: string;
  sectionId: string;
  date: string;
  day: string;
  lectureNumber?: number;
  topicCovered?: string;
  teachingMethod?: string;
  homework?: string;
  remarks?: string;
  status: LectureStatus;
  cancellationReason?: string;
  timetable?: Timetable;
  section?: Section;
  topicProgress?: TopicProgress[];
}

export interface CurriculumEntry {
  id: string;
  academicYearId: string;
  courseId: string;
  gradeId: string;
  subjectId?: string;
  month: string;
  chapter?: string;
  topic: string;
  requiredPeriods: number;
  weightage?: string;
  difficulty?: string;
  keywords?: string;
  isActive: boolean;
  orderIndex: number;
}

export interface TopicProgress {
  id: string;
  curriculumEntryId: string;
  trainerProfileId: string;
  status: TopicStatus;
  completedAt?: string;
  lectureId?: string;
  remarks?: string;
  curriculumEntry?: CurriculumEntry;
}

export interface Holiday {
  id: string;
  academicYearId: string;
  name: string;
  date: string;
  type: HolidayType;
  isRecurring: boolean;
  description?: string;
}

export interface HolidayRequest {
  id: string;
  trainerProfileId: string;
  date: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminRemarks?: string;
}

export interface TrainerProfile {
  id: string;
  userId: string;
  employeeId: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  qualification: string;
  department: string;
  joiningDate: string;
  photoUrl?: string;
  address?: string;
  specialization?: string;
  bio?: string;
}

export interface User {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  trainerProfile?: TrainerProfile;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: "INFO" | "WARNING" | "SUCCESS" | "ERROR";
  link?: string;
  sentAt: string;
  readAt?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entity: string;
  entityId?: string;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string;
  createdAt: string;
}

export interface TrainerDashboard {
  todayClasses: Timetable[];
  completedToday: Lecture[];
  currentClass: Timetable | null;
  nextClass: Timetable | null;
  remainingClasses: Timetable[];
  missedClasses: Timetable[];
  freePeriods: number;
  upcomingHoliday: Holiday | null;
  pendingCurriculum: {
    total: number;
    completed: number;
    pending: number;
    percentage: number;
  };
  completionGraph: { date: string; count: number }[];
  recentActivity: Lecture[];
}

export interface AdminDashboard {
  totalTrainers: number;
  totalClasses: number;
  totalLectures: number;
  pendingCurriculum: { percentage: number };
  holidaySummary: { type: string; count: number }[];
  trainerPerformance: { trainer: string; lectures: number; completion: number }[];
  courseProgress: { course: string; completed: number; total: number }[];
  monthlyAnalytics: { month: string; lectures: number }[];
  recentActivities: AuditLog[];
}

export interface CurriculumProgress {
  total: number;
  completed: number;
  pending: number;
  skipped: number;
  cancelled: number;
  percentage: number;
  expectedCompletionDate?: string;
  isLate: boolean;
}
