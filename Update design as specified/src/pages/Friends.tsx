import { useEffect, useState, type FormEvent } from 'react'
import type { Page } from '../App'
import {
  friendsService,
  type AuthUser,
  type FriendCard,
  type FriendProfile,
} from '../api/services'
import { studentTag } from '../utils/studentTag'

interface Props {
  navigate: (p: Page) => void
  user: AuthUser
}

const TAG_READY = /^#?\s*STU\d{8,}\s*$/i

function initialOf(name: string) {
  return name.trim().charAt(0).toUpperCase() || '?'
}

function dayLabel(count: number) {
  return `${count} day${count === 1 ? '' : 's'}`
}

function formatStudyTime(minutes: number) {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return remainder > 0 ? `${hours}h ${remainder}m` : `${hours}h`
}

export default function Friends({ user }: Props) {
  const [friends, setFriends] = useState<FriendCard[]>([])
  const [myTag, setMyTag] = useState(() => studentTag(user))
  const [loadingList, setLoadingList] = useState(true)
  const [listError, setListError] = useState('')

  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [result, setResult] = useState<FriendCard | null>(null)
  const [adding, setAdding] = useState(false)
  const [addNote, setAddNote] = useState('')

  const [profile, setProfile] = useState<FriendProfile | null>(null)
  const [profileError, setProfileError] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [removingId, setRemovingId] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)

  const loadFriends = () => {
    setLoadingList(true)
    friendsService
      .list()
      .then((data) => {
        setFriends(data.friends)
        if (data.my_tag) setMyTag(data.my_tag)
        setListError('')
      })
      .catch((error: Error) => {
        setListError(error.message || 'Could not load your friends.')
      })
      .finally(() => setLoadingList(false))
  }

  useEffect(() => {
    loadFriends()
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (!TAG_READY.test(trimmed)) return
    const handle = window.setTimeout(() => {
      void runSearch(trimmed)
    }, 350)
    return () => window.clearTimeout(handle)
    // runSearch is recreated each render; the query is the only trigger we want.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  useEffect(() => {
    if (!profile) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfile(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [profile])

  const runSearch = async (tag: string) => {
    setSearching(true)
    setSearchError('')
    setAddNote('')
    try {
      const data = await friendsService.search(tag)
      setResult(data.result)
    } catch (error) {
      setResult(null)
      setSearchError(error instanceof Error ? error.message : 'No student found with that tag.')
    } finally {
      setSearching(false)
    }
  }

  const onSearchSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) {
      setResult(null)
      setSearchError('Enter a student tag like #STU20260005.')
      return
    }
    void runSearch(trimmed)
  }

  const addFriend = async (tag: string) => {
    setAdding(true)
    setAddNote('')
    setSearchError('')
    try {
      const data = await friendsService.add(tag)
      setAddNote(data.message)
      setResult(data.friend)
      setFriends((current) => {
        if (current.some((friend) => friend.id === data.friend.id)) return current
        return [...current, data.friend].sort((a, b) => a.full_name.localeCompare(b.full_name))
      })
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : 'Could not add that student.')
    } finally {
      setAdding(false)
    }
  }

  const openProfile = async (friendId: number) => {
    setProfile(null)
    setProfileError('')
    setProfileLoading(true)
    try {
      const data = await friendsService.profile(friendId)
      setProfile(data)
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Could not open that profile.')
    } finally {
      setProfileLoading(false)
    }
  }

  const removeFriend = async (friendId: number) => {
    setRemovingId(friendId)
    try {
      await friendsService.remove(friendId)
      setFriends((current) => current.filter((friend) => friend.id !== friendId))
      setResult((current) => (current && current.id === friendId ? { ...current, is_friend: false } : current))
      if (profile?.id === friendId) setProfile(null)
    } catch (error) {
      setListError(error instanceof Error ? error.message : 'Could not remove that friend.')
    } finally {
      setRemovingId(null)
    }
  }

  const copyTag = async () => {
    try {
      await navigator.clipboard.writeText(myTag)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="page-shell friends-page" style={{ fontFamily: 'Poppins, sans-serif' }}>
      <header className="friends-heading">
        <div>
          <h1>Friends</h1>
          <p>Add classmates with their student tag. Each person has a unique tag like {myTag}.</p>
        </div>
        <div className="friends-my-tag">
          <span className="friends-my-tag__label">Your tag</span>
          <strong>{myTag}</strong>
          <button type="button" className="btn-secondary friends-copy" onClick={() => void copyTag()}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </header>

      <div className="friends-layout">
        <section className="section-card friends-panel" aria-labelledby="friends-list-title">
          <div className="friends-panel__head">
            <h2 id="friends-list-title">Your friends</h2>
            <span>{loadingList ? '…' : friends.length}</span>
          </div>

          {listError && <p className="friends-error">{listError}</p>}

          {loadingList && friends.length === 0 ? (
            <p className="friends-empty">Loading your friends…</p>
          ) : friends.length === 0 ? (
            <p className="friends-empty">
              No friends yet. Ask a classmate for their tag, type it on the right, and add them.
            </p>
          ) : (
            <ul className="friends-list">
              {friends.map((friend) => (
                <li key={friend.id}>
                  <article className={`friend-card${profile?.id === friend.id ? ' is-open' : ''}`}>
                    <div className="friend-card__avatar" aria-hidden="true">{initialOf(friend.full_name)}</div>
                    <div className="friend-card__body">
                      <h3>{friend.full_name}</h3>
                      <p className="friend-card__tag">{friend.tag}</p>
                      <p className="friend-card__meta">
                        {friend.class_label} · {friend.board_label}
                      </p>
                      <p className="friend-card__stats">
                        Level {friend.level} · {friend.xp_points.toLocaleString()} XP · {dayLabel(friend.daily_streak)} streak
                      </p>
                    </div>
                    <div className="friend-card__actions">
                      <button type="button" className="btn-primary friends-action" onClick={() => void openProfile(friend.id)}>
                        View profile
                      </button>
                      <button
                        type="button"
                        className="btn-secondary friends-action"
                        disabled={removingId === friend.id}
                        onClick={() => void removeFriend(friend.id)}
                      >
                        {removingId === friend.id ? 'Removing…' : 'Remove'}
                      </button>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="section-card friends-panel" aria-labelledby="friends-search-title">
          <div className="friends-panel__head">
            <h2 id="friends-search-title">Add by tag</h2>
          </div>
          <p className="friends-search-hint">
            Type their tag to see who it belongs to, then add them.
          </p>
          <form className="friends-search" onSubmit={onSearchSubmit}>
            <label className="sr-only" htmlFor="friend-tag">Student tag</label>
            <input
              id="friend-tag"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value.toUpperCase())
                setSearchError('')
              }}
              placeholder={myTag || 'Enter a student tag'}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn-primary friends-action" disabled={searching}>
              {searching ? 'Searching…' : 'Search'}
            </button>
          </form>

          {searchError && <p className="friends-error">{searchError}</p>}
          {addNote && <p className="friends-note">{addNote}</p>}

          {result && (
            <article className="friend-result">
              <div className="friend-card__avatar" aria-hidden="true">{initialOf(result.full_name)}</div>
              <div className="friend-card__body">
                <h3>{result.full_name}</h3>
                <p className="friend-card__tag">{result.tag}</p>
                <p className="friend-card__meta">
                  {result.class_label} · {result.board_label}
                </p>
                <p className="friend-card__stats">
                  Level {result.level} · {result.xp_points.toLocaleString()} XP · {dayLabel(result.daily_streak)} streak
                </p>
              </div>
              <div className="friend-card__actions">
                {result.is_self ? (
                  <span className="friends-pill">This is your tag</span>
                ) : result.is_friend ? (
                  <>
                    <span className="friends-pill">Already friends</span>
                    <button type="button" className="btn-secondary friends-action" onClick={() => void openProfile(result.id)}>
                      View profile
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn-primary friends-action"
                    disabled={adding}
                    onClick={() => void addFriend(result.tag)}
                  >
                    {adding ? 'Adding…' : 'Add friend'}
                  </button>
                )}
              </div>
            </article>
          )}
        </section>
      </div>

      {(profileLoading || profileError || profile) && (
        <div
          className="friend-profile-backdrop"
          role="presentation"
          onClick={() => {
            if (!profileLoading) {
              setProfile(null)
              setProfileError('')
            }
          }}
        >
          <div
            className="friend-profile"
            role="dialog"
            aria-modal="true"
            aria-labelledby="friend-profile-title"
            onClick={(event) => event.stopPropagation()}
          >
            {profileLoading && <p className="friends-empty">Opening profile…</p>}
            {profileError && (
              <div>
                <p className="friends-error">{profileError}</p>
                <button type="button" className="btn-secondary" onClick={() => setProfileError('')}>Close</button>
              </div>
            )}
            {profile && (
              <>
                <section className="profile-dashboard-hero friend-profile__hero">
                  <div className="profile-dashboard-hero__main">
                    <div className="profile-dashboard-avatar" aria-hidden="true">{initialOf(profile.full_name)}</div>
                    <div className="profile-dashboard-identity">
                      <h2 id="friend-profile-title">{profile.full_name}</h2>
                      <p>
                        {profile.class_label} · {profile.board_label} · Student ID: {profile.tag}
                      </p>
                      <div className="profile-dashboard-quickstats">
                        <QuickStat label="Level" value={String(profile.level)} />
                        <QuickStat label="XP" value={profile.xp_points.toLocaleString()} />
                        <QuickStat label="Streak" value={dayLabel(profile.daily_streak)} />
                        <QuickStat label="Rank" value={profile.rank ? `#${profile.rank}` : '—'} />
                      </div>
                    </div>
                  </div>
                  <div className="profile-dashboard-level">
                    <div className="profile-dashboard-level__label">Level {profile.level} → {profile.level + 1}</div>
                    <div className="profile-dashboard-level__track">
                      <div
                        className="profile-dashboard-level__fill"
                        style={{ width: `${Math.min(100, (profile.xp_points % 1000) / 10)}%` }}
                      />
                    </div>
                    <div className="profile-dashboard-level__hint">
                      {profile.xp_points % 1000} / 1000 XP to next level
                    </div>
                  </div>
                </section>

                <div className="friend-profile__grid">
                  <article className="section-card profile-dashboard-card">
                    <h3 className="profile-dashboard-card__title">About</h3>
                    <p className="friend-profile__bio">{profile.bio || 'No bio yet.'}</p>
                    <ul className="profile-stat-list">
                      <Stat label="Study goal" value={profile.study_goal || 'Not set'} />
                      <Stat label="Favourite subject" value={profile.favourite_subject || 'Not set'} />
                      <Stat label="Stream" value={profile.stream || 'Not set'} />
                      <Stat label="Longest streak" value={dayLabel(profile.longest_streak)} />
                    </ul>
                  </article>
                  <article className="section-card profile-dashboard-card">
                    <h3 className="profile-dashboard-card__title">Study</h3>
                    <ul className="profile-stat-list">
                      <Stat label="Questions solved" value={String(profile.total_questions_solved)} />
                      <Stat label="Chapters completed" value={String(profile.total_chapters_completed)} />
                      <Stat label="Study time" value={formatStudyTime(profile.total_study_time_minutes)} />
                    </ul>
                    {profile.study_subjects.length > 0 && (
                      <div className="friend-subjects">
                        {profile.study_subjects.map((subject) => (
                          <span key={subject}>{subject}</span>
                        ))}
                      </div>
                    )}
                  </article>
                </div>

                <div className="friend-profile__footer">
                  <button type="button" className="btn-secondary" onClick={() => setProfile(null)}>Close</button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={removingId === profile.id}
                    onClick={() => void removeFriend(profile.id)}
                  >
                    {removingId === profile.id ? 'Removing…' : 'Remove friend'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function QuickStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="profile-quick-stat">
      <div className="profile-quick-stat__value">{value}</div>
      <div className="profile-quick-stat__label">{label}</div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <li className="profile-stat-list__item">
      <span className="profile-stat-list__label">{label}</span>
      <span className="profile-stat-list__value">{value}</span>
    </li>
  )
}
