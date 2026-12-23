import { describe, expect, it } from 'vitest'
import { MAX_BUILDS, classifyAsset, handleRelease, selectReleases } from '../api/release'
const release = (date: string, assets: unknown[], extra = {}) => ({ tag_name: `v${date.slice(0, 4)}`, published_at: date, html_url: 'https://github.com/jensen-org/releases/releases/v1', assets, ...extra })
const asset = (name: string, extra = {}) => ({ name, size: 100, browser_download_url: `https://github.com/jensen-org/releases/releases/download/${name}`, ...extra })
describe('release selection', () => {
  it('lists newest first, drops drafts and prefers arm64', () => { const result = selectReleases([release('2020-01-01', [asset('old-aarch64.dmg')]), release('2024-01-01', [asset('new-aarch64.dmg'), asset('new-arm64.dmg', { digest: 'sha256:x' })]), release('2025-01-01', [asset('draft-arm64.dmg')], { draft: true })]) as { status: string; builds: { version: string; assetName: string; digest?: string }[] }; expect(result.status).toBe('available'); expect(result.builds.map((build) => build.version)).toEqual(['v2024', 'v2020']); expect(result.builds[0]).toMatchObject({ assetName: 'new-arm64.dmg', digest: 'sha256:x' }) })
  it('caps the list so the card stays short', () => { const many = Array.from({ length: MAX_BUILDS + 3 }, (_, year) => release(`20${10 + year}-01-01`, [asset('x-arm64.dmg')])); expect((selectReleases(many) as { builds: unknown[] }).builds).toHaveLength(MAX_BUILDS) })
  it('excludes wrong, missing, and malformed assets', () => { expect(selectReleases([release('2024-01-01', [asset('x86_64.dmg')])]).status).toBe('unavailable'); expect(selectReleases([]).status).toBe('unavailable'); expect(selectReleases({}).status).toBe('error') })
  it('rejects upstream fields that are not normalized', () => { expect(selectReleases([release('bad', [asset('x-arm64.dmg')])]).status).toBe('unavailable'); expect(selectReleases([release('2024-01-01', [asset('x-arm64.dmg', { size: 0 })])]).status).toBe('unavailable') })
  it('splits assets across the platforms the card offers', () => { const result = selectReleases([release('2024-01-01', [asset('Jensen-arm64.dmg'), asset('Jensen_amd64.deb'), asset('Jensen.x86_64.rpm'), asset('SHA256SUMS.txt')])]) as { builds: { platform: string; format: string; arch: string }[] }; expect(result.builds.map((build) => `${build.platform}/${build.format}/${build.arch}`)).toEqual(['macos/dmg/arm64', 'linux/deb/x86_64', 'linux/rpm/x86_64']) })
  it('keeps one build per format so a tab never shows the same package twice', () => { const result = selectReleases([release('2024-01-01', [asset('a_amd64.deb'), asset('b_amd64.deb')])]) as { builds: { assetName: string }[] }; expect(result.builds.map((build) => build.assetName)).toEqual(['a_amd64.deb']) })
  it('classifies only the packages the page can offer', () => { expect(classifyAsset('Jensen-arm64.dmg')).toMatchObject({ platform: 'macos', format: 'dmg' }); expect(classifyAsset('Jensen-x86_64.dmg')).toBeNull(); expect(classifyAsset('Jensen.AppImage')).toBeNull(); expect(classifyAsset('notes.txt')).toBeNull() })
  it('still refuses an asset hosted away from github', () => { expect(selectReleases([release('2024-01-01', [asset('x_amd64.deb', { browser_download_url: 'https://evil.example/x_amd64.deb' })])]).status).toBe('unavailable') })
})
describe('release handler', () => {
  const get = (method = 'GET') => new Request('https://site.test/api/release', { method })
  const body = async (response: Response) => (await response.json()) as { code?: string; status: string }
  it('refuses other methods and never caches a failure', async () => {
    const method = await handleRelease(get('POST'))
    expect(method.status).toBe(405)
    expect(method.headers.get('Cache-Control')).toBe('no-store')
    globalThis.fetch = (async () => ({ ok: false, status: 429 })) as unknown as typeof fetch
    const limited = await handleRelease(get())
    expect((await body(limited)).code).toBe('RATE_LIMITED')
    expect(limited.headers.get('Cache-Control')).toBe('no-store')
  })
  it('caches a good answer and sends the token only when one is set', async () => {
    let sent: Record<string, string> = {}
    globalThis.fetch = (async (_url: string, init: { headers: Record<string, string> }) => { sent = init.headers; return { ok: true, json: async () => [release('2024-01-01', [asset('x-arm64.dmg')])] } }) as unknown as typeof fetch
    const ok = await handleRelease(get(), 'secret')
    expect((await body(ok)).status).toBe('available')
    expect(ok.headers.get('Cache-Control')).toContain('stale-while-revalidate')
    expect(ok.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(sent.Authorization).toBe('Bearer secret')
    await handleRelease(get())
    expect(sent.Authorization).toBeUndefined()
  })
  it('reports malformed JSON and a rejected fetch without caching them', async () => {
    globalThis.fetch = (async () => ({ ok: true, json: async () => ({ nope: true }) })) as unknown as typeof fetch
    const malformed = await handleRelease(get())
    expect((await body(malformed)).code).toBe('MALFORMED_RESPONSE')
    expect(malformed.headers.get('Cache-Control')).toBe('no-store')
    globalThis.fetch = (async () => { throw new Error('network') }) as unknown as typeof fetch
    expect((await body(await handleRelease(get()))).code).toBe('UPSTREAM_UNAVAILABLE')
  })
})
