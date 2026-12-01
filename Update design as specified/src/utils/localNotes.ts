import type { NoteSaveFormat } from './noteFiles'

export interface StoredStudyNote {
  id: number
  title: string
  content: string
  is_ai_generated: boolean
  updated_at: string
  format: NoteSaveFormat
  fileName: string
}

function storageKey(userId: number): string {
  return `eduspark.notes.${userId}`
}

export function loadLocalNotes(userId: number): StoredStudyNote[] {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as StoredStudyNote[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (note) =>
        note &&
        typeof note.id === 'number' &&
        typeof note.title === 'string' &&
        typeof note.content === 'string' &&
        (note.format === 'presentation' || note.format === 'excel' || note.format === 'word'),
    )
  } catch {
    return []
  }
}

export function saveLocalNotes(userId: number, notes: StoredStudyNote[]) {
  localStorage.setItem(storageKey(userId), JSON.stringify(notes))
}
