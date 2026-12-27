import { computed, inject, reactive, ref, shallowRef, triggerRef, type InjectionKey } from 'vue'
import { AFTER, BEFORE, highlight, makeRepo, type ReachMode, type Ring } from '../../demo'
import { regionTouches } from '../../lib/appBus'

export type Stage = 'idle' | 'planning' | 'review' | 'revising' | 'building' | 'done' | 'landing' | 'landed'
export type View = 'session' | 'code' | 'graph' | 'pipelines' | 'infra' | 'cost'
export type Page = 'sessions' | 'code' | 'pipelines' | 'infra' | 'cost'
export type Tab = 'chat' | 'plan' | 'diff' | 'insp'
export interface Message { me?: boolean; say?: boolean; tool?: string; text: string }
export interface TermLine { t: string; k: '' | 'ink' | 'refused' }

const RATE_LIMIT = 'services/api/middleware/rate-limit.ts'
const LIMITS_TEST = 'services/api/test/rate-limit.test.ts'
const CONFIG = 'services/api/config.ts'
const SERVER = 'services/api/server.ts'
const SESSION = 'packages/core/auth/session.ts'
const CACHE = 'packages/core/cache.ts'
const QUESTION = 'What breaks if I change money.ts?'

export const BASE_COMMITS = [['chore: update the lockfile', '9b2f7c1'], ['fix: round invoice totals once', '60ad3e4'], ['feat: retry failed webhooks', 'f1c8820'], ['refactor: one session reader for web and api', '2e7d95b'], ['docs: describe the worker queue', '83b10fa'], ['feat: add invoice search', 'c45e6d7'], ['chore: split infra by concern', '17a90ce'], ['feat: first orders page', 'b8f2041']] as const

const fresh = () => ({
  stage: 'idle' as Stage, tab: 'chat' as Tab, msgs: [] as Message[], done: 0, extra: false, busyText: '',
  open: [] as number[], active: null as number | null, edited: {} as Record<number, 'agent' | 'you'>, sel: null as number | null,
  mode: 'impact' as ReachMode, ask: '', matches: null as { name: string; id: number | null; mode: ReachMode }[] | null,
  hoverId: null as number | null, planMs: 0, buildMs: 0, waitMs: 0, tools: 0,
  term: [{ t: 'Try: help, git commit .env, jensen query . "dependents:packages/core/money.ts"', k: '' }] as TermLine[],
})

