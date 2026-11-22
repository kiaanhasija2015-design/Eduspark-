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
  subsections?: {
    id: number
    name: string
    icon: string
    description: string
  }[]
}

export interface Chapter {
  id: number
  title: string
  description: string
  chapter_number: number
  difficulty: 'easy' | 'medium' | 'hard'
  estimated_time_minutes: number
  subsection?: number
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

export interface DailyChallenge {
  id: number
  date: string
  title: string
  description: string
  xp_bonus: number
  time_limit_seconds: number
  questions: Question[]
  question_count: number
}

export interface SavedNote {
  id: number
  title: string
  content: string
  chapter?: number
  is_ai_generated: boolean
  updated_at: string
}

export interface MockTest {
  id: number
  title: string
  description: string
  class_level_name: string
  board_name: string
  subject_name?: string
  duration_minutes: number
  total_marks: number
  passing_marks: number
  question_count: number
  instructions: string
  questions?: Question[]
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

export const curriculumService = {
  getClasses: () => api.get<ClassLevel[]>('/curriculum/classes/'),
  getBoardsForClass: (classId: number) =>
    api.get<{ class: ClassLevel; boards: Board[] }>(`/curriculum/classes/${classId}/boards/`),
  getSubjectsForBoard: (boardId: number, classId: number) =>
    api.get<{ class_name: string; board_name: string; subjects: Subject[] }>(
      `/curriculum/boards/${boardId}/subjects/?class_level=${classId}`
    ),
  getChaptersForSubject: (subjectId: number) =>
    api.get<Chapter[]>(`/curriculum/subjects/${subjectId}/chapters/`),
  getChapterDetail: (chapterId: number) =>
    api.get<Chapter>(`/curriculum/chapters/${chapterId}/`),
}

export const contentService = {
  getChapterInfo: (chapterId: number) =>
    api.get<ContentBlock[]>(`/content/chapters/${chapterId}/info/`),
  getChapterResources: (chapterId: number) =>
    api.get<Resource[]>(`/content/chapters/${chapterId}/resources/`),
  getSavedNotes: () => api.get<SavedNote[]>('/content/notes/saved/'),
  saveNote: (data: { title: string; content: string; chapter_id?: number }) =>
    api.post<SavedNote>('/content/notes/save/', data),
  deleteNote: (id: number) => api.delete<{ message: string }>(`/content/notes/${id}/`),
}

export const quizService = {
  getDailyChallenge: () => api.get<DailyChallenge>('/quiz/daily-challenge/'),
  getQuestions: (params: { subject_id?: number; chapter_id?: number; type?: string; difficulty?: string }) => {
    const qs = new URLSearchParams(params as any).toString()
    return api.get<Question[]>(`/quiz/questions/?${qs}`)
  },
  generateAIQuiz: (data: { grade: number; board: string; topic: string; question_type?: string; num_questions?: number }) =>
    api.post<Question[]>('/quiz/generate/', data),
  submitAttempt: (data: { title: string; quiz_type: string; answers: { question_id: number; user_answer: string; time_taken_seconds?: number }[] }) =>
    api.post<any>('/quiz/attempt/', data),
}

export const examService = {
  getMockTests: (params?: { class_level?: number; board?: number; subject?: number }) => {
    const qs = params ? new URLSearchParams(params as any).toString() : ''
    return api.get<MockTest[]>(`/exams/mock-tests/?${qs}`)
  },
  getMockTestDetail: (testId: number) => api.get<MockTest>(`/exams/mock-tests/${testId}/`),
  submitMockAttempt: (testId: number, answers: Record<string, string>, timeTakenSeconds: number) =>
    api.post<any>(`/exams/mock-tests/${testId}/attempt/`, { answers, time_taken_seconds: timeTakenSeconds }),
  getPerformance: () => api.get<any>('/exams/performance/'),
  getSamplePapers: (params?: { class_level?: number; board?: number; subject?: number; year?: number }) => {
    const qs = params ? new URLSearchParams(params as any).toString() : ''
    return api.get<SamplePaper[]>(`/exams/sample-papers/?${qs}`)
  },
}
