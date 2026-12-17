#!/usr/bin/env node
// Workflow state machine: scripts own the state, agents only deliver reports.
//
//   node scripts/workflow.mjs review start <change> --ac <AC,AC|all> [--base <ref>] [--exclude <path,path>]
//   node scripts/workflow.mjs review checks      lint, typecheck, e2e
//   node scripts/workflow.mjs review begin       freeze the code: manifest, diff, hash
//   node scripts/workflow.mjs review collect     check the reports, build review.md
//   node scripts/workflow.mjs review decide SPEC-1=popraw "TECH-1=odrzuc:reason" rest=odloz
//   node scripts/workflow.mjs review status | cancel
//   node scripts/workflow.mjs review report      hook of the reviewers (hook JSON on stdin)
//
// State lives in .workflow/review/<change>-<n>/ and is ignored by git.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const RUNS = join(ROOT, '.workflow', 'review')
const CHECK = join(ROOT, '.claude', 'hooks', 'check.mjs')
const RULES = JSON.parse(readFileSync(join(ROOT, '.claude', 'hooks', 'rules.json'), 'utf8'))

const REVIEWERS = { 'review-spec': 'SPEC', 'review-tech': 'TECH', 'review-security': 'SEC' }
const SEVERITIES = ['blokujaca', 'wazna', 'drobna']
const BASIS = ['fakt', 'zalozenie']
const VERDICTS = ['spelnione', 'czesciowo', 'niespelnione', 'nieustalone']
const DECISIONS = ['popraw', 'odrzuc', 'odloz']

class WorkflowError extends Error {}

// ─── State machine ──────────────────────────────────────────────────────────

const TRANSITIONS = {
  prepared: { checks: 'checked', cancel: 'cancelled' },
  checked: { begin: 'reviewing', cancel: 'cancelled' },
  reviewing: { collect: 'triage', cancel: 'cancelled' },
  triage: { decide: 'closed', cancel: 'cancelled' },
  closed: {},
  cancelled: {},
}

const GUARDS = {
  collect(state, { hash, reports }) {
    if (hash !== state.hash) {
      throw new WorkflowError('Kod zmienił się w trakcie review. Użyj cancel i zacznij nowy przebieg.')
    }
    const missing = Object.keys(REVIEWERS).filter((agent) => !reports[agent])
    if (missing.length > 0) throw new WorkflowError(`Brak poprawnego raportu: ${missing.join(', ')}.`)
  },
  decide(state, { decisions }) {
    const ids = state.findings.map((finding) => finding.id)
    const unknown = Object.keys(decisions).filter((id) => !ids.includes(id))
    if (unknown.length > 0) throw new WorkflowError(`Nieznane uwagi: ${unknown.join(', ')}.`)
    const open = ids.filter((id) => !decisions[id])
    if (open.length > 0) throw new WorkflowError(`Brak decyzji dla: ${open.join(', ')}.`)
  },
}

/** Pure: returns the next state or throws, never touches files. */
function reduce(state, event) {
  const allowed = TRANSITIONS[state.phase]
  const phase = allowed[event.type]
  if (!phase) {
    const next = Object.keys(allowed).join(', ') || 'brak (przebieg zakończony)'
    throw new WorkflowError(`„${event.type}” nie pasuje do fazy „${state.phase}”. Możliwe kroki: ${next}.`)
  }
  GUARDS[event.type]?.(state, event)
  const { type, at, save = {} } = event
  return { ...state, ...save, phase, history: [...state.history, { type, at, phase }] }
}

// ─── Storage ────────────────────────────────────────────────────────────────

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))
const writeJson = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)

function loadRuns() {
  if (!existsSync(RUNS)) return []
  return readdirSync(RUNS)
    .map((id) => join(RUNS, id))
    .filter((dir) => existsSync(join(dir, 'state.json')))
    .map((dir) => ({ dir, state: readJson(join(dir, 'state.json')) }))
}

const findActive = () => loadRuns().find(({ state }) => Object.keys(TRANSITIONS[state.phase]).length > 0)

function requireActive() {
  const run = findActive()
  if (!run) throw new WorkflowError('Nie ma otwartego review. Zacznij od: review start <zmiana> --ac <lista|all>.')
  return run
}

function apply(run, event) {
  const state = reduce(run.state, { ...event, at: new Date().toISOString() })
  writeJson(join(run.dir, 'state.json'), state)
  return { ...run, state }
}

// ─── Git and code ───────────────────────────────────────────────────────────

