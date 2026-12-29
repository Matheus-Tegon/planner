import { Capacitor } from '@capacitor/core'
import { App as Phone } from '@capacitor/app'
import { CapacitorUpdater } from '@capgo/capacitor-updater'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { FileTransfer } from '@capacitor/file-transfer'
import { FileOpener } from '@capacitor-community/file-opener'
import { choose } from './release.js'

export const VERSION = __APP_VERSION__
const REPO = __REPO__
const HOUR = 36e5
export const canUpdate = Capacitor.isNativePlatform() && !!REPO

/** Avisa que esta versão abriu bem. Sem isso, o app volta sozinho para a anterior. */
export const markHealthy = () => Capacitor.isNativePlatform() && CapacitorUpdater.notifyAppReady().catch(() => {})

/** manual = pedido em Ajustes: ignora o intervalo e o "Depois". */
export async function check ({ manual = false } = {}) {
  if (!canUpdate) return null
  const now = Date.now()
  if (!manual && now - (+localStorage.getItem('up.checked') || 0) < HOUR) return null
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' })
  if (r.status === 404) return null // nenhuma release ainda
  if (!r.ok) throw new Error('GitHub respondeu ' + r.status)
  localStorage.setItem('up.checked', now)
  const { version: shell } = await Phone.getInfo()
  const found = choose(await r.json(), { platform: Capacitor.getPlatform(), current: VERSION, shell })
  if (!found) return null
  const later = JSON.parse(localStorage.getItem('up.later') || 'null')
  if (!manual && later?.version === found.version && now < later.until) return null
  return found
}
export const postpone = version => localStorage.setItem('up.later', JSON.stringify({ version, until: Date.now() + 24 * HOUR }))

export async function install (update, onProgress) {
  if (update.kind === 'inside') {
    const l = await CapacitorUpdater.addListener('download', e => onProgress(e.percent))
    try {
      const bundle = await CapacitorUpdater.download({ url: update.url, version: update.version, checksum: update.checksum })
      await CapacitorUpdater.set({ id: bundle.id }) // recarrega o app já na versão nova
    } finally { l.remove() }
  } else if (update.kind === 'apk') {
    const { uri } = await Filesystem.getUri({ path: `Planner-${update.version}.apk`, directory: Directory.Cache })
    const l = await FileTransfer.addListener('progress', e => e.lengthComputable && onProgress(Math.round(100 * e.bytes / e.contentLength)))
    try { await FileTransfer.downloadFile({ url: update.url, path: uri, progress: true }) } finally { l.remove() }
    await FileOpener.open({ filePath: uri, contentType: 'application/vnd.android.package-archive', openWithDefault: true })
  }
}
