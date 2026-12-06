import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase, supabaseConfigured } from './lib/supabase'
import { createDriveFolder, driveConfigured, pickDriveItem, prepareDrive } from './lib/googleDrive'
import './App.css'

type BookStatus = 'idea' | 'research' | 'ready' | 'drafting' | 'formatting' | 'published'
type Book = {
  id: string
  title: string
  status: BookStatus | string
  notes: string
  created_at: string
  updated_at: string
  archived_at: string | null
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
type BookTask = {
  id: string
  book_id: string
  title: string
  status: string
  due_at: string | null
  archived_at: string | null
}
type DriveFile = {
  id: string
  book_id: string | null
  drive_file_id: string
  parent_folder_id: string | null
  name: string
  mime_type: string | null
  web_view_link: string | null
  archived_at: string | null
}
type BackupBook = Pick<Book, 'title' | 'status' | 'notes' | 'created_at' | 'updated_at' | 'archived_at'>
type BackupResearch = Pick<ResearchRecord, 'title' | 'source_name' | 'source_url' | 'finding' | 'researched_at' | 'archived_at' | 'evidence'> & { book_id: string | null; record_type: string }
type BackupTask = Pick<BookTask, 'title' | 'status' | 'due_at' | 'archived_at'> & { book_id: string | null; notes?: string }
type ParsedBackup = { books: BackupBook[]; research_records: BackupResearch[]; tasks: BackupTask[] }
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
  const [backupMessage, setBackupMessage] = useState('')
  const [reportMessage, setReportMessage] = useState('')
  const [showRestore, setShowRestore] = useState(false)
  const [restoreFileName, setRestoreFileName] = useState('')
  const [restoreData, setRestoreData] = useState<ParsedBackup | null>(null)
  const [restoreDuplicates, setRestoreDuplicates] = useState<string[]>([])
  const [restoreError, setRestoreError] = useState('')
  const [restoreMessage, setRestoreMessage] = useState('')
  const [latestImportId, setLatestImportId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [showNewBook, setShowNewBook] = useState(false)
  const [showArchivedBooks, setShowArchivedBooks] = useState(false)
  const [editingBookId, setEditingBookId] = useState<string | null>(null)
  const [editBookTitle, setEditBookTitle] = useState('')
  const [editBookNotes, setEditBookNotes] = useState('')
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
  const [taskBookId, setTaskBookId] = useState<string | null>(null)
  const [bookTasks, setBookTasks] = useState<BookTask[]>([])
  const [taskLoading, setTaskLoading] = useState(false)
  const [taskError, setTaskError] = useState('')
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDueDate, setTaskDueDate] = useState('')
  const [showArchivedTasks, setShowArchivedTasks] = useState(false)
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([])
  const [driveReady, setDriveReady] = useState(false)
  const [driveBookId, setDriveBookId] = useState<string | null>(null)
  const [driveMessage, setDriveMessage] = useState('')
  const [driveBusy, setDriveBusy] = useState(false)
  const ownerIdRef = useRef<string | null>(null)
  const bookLoadIdRef = useRef(0)
  const researchLoadIdRef = useRef(0)
  const researchBookIdRef = useRef<string | null>(null)
  const taskLoadIdRef = useRef(0)
  const authRunRef = useRef(0)

  useEffect(() => {
    if (!driveConfigured) return
    void prepareDrive().then(() => setDriveReady(true)).catch(() => setDriveReady(false))
  }, [])

  const loadBooks = async (ownerId = ownerIdRef.current, includeArchived = false) => {
    if (!supabase || !ownerId) return
    const requestId = ++bookLoadIdRef.current
    setBooksLoading(true)
    setBookError('')
    let query = supabase
      .from('books')
      .select('id,title,status,notes,created_at,updated_at,archived_at')
      .eq('owner_id', ownerId)
    query = includeArchived ? query.not('archived_at', 'is', null) : query.is('archived_at', null)
    const { data, error } = await query.order('updated_at', { ascending: false })
    if (requestId !== bookLoadIdRef.current || ownerIdRef.current !== ownerId) return
    if (error) {
      setBookError('Your book list could not load. Please try again.')
    } else {
      setBooks((data ?? []) as Book[])
    }
    setBooksLoading(false)
  }

  const loadDriveFiles = async (ownerId = ownerIdRef.current) => {
    if (!supabase || !ownerId) return
    const { data, error } = await supabase.from('drive_files')
      .select('id,book_id,drive_file_id,parent_folder_id,name,mime_type,web_view_link,archived_at')
      .eq('owner_id', ownerId)
      .is('archived_at', null)
    if (ownerIdRef.current !== ownerId) return
    if (error) setDriveMessage('Drive links could not load. Refresh the page and try again.')
    else setDriveFiles((data ?? []) as DriveFile[])
  }

  const saveDriveFile = async (file: { id: string; name: string; mimeType: string; webViewLink: string; parentId: string | null }, bookId: string | null) => {
    if (!supabase || !ownerIdRef.current) throw new Error('Studio access ended. Sign in again.')
    const ownerId = ownerIdRef.current
    const { error } = await supabase.from('drive_files').upsert({
      owner_id: ownerId,
      book_id: bookId,
      drive_file_id: file.id,
      parent_folder_id: file.parentId,
      name: file.name,
      mime_type: file.mimeType,
      web_view_link: file.webViewLink,
      last_seen_at: new Date().toISOString(),
      archived_at: null,
    }, { onConflict: 'owner_id,drive_file_id' })
    if (error) throw new Error('The Drive item was selected, but its link could not be saved. Try selecting it again.')
    await loadDriveFiles(ownerId)
  }

  const handleChooseDriveRoot = async () => {
    if (!driveReady || !driveConfigured) { setDriveMessage('Google Drive setup is not finished yet. See the setup notes in the README.'); return }
    setDriveBusy(true); setDriveMessage('Choose the existing Bright Mindful Pages KDP Studio folder in Google Drive.')
    try {
      const item = await pickDriveItem({ foldersOnly: true })
      if (!item) { setDriveMessage('No folder selected. Nothing changed.'); return }
      if (item.mimeType !== 'application/vnd.google-apps.folder') { setDriveMessage('Please select a Drive folder.'); return }
      if (item.name !== 'Bright Mindful Pages KDP Studio') { setDriveMessage('Please select the folder named “Bright Mindful Pages KDP Studio”. Nothing changed.'); return }
      await saveDriveFile(item, null)
      setDriveMessage('Drive root connected. Book folders and file links are ready to use.')
    } catch (error) {
      setDriveMessage(error instanceof Error ? error.message : 'Drive could not be connected. Check Google setup and try again.')
    } finally { setDriveBusy(false) }
  }

  const handleCreateBookFolder = async (book: Book) => {
    const root = driveFiles.find((file) => file.book_id === null && file.mime_type === 'application/vnd.google-apps.folder' && file.name === 'Bright Mindful Pages KDP Studio')
    if (!root) { setDriveMessage('Connect the dedicated Studio Drive folder first.'); return }
    const existing = driveFiles.find((file) => file.book_id === book.id && file.mime_type === 'application/vnd.google-apps.folder')
    if (existing) { setDriveMessage('This book already has a linked Drive folder.'); return }
    setDriveBusy(true); setDriveMessage('Creating a folder inside the dedicated Studio Drive folder…')
    try {
      const folder = await createDriveFolder(book.title, root.drive_file_id)
      await saveDriveFile(folder, book.id)
      setDriveMessage(`Drive folder created for “${book.title}”.`)
    } catch (error) {
      setDriveMessage(error instanceof Error ? error.message : 'Drive folder could not be created. If it was created, use “Link existing item” to reconnect it.')
    } finally { setDriveBusy(false) }
  }

  const handleLinkDriveFile = async (book: Book) => {
    const folder = driveFiles.find((file) => file.book_id === book.id && file.mime_type === 'application/vnd.google-apps.folder')
    if (!folder) { setDriveMessage('Create this book’s Drive folder first.'); return }
    setDriveBusy(true); setDriveMessage('Choose a file from this book’s folder in Google Drive.')
    try {
      const item = await pickDriveItem({ parentId: folder.drive_file_id })
      if (!item) { setDriveMessage('No file selected. Nothing changed.'); return }
      await saveDriveFile(item, book.id)
      setDriveMessage(`“${item.name}” linked to “${book.title}”.`)
    } catch (error) {
      setDriveMessage(error instanceof Error ? error.message : 'Drive file could not be linked. Check the Google setup and try again.')
    } finally { setDriveBusy(false) }
  }

  useEffect(() => {
    const client = supabase
    if (!client) return

    let alive = true
    const clearOwnerData = () => {
      ownerIdRef.current = null
      bookLoadIdRef.current += 1
      setBooks([])
      setDriveFiles([])
      setDriveBookId(null)
      setShowArchivedBooks(false)
      setEditingBookId(null)
      setResearchRecords([])
      setBookTasks([])
      setTaskBookId(null)
      taskLoadIdRef.current += 1
      setResearchBookId(null)
      researchBookIdRef.current = null
      researchLoadIdRef.current += 1
      setBooksLoading(false)
      setResearchLoading(false)
      setResearchError('')
      setTaskLoading(false)
      setTaskError('')
      setShowArchivedTasks(false)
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
        void loadDriveFiles(session.user.id)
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
      taskLoadIdRef.current += 1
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

  const handleStartBookEdit = (book: Book) => {
    setEditingBookId(book.id)
    setEditBookTitle(book.title)
    setEditBookNotes(book.notes)
  }

  const handleSaveBookEdit = async (event: FormEvent<HTMLFormElement>, book: Book) => {
    event.preventDefault()
    if (!supabase || !ownerIdRef.current) return
    const ownerId = ownerIdRef.current
    const title = editBookTitle.trim()
    if (!title) return
    setBusy(true)
    const { error } = await supabase.from('books').update({ title, notes: editBookNotes.trim(), updated_at: new Date().toISOString() }).eq('id', book.id).eq('owner_id', ownerId)
    if (ownerIdRef.current !== ownerId) { setBusy(false); return }
    if (error) setBookError('The book details could not be saved. Please try again.')
    else {
      setBooks((current) => current.map((item) => item.id === book.id ? { ...item, title, notes: editBookNotes.trim(), updated_at: new Date().toISOString() } : item))
      setEditingBookId(null)
      setBookError('')
    }
    setBusy(false)
  }

  const handleToggleBookArchive = async (book: Book) => {
    if (!supabase || !ownerIdRef.current) return
    const ownerId = ownerIdRef.current
    const archivedAt = book.archived_at ? null : new Date().toISOString()
    setBusy(true)
    const { error } = await supabase.from('books').update({ archived_at: archivedAt, updated_at: new Date().toISOString() }).eq('id', book.id).eq('owner_id', ownerId)
    if (ownerIdRef.current !== ownerId) { setBusy(false); return }
    if (error) setBookError(`The book could not be ${archivedAt ? 'archived' : 'restored'}. Please try again.`)
    else {
      setBooks((current) => current.filter((item) => item.id !== book.id))
      setBookError('')
      void loadBooks(ownerId, showArchivedBooks)
    }
    setBusy(false)
  }

  const handleSignOut = async () => {
    if (!supabase) return
    authRunRef.current += 1
    ownerIdRef.current = null
    bookLoadIdRef.current += 1
    researchLoadIdRef.current += 1
    researchBookIdRef.current = null
    taskLoadIdRef.current += 1
    setBooks([])
    setResearchRecords([])
    setResearchBookId(null)
    setBookTasks([])
    setTaskBookId(null)
    setBooksLoading(false)
    setResearchLoading(false)
    setTaskLoading(false)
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

  const handleLoadTasks = async (book: Book, includeArchived = false) => {
    if (!supabase || !ownerIdRef.current) return
    if (taskBookId === book.id && showArchivedTasks === includeArchived) {
      setTaskBookId(null)
      setBookTasks([])
      taskLoadIdRef.current += 1
      setTaskLoading(false)
      return
    }
    const ownerId = ownerIdRef.current
    const requestId = ++taskLoadIdRef.current
    setTaskBookId(book.id)
    setShowArchivedTasks(includeArchived)
    setTaskLoading(true)
    setTaskError('')
    let query = supabase.from('tasks').select('id,book_id,title,status,due_at,archived_at')
      .eq('owner_id', ownerId).eq('book_id', book.id)
    query = includeArchived ? query.not('archived_at', 'is', null) : query.is('archived_at', null)
    const { data, error } = await query.order('created_at', { ascending: false })
    if (ownerIdRef.current !== ownerId || taskLoadIdRef.current !== requestId) return
    if (error) setTaskError('The checklist could not load. Please try again.')
    else setBookTasks((data ?? []) as BookTask[])
    setTaskLoading(false)
  }

  const handleCreateTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase || !taskBookId || !ownerIdRef.current || !taskTitle.trim()) return
    const ownerId = ownerIdRef.current
    const bookId = taskBookId
    setBusy(true)
    setTaskError('')
    const { error } = await supabase.from('tasks').insert({
      owner_id: ownerId,
      book_id: bookId,
      title: taskTitle.trim(),
      status: 'todo',
      due_at: taskDueDate ? new Date(`${taskDueDate}T23:59:59`).toISOString() : null,
    })
    if (ownerIdRef.current !== ownerId) {
      setBusy(false)
      return
    }
    if (error) setTaskError('The checklist item could not be saved. Please try again.')
    else {
      setTaskTitle('')
      setTaskDueDate('')
      const requestId = ++taskLoadIdRef.current
      let query = supabase.from('tasks').select('id,book_id,title,status,due_at,archived_at')
        .eq('owner_id', ownerId).eq('book_id', bookId).is('archived_at', null)
      const { data } = await query.order('created_at', { ascending: false })
      if (ownerIdRef.current === ownerId && taskBookId === bookId && taskLoadIdRef.current === requestId)
        setBookTasks((data ?? []) as BookTask[])
    }
    setBusy(false)
  }

  const handleUpdateTask = async (task: BookTask, changes: { status?: string; archived_at?: string | null }) => {
    if (!supabase || !ownerIdRef.current) return
    const ownerId = ownerIdRef.current
    const { error } = await supabase.from('tasks').update(changes).eq('id', task.id).eq('owner_id', ownerId)
    if (ownerIdRef.current !== ownerId) return
    if (error) setTaskError('The checklist item could not be updated. Please try again.')
    else if (changes.archived_at !== undefined) setBookTasks((current) => current.filter((item) => item.id !== task.id))
    else setBookTasks((current) => current.map((item) => item.id === task.id ? { ...item, ...changes } : item))
  }

  const handleExportBackup = async () => {
    if (!supabase || !ownerIdRef.current) return
    const ownerId = ownerIdRef.current
    setBusy(true)
    setBackupMessage('Preparing your download…')
    const [booksResult, researchResult, tasksResult, filesResult, importsResult, activityResult] = await Promise.all([
      supabase.from('books').select('*').eq('owner_id', ownerId),
      supabase.from('research_records').select('*').eq('owner_id', ownerId),
      supabase.from('tasks').select('*').eq('owner_id', ownerId),
      supabase.from('drive_files').select('*').eq('owner_id', ownerId),
      supabase.from('import_batches').select('*').eq('owner_id', ownerId),
      supabase.from('activity_log').select('*').eq('owner_id', ownerId),
    ])
    if (ownerIdRef.current !== ownerId) {
      setBusy(false)
      setBackupMessage('')
      return
    }
    const failed = [booksResult, researchResult, tasksResult, filesResult, importsResult, activityResult].some((result) => result.error)
    if (failed) {
      setBackupMessage('Backup could not be prepared. Please try again.')
      setBusy(false)
      return
    }
    const backup = {
      format: 'bright-mindful-pages-kdp-studio-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      records: {
        books: booksResult.data ?? [],
        research_records: researchResult.data ?? [],
        tasks: tasksResult.data ?? [],
        drive_files: filesResult.data ?? [],
        import_batches: importsResult.data ?? [],
        activity_log: activityResult.data ?? [],
      },
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const href = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = href
    link.download = `bmp-kdp-studio-backup-${new Date().toISOString().slice(0, 10)}.json`
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(href), 1000)
    setBackupMessage('Backup downloaded. Store it somewhere private and safe.')
    setBusy(false)
  }

  const handleExportReport = async () => {
    if (!supabase || !ownerIdRef.current) return
    const ownerId = ownerIdRef.current
    setBusy(true)
    setReportMessage('Preparing your report…')
    const [booksResult, researchResult, tasksResult] = await Promise.all([
      supabase.from('books').select('id,title,status,notes,created_at,updated_at').eq('owner_id', ownerId).is('archived_at', null),
      supabase.from('research_records').select('book_id,record_type,title,source_name,source_url,finding,evidence,researched_at').eq('owner_id', ownerId).is('archived_at', null),
      supabase.from('tasks').select('book_id,title,status,due_at,created_at').eq('owner_id', ownerId).is('archived_at', null),
    ])
    if (ownerIdRef.current !== ownerId) { setBusy(false); setReportMessage(''); return }
    if (booksResult.error || researchResult.error || tasksResult.error) {
      setReportMessage('The report could not be prepared. Please try again.')
      setBusy(false)
      return
    }
    const bookTitles = new Map((booksResult.data ?? []).map((book) => [book.id, book.title]))
    const rows: (string | number | null)[][] = [['Record type', 'Book', 'Stage or status', 'Title', 'Notes or finding', 'Source', 'Source link', 'Observed position', 'Record date', 'Due date']]
    for (const book of booksResult.data ?? []) rows.push(['Book', book.title, book.status, book.title, book.notes, '', '', '', book.updated_at, ''])
    for (const record of researchResult.data ?? []) rows.push([record.record_type, bookTitles.get(record.book_id ?? '') ?? '', '', record.title, record.finding, record.source_name, record.source_url, typeof record.evidence?.observed_position === 'number' ? record.evidence.observed_position : '', record.researched_at, ''])
    for (const task of tasksResult.data ?? []) rows.push(['Checklist', bookTitles.get(task.book_id ?? '') ?? '', task.status, task.title, '', '', '', '', task.created_at, task.due_at])
    const csvCell = (value: string | number | null) => {
      let cell = String(value ?? '')
      if (/^[\s]*[=+\-@\t\r]/.test(cell)) cell = `'${cell}`
      return `"${cell.replaceAll('"', '""')}"`
    }
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`
    const href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = href
    link.download = `bmp-kdp-studio-report-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(href), 1000)
    setReportMessage('Report downloaded. It includes active books, research notes, and checklist items.')
    setBusy(false)
  }

  const handleDownloadResearchPrompt = (book: Book) => {
    const prompt = `You are a careful research assistant helping plan a Kindle Direct Publishing book.\n\nWorking title or topic: ${book.title}\nOwner notes: ${book.notes || 'None provided'}\n\nResearch the topic using public, currently available sources. Do not claim access to private Amazon data or invent sales, search-volume, ranking, or competition numbers. Separate observed facts from estimates and hypotheses. For every factual claim, include the direct source URL, page or publisher name, and the date checked. If you cannot verify something, say so.\n\nPlease prepare:\n1. A short audience and reader-needs summary.\n2. Three possible book angles, with evidence and uncertainty for each.\n3. A small set of relevant search phrases, explaining how each was derived and what still needs manual marketplace checking.\n4. A few comparable public listings or books, if reliably identifiable, with source links and a brief factual comparison.\n5. Any content, policy, or rights questions the owner should check before creating a book.\n\nKeep the output practical and concise. Do not write the manuscript, make publishing decisions, access accounts, or present estimates as verified results. The owner will manually check the sources and decide what to use.`
    const fileName = book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'book'
    const href = URL.createObjectURL(new Blob([prompt], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = href
    link.download = `bmp-research-prompt-${fileName}.txt`
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(href), 1000)
    setReportMessage('Research prompt downloaded. You choose whether to share it with an AI service.')
  }

  const handleReadBackup = async (file: File | undefined) => {
    setRestoreData(null)
    setRestoreDuplicates([])
    setRestoreError('')
    setRestoreMessage('')
    setRestoreFileName(file?.name ?? '')
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setRestoreError('Choose a backup smaller than 5 MB.'); return }
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!parsed || typeof parsed !== 'object' || !('format' in parsed) || parsed.format !== 'bright-mindful-pages-kdp-studio-backup' || !('version' in parsed) || parsed.version !== 1 || !('records' in parsed) || !parsed.records || typeof parsed.records !== 'object') throw new Error('This is not a supported Studio backup file.')
      const records = parsed.records as Record<string, unknown>
      const books = records.books
      const research = records.research_records
      const tasks = records.tasks
      if (!Array.isArray(books) || !Array.isArray(research) || !Array.isArray(tasks)) throw new Error('The backup is missing books, research notes, or checklist records.')
      if (books.length > 500 || research.length > 2500 || tasks.length > 2500) throw new Error('This file is larger than the current import limit (500 books, 2,500 notes, 2,500 tasks).')
      const validDate = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value))
      const validBooks = books.every((item) => item && typeof item === 'object' && typeof item.id === 'string' && typeof item.title === 'string' && item.title.trim() && item.title.length <= 160 && typeof item.status === 'string' && typeof item.notes === 'string' && item.notes.length <= 2000 && validDate(item.created_at) && validDate(item.updated_at) && (item.archived_at === null || validDate(item.archived_at)))
      const validResearch = research.every((item) => item && typeof item === 'object' && typeof item.id === 'string' && (item.book_id === null || typeof item.book_id === 'string') && typeof item.record_type === 'string' && typeof item.title === 'string' && item.title.length <= 160 && typeof item.finding === 'string' && item.finding.length <= 4000 && validDate(item.researched_at) && (item.archived_at === null || validDate(item.archived_at)) && item.evidence && typeof item.evidence === 'object' && (item.source_url === null || item.source_url === undefined || (typeof item.source_url === 'string' && item.source_url.length <= 2048)))
      const validTasks = tasks.every((item) => item && typeof item === 'object' && typeof item.id === 'string' && (item.book_id === null || typeof item.book_id === 'string') && typeof item.title === 'string' && item.title.length <= 200 && typeof item.status === 'string' && (item.due_at === null || item.due_at === undefined || validDate(item.due_at)) && (item.archived_at === null || validDate(item.archived_at)))
      if (!validBooks || !validResearch || !validTasks) throw new Error('One or more records do not match the backup format. Nothing was imported.')
      const ownerId = ownerIdRef.current
      if (!supabase || !ownerId) throw new Error('Your owner sign-in ended. Sign in again before choosing a backup.')
      const { data: existing, error } = await supabase.from('books').select('title').eq('owner_id', ownerId)
      if (error || ownerIdRef.current !== ownerId) throw new Error('Could not check for duplicate titles. Please try again.')
      const titles = new Set((existing ?? []).map((book) => book.title.trim().toLocaleLowerCase()))
      const fileTitles = new Set<string>()
      const duplicates: string[] = []
      for (const book of books as BackupBook[]) {
        const title = book.title.trim()
        const key = title.toLocaleLowerCase()
        if (titles.has(key) || fileTitles.has(key)) duplicates.push(title)
        fileTitles.add(key)
      }
      setRestoreDuplicates([...new Set(duplicates)])
      setRestoreData({ books: books as BackupBook[], research_records: research as BackupResearch[], tasks: tasks as BackupTask[] })
    } catch (error) {
      setRestoreError(error instanceof Error ? error.message : 'This file could not be read as a Studio backup.')
    }
  }

  const handleApplyBackup = async () => {
    if (!supabase || !restoreData || !ownerIdRef.current) return
    const client = supabase
    const ownerId = ownerIdRef.current
    setBusy(true)
    setRestoreError('')
    setRestoreMessage('Restoring records…')
    const { data: currentBooks, error: bookReadError } = await supabase.from('books').select('id,title').eq('owner_id', ownerId)
    if (bookReadError || ownerIdRef.current !== ownerId) { setRestoreError('Could not check existing titles. Nothing was imported.'); setBusy(false); return }
    const existingTitles = new Set((currentBooks ?? []).map((book) => book.title.trim().toLocaleLowerCase()))
    const seenTitles = new Set<string>()
    const eligible = restoreData.books.filter((book) => {
      const key = book.title.trim().toLocaleLowerCase()
      if (!key || existingTitles.has(key) || seenTitles.has(key)) return false
      seenTitles.add(key)
      return true
    })
    if (eligible.length === 0 && restoreData.books.length > 0) { setRestoreError('Every book title already exists. No records were added.'); setBusy(false); return }
    const includedOriginalIds = new Set(eligible.map((book) => (book as BackupBook & { id?: string }).id))
    const idMap = new Map<string, string>()
    restoreData.books.forEach((book) => { const source = book as BackupBook & { id?: string }; if (source.id && eligible.includes(book)) idMap.set(source.id, crypto.randomUUID()) })
    const includedResearch = restoreData.research_records.filter((record) => !record.book_id || includedOriginalIds.has(record.book_id))
    const includedTasks = restoreData.tasks.filter((record) => !record.book_id || includedOriginalIds.has(record.book_id))
    const { data: batch, error: batchError } = await supabase.from('import_batches').insert({ owner_id: ownerId, source_name: restoreFileName.slice(0, 240) || 'Studio backup', format: 'json', schema_version: '1', status: 'approved', summary: { format: 'bright-mindful-pages-kdp-studio-backup', selected: { books: eligible.length, research_records: includedResearch.length, tasks: includedTasks.length }, skipped_duplicate_books: restoreData.books.length - eligible.length } }).select('id').single()
    if (batchError || !batch || ownerIdRef.current !== ownerId) { setRestoreError('Could not start the import record. Nothing was imported.'); setBusy(false); return }
    const inserted = { books: [] as string[], research_records: [] as string[], tasks: [] as string[] }
    let failure = ''
    const saveBatches = async (table: 'books' | 'research_records' | 'tasks', rows: Record<string, unknown>[], key: 'books' | 'research_records' | 'tasks') => {
      for (let index = 0; index < rows.length; index += 250) {
        const { data, error } = await client.from(table).insert(rows.slice(index, index + 250)).select('id')
        if (error || !data) return false
        inserted[key].push(...data.map((record) => record.id))
      }
      return true
    }
    const bookRows = eligible.map((book) => {
      const source = book as BackupBook & { id?: string }
      return { id: source.id ? idMap.get(source.id) : crypto.randomUUID(), owner_id: ownerId, title: book.title.trim(), status: book.status, notes: book.notes, created_at: book.created_at, updated_at: book.updated_at, archived_at: book.archived_at }
    })
    if (!await saveBatches('books', bookRows, 'books')) failure = 'A book could not be saved.'
    if (!failure) {
      const rows = includedResearch.map((record) => ({ owner_id: ownerId, book_id: record.book_id ? idMap.get(record.book_id) ?? null : null, record_type: record.record_type, title: record.title, source_name: record.source_name, source_url: record.source_url, evidence: record.evidence, finding: record.finding, researched_at: record.researched_at, archived_at: record.archived_at }))
      if (!await saveBatches('research_records', rows, 'research_records')) failure = 'A research note could not be saved.'
    }
    if (!failure) {
      const rows = includedTasks.map((record) => ({ owner_id: ownerId, book_id: record.book_id ? idMap.get(record.book_id) ?? null : null, title: record.title, status: record.status, due_at: record.due_at, notes: record.notes ?? '', archived_at: record.archived_at }))
      if (!await saveBatches('tasks', rows, 'tasks')) failure = 'A checklist item could not be saved.'
    }
    const batchSummary = { imported_record_ids: inserted, counts: { books: inserted.books.length, research_records: inserted.research_records.length, tasks: inserted.tasks.length }, skipped_duplicate_books: restoreData.books.length - eligible.length }
    if (failure) {
      const archivedAt = new Date().toISOString()
      const cleanup = await Promise.all([
        inserted.tasks.length ? supabase.from('tasks').update({ archived_at: archivedAt }).in('id', inserted.tasks).eq('owner_id', ownerId) : Promise.resolve({ error: null }),
        inserted.research_records.length ? supabase.from('research_records').update({ archived_at: archivedAt }).in('id', inserted.research_records).eq('owner_id', ownerId) : Promise.resolve({ error: null }),
        inserted.books.length ? supabase.from('books').update({ archived_at: archivedAt }).in('id', inserted.books).eq('owner_id', ownerId) : Promise.resolve({ error: null }),
      ])
      const cleanupFailed = cleanup.some((result) => result.error)
      await supabase.from('import_batches').update({ status: 'rejected', summary: { ...batchSummary, error: failure, partial_records_soft_archived: !cleanupFailed } }).eq('id', batch.id).eq('owner_id', ownerId)
      setRestoreError(cleanupFailed ? `${failure} Automatic cleanup was incomplete. Please review the bookshelf before retrying.` : `${failure} Any records already saved were moved to the archive. Check the import history before trying again.`)
      setRestoreMessage('')
      setBusy(false)
      return
    }
    const { error: finishError } = await supabase.from('import_batches').update({ status: 'applied', summary: batchSummary, applied_at: new Date().toISOString() }).eq('id', batch.id).eq('owner_id', ownerId)
    if (ownerIdRef.current !== ownerId) { setBusy(false); return }
    if (finishError) { setRestoreError('Records were imported, but the import history could not be finalized. Please do not repeat the import until you check the bookshelf.'); setRestoreMessage(''); setBusy(false); return }
    setLatestImportId(batch.id)
    setRestoreMessage(`Imported ${inserted.books.length} books, ${inserted.research_records.length} notes and ${inserted.tasks.length} checklist items. Duplicate book titles were skipped. Drive links and prior activity history are not restored.`)
    setRestoreData(null)
    setRestoreFileName('')
    setBusy(false)
    void loadBooks(ownerId)
  }

  const handleUndoImport = async () => {
    if (!supabase || !ownerIdRef.current) return
    const ownerId = ownerIdRef.current
    setBusy(true)
    const batchQuery = supabase.from('import_batches').select('id,status,summary').eq('owner_id', ownerId).eq('status', 'applied').eq('format', 'json').order('created_at', { ascending: false }).limit(1)
    const { data: batches, error } = latestImportId ? await batchQuery.eq('id', latestImportId) : await batchQuery
    const batch = batches?.[0]
    const importId = batch?.id
    const ids = (batch?.summary as { imported_record_ids?: Record<string, string[]> } | undefined)?.imported_record_ids
    if (error || batch?.status !== 'applied' || !ids) { setRestoreError('Could not find the latest import to undo.'); setBusy(false); return }
    const archivedAt = new Date().toISOString()
    const results = await Promise.all([
      ids.tasks?.length ? supabase.from('tasks').update({ archived_at: archivedAt }).in('id', ids.tasks).eq('owner_id', ownerId) : Promise.resolve({ error: null }),
      ids.research_records?.length ? supabase.from('research_records').update({ archived_at: archivedAt }).in('id', ids.research_records).eq('owner_id', ownerId) : Promise.resolve({ error: null }),
      ids.books?.length ? supabase.from('books').update({ archived_at: archivedAt }).in('id', ids.books).eq('owner_id', ownerId) : Promise.resolve({ error: null }),
    ])
    if (results.some((result) => result.error)) { setRestoreError('Undo was incomplete. Review the latest imported records before trying again.'); setBusy(false); return }
    const { error: updateError } = await supabase.from('import_batches').update({ status: 'rolled_back', rolled_back_at: archivedAt }).eq('id', importId).eq('owner_id', ownerId)
    if (updateError || ownerIdRef.current !== ownerId) setRestoreError('Records are archived, but the import history could not be updated.')
    else { setRestoreMessage('The imported records were moved to the archive and can be restored individually.'); setLatestImportId(null); void loadBooks(ownerId) }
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
            <div className="workspace-actions"><button className="secondary-button" type="button" onClick={() => void handleExportBackup()} disabled={busy}>Download backup</button><button className="secondary-button" type="button" onClick={() => { setShowRestore((current) => !current); setRestoreError(''); setRestoreMessage('') }} disabled={busy}>{showRestore ? 'Close restore' : 'Restore backup'}</button><button className="secondary-button" type="button" onClick={() => void handleExportReport()} disabled={busy}>Download report</button>{!showArchivedBooks && <button className="primary-button add-book-button" type="button" onClick={() => setShowNewBook((current) => !current)}>{showNewBook ? 'Close form' : '+ Add a book'}</button>}</div>
          </div>
          {backupMessage && <p className="form-message" role="status">{backupMessage}</p>}
          {reportMessage && <p className="form-message" role="status">{reportMessage}</p>}
          <section className="drive-panel" aria-labelledby="drive-title">
            <div><p className="eyebrow">Your files stay in Google Drive</p><h2 id="drive-title">Studio Drive folder</h2><p>Connect the dedicated folder once. The Studio saves file links and IDs; your document contents remain in Drive.</p></div>
            {driveConfigured ? <>
              {driveFiles.find((file) => file.book_id === null && file.mime_type === 'application/vnd.google-apps.folder' && file.name === 'Bright Mindful Pages KDP Studio') ? <p className="drive-connected">Connected: <a href={driveFiles.find((file) => file.book_id === null && file.mime_type === 'application/vnd.google-apps.folder' && file.name === 'Bright Mindful Pages KDP Studio')?.web_view_link ?? '#'} target="_blank" rel="noreferrer">Bright Mindful Pages KDP Studio</a></p> : <button className="secondary-button" type="button" onClick={() => void handleChooseDriveRoot()} disabled={driveBusy || !driveReady}>{driveBusy ? 'Opening Google Drive…' : driveReady ? 'Choose Studio Drive folder' : 'Loading Google Drive…'}</button>}
              {driveFiles.some((file) => file.book_id === null && file.mime_type === 'application/vnd.google-apps.folder' && file.name === 'Bright Mindful Pages KDP Studio') && <button className="text-button" type="button" onClick={() => void handleChooseDriveRoot()} disabled={driveBusy || !driveReady}>Change folder</button>}
            </> : <p className="drive-setup-note">Drive setup still needs three public settings in the hosting dashboard. See <a href="https://github.com/0utLawzz/bmp-kdp-studio/blob/main/docs/roadmap.md" target="_blank" rel="noreferrer">the owner setup guide</a>.</p>}
            {driveMessage && <p className="form-message" role="status">{driveMessage}</p>}
          </section>
          {showRestore && <section className="restore-panel" aria-labelledby="restore-title">
            <div><p className="eyebrow">Data recovery</p><h2 id="restore-title">Restore a Studio backup</h2><p>Choose a JSON backup downloaded from this Studio. We’ll preview the records and skip book titles already in your bookshelf.</p></div>
            <label className="restore-file">Backup file<input type="file" accept="application/json,.json" onChange={(event) => void handleReadBackup(event.target.files?.[0])} disabled={busy} /></label>
            {restoreData && <div className="restore-preview" role="status"><strong>Preview: {restoreFileName}</strong><p>{restoreData.books.length} books · {restoreData.research_records.length} research notes · {restoreData.tasks.length} checklist items</p><p>{restoreDuplicates.length} duplicate book title{restoreDuplicates.length === 1 ? '' : 's'} will be skipped{restoreDuplicates.length ? `: ${restoreDuplicates.slice(0, 8).join(', ')}${restoreDuplicates.length > 8 ? ', and more' : ''}` : '.'}</p><p>Drive file references and activity history are excluded from restore.</p><p>Maximum file size: 5 MB. Limit: 500 books and 2,500 notes/checklist items each.</p><button className="primary-button" type="button" onClick={() => void handleApplyBackup()} disabled={busy}>{busy ? 'Restoring…' : 'Apply restore'}</button></div>}
            <button className="text-button" type="button" onClick={() => void handleUndoImport()} disabled={busy}>Undo most recent applied import</button>
            {restoreError && <p className="inline-error" role="alert">{restoreError}</p>}
            {restoreMessage && <p className="form-message" role="status">{restoreMessage}</p>}
            <p className="restore-warning">Restore adds records; it does not overwrite existing books. Undo archives the imported records so you can recover them later.</p>
          </section>}

          {!showArchivedBooks && <div className="stat-grid" aria-label="Book summary">
            <article className="stat-card stat-card-violet"><span>ALL BOOKS</span><strong>{counts.total}</strong></article>
            <article className="stat-card stat-card-mint"><span>IN RESEARCH</span><strong>{counts.researching}</strong></article>
            <article className="stat-card stat-card-sun"><span>IN PRODUCTION</span><strong>{counts.inProduction}</strong></article>
            <article className="stat-card stat-card-coral"><span>PUBLISHED</span><strong>{counts.published}</strong></article>
          </div>}

          {showNewBook && <form className="book-form" onSubmit={(event) => void handleCreateBook(event)}>
            <div className="form-heading"><div><p className="eyebrow">New record</p><h2>Add a book idea</h2></div></div>
            <div className="form-grid">
              <label>Book title<input autoFocus maxLength={160} required value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="Give this project a working title" /></label>
              <label>Current stage<select value={newStatus} onChange={(event) => setNewStatus(event.target.value as BookStatus)}>{bookStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label>
              <label className="notes-field">Notes (optional)<textarea rows={3} maxLength={2000} value={newNotes} onChange={(event) => setNewNotes(event.target.value)} placeholder="What do you want to remember about this idea?" /></label>
            </div>
            <div className="form-footer"><span>Only you can see this record.</span><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save book'}</button></div>
          </form>}

          <div className="books-heading"><div><p className="eyebrow">The bookshelf</p><h2>{showArchivedBooks ? 'Archived books' : 'Your books'}</h2><button className="text-button" type="button" onClick={() => { const next = !showArchivedBooks; setShowArchivedBooks(next); setShowNewBook(false); setEditingBookId(null); void loadBooks(ownerIdRef.current, next) }}>{showArchivedBooks ? 'Show active books' : 'View archived books'}</button></div><label className="search-field"><span className="sr-only">Search books</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your books" /></label></div>
          {bookError && <p className="inline-error" role="alert">{bookError} {bookError.startsWith('Your book list') && <button className="text-button" type="button" onClick={() => void loadBooks()}>Try again</button>}</p>}
          {booksLoading ? <div className="empty-state" role="status"><strong>Loading your bookshelf…</strong></div> : filteredBooks.length ? (
            <div className="book-grid">{filteredBooks.map((book) => <article className="book-card" key={book.id}>
              <div className="book-card-top"><span className={`book-status status-${book.status}`}>{bookStatuses.find((status) => status.value === book.status)?.label ?? book.status}</span><span className="book-date">UPDATED {new Date(book.updated_at).toLocaleDateString()}</span></div>
              <h3>{book.title}</h3>
              {book.notes && <p className="book-notes">{book.notes}</p>}
              {!showArchivedBooks && <label className="stage-select">Move to<select value={bookStatuses.some((status) => status.value === book.status) ? book.status : 'idea'} onChange={(event) => void handleStatusChange(book, event.target.value as BookStatus)}>{bookStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label>}
              {editingBookId === book.id && <form className="book-edit-form" onSubmit={(event) => void handleSaveBookEdit(event, book)}><label>Book title<input maxLength={160} required value={editBookTitle} onChange={(event) => setEditBookTitle(event.target.value)} /></label><label>Notes<textarea rows={3} maxLength={2000} value={editBookNotes} onChange={(event) => setEditBookNotes(event.target.value)} /></label><div><button className="secondary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save details'}</button><button className="text-button" type="button" onClick={() => setEditingBookId(null)}>Cancel</button></div></form>}
              {!showArchivedBooks && <button className="text-button research-toggle" type="button" onClick={() => handleStartBookEdit(book)}>Edit title or notes</button>}
              <button className="text-button research-toggle" type="button" onClick={() => void handleToggleBookArchive(book)} disabled={busy}>{book.archived_at ? 'Restore book' : 'Archive book'}</button>
              <button className="text-button research-toggle" type="button" onClick={() => handleDownloadResearchPrompt(book)}>Download AI research prompt</button>
              {!showArchivedBooks && <button className="text-button research-toggle" type="button" onClick={() => setDriveBookId((current) => current === book.id ? null : book.id)}>{driveBookId === book.id ? 'Hide Drive files' : 'Drive files'}</button>}
              {driveBookId === book.id && <div className="research-panel drive-file-list">
                <h4>Drive files</h4>
                {driveFiles.filter((file) => file.book_id === book.id && file.archived_at === null).map((file) => <p className="drive-file-row" key={file.id}><a href={file.web_view_link ?? `https://drive.google.com/open?id=${encodeURIComponent(file.drive_file_id)}`} target="_blank" rel="noreferrer">{file.name}</a><span>{file.mime_type === 'application/vnd.google-apps.folder' ? 'Folder' : 'File'}</span></p>)}
                {!driveFiles.some((file) => file.book_id === book.id && file.mime_type === 'application/vnd.google-apps.folder' && file.archived_at === null) ? <button className="secondary-button" type="button" onClick={() => void handleCreateBookFolder(book)} disabled={driveBusy || !driveReady}>{driveBusy ? 'Working…' : 'Create book folder'}</button> : <button className="secondary-button" type="button" onClick={() => void handleLinkDriveFile(book)} disabled={driveBusy || !driveReady}>{driveBusy ? 'Opening Google Drive…' : 'Link existing item'}</button>}
                {driveFiles.filter((file) => file.book_id === book.id && file.archived_at === null).length > 0 && driveFiles.some((file) => file.book_id === book.id && file.mime_type === 'application/vnd.google-apps.folder' && file.archived_at === null) && <button className="text-button" type="button" onClick={() => void handleLinkDriveFile(book)} disabled={driveBusy || !driveReady}>Link another file</button>}
                {!driveConfigured && <p className="drive-setup-note">Finish Google Drive setup before linking files.</p>}
              </div>}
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
              <button className="text-button research-toggle" type="button" onClick={() => void handleLoadTasks(book)}>{taskBookId === book.id ? 'Hide checklist' : 'Production checklist'}</button>
              {taskBookId === book.id && <div className="task-panel">
                <h4>Production checklist</h4>
                {taskLoading ? <p role="status">Loading checklist…</p> : bookTasks.length ? bookTasks.map((task) => <div className="task-row" key={task.id}>
                  <label><input type="checkbox" checked={task.status === 'done'} onChange={(event) => void handleUpdateTask(task, { status: event.target.checked ? 'done' : 'todo' })} disabled={showArchivedTasks} /><span className={task.status === 'done' ? 'task-done' : ''}>{task.title}</span></label>
                  {task.due_at && <time dateTime={task.due_at}>Due {new Date(task.due_at).toLocaleDateString()}</time>}
                  <button className="text-button archive-research" type="button" onClick={() => void handleUpdateTask(task, { archived_at: task.archived_at ? null : new Date().toISOString() })}>{task.archived_at ? 'Restore' : 'Archive'}</button>
                </div>) : <p>No checklist items yet. Add one small next step.</p>}
                {taskError && <p className="inline-error" role="alert">{taskError}</p>}
                <button className="text-button archived-toggle" type="button" onClick={() => void handleLoadTasks(book, !showArchivedTasks)}>{showArchivedTasks ? 'Show active checklist' : 'View archived items'}</button>
                {!showArchivedTasks && <form className="research-form" onSubmit={(event) => void handleCreateTask(event)}>
                  <label>Next step<input maxLength={200} required value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} placeholder="For example, compare three books" /></label>
                  <label>Due date (optional)<input type="date" value={taskDueDate} onChange={(event) => setTaskDueDate(event.target.value)} /></label>
                  <button className="secondary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Add checklist item'}</button>
                </form>}
              </div>}
            </article>)}</div>
          ) : (
            <div className="empty-state"><div className="empty-mark" aria-hidden="true">✳</div><h3>{search ? 'No books match that search.' : showArchivedBooks ? 'No archived books.' : 'Your bookshelf is ready.'}</h3><p>{search ? 'Try a different title or clear the search.' : showArchivedBooks ? 'Archived ideas stay here until you restore them.' : 'Add one idea you’re exploring. You can change its stage as your research develops.'}</p>{!search && !showArchivedBooks && <button className="secondary-button" type="button" onClick={() => setShowNewBook(true)}>Add your first book</button>}</div>
          )}
          <p className="workspace-footnote">Your book records stay in your private Studio. Book documents remain in Google Drive; this app stores only their links.</p>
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







