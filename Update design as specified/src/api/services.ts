/**
 * Service methods connecting to Django endpoints with comprehensive models.
 */

import { api } from './client'

export interface ClassLevel {
  id: number
  number: number
  name: string
  emoji: string
  color: string
  bg_color: string
}

export interface Board {
  id: number
  name: string
  full_name: string
  description: string
  emoji: string
  color: string
  gradient: string
  student_count: string
}

export interface Subject {
  id: number
  name: string
  subject_type: string
  icon: string
  color: string
  gradient: string
  description: string
  total_chapters: number
  progress_percentage?: number
  is_marked_done?: boolean
  marked_at?: string | null
  chapters_completed?: number
  subsections?: {
    id: number
    name: string
    icon: string
    description: string
  }[]
}

export interface UserSubjectProgress {
  id: number
  subject_id: number
  subject_name: string
  progress_percentage: number
  is_marked_done: boolean
  marked_at: string | null
  last_updated: string
  chapters_completed?: number
}

export interface Chapter {
  id: number
  title: string
  description: string
  chapter_number: number
  difficulty: 'easy' | 'medium' | 'hard'
  estimated_time_minutes: number
  subsection?: number
  subsection_name?: string | null
}

export interface ContentBlock {
  id: number
  content_type: 'explanation' | 'diagram' | 'definition' | 'formula' | 'example' | 'summary' | 'key_point'
  title: string
  body: string
  image_url?: string
  order: number
}

export interface Resource {
  id: number
  resource_type: 'pdf' | 'animation' | 'worksheet' | 'website' | 'book' | 'video'
  title: string
  description: string
  url: string
  icon: string
}

export interface Question {
  id: number
  question_type: 'mcq' | 'fill_blank' | 'assertion_reason' | 'hots' | 'numerical'
  difficulty: string
  text: string
  options: string[]
  correct_answer?: string
  explanation?: string
  xp_reward: number
}

export type ChallengeDifficulty = 'easy' | 'medium' | 'hard'

export interface DailyChallenge {
  id: number
  date: string
  title: string
  description: string
  xp_bonus: number
  time_limit_seconds: number
  questions: Question[]
  question_count: number
  subject?: string
  difficulty?: ChallengeDifficulty
}

export interface DailyChallengeCompleteResult {
  already_completed: boolean
  correct?: number
  total?: number
  xp_earned?: number
  xp_from_questions?: number
  xp_bonus?: number
  message?: string
  stats?: {
    xp_points: number
    daily_streak: number
    longest_streak: number
    coins: number
    total_questions_solved?: number
  }
}

export interface SavedNote {
  id: number
  title: string
  content: string
  chapter?: number
  is_ai_generated: boolean
  updated_at: string
}

export interface ExamAttemptSummary {
  id: number
  mock_test: number
  mock_test_title: string
  total_questions: number
  correct_answers: number
  wrong_answers: number
  skipped_answers: number
  marks_obtained: number
  score_percentage: number
  is_passed: boolean
  time_taken_seconds: number
  completed_at: string | null
}

export interface ExamPerformanceSummary {
  total_attempts: number
  passed_count: number
  pass_rate: number
  average_percentage: number
  highest_percentage: number
  highest_test_title: string
  attempts_this_week: number
  recent_attempts: ExamAttemptSummary[]
}

export interface MockTest {
  id: number
  title: string
  description: string
  class_level_name: string
  board_name: string
  subject?: number
  subject_name?: string
  duration_minutes: number
  total_marks: number
  passing_marks: number
  question_count: number
  instructions: string
  questions?: Question[]
}

export interface ExamSetupSubject {
  id: number
  name: string
  subject_type: string
  sample_paper_count: number
  official_sample_count: number
  pyq_count: number
  question_bank_count: number
  can_generate: boolean
  latest_paper_year: number | null
}

export interface ExamSetup {
  class_level: number
  class_name: string
  board_name: string
  stream: string
  subjects: ExamSetupSubject[]
}

export interface SamplePaper {
  id: number
  title: string
  class_level_name: string
  board_name: string
  subject_name: string
  year: number
  paper_type: 'sample' | 'pyq' | 'solution'
  pdf_url: string
  solution_url?: string
  file_size: string
  description: string
}

export interface MyCurriculum {
  class_level: ClassLevel
  board: Board
  stream: string
  subjects: Subject[]
}

