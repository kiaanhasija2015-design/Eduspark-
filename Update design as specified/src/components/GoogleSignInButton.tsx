import { useEffect, useRef, useState } from 'react'

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string
            callback: (response: { credential: string }) => void
            auto_select?: boolean
          }) => void
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: 'standard' | 'icon'
              theme?: 'outline' | 'filled_blue' | 'filled_black'
              size?: 'large' | 'medium' | 'small'
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
              width?: number
            },
          ) => void
        }
      }
    }
  }
}

const GSI_SCRIPT = 'https://accounts.google.com/gsi/client'

function loadGsi(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve())
      return
    }
    const script = document.createElement('script')
    script.src = GSI_SCRIPT
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load Google Sign-In.'))
    document.head.appendChild(script)
  })
}

interface Props {
  clientId: string
  disabled?: boolean
  onCredential: (idToken: string) => void
  onError?: (message: string) => void
}

export default function GoogleSignInButton({ clientId, disabled, onCredential, onError }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!clientId || disabled) return
    let cancelled = false

    loadGsi()
      .then(() => {
        if (cancelled || !hostRef.current || !window.google?.accounts?.id) return

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response.credential) onCredential(response.credential)
            else onError?.('Google did not return a sign-in token.')
          },
        })

        hostRef.current.innerHTML = ''
        window.google.accounts.id.renderButton(hostRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          width: Math.min(400, hostRef.current.offsetWidth || 320),
        })
        setReady(true)
      })
      .catch(() => onError?.('Google Sign-In could not be loaded. Check your connection.'))

    return () => {
      cancelled = true
    }
  }, [clientId, disabled, onCredential, onError])

  if (!clientId) return null

  return (
    <div className="google-signin-wrap" aria-busy={!ready && !disabled}>
      <div ref={hostRef} className="google-signin-host" />
    </div>
  )
}