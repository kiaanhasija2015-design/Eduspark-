const SPECIAL = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/

export function passwordStrengthError(password: string): string | null {
  const missing: string[] = []
  if (password.length < 8) missing.push('at least 8 characters')
  if (!/[A-Z]/.test(password)) missing.push('one uppercase letter')
  if (!/[a-z]/.test(password)) missing.push('one lowercase letter')
  if (!/\d/.test(password)) missing.push('one number')
  if (!SPECIAL.test(password)) missing.push('one special character')
  if (!missing.length) return null
  if (missing.length === 1) return `Password must include ${missing[0]}.`
  return `Password must include ${missing.slice(0, -1).join(', ')}, and ${missing[missing.length - 1]}.`
}

export const PASSWORD_HINT =
  'At least 8 characters, with an uppercase letter, lowercase letter, number, and special character.'