export const curriculumService = {
  getMyCurriculum: () => api.get<MyCurriculum>('/curriculum/me/'),
  getClasses: () => api.get<ClassLevel[]>('/curriculum/classes/'),
  getBoardsForClass: (classId: number) =>
    api.get<{ class: ClassLevel; boards: Board[] }>(`/curriculum/classes/${classId}/boards/`),
  getSubjectsForBoard: (boardId: number, classId: number, stream?: string) => {
    const streamQ = stream ? `&stream=${encodeURIComponent(stream)}` : ''
    return api.get<{ class_name: string; board_name: string; subjects: Subject[] }>(
      `/curriculum/boards/${boardId}/subjects/?class_level=${classId}${streamQ}`,
    )
  },
  getChaptersForSubject: (subjectId: number) =>
    api.get<Chapter[]>(`/curriculum/subjects/${subjectId}/chapters/`),
  getChapterDetail: (chapterId: number) =>
    api.get<Chapter>(`/curriculum/chapters/${chapterId}/`),
  /** DB-free: subjects from catalog, no DB */
  getLiveSubjects: (classNum: number, board: string, stream?: string) => {
    const qs = new URLSearchParams({ class_num: String(classNum), board, ...(stream ? { stream } : {}) })
    return api.get<{ class_num: number; board: string; stream: string; subjects: Subject[] }>(
      `/curriculum/live/subjects/?${qs}`,
    )
  },
  /** DB-free: chapter titles from Ollama, no DB */
  getLiveChapters: (classNum: number, board: string, subject: string, stream?: string) => {
    const qs = new URLSearchParams({ class_num: String(classNum), board, subject, ...(stream ? { stream } : {}) })
    return api.get<Chapter[]>(`/curriculum/live/chapters/?${qs}`)
  },
}

export const contentService = {
  getChapterInfo: (chapterId: number) =>
    api.get<ContentBlock[]>(`/content/chapters/${chapterId}/info/`),
  getChapterResources: (chapterId: number) =>
    api.get<Resource[]>(`/content/chapters/${chapterId}/resources/`),
  /** DB-free: chapter info blocks from Ollama, no DB */
  getLiveChapterInfo: (classNum: number, board: string, subject: string, chapter: string, chapterNum?: number) => {
    const qs = new URLSearchParams({ class_num: String(classNum), board, subject, chapter, ...(chapterNum != null ? { chapter_num: String(chapterNum) } : {}) })
    return api.get<ContentBlock[]>(`/content/live/info/?${qs}`)
  },
  /** DB-free: chapter questions from Ollama, no DB */
  getLiveChapterQuestions: (classNum: number, board: string, subject: string, chapter: string, questionType?: string, num?: number) => {
    const qs = new URLSearchParams({ class_num: String(classNum), board, subject, chapter, ...(questionType ? { question_type: questionType } : {}), ...(num ? { num: String(num) } : {}) })
    return api.get<Question[]>(`/content/live/questions/?${qs}`)
  },
  getSavedNotes: () => api.get<SavedNote[]>('/content/notes/saved/'),
  saveNote: (data: { title: string; content: string; chapter_id?: number }) =>
    api.post<SavedNote>('/content/notes/save/', data),
  deleteNote: (id: number) => api.delete<{ message: string }>(`/content/notes/${id}/`),
  updateChapterProgress: (data: {
    chapter_id: number
    progress_percentage?: number
    time_spent_minutes?: number
  }) => api.post<UserProgress>('/content/progress/update/', data),
  getSubjectProgressList: () => api.get<UserSubjectProgress[]>('/content/subjects/progress/'),
  setSubjectMarkedDone: (subjectId: number, isMarkedDone: boolean) =>
    api.post<UserSubjectProgress & { chapters_completed?: number }>(
      `/content/subjects/${subjectId}/progress/`,
      { is_marked_done: isMarkedDone },
    ),
  getSubjectChapterSectionsProgress: (subjectId: number) =>
    api.get<SubjectChapterSectionsProgress>(`/content/subjects/${subjectId}/chapters/sections/`),
  setChapterSectionDone: (
    chapterId: number,
    section: ChapterSectionKey,
    isMarkedDone: boolean,
  ) =>
    api.post<ChapterSectionMarkResponse>(`/content/chapters/${chapterId}/sections/progress/`, {
      section,
      is_marked_done: isMarkedDone,
    }),
}

export type ChapterSectionKey = 'information' | 'sources' | 'questionnaire' | 'important'

export interface SubjectChapterSectionsProgress {
  subject_id: number
  chapters: {
    chapter_id: number
    sections: Partial<Record<ChapterSectionKey, boolean>>
    tabs_done: number
    chapter_complete: boolean
  }[]
}

export interface ChapterSectionMarkResponse {
  section: {
    section: ChapterSectionKey
    is_marked_done: boolean
    chapter: number
  }
  chapter_progress_percentage: number
  chapter_completed: boolean
}

export interface UserProgress {
  id: number
  chapter: number
  chapter_title: string
  subject_name: string
  is_completed: boolean
  progress_percentage: number
  time_spent_minutes: number
  last_accessed: string
  completed_at: string | null
}

