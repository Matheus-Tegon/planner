// Lê uma release do GitHub e diz o que este aparelho deve fazer. Só cálculo, para poder testar.
const parts = v => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v || '')?.slice(1).map(Number)
export function compare (a, b) {
  const x = parts(a); const y = parts(b)
  if (!x || !y) return 0
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]
  return 0
}

/**
 * current: versão das telas em uso. shell: versão instalada pela loja/APK/IPA.
 * Retorna null, ou { kind: 'inside' | 'apk' | 'computer', version, notes, url, checksum }.
 */
export function choose (release, { platform, current, shell }) {
  const version = parts(release?.tag_name)?.join('.')
  if (!version || release.draft || release.prerelease || compare(version, current) <= 0) return null
  const assets = release.assets || []
  const base = { version, notes: (release.body || '').trim(), page: release.html_url }
  const web = assets.map(a => ({ a, m: /^planner-web-(.+)-min(.+)\.zip$/.exec(a.name) })).find(x => x.m && x.m[1] === version)
  if (!web) return null // o GitHub ainda está gerando os arquivos
  if (compare(shell, web.m[2]) >= 0) {
    const checksum = /^sha256:([0-9a-f]{64})$/.exec(web.a.digest || '')?.[1]
    return checksum ? { ...base, kind: 'inside', url: web.a.browser_download_url, checksum } : null
  }
  const file = assets.find(a => a.name === `Planner-${version}.${platform === 'android' ? 'apk' : 'ipa'}`)
  return file ? { ...base, kind: platform === 'android' ? 'apk' : 'computer', url: file.browser_download_url } : null
}
