/** Same tag shown on a profile, for example #STU20260005. */
export function studentTag(user: { id: number; date_joined?: string | null }) {
  const year = user.date_joined?.slice(0, 4) || new Date().getFullYear().toString()
  return `#STU${year}${String(user.id).padStart(4, '0')}`
}
