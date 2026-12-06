import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase, supabaseConfigured } from './lib/supabase'
import './App.css'

type BookStatus = 'idea' | 'research' | 'ready' | 'drafting' | 'formatting' | 'published'
type Book = {
  id: string
  title: string
  status: BookStatus | string
  notes: string
  created_at: string
  updated_at: string
}
type ResearchRecord = {
  id: string
  book_id: string
  title: string
  source_name: string | null
  source_url: string | null
  finding: string
  researched_at: string
  archived_at: string | null
  evidence: Record<string, unknown>
}
type View = 'loading' | 'signed-out' | 'owner' | 'denied' | 'unavailable' | 'reset'

const bookStatuses: { value: BookStatus; label: string }[] = [
  { value: 'idea', label: 'Idea' },
  { value: 'research', label: 'Research' },
  { value: 'ready', label: 'Ready to create' },
  { value: 'drafting', label: 'Drafting' },
  { value: 'formatting', label: 'Formatting' },
  { value: 'published', label: 'Published' },
]

function App() {
  const [view, setView] = useState<View>(supabaseConfigured ? 'loading' : 'unavailable')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [books, setBooks] = useState<Book[]>([])
  const [booksLoading, setBooksLoading] = useState(false)
  const [bookError, setBookError] = useState('')
  const [search, setSearch] = useState('')
  const [showNewBook, setShowNewBook] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newNotes, setNewNotes] = useState('')
  const [newStatus, setNewStatus] = useState<BookStatus>('idea')
  const [researchBookId, setResearchBookId] = useState<string | null>(null)
  const [researchRecords, setResearchRecords] = useState<ResearchRecord[]>([])
  const [researchLoading, setResearchLoading] = useState(false)
  const [researchError, setResearchError] = useState('')
  const [researchTitle, setResearchTitle] = useState('')
  const [researchSource, setResearchSource] = useState('')
  const [researchUrl, setResearchUrl] = useState('')
  const [researchFinding, setResearchFinding] = useState('')
  const [showArchivedResearch, setShowArchivedResearch] = useState(false)
  const [researchKind, setResearchKind] = useState<'source_note' | 'keyword_observation'>('source_note')
  const [keywordValue, setKeywordValue] = useState('')
  const [keywordPosition, setKeywordPosition] = useState('')
  const ownerIdRef = useRef<string | null>(null)
  const bookLoadIdRef = useRef(0)
  const researchLoadIdRef = useRef(0)
  const researchBookIdRef = useRef<string | null>(null)
  const authRunRef = useRef(0)

  const loadBooks = async (ownerId = ownerIdRef.current) => {
    if (!supabase || !ownerId) return
    const requestId = ++bookLoadIdRef.current
    setBooksLoading(true)
    setBookError('')
    const { data, error } = await supabase
      .from('books')
      .select('id,title,status,notes,created_at,updated_at')
      .eq('owner_id', ownerId)
      .is('archived_at', null)
      .order('updated_at', { ascending: false })
    if (requestId !== bookLoadIdRef.current || ownerIdRef.current !== ownerId) return
    if (error) {
      setBookError('Your book list could not load. Please try again.')
    } else {
      setBooks((data ?? []) as Book[])
    }
    setBooksLoading(false)
  }

  useEffect(() => {
    const client = supabase
    if (!client) return

    let alive = true
    const clearOwnerData = () => {
      ownerIdRef.current = null
      bookLoadIdRef.current += 1
      setBooks([])
      setResearchRecords([])
      setResearchBookId(null)
      researchBookIdRef.current = null
      researchLoadIdRef.current += 1
      setBooksLoading(false)
      setResearchLoading(false)
      setResearchError('')
    }
    const verifyOwner = async (run: number) => {
      const { data: { session } } = await client.auth.getSession()
      if (!alive || authRunRef.current !== run) return
      if (!session) {
        clearOwnerData()
        setView('signed-out')
        return
      }
      const { data, error } = await client.rpc('is_studio_owner')
      const { data: { session: currentSession } } = await client.auth.getSession()
      if (!alive || authRunRef.current !== run || currentSession?.user.id !== session.user.id) return
      if (error) {
        clearOwnerData()
        setMessage('Could not verify the owner account. Please try again later.')
        setView('denied')
      } else if (data === true) {
        ownerIdRef.current = session.user.id
        setView('owner')
        void loadBooks(session.user.id)
      } else {
        clearOwnerData()
        await client.auth.signOut()
        if (!alive || authRunRef.current !== run) return
        setView('denied')
      }
    }

    void verifyOwner(++authRunRef.current)
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        authRunRef.current += 1
        clearOwnerData()
        setView('reset')
        return
      }
      if (event === 'SIGNED_OUT') {
        authRunRef.current += 1
        clearOwnerData()
        setView('signed-out')
        return
      }
      if (session?.user.id !== ownerIdRef.current) clearOwnerData()
      window.setTimeout(() => void verifyOwner(++authRunRef.current), 0)
    })
    return () => {
      alive = false
      authRunRef.current += 1
      bookLoadIdRef.current += 1
      researchLoadIdRef.current += 1
      subscription.unsubscribe()
    }
  }, [])

  const filteredBooks = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return books
    return books.filter((book) => `${book.title} ${book.status} ${book.notes}`.toLowerCase().includes(term))
  }, [books, search])

  const counts = useMemo(() => ({
    total: books.length,
    researching: books.filter((book) => book.status === 'research').length,
    inProduction: books.filter((book) => ['ready', 'drafting', 'formatting'].includes(book.status)).length,
    published: books.filter((book) => book.status === 'published').length,
  }), [books])

  const keywordComparisons = useMemo(() => {
    if (researchKind !== 'keyword_observation') return []
    const groups = new Map<string, ResearchRecord[]>()
    for (const record of researchRecords) {
      const key = record.title.trim().toLowerCase()
      groups.set(key, [...(groups.get(key) ?? []), record])
    }
    return [...groups.values()].map((observations) => {
      const ordered = [...observations].sort((a, b) => Date.parse(b.researched_at) - Date.parse(a.researched_at))
      return { latest: ordered[0], previous: ordered[1] }
    })
  }, [researchKind, researchRecords])

  const handlePasswordSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    setMessage(error ? 'Sign-in failed. Check your details and try again.' : 'Checking owner access…')
  }

  const handleGoogleSignIn = async () => {
    if (!supabase) return
    setBusy(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) {
      setMessage('Google sign-in could not start. Please try again.')
      setBusy(false)
    }
  }

  const handleRecovery = async () => {
    if (!supabase || !email) {
      setMessage('Enter your account email first, then request a reset link.')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
    setBusy(false)
    setMessage(error ? 'We could not send a reset link. Check the email and try again.' : 'If this account is registered, a reset link will arrive by email.')
  }

  const handlePasswordUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setBusy(false)
    if (error) {
      setMessage('The password could not be changed. Please request a fresh reset link.')
      return
    }
    setMessage('Password updated successfully.')
    setView('owner')
  }

  const handleCreateBook = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    const title = newTitle.trim()
    if (!title) return
    setBusy(true)
    setBookError('')
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      setBookError('Your sign-in expired. Please sign in again before saving.')
      setBusy(false)
      return
    }
    if (ownerIdRef.current !== user.id) {
      setBookError('Your owner access changed. Please sign in again before saving.')
      setBusy(false)
      return
    }
    const { error } = await supabase.from('books').insert({
      owner_id: user.id,
      title,
      status: newStatus,
      notes: newNotes.trim(),
    })
    if (error) {
      setBookError('The book could not be saved. Please try again.')
    } else {
      setNewTitle('')
      setNewNotes('')
      setNewStatus('idea')
      setShowNewBook(false)
      await loadBooks()
    }
    setBusy(false)
  }

  const handleStatusChange = async (book: Book, status: BookStatus) => {
    if (!supabase) return
    setBookError('')
    const { error } = await supabase.from('books').update({ status, updated_at: new Date().toISOString() }).eq('id', book.id)
    if (error) {
      setBookError('The book stage could not be updated. Please try again.')
    } else {
      setBooks((current) => current.map((item) => item.id === book.id ? { ...item, status, updated_at: new Date().toISOString() } : item))
    }
  }

  const handleSignOut = async () => {
    if (!supabase) return
    authRunRef.current += 1
    ownerIdRef.current = null
    bookLoadIdRef.current += 1
    researchLoadIdRef.current += 1
    researchBookIdRef.current = null
    setBooks([])
    setResearchRecords([])
    setResearchBookId(null)
    setBooksLoading(false)
    setResearchLoading(false)
    await supabase.auth.signOut()
    setView('signed-out')
  }

  const handleLoadResearch = async (book: Book, includeArchived = false, kind = researchKind) => {
    if (!supabase || !ownerIdRef.current) return
    if (researchBookId === book.id) {
      researchBookIdRef.current = null
      researchLoadIdRef.current += 1
      setResearchBookId(null)
      setResearchRecords([])
      setResearchLoading(false)
      setResearchError('')
      return
    }
    researchBookIdRef.current = book.id
    const requestId = ++researchLoadIdRef.current
    setResearchBookId(book.id)
    setResearchLoading(true)
    setResearchError('')
    setResearchRecords([])
    setShowArchivedResearch(includeArchived)
    setResearchKind(kind)
    const ownerId = ownerIdRef.current
    let query = supabase.from('research_records')
      .select('id,book_id,title,source_name,source_url,finding,researched_at,archived_at,evidence')
      .eq('owner_id', ownerId)
      .eq('book_id', book.id)
      .eq('record_type', kind)
    query = includeArchived ? query.not('archived_at', 'is', null) : query.is('archived_at', null)
    const { data, error } = await query.order('researched_at', { ascending: false })
    if (ownerIdRef.current !== ownerId || researchBookIdRef.current !== book.id || requestId !== researchLoadIdRef.current) return
    if (error) setResearchError('Research notes could not load. Please try again.')
    else setResearchRecords((data ?? []) as ResearchRecord[])
    setResearchLoading(false)
  }

  const handleArchiveResearch = async (record: ResearchRecord) => {
    if (!supabase || !ownerIdRef.current) return
    const ownerId = ownerIdRef.current
    const nextArchivedAt = record.archived_at ? null : new Date().toISOString()
    setResearchError('')
    const { error } = await supabase.from('research_records')
      .update({ archived_at: nextArchivedAt })
      .eq('id', record.id)
      .eq('owner_id', ownerId)
    if (ownerIdRef.current !== ownerId) return
    if (error) {
      setResearchError('This note could not be updated. Please try again.')
      return
    }
    setResearchRecords((current) => current.filter((item) => item.id !== record.id))
  }

  const handleCreateResearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase || !researchBookId || !ownerIdRef.current) return
    const ownerId = ownerIdRef.current
    if (researchKind === 'keyword_observation' && !keywordValue.trim()) {
      setResearchError('Enter the keyword you checked.')
      return
    }
    const parsedPosition = keywordPosition.trim() ? Number(keywordPosition) : null
    if (researchKind === 'keyword_observation' && parsedPosition !== null && (!Number.isInteger(parsedPosition) || parsedPosition < 1)) {
      setResearchError('Position must be a whole number greater than zero.')
      return
    }
    const sourceUrlValue = researchUrl.trim()
    if (sourceUrlValue) {
      try {
        const parsedSourceUrl = new URL(sourceUrlValue)
        if (!['https:', 'http:'].includes(parsedSourceUrl.protocol)) throw new Error('Unsupported source protocol')
      } catch {
        setResearchError('Enter a valid web link beginning with http:// or https://.')
        return
      }
    }
    setBusy(true)
    setResearchError('')
    const { error } = await supabase.from('research_records').insert({
      owner_id: ownerId,
      book_id: researchBookId,
      record_type: researchKind,
      title: researchKind === 'keyword_observation' ? keywordValue.trim() : researchTitle.trim(),
      source_name: researchSource.trim() || null,
      source_url: sourceUrlValue || null,
      finding: researchFinding.trim(),
      evidence: researchKind === 'keyword_observation' ? { keyword: keywordValue.trim(), observed_position: parsedPosition } : {},
    })
    if (ownerIdRef.current !== ownerId) {
      setBusy(false)
      return
    }
    if (error) setResearchError('The research note could not be saved. Please try again.')
    else {
      setShowArchivedResearch(false)
      setResearchTitle('')
      setResearchSource('')
      setResearchUrl('')
      setResearchFinding('')
      setKeywordValue('')
      setKeywordPosition('')
      const requestId = ++researchLoadIdRef.current
      let refreshQuery = supabase.from('research_records')
        .select('id,book_id,title,source_name,source_url,finding,researched_at,archived_at,evidence')
        .eq('owner_id', ownerId)
        .eq('book_id', researchBookId)
        .eq('record_type', researchKind)
      refreshQuery = refreshQuery.is('archived_at', null)
      const { data, error: reloadError } = await refreshQuery.order('researched_at', { ascending: false })
      if (ownerIdRef.current === ownerId && researchBookIdRef.current === researchBookId && requestId === researchLoadIdRef.current) {
        if (reloadError) setResearchError('The note was saved, but the list could not refresh. Reopen research notes to reload it.')
        else setResearchRecords((data ?? []) as ResearchRecord[])
      }
    }
    setBusy(false)
  }

  return (
    <main className="studio-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Bright Mindful Pages KDP Studio home">
          <span className="brand-mark" aria-hidden="true">B</span>
          <span>Bright Mindful Pages <strong>KDP Studio</strong></span>
        </a>
        {view === 'owner' ? (
          <div className="topbar-actions"><span className="environment">Private studio</span><button className="sign-out-button" type="button" onClick={() => void handleSignOut()}>Sign out</button></div>
        ) : <span className="environment">Private studio</span>}
      </header>

      {view === 'owner' ? (
        <section className="workspace" aria-labelledby="workspace-title">
          <div className="workspace-heading">
            <div><p className="eyebrow">Your publishing workspace</p><h1 id="workspace-title">A clear view of your books.</h1><p className="intro">Start with the ideas you’re researching. Move each book forward when you’re ready.</p></div>
            <button className="primary-button add-book-button" type="button" onClick={() => setShowNewBook((current) => !current)}>{showNewBook ? 'Close form' : '+ Add a book'}</button>
          </div>

          <div className="stat-grid" aria-label="Book summary">
            <article className="stat-card stat-card-violet"><span>ALL BOOKS</span><strong>{counts.total}</strong></article>
            <article className="stat-card stat-card-mint"><span>IN RESEARCH</span><strong>{counts.researching}</strong></article>
            <article className="stat-card stat-card-sun"><span>IN PRODUCTION</span><strong>{counts.inProduction}</strong></article>
            <article className="stat-card stat-card-coral"><span>PUBLISHED</span><strong>{counts.published}</strong></article>
          </div>

          {showNewBook && <form className="book-form" onSubmit={(event) => void handleCreateBook(event)}>
            <div className="form-heading"><div><p className="eyebrow">New record</p><h2>Add a book idea</h2></div></div>
            <div className="form-grid">
              <label>Book title<input autoFocus maxLength={160} required value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="Give this project a working title" /></label>
              <label>Current stage<select value={newStatus} onChange={(event) => setNewStatus(event.target.value as BookStatus)}>{bookStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label>
              <label className="notes-field">Notes (optional)<textarea rows={3} maxLength={2000} value={newNotes} onChange={(event) => setNewNotes(event.target.value)} placeholder="What do you want to remember about this idea?" /></label>
            </div>
            <div className="form-footer"><span>Only you can see this record.</span><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save book'}</button></div>
          </form>}

          <div className="books-heading"><div><p className="eyebrow">The bookshelf</p><h2>Your books</h2></div><label className="search-field"><span className="sr-only">Search books</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your books" /></label></div>
          {bookError && <p className="inline-error" role="alert">{bookError} {bookError.startsWith('Your book list') && <button className="text-button" type="button" onClick={() => void loadBooks()}>Try again</button>}</p>}
          {booksLoading ? <div className="empty-state" role="status"><strong>Loading your bookshelf…</strong></div> : filteredBooks.length ? (
            <div className="book-grid">{filteredBooks.map((book) => <article className="book-card" key={book.id}>
              <div className="book-card-top"><span className={`book-status status-${book.status}`}>{bookStatuses.find((status) => status.value === book.status)?.label ?? book.status}</span><span className="book-date">UPDATED {new Date(book.updated_at).toLocaleDateString()}</span></div>
              <h3>{book.title}</h3>
              {book.notes && <p className="book-notes">{book.notes}</p>}
              <label className="stage-select">Move to<select value={bookStatuses.some((status) => status.value === book.status) ? book.status : 'idea'} onChange={(event) => void handleStatusChange(book, event.target.value as BookStatus)}>{bookStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label>
              <button className="text-button research-toggle" type="button" onClick={() => void handleLoadResearch(book)}>{researchBookId === book.id ? 'Hide research notes' : 'Research notes'}</button>
              {researchBookId === book.id && <div className="research-panel">
                <div className="research-tabs"><button className={researchKind === 'source_note' ? 'active' : ''} type="button" onClick={() => void handleLoadResearch(book, false, 'source_note')}>Research notes</button><button className={researchKind === 'keyword_observation' ? 'active' : ''} type="button" onClick={() => void handleLoadResearch(book, false, 'keyword_observation')}>Keyword checks</button></div>
                <h4>{researchKind === 'source_note' ? 'Research notes' : 'Keyword observations'}</h4>
                {researchLoading ? <p role="status">Loading notes…</p> : researchRecords.length ? researchRecords.map((record) => <article className="research-note" key={record.id}>
                  <strong>{record.title}</strong>
                  {record.source_name && <p className="research-source">{record.source_name}{record.source_url && <> · <a href={record.source_url} target="_blank" rel="noreferrer">Open source</a></>}</p>}
                  {!record.source_name && record.source_url && <p className="research-source"><a href={record.source_url} target="_blank" rel="noreferrer">Open source</a></p>}
                  {researchKind === 'keyword_observation' && typeof record.evidence?.observed_position === 'number' && <p className="research-source">Observed around result {record.evidence.observed_position}</p>}
                  <p>{record.finding}</p>
                  <time dateTime={record.researched_at}>{new Date(record.researched_at).toLocaleDateString()}</time>
                  <button className="text-button archive-research" type="button" onClick={() => void handleArchiveResearch(record)}>{record.archived_at ? 'Restore note' : 'Archive note'}</button>
                </article>) : <p>No saved notes yet. Add the source and what you found below.</p>}
                {!researchLoading && researchKind === 'keyword_observation' && keywordComparisons.some((comparison) => comparison.previous) && <div className="keyword-summary"><strong>Since your last check</strong>{keywordComparisons.filter((comparison) => comparison.previous).map(({ latest, previous }) => {
                  const currentPosition = latest.evidence?.observed_position
                  const previousPosition = previous?.evidence?.observed_position
                  const difference = typeof currentPosition === 'number' && typeof previousPosition === 'number' ? previousPosition - currentPosition : null
                  const summary = difference === null ? 'Position not recorded for both checks' : difference > 0 ? `Up ${difference} ${difference === 1 ? 'place' : 'places'}` : difference < 0 ? `Down ${Math.abs(difference)} ${Math.abs(difference) === 1 ? 'place' : 'places'}` : 'No position change'
                  return <p key={latest.id}><span>{latest.title}</span>{summary} · {new Date(latest.researched_at).toLocaleDateString()}</p>
                })}</div>}
                {researchError && <p className="inline-error" role="alert">{researchError}</p>}
                <button className="text-button archived-toggle" type="button" onClick={() => void handleLoadResearch(book, !showArchivedResearch)}>{showArchivedResearch ? 'Show active notes' : 'View archived notes'}</button>
                <form className="research-form" onSubmit={(event) => void handleCreateResearch(event)}>
                  {researchKind === 'source_note' ? <label>Note title<input maxLength={160} required value={researchTitle} onChange={(event) => setResearchTitle(event.target.value)} placeholder="What did you research?" /></label> : <label>Keyword checked<input maxLength={160} required value={keywordValue} onChange={(event) => setKeywordValue(event.target.value)} placeholder="Enter the search phrase" /></label>}
                  <label>Source name (optional)<input maxLength={160} value={researchSource} onChange={(event) => setResearchSource(event.target.value)} placeholder="For example, Amazon search" /></label>
                  <label>Source link (optional)<input type="url" maxLength={2048} value={researchUrl} onChange={(event) => setResearchUrl(event.target.value)} placeholder="https://" /></label>
                  {researchKind === 'keyword_observation' && <label>Approximate result position (optional)<input type="number" min="1" step="1" value={keywordPosition} onChange={(event) => setKeywordPosition(event.target.value)} placeholder="For example, 12" /></label>}
                  <label>Finding<textarea rows={3} maxLength={4000} required value={researchFinding} onChange={(event) => setResearchFinding(event.target.value)} placeholder="Record the finding in your own words" /></label>
                  <button className="secondary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : researchKind === 'source_note' ? 'Save research note' : 'Save keyword check'}</button>
                </form>
              </div>}
            </article>)}</div>
          ) : (
            <div className="empty-state"><div className="empty-mark" aria-hidden="true">✳</div><h3>{search ? 'No books match that search.' : 'Your bookshelf is ready.'}</h3><p>{search ? 'Try a different title or clear the search.' : 'Add one idea you’re exploring. You can change its stage as your research develops.'}</p>{!search && <button className="secondary-button" type="button" onClick={() => setShowNewBook(true)}>Add your first book</button>}</div>
          )}
          <p className="workspace-footnote">Your book records are private. Nothing is sent to KDP or Google Drive from this screen.</p>
        </section>
      ) : (
        <section className="welcome" aria-labelledby="welcome-title">
          <p className="eyebrow">A calm place to organize your publishing research</p>
          <h1 id="welcome-title">Your studio starts here.</h1>
          <p className="intro">Research, book records and Drive files will come in step by step, with you in control of every decision.</p>

          {view === 'reset' ? (
            <div className="auth-card"><h2>Choose a new password</h2><form onSubmit={(event) => void handlePasswordUpdate(event)}><label htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={12} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /><button className="primary-button" type="submit" disabled={busy}>Update password</button></form>{message && <p className="form-message" role="status">{message}</p>}</div>
          ) : view === 'unavailable' ? (
            <div className="status-card" role="status"><span className="status-dot" aria-hidden="true" /><div><strong>Authentication setup pending</strong><p>Connect the Supabase project to enable owner sign-in.</p></div></div>
          ) : view === 'denied' ? (
            <div className="status-card" role="alert"><span className="status-dot" aria-hidden="true" /><div><strong>Owner access could not be confirmed</strong><p>{message || 'This account is not on the Studio owner allowlist.'}</p></div></div>
          ) : view === 'loading' ? (
            <div className="status-card" role="status"><span className="status-dot" aria-hidden="true" /><div><strong>Checking secure access…</strong></div></div>
          ) : (
            <div className="auth-card"><h2>Sign in to your studio</h2><button className="google-button" type="button" onClick={() => void handleGoogleSignIn()} disabled={busy}>Continue with Google</button><div className="divider"><span>or use email</span></div><form onSubmit={(event) => void handlePasswordSignIn(event)}><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /><button className="primary-button" type="submit" disabled={busy}>Sign in</button></form><button className="text-button" type="button" onClick={() => void handleRecovery()} disabled={busy}>Forgot password?</button>{message && <p className="form-message" role="status">{message}</p>}<p className="footnote">Private access by invitation. New account registration is disabled.</p></div>
          )}
          <p className="footnote">No previous book records have been imported.</p>
        </section>
      )}
    </main>
  )
}

export default App




