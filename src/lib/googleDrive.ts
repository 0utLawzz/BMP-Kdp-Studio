const driveScope = 'https://www.googleapis.com/auth/drive.file'
const folderMimeType = 'application/vnd.google-apps.folder'

type TokenResponse = { access_token?: string; expires_in?: number; error?: string }
type DriveTokenClient = { requestAccessToken: (options?: { prompt?: string }) => void }
type PickerDocument = { id: string; name: string; mimeType: string; url?: string; parentId?: string }
type PickerResponse = { action: string; docs?: PickerDocument[] }

declare global {
  interface Window {
    google?: {
      accounts?: { oauth2?: { initTokenClient: (options: { client_id: string; scope: string; callback: (response: TokenResponse) => void }) => DriveTokenClient } }
      picker?: {
        PickerBuilder: new () => {
          addView: (view: unknown) => unknown
          setOAuthToken: (token: string) => unknown
          setDeveloperKey: (key: string) => unknown
          setAppId: (id: string) => unknown
          setCallback: (callback: (response: PickerResponse) => void) => unknown
          build: () => { setVisible: (visible: boolean) => void }
        }
        ViewId: { FOLDERS: string; DOCS: string }
        DocsView: new (viewId: string) => {
          setSelectFolderEnabled: (enabled: boolean) => unknown
          setIncludeFolders: (included: boolean) => unknown
          setParent: (folderId: string) => unknown
        }
        Action: { PICKED: string; CANCEL: string }
      }
    }
    gapi?: { load: (api: string, callback: { callback: () => void; onerror?: () => void }) => void }
  }
}

export type DriveItem = {
  id: string
  name: string
  mimeType: string
  webViewLink: string
  parentId: string | null
}

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
const apiKey = import.meta.env.VITE_GOOGLE_API_KEY
const projectNumber = import.meta.env.VITE_GOOGLE_CLOUD_PROJECT_NUMBER
let tokenClient: DriveTokenClient | null = null
let currentToken: string | null = null
let tokenExpiresAt = 0
let pickerReady: Promise<void> | null = null

export const driveConfigured = Boolean(clientId && apiKey && projectNumber)

function loadScript(src: string, id: string): Promise<void> {
  if (document.getElementById(id)) return new Promise((resolve, reject) => {
    const script = document.getElementById(id) as HTMLScriptElement
    if (script.dataset.loaded === 'true') resolve()
    else if (script.dataset.failed === 'true') reject(new Error('A required Google library could not load.'))
    else {
      script.addEventListener('load', () => resolve(), { once: true })
      script.addEventListener('error', () => reject(new Error('A required Google library could not load.')), { once: true })
    }
  })
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.id = id
    script.src = src
    script.async = true
    script.defer = true
    script.onload = () => { script.dataset.loaded = 'true'; resolve() }
    script.onerror = () => { script.dataset.failed = 'true'; reject(new Error('A required Google library could not load.')) }
    document.head.appendChild(script)
  })
}

export async function prepareDrive(): Promise<void> {
  if (!driveConfigured) return
  await Promise.all([
    loadScript('https://accounts.google.com/gsi/client', 'google-identity-services'),
    loadScript('https://apis.google.com/js/api.js', 'google-picker-api'),
  ])
}

function requestDriveToken(): Promise<string> {
  if (currentToken && Date.now() < tokenExpiresAt - 60_000) return Promise.resolve(currentToken)
  const oauth = window.google?.accounts?.oauth2
  if (!oauth || !clientId) return Promise.reject(new Error('Google sign-in library is not ready.'))
  return new Promise((resolve, reject) => {
    tokenClient = oauth.initTokenClient({
      client_id: clientId,
      scope: driveScope,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error || 'Google Drive access was not granted.'))
          return
        }
        currentToken = response.access_token
        tokenExpiresAt = Date.now() + (response.expires_in ?? 3600) * 1000
        resolve(response.access_token)
      },
    })
    tokenClient.requestAccessToken({ prompt: currentToken ? '' : 'select_account' })
  })
}

async function ensurePicker(): Promise<void> {
  if (window.google?.picker && window.gapi) return
  if (!pickerReady) pickerReady = new Promise((resolve, reject) => {
    const gapi = window.gapi
    if (!gapi) { reject(new Error('Google Picker did not load.')); return }
    gapi.load('picker', { callback: resolve, onerror: () => reject(new Error('Google Picker did not load.')) })
  })
  await pickerReady
  if (!window.google?.picker) throw new Error('Google Picker did not load.')
}

export async function pickDriveItem(options: { parentId?: string; foldersOnly?: boolean } = {}): Promise<DriveItem | null> {
  const tokenPromise = requestDriveToken()
  await ensurePicker()
  const accessToken = await tokenPromise
  const pickerApi = window.google?.picker
  if (!pickerApi || !apiKey || !projectNumber) throw new Error('Google Drive setup is incomplete.')
  return new Promise((resolve) => {
    const view = new pickerApi.DocsView(options.foldersOnly ? pickerApi.ViewId.FOLDERS : pickerApi.ViewId.DOCS)
    view.setIncludeFolders(Boolean(options.foldersOnly))
    if (options.foldersOnly) view.setSelectFolderEnabled(true)
    if (options.parentId) view.setParent(options.parentId)
    const builder = new pickerApi.PickerBuilder()
    builder.addView(view)
    builder.setOAuthToken(accessToken)
    builder.setDeveloperKey(apiKey)
    builder.setAppId(projectNumber)
    builder.setCallback((response) => {
      if (response.action === pickerApi.Action.CANCEL) { resolve(null); return }
      const doc = response.docs?.[0]
      if (response.action !== pickerApi.Action.PICKED || !doc) { resolve(null); return }
      resolve({
        id: doc.id,
        name: doc.name,
        mimeType: doc.mimeType,
        webViewLink: doc.url || `https://drive.google.com/open?id=${encodeURIComponent(doc.id)}`,
        parentId: doc.parentId ?? options.parentId ?? null,
      })
    })
    builder.build().setVisible(true)
  })
}

export async function createDriveFolder(name: string, parentId: string): Promise<DriveItem> {
  const accessToken = await requestDriveToken()
  const response = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,webViewLink,parents', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, mimeType: folderMimeType, parents: [parentId] }),
  })
  if (!response.ok) throw new Error(`Google Drive could not create the folder (${response.status}).`)
  const file = await response.json() as { id: string; name: string; mimeType: string; webViewLink?: string; parents?: string[] }
  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    webViewLink: file.webViewLink || `https://drive.google.com/drive/folders/${encodeURIComponent(file.id)}`,
    parentId: file.parents?.[0] ?? parentId,
  }
}