export const quizService = {
  getDailyChallenge: () => api.get<DailyChallenge>('/quiz/daily-challenge/'),
  generateDailyChallenge: (data: {
    subject: string
    difficulty: ChallengeDifficulty
    use_ai?: boolean
  }) => api.post<DailyChallenge>('/quiz/daily-challenge/generate/', data),
  completeDailyChallenge: (data: {
    answers: { question_id: number; user_answer: string }[]
    time_taken_seconds?: number
  }) => api.post<DailyChallengeCompleteResult>('/quiz/daily-challenge/complete/', data),
  getImportantQuestions: (chapterId: number) =>
    api.get<Question[]>(`/quiz/important-questions/?chapter_id=${chapterId}`),
  getQuestions: (params: { subject_id?: number; chapter_id?: number; type?: string; difficulty?: string }) => {
    const qs = new URLSearchParams(params as any).toString()
    return api.get<Question[]>(`/quiz/questions/?${qs}`)
  },
  generateAIQuiz: (data: {
    grade: number
    board: string
    topic: string
    subject?: string
    chapter_id?: number
    force_ai?: boolean
    question_type?: string
    num_questions?: number
  }) => api.post<Question[]>('/quiz/generate/', data),
  submitAttempt: (data: { title: string; quiz_type: string; answers: { question_id: number; user_answer: string; time_taken_seconds?: number }[] }) =>
    api.post<any>('/quiz/attempt/', data),
}

export const examService = {
  getSetup: (params: { class_level: number; board: string; stream?: string }) => {
    const qs = new URLSearchParams()
    qs.set('class_level', String(params.class_level))
    qs.set('board', params.board)
    if (params.stream) qs.set('stream', params.stream)
    return api.get<ExamSetup>(`/exams/setup/?${qs.toString()}`)
  },
  generateMockTest: (subjectId: number) =>
    api.post<{ mock_test: MockTest; sample_papers: SamplePaper[] }>('/exams/mock-tests/generate/', {
      subject_id: subjectId,
    }),
  getMockTests: (params?: { class_level?: number; board?: number; subject?: number }) => {
    const qs = params ? new URLSearchParams(params as any).toString() : ''
    return api.get<MockTest[]>(`/exams/mock-tests/?${qs}`)
  },
  getMockTestDetail: (testId: number) => api.get<MockTest>(`/exams/mock-tests/${testId}/`),
  submitMockAttempt: (
    testId: number,
    answers: Record<string, string>,
    timeTakenSeconds: number
  ) =>
    api.post<{
      attempt: ExamAttemptSummary
      evaluations: {
        question_id: number
        question_text?: string
        user_answer: string
        correct_answer?: string
        is_correct: boolean
      }[]
      passing_marks: number
      total_marks: number
    }>(`/exams/mock-tests/${testId}/attempt/`, { answers, time_taken_seconds: timeTakenSeconds }),
  getPerformance: () => api.get<ExamPerformanceSummary>('/exams/performance/'),
  getSamplePapers: (params?: { class_level?: number; board?: number; subject?: number; year?: number }) => {
    const qs = params ? new URLSearchParams(params as any).toString() : ''
    return api.get<SamplePaper[]>(`/exams/sample-papers/?${qs}`)
  },
}

export interface AuthUser {
  id: number
  email: string
  full_name: string
  role: string
  avatar_url: string
  date_joined: string
}

export interface AuthProfile {
  id: number
  bio: string
  class_number: number | null
  class_roman: string
  class_name: string | null
  board_code: string
  board_name: string | null
  stream: string
  favourite_subject: string
  study_subjects: string[]
  study_goal: string
  xp_points: number
  coins: number
  level: number
  daily_streak: number
  longest_streak: number
  total_study_time_minutes: number
  total_questions_solved: number
  total_chapters_completed: number
  daily_xp_goal?: number
}

export interface DashboardPerformancePoint {
  label: string
  date: string
  xp: number
}

export interface DashboardPayload {
  user: { full_name: string; first_name: string }
  profile: { class_label: string; board_label: string }
  stats: {
    xp_points: number
    coins: number
    daily_streak: number
    longest_streak?: number
    total_study_time_minutes: number
    total_questions_solved?: number
    total_chapters_completed?: number
  }
  daily_goal: {
    goal_xp: number
    earned_xp: number
    progress_percent: number
    remaining_xp: number
  }
  performance: {
    week: DashboardPerformancePoint[]
    month: DashboardPerformancePoint[]
  }
  continue_learning: {
    subject_name: string
    chapter_title: string
    progress_percentage: number
    chapter_id: number | null
  }[]
  leaderboard: {
    rank: number
    user_id: number
    full_name: string
    xp_points: number
    is_current_user: boolean
  }[]
  achievements: { icon: string; title: string; color: string }[]
  upcoming_tests: {
    id: number
    subject: string
    title: string
    type: string
    duration_minutes: number
  }[]
  daily_challenge: {
    title: string
    description: string
    xp_bonus: number
    time_limit_seconds: number
    question_count: number
  } | null
}