export function createIde() {
  const repo = shallowRef(makeRepo())
  const root = ref<HTMLElement | null>(null)
  const narrow = ref(false)
  const ring = shallowRef<Ring | null>(null)
  const openedFiles = () => {
    const active = repo.value.byPath[SESSION]!
    return { open: [active, repo.value.byPath[SERVER]!], active }
  }
  const s = reactive({
    view: 'session' as View, page: 'sessions' as Page, hist: 'hist' as 'hist' | 'over', filter: '',
    openRegion: { api: true } as Record<string, boolean>, termOpen: true, termBig: false, wide: false, cmd: '', raining: false,
    ...fresh(), ...openedFiles(),
  })

  let timers: ReturnType<typeof setTimeout>[] = []
  let tourId: ReturnType<typeof setInterval> | undefined
  let followId: ReturnType<typeof setInterval> | undefined
  let tourBound = false
  let handBound = false
  let hand = 0
  let touched = false
  let only = false
  let t0 = 0, t1 = 0, t2 = 0, t3 = 0, blast = 0

  const later = (ms: number, fn: () => void) => { timers.push(setTimeout(fn, ms)) }
  const stop = () => { timers.forEach(clearTimeout); timers = [] }
  const say = (m: Message) => {
    s.msgs = [...s.msgs, m]
    if (m.tool) s.tools++
  }
  const flare = (region: string, count: number) => regionTouches.emit({ region, count })
  const fileAt = (path: string) => repo.value.files[repo.value.byPath[path]!]!

  function light() {
    ring.value?.select(s.sel, s.sel === null ? null : repo.value.reach(s.sel, s.mode))
  }
  function choose(id: number | null, mode: ReachMode = 'impact') {
    s.sel = id
    s.mode = mode
    light()
    if (id !== null) flare(repo.value.files[id]!.region, 10)
  }
  function touch(path: string, note: string) {
    const f = fileAt(path)
    ring.value?.touch(f.id, note, 2100)
    flare(f.region, 6)
  }

  const planState = () => ({
    idle: { t: 'Draft', k: 'draft' }, planning: { t: 'Draft', k: 'draft' }, review: { t: 'Draft', k: 'draft' }, revising: { t: 'Draft', k: 'draft' },
    building: { t: 'In progress', k: 'blue' }, done: { t: 'In progress', k: 'blue' }, landing: { t: 'In progress', k: 'blue' }, landed: { t: 'Done', k: 'green' },
  })[s.stage]
  const inBranch = () => ['building', 'done', 'landing'].includes(s.stage)
  const hasPlan = () => !['idle', 'planning'].includes(s.stage)

  const steps = computed(() => {
    const list = [
      { t: 'Add a token bucket in middleware/rate-limit.ts', path: RATE_LIMIT, text: AFTER[RATE_LIMIT]!, commit: 'feat: add a token bucket middleware', h: '4c1e9d2' },
      { t: 'Read the limits from config.ts', path: CONFIG, text: AFTER[CONFIG]!, commit: 'feat: read the rate limits from config', h: 'a07b3f8' },
      { t: 'Mount it in server.ts, before the session check', path: SERVER, text: AFTER[SERVER]!, commit: 'feat: mount the limiter in front of /v1', h: 'e92d650' },
      { t: 'Cover the burst and the retry header with tests', path: LIMITS_TEST, text: AFTER[LIMITS_TEST]!, commit: 'test: cover the burst and the retry header', h: '71fc0ab' },
    ]
    if (s.extra) list.push({ t: 'Log every refused request with its client', path: RATE_LIMIT, commit: 'feat: log refused requests', h: 'd3580ce',
      text: AFTER[RATE_LIMIT]!.replace('import { now }', 'import { logger } from "@/packages/core/logger"\nimport { now }').replace('      ctx.header("retry', '      logger.warn("rate limited", { client: ctx.ip })\n      ctx.header("retry') })
    return list
  })

  function run() {
    if (s.stage !== 'idle') return
    t0 = Date.now()
    const files = repo.value.files.filter((f) => !f.hidden)
    const links = files.reduce((n, f) => n + f.imports.length, 0)
    blast = repo.value.reach(repo.value.byPath[CACHE]!, 'impact').count
    Object.assign(s, { stage: 'planning', tab: 'chat', sel: null, busyText: 'Reading the map', msgs: [{ me: true, text: 'Rate limit the public API' }] })
    light()
    later(1300, () => say({ say: true, text: 'I will read the map first, then the files this change touches.' }))
    later(3400, () => { say({ tool: 'map', text: `${files.length} files, ${links} imports` }); flare('api', 10) })
    later(5200, () => { say({ tool: 'read', text: SERVER }); touch(SERVER, 'agent is reading') })
    later(7200, () => { say({ tool: 'read', text: CACHE }); touch(CACHE, 'agent is reading') })
    later(9200, () => { const r = repo.value.reach(repo.value.byPath[CACHE]!, 'impact'); say({ tool: 'impact', text: `cache.ts has ${r.count} dependents. Use it, do not edit it.` }) })
    later(11600, () => {
      say({ say: true, text: 'The plan is ready. I will not edit a file until you approve it.' })
      t1 = Date.now()
      Object.assign(s, { stage: 'review', planMs: t1 - t0, busyText: '' })
    })
    later(14200, () => { if (s.stage === 'review') s.tab = 'plan' })
  }

  function requestChange() {
    Object.assign(s, { stage: 'revising', tab: 'chat', busyText: 'Revising the plan' })
    say({ me: true, text: 'Log the requests we refuse, so we can see who is noisy.' })
    later(2400, () => {
      say({ say: true, text: 'Added as a step. Still waiting for your approval.' })
      Object.assign(s, { stage: 'review', extra: true, busyText: '' })
    })
    later(4600, () => { s.tab = 'plan' })
  }

  function approve() {
    if (s.stage !== 'review') return
    const list = steps.value
    t2 = Date.now()
    Object.assign(s, { stage: 'building', waitMs: t2 - t1, busyText: 'Building on rate-limit-public-api', tab: 'plan', hist: 'hist' })
    say({ tool: 'branch', text: 'rate-limit-public-api, in its own worktree' })
    list.forEach((step, i) => {
      const at = 1200 + i * 3400
      later(at, () => {
        const f = fileAt(step.path)
        if (f.hidden) {
          f.hidden = false
          triggerRef(repo)
          ring.value?.rebuild()
        }
        touch(step.path, 'agent is editing')
        say({ tool: 'edit', text: step.path })
      })
      later(at + 2300, () => {
        const id = repo.value.byPath[step.path]!
        repo.value.setText(id, step.text)
        triggerRef(repo)
        ring.value?.rebuild()
        s.done = i + 1
        s.edited = { ...s.edited, [id]: 'agent' }
      })
    })
    later(1200 + list.length * 3400, () => {
      t3 = Date.now()
      say({ say: true, text: 'All the steps are done and committed on the task branch. You can land it now.' })
      Object.assign(s, { stage: 'done', tab: 'chat', buildMs: t3 - t2, busyText: '' })
    })
  }

  function land() {
    if (s.stage !== 'done') return
    Object.assign(s, { stage: 'landing', waitMs: s.waitMs + Date.now() - t3, busyText: 'Running make check in the worktree', tab: 'chat' })
    later(1800, () => say({ tool: 'check', text: 'make check passed' }))
    later(3800, () => say({ tool: 'land', text: 'develop fast-forwarded. Worktree and branch removed.' }))
    later(5400, () => { Object.assign(s, { stage: 'landed', busyText: '' }); flare('api', 12) })
  }

  function reset() {
    stop()
    repo.value = makeRepo()
    const r = ring.value
    if (r) {
      r.repo = repo.value
      r.live = {}
      r.select(null, null)
      r.rebuild()
    }
    Object.assign(s, fresh(), openedFiles(), { page: 'sessions', view: 'session' })
  }

  function openFile(id: number) {
    s.page = 'code'
    s.view = 'code'
    if (!s.open.includes(id)) s.open = [...s.open, id].slice(-5)
    s.active = id
    s.openRegion = { ...s.openRegion, [repo.value.files[id]!.region]: true }
    choose(id, 'impact')
  }
  function closeFile(id: number) {
    const open = s.open.filter((x) => x !== id)
    if (!open.length) return
    s.open = open
    if (s.active === id) openFile(open[open.length - 1]!)
  }
  function edit(text: string) {
    const id = s.active!
    const changed = repo.value.setText(id, text)
    const edited = { ...s.edited }
    if (text === repo.value.original[id]) delete edited[id]
    else edited[id] ??= 'you'
    s.edited = edited
    triggerRef(repo)
    if (changed && ring.value) {
      ring.value.rebuild()
      light()
      ring.value.touch(id, 'imports updated', 1600)
      flare(repo.value.files[id]!.region, 14)
    }
  }

  function doAsk() {
    const q = s.ask.trim() || 'What breaks if I change session.ts?'
    const { mode, ids } = repo.value.ask(q)
    s.ask = q
    s.matches = ids.length
      ? ids.map((id) => ({ name: repo.value.files[id]!.name, id, mode }))
      : [{ name: 'No match. Try a file name.', id: null, mode }]
    if (ids.length) choose(ids[0]!, mode)
  }

  function exec(raw: string) {
    const cmd = raw.trim()
    const out: TermLine[] = [{ t: `$ ${cmd}`, k: 'ink' }]
    const add = (t: string, k: TermLine['k'] = '') => { out.push({ t, k }) }
    const { files, regions } = repo.value
    const names = Object.keys(s.edited).map((i) => files[Number(i)]!.path)
    let m: RegExpMatchArray | null
    if (!cmd) return
    if (cmd === 'clear') { s.term = []; s.cmd = ''; return }
    if (cmd === 'matrix' || cmd === 'cmatrix') { s.raining = true; s.cmd = ''; return }
    if (cmd === 'help') {
      for (const line of ['git status            what changed', 'git commit .env       see the guard refuse it', 'jensen query . "dependents:packages/core/money.ts"', 'jensen plan list', 'matrix                you know what this does', 'clear']) add(line)
    } else if (cmd === 'ls') regions.forEach((r) => add(r.path))
    else if (cmd === 'git status') {
      add(`On branch ${inBranch() ? 'rate-limit-public-api' : 'develop'}`)
      const mine = Object.entries(s.edited).filter(([, by]) => by === 'you').map(([i]) => files[Number(i)]!.path)
      if (mine.length) mine.forEach((n) => add(`  modified: ${n}`, 'ink'))
      else add('nothing to commit, working tree clean')
    } else if (/^git (add|commit).*\.env/.test(cmd)) {
      add('jensen: commit blocked, staged changes contain secrets or junk:', 'refused')
      add('  env-file in .env', 'refused')
    } else if (/^git commit/.test(cmd)) add(names.length ? 'The demo keeps your edits in this page only.' : 'nothing to commit, working tree clean')
    else if (/^git branch -[dD]/.test(cmd)) add('You can run this. An agent is refused on a protected branch.')
    else if ((m = cmd.match(/^jensen query \.? ?"?dependents:([\w./-]+)"?$/))) {
      const target = repo.value.byPath[m[1]!]
      const hits = target !== undefined ? files.filter((f) => !f.hidden && f.imports.includes(target)) : []
      if (target === undefined) add(`no file at ${m[1]}`)
      else if (hits.length) {
        hits.forEach((f) => add(f.path, 'ink'))
        choose(target, 'callers')
      } else add('no file imports it')
    }
    else if (cmd === 'jensen plan list') add(['idle', 'planning'].includes(s.stage) ? 'no plans' : `rate-limit-public-api   ${planState().t.toLowerCase()}`)
    else add(`not in this demo: ${cmd.split(' ')[0]}. Type help.`)
    s.term = [...s.term, ...out].slice(-60)
    s.cmd = ''
  }

  function endTour() {
    clearInterval(tourId)
    tourId = undefined
    tourBound = false
  }

  function startTour() {
    if (tourId || touched || s.stage !== 'idle') return
    let was: Stage | '' = ''
    let since = 0
    let beat = 0
    tourBound = true
    run()
    const restart = () => { beat = 0; was = ''; reset(); later(700, run) }
    tourId = setInterval(() => {
      const stage = s.stage
      if (stage !== was) { was = stage; since = 0; return }
      since += 400
      if (stage === 'review' && since > 9000) approve()
      else if (stage === 'done' && since > 4400) land()
      else if (stage === 'landed') {
        beat += 400
        if (only) { if (beat >= 9000) restart(); return }
        if (beat === 5200) { s.view = 'graph'; s.ask = QUESTION; doAsk() }
        if (beat === 14000) { s.page = 'code'; s.view = 'code'; openFile(repo.value.byPath['services/api/middleware/rate-limit.ts']!) }
        if (beat >= 23200) restart()
      }
    }, 400)
  }

  function follow(what: 'map' | 'plan' | 'build' | 'guard') {
    handBound = true
    if (hand && Date.now() - hand < 20000) return
    clearInterval(followId)
    const stage = s.stage
    const again = ['done', 'landing', 'landed'].includes(stage)
    if (what === 'map') {
      Object.assign(s, { view: 'graph', termBig: false, ask: QUESTION })
      doAsk()
      s.matches = null
      return
    }
    if (what === 'plan' || what === 'build') {
      if (again || (what === 'plan' && stage === 'building')) reset()
      Object.assign(s, { view: 'session', page: 'sessions', termBig: false, tab: stage === 'review' ? 'plan' : 'chat' })
      later(80, run)
      let read = 0
      if (what === 'build') followId = setInterval(() => {
        if (s.stage === 'review') { read += 500; if (read >= 3500) approve() }
        else if (s.stage === 'done') { land(); clearInterval(followId) }
      }, 500)
      return
    }
    const text = 'git commit .env'
    let i = 0
    Object.assign(s, { view: 'code', page: 'code', termOpen: true, termBig: true, cmd: '', term: [{ t: 'An agent is typing.', k: '' }] })
    followId = setInterval(() => {
      i++
      if (i <= text.length) s.cmd = text.slice(0, i)
      else if (i > text.length + 6) { clearInterval(followId); exec(text) }
    }, 70)
  }

  function command(what: string) {
    if (what === 'home') { endTour(); touched = false; only = false; reset(); return }
    if (what === 'tour' || what === 'work') {
      only = what === 'work'
      if (only && !tourId) {
        touched = false
        if (!['idle', 'landed'].includes(s.stage)) { s.page = 'sessions'; s.view = 'session'; return }
        reset()
      }
      startTour()
      return
    }
    if (what === 'map' || what === 'plan' || what === 'build' || what === 'guard') { follow(what); return }
    endTour()
    if (s.wide && what !== 'graph') s.wide = false
    if (what === 'flow') {
      Object.assign(s, { page: 'sessions', view: 'session', tab: s.stage === 'idle' ? 'chat' : 'plan' })
      if (s.stage === 'idle') run()
      if (s.stage === 'landed') { reset(); later(60, run) }
    }
    if (what === 'pipelines' || what === 'infra' || what === 'cost') {
      if (s.stage !== 'idle') reset()
      Object.assign(s, { page: what, view: what, matches: null, ask: '' })
      choose(null)
      return
    }
    if ((what === 'graph' || what === 'edit') && s.stage !== 'idle') reset()
    if (what === 'graph') {
      Object.assign(s, { wide: true, view: 'graph', page: 'sessions', ask: QUESTION })
      doAsk()
      if (narrow.value) s.matches = null
    }
    if (what === 'edit') { s.page = 'code'; s.view = 'code'; openFile(repo.value.byPath[SERVER]!) }
  }

  function takeOver(event: Event) {
    if (tourBound) { touched = true; endTour() }
    if (handBound && event.type === 'pointerdown') { hand = Date.now(); clearInterval(followId) }
  }
  function dispose() {
    endTour()
    clearInterval(followId)
    stop()
  }

  const status = computed(() => ({
    idle: { t: 'Idle', k: 'idle' }, planning: { t: 'Working', k: 'blue' }, revising: { t: 'Working', k: 'blue' }, review: { t: 'Needs input', k: 'wait' },
    building: { t: 'Working', k: 'blue' }, done: { t: 'Needs input', k: 'wait' }, landing: { t: 'Working', k: 'blue' }, landed: { t: 'Finished', k: 'green' },
  })[s.stage])

  const changed = computed(() => Object.entries(s.edited).filter(([, by]) => by === 'agent').map(([id]) => Number(id)))

  const diffs = computed(() => changed.value.map((id) => {
    const { files, original } = repo.value
    const f = files[id]!
    const before = BEFORE[f.path] ? original[id]!.split('\n') : []
    const after = f.text.replace(/\n$/, '').split('\n')
    const lines: { t: string; add: boolean }[] = []
    let j = 0
    let last = -9
    after.forEach((line, i) => {
      if (j < before.length && before[j] === line) { j++; return }
      if (last < i - 1 && i) lines.push({ t: `  ${after[i - 1]}`, add: false })
      lines.push({ t: `+ ${line}`, add: true })
      last = i
    })
    return { id, path: f.path, n: lines.filter((l) => l.add).length, lines }
  }))

  const active = computed(() => {
    const id = s.active
    if (id === null) return null
    const f = repo.value.files[id]!
    return {
      id, path: f.path, code: f.text, lines: highlight(f.text),
      width: `${Math.max(30, ...f.text.split('\n').map((l) => l.length)) + 4}ch`,
      imports: `imports ${f.imports.length}, imported by ${repo.value.reach(id, 'callers').count}`,
    }
  })

  return {
    s, repo, root, narrow, ring, steps, status, changed, diffs, active,
    plan: computed(() => ({
      ...planState(),
      blast: `The limiter reads cache.ts, which has ${(s.stage === 'idle' ? 0 : blast) || repo.value.reach(repo.value.byPath[CACHE]!, 'impact').count} dependents. It only calls it, so none of them change. server.ts has no dependents.`,
      count: `${s.done} / ${steps.value.length} DONE`,
      pct: `${(s.done / steps.value.length) * 100}%`,
    })),
    hasPlan: computed(hasPlan), inBranch: computed(inBranch),
    run, approve, land, reset, requestChange, choose, light, openFile, closeFile, edit, doAsk, exec, command, takeOver, dispose,
  }
}

export type Ide = ReturnType<typeof createIde>
export const IDE: InjectionKey<Ide> = Symbol('ide')
export const useIde = () => inject(IDE)!