// Only the listed code paths are ever passed to git, never the whole repository
const diffPaths = (exclude) => [
  ...RULES.codePaths.filter((path) => path !== 'package-lock.json'),
  ...exclude.map((path) => `:(exclude)${path}`),
]

const git = (...args) =>
  execFileSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
const gitList = (...args) =>
  git(...args)
    .split('\0')
    .filter(Boolean)

function runCheck(...args) {
  const result = spawnSync(process.execPath, [CHECK, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  if (result.status !== 0) throw new WorkflowError(`check.mjs ${args[0]} nie zadziałał.`)
  return result.stdout.trim()
}

const codeHash = () => runCheck('hash')

// ─── Reports ────────────────────────────────────────────────────────────────

const isCode = (file) => RULES.codePaths.some((path) => (path.endsWith('/') ? file.startsWith(path) : file === path))

/** Returns a problem description or null. Accepts `path:line`. */
function checkReference(reference) {
  const match = /^([^:]+):(\d+)(?:-\d+)?$/.exec(reference ?? '')
  if (!match) return `„${reference}” nie ma postaci plik:linia`
  const [, file, line] = match
  if (file.includes('..') || !isCode(file)) return `„${file}” nie jest plikiem kodu projektu`
  const path = join(ROOT, file)
  if (!existsSync(path) || !statSync(path).isFile()) return `plik „${file}” nie istnieje`
  const lines = readFileSync(path, 'utf8').split('\n').length
  if (Number(line) < 1 || Number(line) > lines) return `„${file}” ma ${lines} linii, podano ${line}`
  return null
}

function parseReport(message) {
  const blocks = [...message.matchAll(/```json\s*\n([\s\S]*?)\n```/g)]
  if (blocks.length !== 1)
    throw new WorkflowError(`Raport ma zawierać dokładnie jeden blok \`\`\`json, jest ${blocks.length}.`)
  try {
    return JSON.parse(blocks[0][1])
  } catch (error) {
    throw new WorkflowError(`Blok json jest niepoprawny: ${error.message}`)
  }
}

function validateReport(agent, report, scope) {
  const problems = []
  const requireText = (value, name) => {
    if (typeof value !== 'string' || !value.trim()) problems.push(`${name}: brak tekstu`)
  }
  const requireOneOf = (value, options, name) => {
    if (!options.includes(value)) problems.push(`${name}: „${value}”, dozwolone: ${options.join(', ')}`)
  }
  const requireReference = (value, name) => {
    const problem = checkReference(value)
    if (problem) problems.push(`${name}: ${problem}`)
  }

  requireText(report.summary, 'summary')
  for (const key of ['checked', 'notChecked', 'findings']) {
    if (!Array.isArray(report[key])) problems.push(`${key}: ma być tablicą (może być pusta, poza checked)`)
  }
  if (Array.isArray(report.checked) && report.checked.length === 0) problems.push('checked: podaj, co sprawdzono')

  for (const [index, finding] of (Array.isArray(report.findings) ? report.findings : []).entries()) {
    const name = `findings[${index}]`
    requireOneOf(finding.severity, SEVERITIES, `${name}.severity`)
    requireOneOf(finding.basis, BASIS, `${name}.basis`)
    requireReference(finding.ref, `${name}.ref`)
    for (const key of ['title', 'problem', 'suggestion']) requireText(finding[key], `${name}.${key}`)
  }

  if (agent === 'review-spec') {
    const rows = Array.isArray(report.ac) ? report.ac : []
    const missing = scope.filter((id) => !rows.some((row) => row.id === id))
    if (missing.length > 0) problems.push(`ac: brak oceny dla ${missing.join(', ')}`)
    for (const row of rows) {
      const name = `ac ${row.id}`
      requireOneOf(row.verdict, VERDICTS, `${name}.verdict`)
      if (typeof row.testVerifies !== 'boolean') problems.push(`${name}.testVerifies: ma być true albo false`)
      for (const key of ['code', 'test']) if (row[key] !== null) requireReference(row[key], `${name}.${key}`)
      if (row.verdict === 'spelnione' && !row.code) problems.push(`${name}: „spelnione” wymaga dowodu w code`)
      if (row.testVerifies && !row.test) problems.push(`${name}: testVerifies=true wymaga wskazania testu`)
    }
  }
  return problems
}

// ─── Documents ──────────────────────────────────────────────────────────────

const cell = (value) =>
  String(value ?? '')
    .replaceAll('|', '\\|')
    .replace(/\s*\n\s*/g, ' ')
const table = (header, rows) =>
  [header, header.map(() => '---'), ...rows].map((row) => `| ${row.map(cell).join(' | ')} |`).join('\n')

function renderManifest(state, { tracked, untracked, checks, outOfScope }) {
  const status = Object.entries(checks).map(([name, check]) => [name, check.status])
  const failed = Object.entries(checks).filter(([, check]) => check.status !== 'passed')
  return `# Review: ${state.change}

Baza: \`${state.base}\` · HEAD: \`${state.head}\` · kod zamrożony na czas review

## Co się zmieniło

Diff: \`.workflow/review/${state.id}/diff.patch\`. Zmienione pliki czytaj w całości, nie tylko w diffie.

${tracked.map((line) => `- \`${line}\``).join('\n') || '- brak'}

**Pominięte, należą do innej pracy:** ${state.exclude.join(', ') || 'brak'}

**Nowe pliki spoza gita (nie ma ich w diffie):**

${untracked.map((file) => `- \`${file}\``).join('\n') || '- brak'}

## Wyniki sprawdzeń

${table(['Sprawdzenie', 'Wynik'], status)}

Test oznaczony \`test.fail\` (znany błąd) liczy się jako zaliczony.
${failed.map(([name, check]) => `\n**${name}, koniec logu:**\n\n\`\`\`\n${check.summary}\n\`\`\`\n`).join('')}
## Zakres (dla review-spec)

