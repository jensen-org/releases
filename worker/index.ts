import { RELEASE_CACHE, handleRelease } from '../api/release'

interface Env {
  ASSETS: Fetcher
  GITHUB_TOKEN?: string
}

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url)
    if (url.pathname !== '/api/release') return env.ASSETS.fetch(request)
    const key = new Request(url.toString())
    if (request.method === 'GET') {
      const hit = await caches.default.match(key)
      if (hit) return hit
    }
    const response = await handleRelease(request, env.GITHUB_TOKEN)
    if (request.method === 'GET' && response.headers.get('Cache-Control') === RELEASE_CACHE) context.waitUntil(caches.default.put(key, response.clone()))
    return response
  },
} satisfies ExportedHandler<Env>
