import { describe, expect, it } from 'vitest'
import { selectRelease } from '../../scripts/select-release'
import feed from '../fixtures/releases.json'

describe('selectRelease', () => {
  it('takes the newest published version and ignores package repository releases, drafts and core packages', () => {
    const release = selectRelease(feed)
    expect(release.version).toBe('0.4.0')
    expect(release.builds.map((build) => build.name)).toEqual(['Jensen_0.4.0_aarch64.dmg', 'Jensen_0.4.0_amd64.deb', 'Jensen-0.4.0-1.x86_64.rpm'])
  })

  it('fails when no version release exists', () => {
    expect(() => selectRelease([])).toThrow('No published version release exists')
    expect(() => selectRelease({ message: 'rate limited' })).toThrow('did not return a list')
  })
})