export interface AuthSession {
  user: AuthUser
  profile: AuthProfile | null
  tokens?: { access: string; expires_at: string }
  expires_at?: string
  message?: string
}

export interface SignupPayload {
  full_name: string
  email: string
  password: string
  password_confirm: string
  bio: string
  class_roman: string
  board_code: string
  stream?: string
  study_subjects: string[]
  study_goal: string
  email_verification_token: string
}

export interface SignupOtpVerifyResult {
  email_verification_token: string
  expires_in_minutes: number
  message: string
}

export interface GoogleAuthConfig {
  enabled: boolean
  client_id: string
}

export interface ChatSessionSummary {
  id: number
  title: string
  subject_context: string
  is_pinned: boolean
  created_at: string
  updated_at: string
  last_message: string | null
  message_count: number
}

export interface ChatMessageRecord {
  id: number
  role: 'user' | 'ai'
  content: string
  timestamp: string
}

export interface ChatSessionDetail extends ChatSessionSummary {
  messages: ChatMessageRecord[]
}

export interface SendChatResult {
  session_id: number
  title: string
  user_message: ChatMessageRecord
  ai_response: ChatMessageRecord
}

export const aiTutorService = {
  listSessions: () => api.get<ChatSessionSummary[]>('/ai/sessions/'),
  getSession: (sessionId: number) => api.get<ChatSessionDetail>(`/ai/sessions/${sessionId}/`),
  sendMessage: (message: string, sessionId?: number | null) =>
    api.post<SendChatResult>(
      '/ai/chat/',
      sessionId ? { message, session_id: sessionId } : { message },
    ),
}

export interface LeaderboardEntry {
  rank: number
  user_id: number
  full_name: string
  avatar_url?: string
  xp_points: number
  coins: number
  daily_streak: number
  level: number
  class_name?: string | null
  is_current_user?: boolean
}

export const rewardsService = {
  getDashboard: () => api.get<DashboardPayload>('/rewards/dashboard/'),
  getLeaderboard: (sort?: 'xp' | 'coins' | 'streak', limit = 5) => {
    const params = new URLSearchParams()
    if (sort) params.set('sort', sort)
    params.set('limit', String(limit))
    return api.get<LeaderboardEntry[]>(`/rewards/leaderboard/?${params.toString()}`)
  },
}

export interface FriendCard {
  id: number
  full_name: string
  tag: string
  class_label: string
  board_label: string
  level: number
  xp_points: number
  daily_streak: number
  is_friend: boolean
  is_self: boolean
}

export interface FriendProfile extends FriendCard {
  bio: string
  stream: string
  favourite_subject: string
  study_subjects: string[]
  study_goal: string
  longest_streak: number
  total_study_time_minutes: number
  total_questions_solved: number
  total_chapters_completed: number
  rank: number | null
}

export interface FriendsList {
  my_tag: string
  friends: FriendCard[]
}

export const friendsService = {
  list: () => api.get<FriendsList>('/auth/friends/'),
  search: (tag: string) =>
    api.get<{ result: FriendCard }>(`/auth/friends/search/?tag=${encodeURIComponent(tag)}`),
  add: (tag: string) =>
    api.post<{ created: boolean; message: string; friend: FriendCard }>('/auth/friends/', { tag }),
  profile: (userId: number) => api.get<FriendProfile>(`/auth/friends/${userId}/`),
  remove: (userId: number) => api.delete<{ message: string }>(`/auth/friends/${userId}/`),
}

export const authService = {
  session: () => api.get<AuthSession>('/auth/session/'),
  signup: (data: SignupPayload) => api.post<AuthSession>('/auth/register/', data),
  signupSendOtp: (email: string) =>
    api.post<{ message: string }>('/auth/signup/send-otp/', { email }),
  signupVerifyOtp: (email: string, otp: string) =>
    api.post<SignupOtpVerifyResult>('/auth/signup/verify-otp/', { email, otp }),
  signin: (data: { email: string; password: string }) => api.post<AuthSession>('/auth/login/', data),
  googleConfig: () => api.get<GoogleAuthConfig>('/auth/google/config/'),
  googleSignIn: (token: string) => api.post<AuthSession>('/auth/login/google/', { token }),
  logout: () => api.post<{ message: string }>('/auth/logout/'),
}
