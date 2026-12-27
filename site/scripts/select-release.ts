import semver from 'semver'
import type { Release } from '../src/types.ts'

interface FeedRelease {
  tag_name: string
  draft: boolean
  published_at: string
  html_url: string
  assets: { name: string; size: number; browser_download_url: string }[]
}

const FORMATS = ['dmg', 'deb', 'rpm'] as const

export function selectRelease(feed: unknown): Release {
  if (!Array.isArray(feed)) throw new Error('GitHub releases lookup did not return a list')
  const latest = (feed as FeedRelease[])
    .filter((release) => !release.draft && semver.valid(release.tag_name))
    .sort((a, b) => semver.rcompare(a.tag_name, b.tag_name))[0]
  if (!latest) throw new Error('No published version release exists')
  const builds = FORMATS.flatMap((format) => {
    const asset = latest.assets.find((entry) => entry.name.endsWith(`.${format}`) && /^jensen[_-]\d/i.test(entry.name))
    return asset ? [{ format, name: asset.name, size: asset.size, url: asset.browser_download_url }] : []
  })
  if (!builds.length) throw new Error(`Release ${latest.tag_name} has no installable build`)
  return { version: semver.valid(latest.tag_name)!, publishedAt: latest.published_at, url: latest.html_url, builds }
}