Specyfikacja: \`docs/spec/zmiany/${state.change}.md\`

- **Oceń:** ${state.ac.join(', ')}
- **Poza zakresem, nie zgłaszaj jako braków:** ${outOfScope.join(', ') || 'brak'}
`
}

function renderReview(state, reports) {
  const decisions = state.decisions ?? {}
  const findings = state.findings.map((finding) => [
    finding.id,
    finding.severity,
    finding.ref,
    `${finding.title}${finding.known ? ` (${finding.known})` : ''}`,
    finding.basis,
    decisions[finding.id] ? Object.values(decisions[finding.id]).filter(Boolean).join(': ') : '',
  ])
  const details = state.findings.map(
    (finding) => `### ${finding.id} ${finding.title}

\`${finding.ref}\` · ${finding.severity} · ${finding.basis}${finding.ac ? ` · ${finding.ac}` : ''}

${finding.problem}

**Propozycja:** ${finding.suggestion}
`,
  )
  const ac = reports['review-spec'].ac.map((row) => [
    row.id,
    row.verdict,
    row.code ?? 'brak',
    row.test ?? 'brak',
    row.testVerifies ? 'tak' : 'nie',
    row.note,
  ])
  const notes = Object.entries(reports).map(
    ([agent, report]) => `### ${agent}

${report.summary}

- **Sprawdzono:** ${report.checked.join('; ')}
- **Nie sprawdzono:** ${report.notChecked.join('; ') || 'brak'}
`,
  )
  return `# Wynik review: ${state.change}

Przebieg \`${state.id}\` · faza: ${state.phase} · uwag: ${state.findings.length}

## Uwagi

${findings.length > 0 ? table(['ID', 'Waga', 'Miejsce', 'Uwaga', 'Podstawa', 'Decyzja'], findings) : 'Brak uwag.'}

## Kryteria akceptacji

${table(['AC', 'Werdykt', 'Kod', 'Test', 'Test sprawdza „Wtedy”', 'Uwaga'], ac)}

## Szczegóły

${details.join('\n')}
## Podsumowania

${notes.join('\n')}`
}

// ─── Commands ───────────────────────────────────────────────────────────────

function readOptions(args) {
  const options = {}
  const rest = []
  for (let index = 0; index < args.length; index += 1) {
    if (args[index].startsWith('--')) options[args[index].slice(2)] = args[(index += 1)]
    else rest.push(args[index])
  }
  return { options, rest }
}

function specCriteria(change) {
  const file = join(ROOT, 'docs', 'spec', 'zmiany', `${change}.md`)
  if (!existsSync(file)) throw new WorkflowError(`Brak specyfikacji docs/spec/zmiany/${change}.md.`)
  return [...readFileSync(file, 'utf8').matchAll(/^\|\s*(AC-[A-Z]+\d+-\d+)\s*\|/gm)].map((match) => match[1])
}

