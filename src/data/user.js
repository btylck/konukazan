import { brandConfig } from "../config/brand";

export const defaultUser = {
  name: brandConfig.defaultStudentName,
  displayName: "",
  profileCompleted: false,
  firstName: brandConfig.defaultFirstName,
  lastName: brandConfig.defaultLastName,
  username: brandConfig.defaultUsername,
  userId: "",
  authProvider: "local",
  gender: "male",
  createdAt: "",
  role: "student",
  email: "",
  teacherVerification: {
    status: "none",
    schoolName: "",
    branch: "",
    documentType: "",
    documentNote: "",
    submittedAt: null,
  },
  grade: "8. sınıf",
  goal: "LGS'ye hazırlanmak",
  dailyGoal: 3,
  xp: 0,
  coins: 100,
  hearts: 5,
  maxHearts: 5,
  streak: 0,
  longestStreak: 0,
  lastActiveDate: "",
  activeDates: [],
  completedTopics: [],
  completedTasks: [],
  dailyCompleted: 0,
  completedDailyQuests: [],
  chestOpened: false,
  streakFreeze: 0,
  xpBoosts: 0,
  solvedQuestions: 0,
  totalTests: 0,
  solvedQuestionIds: [],
  correctAnswers: 0,
  topicMastery: {},
  reviewQueue: [],
  wrongs: [],
  notes: [],
  purchasedItems: ["night-theme"],
  ownedThemes: ["gece"],
  ownedAvatars: [],
  ownedFrames: [],
  profileFrame: "",
  selectedTheme: "gece",
  avatar: "D",
  avatarStyle: "default",
  profileImage: "",
  googleAvatarUrl: "",
  bio: "LGS için her gün kısa görevlerle ilerliyorum.",
  profileLink: `@${brandConfig.defaultUsername}`,
  lastResult: null,
  lastExamResult: null,
  weeklyExamAttempts: {},
  examResults: [],
  examStats: {
    bestScore: 0,
    lastScore: 0,
    averageScore: 0,
    bestRank: null,
    completedCount: 0,
  },
  mascotMessage: "Bugün bir mini görevle seriyi parlatabiliriz.",
  weeklyActivity: [0, 0, 0, 0, 0, 0, 0],
};

export function levelFromXp(xp) {
  const thresholds = [0, 100, 250, 500, 850, 1250, 1700, 2200, 2800, 3500, 4300, 5200, 6200, 7400];
  let level = 1;
  for (let index = 0; index < thresholds.length; index += 1) {
    if (xp >= thresholds[index]) level = index + 1;
  }
  const current = thresholds[level - 1] || 0;
  const next = thresholds[level] || current + 1200;
  return { level, current, next };
}