function start(args) {
  const { options, rest } = readOptions(args)
  const [change] = rest
  if (!change || !/^[\w-]+$/.test(change) || !options.ac) {
    throw new WorkflowError('Użycie: review start <zmiana> --ac <lista AC|all> [--base <ref>] [--exclude <ścieżki>]')
  }
  const active = findActive()
  if (active) throw new WorkflowError(`Otwarty jest przebieg ${active.state.id} (faza ${active.state.phase}).`)

  const criteria = specCriteria(change)
  const ac = options.ac === 'all' ? criteria : options.ac.split(',').map((id) => id.trim())
  const unknown = ac.filter((id) => !criteria.includes(id))
  if (unknown.length > 0) throw new WorkflowError(`Nie ma w specyfikacji: ${unknown.join(', ')}.`)

  const base = git('rev-parse', '--short', options.base ?? git('merge-base', 'main', 'HEAD').trim()).trim()
  const exclude = (options.exclude ?? '').split(',').filter(Boolean)
  const changed = gitList('diff', '--name-only', '-z', base, '--', ...diffPaths(exclude))
  const untracked = gitList('ls-files', '--others', '--exclude-standard', '-z', '--', ...diffPaths(exclude))
  if (changed.length + untracked.length === 0) throw new WorkflowError(`Brak zmian w kodzie względem ${base}.`)

  const number = loadRuns().filter(({ state }) => state.change === change).length + 1
  const id = `${change}-${number}`
  const dir = join(RUNS, id)
  mkdirSync(join(dir, 'reports'), { recursive: true })
  const at = new Date().toISOString()
  const state = {
    id,
    change,
    base,
    ac,
    exclude,
    phase: 'prepared',
    history: [{ type: 'start', at, phase: 'prepared' }],
  }
  writeJson(join(dir, 'state.json'), state)
  console.log(
    `Przebieg ${id}: baza ${base}, plików ${changed.length + untracked.length}, AC ${ac.length}. Dalej: checks.`,
  )
}

function checks() {
  const run = requireActive()
  // Refuse before the slow part, the transition itself happens after it
  reduce(run.state, { type: 'checks' })
  runCheck('full', run.dir)
  const { checks: results } = readJson(join(run.dir, 'checks.json'))
  apply(run, { type: 'checks' })
  for (const [name, check] of Object.entries(results)) console.log(`${name}: ${check.status}`)
  console.log('Dalej: begin.')
}

function begin() {
  const run = requireActive()
  reduce(run.state, { type: 'begin' })
  const { hash: checkedHash, checks: results } = readJson(join(run.dir, 'checks.json'))
  const hash = codeHash()
  if (hash !== checkedHash) throw new WorkflowError('Kod zmienił się po checks. Użyj cancel i zacznij nowy przebieg.')

  const { base, change, ac, exclude } = run.state
  const paths = diffPaths(exclude)
  writeFileSync(join(run.dir, 'diff.patch'), git('diff', base, '--', ...paths))
  const tracked = git('diff', '--name-status', base, '--', ...paths)
    .trim()
    .split('\n')
    .filter(Boolean)
  const untracked = gitList('ls-files', '--others', '--exclude-standard', '-z', '--', ...paths)
  const outOfScope = specCriteria(change).filter((id) => !ac.includes(id))
  const head = git('rev-parse', '--short', 'HEAD').trim()
  const next = apply(run, { type: 'begin', save: { hash, head } })
  const facts = { tracked: tracked.map((line) => line.replaceAll('\t', ' ')), untracked, checks: results, outOfScope }
  writeFileSync(join(run.dir, 'manifest.md'), renderManifest(next.state, facts))
  console.log(`Kod zamrożony. Manifest: .workflow/review/${run.state.id}/manifest.md`)
  console.log(`Uruchom naraz: ${Object.keys(REVIEWERS).join(', ')}. Potem: collect.`)
}

const reportFile = (run, agent) => join(run.dir, 'reports', `${agent}.json`)

// Reviewers finish in parallel, so the hook writes only their own files and never state.json.
// In auto mode an agent ends with the SubagentHandback tool (PreToolUse), otherwise with a message (SubagentStop).
function report() {
  const input = JSON.parse(readFileSync(0, 'utf8'))
  const agent = input.agent_type
  const agentId = input.agent_id ?? null
  const run = findActive()
  if (!REVIEWERS[agent] || run?.state.phase !== 'reviewing') return

  const file = reportFile(run, agent)
  const isHandback = input.hook_event_name === 'PreToolUse'
  // Both events can fire for one agent, the handed-back report is the one that counts
  if (!isHandback && existsSync(file) && readJson(file).agentId === agentId) return

  const message = (isHandback ? input.tool_input?.message : input.last_assistant_message) ?? ''
  let problems
  let content
  try {
    if (!message) throw new WorkflowError('Hook nie dostał treści raportu.')
    content = parseReport(message)
    problems = validateReport(agent, content, run.state.ac)
  } catch (error) {
    if (!(error instanceof WorkflowError)) throw error
    problems = [error.message]
  }

  if (problems.length === 0) {
    writeJson(file, { valid: true, agentId, report: content })
    return
  }
  const rejectedFile = join(run.dir, 'reports', `${agent}.rejected.json`)
  const isRepeated = existsSync(rejectedFile) && readJson(rejectedFile).agentId === agentId
  if (!isRepeated) {
    writeJson(rejectedFile, { agentId, problems, message })
    process.stderr.write(`Raport odrzucony. Popraw i odeślij cały raport jeszcze raz:\n- ${problems.join('\n- ')}\n`)
    process.exitCode = 2
    return
  }
  // Second failure: let the agent stop, collect will name the reviewer
  writeJson(file, { valid: false, agentId, problems, message })
}

function collect() {
  const run = requireActive()
  const reports = {}
  for (const agent of Object.keys(REVIEWERS)) {
    if (!existsSync(reportFile(run, agent))) continue
    const saved = readJson(reportFile(run, agent))
    if (saved.valid) reports[agent] = saved.report
    else console.log(`${agent}: raport niepoprawny\n- ${saved.problems.join('\n- ')}`)
  }
  const findings = Object.entries(reports)
    .flatMap(([agent, { findings: items }]) =>
      items.map((finding, index) => ({ id: `${REVIEWERS[agent]}-${index + 1}`, ...finding })),
    )
    .sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity))
  const next = apply(run, { type: 'collect', hash: codeHash(), reports, save: { findings } })
  writeFileSync(join(run.dir, 'review.md'), renderReview(next.state, reports))
  console.log(`Uwag: ${findings.length}. Zestawienie: .workflow/review/${run.state.id}/review.md. Dalej: decide.`)
}

function parseDecisions(args, findings) {
  const decisions = {}
  let rest
  for (const arg of args) {
    const match = /^([\w-]+)=([a-z]+)(?::([\s\S]+))?$/.exec(arg)
    if (!match || !DECISIONS.includes(match[2])) {
      throw new WorkflowError(`Nie rozumiem „${arg}”. Postać: ID=${DECISIONS.join('|')}[:powód].`)
    }
    const [, id, decision, reason] = match
    if (id === 'rest') rest = { decision, reason }
    else decisions[id] = { decision, reason }
  }
  if (rest) for (const { id } of findings) decisions[id] ??= rest
  return decisions
}

function decide(args) {
  const run = requireActive()
  const decisions = parseDecisions(args, run.state.findings ?? [])
  const next = apply(run, { type: 'decide', decisions, save: { decisions } })
  const reports = Object.fromEntries(
    Object.keys(REVIEWERS).map((agent) => [agent, readJson(reportFile(run, agent)).report]),
  )
  writeFileSync(join(run.dir, 'review.md'), renderReview(next.state, reports))
  console.log(`Review zamknięte. Do docs/impl/${run.state.change}.md:\n`)
  const rows = next.state.findings.map((finding) => {
    const { decision, reason } = decisions[finding.id]
    return [finding.id, finding.severity, finding.ref, finding.title, decision, reason]
  })
  console.log(table(['ID', 'Waga', 'Miejsce', 'Uwaga', 'Decyzja', 'Powód'], rows))
}

function status() {
  const run = findActive()
  if (!run) {
    console.log('Nie ma otwartego review.')
    return
  }
  const { id, phase, base, ac } = run.state
  console.log(`${id}: faza ${phase}, baza ${base}, AC ${ac.length}.`)
  console.log(`Możliwe kroki: ${Object.keys(TRANSITIONS[phase]).join(', ')}.`)
  if (phase !== 'reviewing') return
  for (const agent of Object.keys(REVIEWERS)) {
    const saved = existsSync(reportFile(run, agent)) ? readJson(reportFile(run, agent)) : null
    console.log(`- ${agent}: ${saved ? (saved.valid ? 'raport poprawny' : 'raport niepoprawny') : 'brak raportu'}`)
  }
}

function cancel() {
  const run = apply(requireActive(), { type: 'cancel' })
  console.log(`Przebieg ${run.state.id} anulowany.`)
}

const COMMANDS = { start, checks, begin, report, collect, decide, status, cancel }
const [process_, command, ...args] = process.argv.slice(2)

try {
  if (process_ !== 'review' || !COMMANDS[command]) {
    throw new WorkflowError(`Użycie: node scripts/workflow.mjs review <${Object.keys(COMMANDS).join('|')}>`)
  }
  COMMANDS[command](args)
} catch (error) {
  console.error(error instanceof WorkflowError ? error.message : error)
  process.exitCode = 1
}
