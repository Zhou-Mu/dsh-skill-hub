/**
 * Skill Hub core: portable SKILL.md storage, skills.sh/GitHub resolution,
 * validation, and a DSH skill-provider adapter. Node built-ins only.
 */
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'

export const DEFAULT_DATA_DIR = 'E:\\dsh\\skill-hub'
export const PROVIDER_NAME = 'skill-hub'
export const PROVIDER_RANK = 260
export const SKILL_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const SKILLHUB_BASE_URL = 'https://api.skillhub.cn'
export const SKILLHUB_SITE_URL = 'https://skillhub.cn'

const LIMITS = {
  name: 64,
  description: 1024,
  whenToUse: 600,
  body: 256 * 1024,
  remoteFiles: 80,
  remoteFileBytes: 1024 * 1024,
  remoteTotalBytes: 8 * 1024 * 1024,
  downloadBytes: 12 * 1024 * 1024,
  jsonBytes: 2 * 1024 * 1024,
  pasteBytes: 1024 * 1024,
  importTokens: 20,
}

export class HubError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message)
    this.name = 'HubError'
    this.status = status
    this.code = code
    Object.assign(this, extra)
  }
}

class SkillFormatError extends Error {}

const META_FILE = '.skill-hub.json'
const KNOWN_KEYS = new Set(['name', 'description', 'whenToUse', 'disable-model-invocation', 'user-invocable'])
const LEGACY_KEYS = new Map([
  ['disableModelInvocation', 'disable-model-invocation'],
  ['modelInvocable', 'disable-model-invocation'],
  ['userInvocable', 'user-invocable'],
])

function normalizeText(value) {
  return String(value).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
}

function isSkillName(name) {
  return typeof name === 'string' && name.length <= LIMITS.name && SKILL_NAME_RE.test(name)
}

function isInside(parent, candidate) {
  const rel = path.relative(parent, candidate)
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel)
}

function unquoteScalar(text) {
  const value = text.trim()
  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
    try {
      const parsed = JSON.parse(value)
      if (typeof parsed === 'string') return parsed
    } catch { /* fall through to a forgiving unquote */ }
    return value.slice(1, -1).replace(/\\(["\\])/g, '$1')
  }
  if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
    return value.slice(1, -1).replace(/''/g, "'")
  }
  return value
}

function decodeBlockScalar(block, indicator) {
  const style = indicator[0]
  const chomp = indicator.includes('-') ? 'strip' : indicator.includes('+') ? 'keep' : 'clip'
  const content = block.lines.slice(1)
  const indents = content.filter(line => line.trim() !== '').map(line => line.match(/^ */)[0].length)
  const indent = indents.length === 0 ? 0 : Math.min(...indents)
  let lines = content.map(line => line.slice(Math.min(indent, line.length)).replace(/\s+$/, ''))
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
  let value
  if (style === '>') {
    let out = ''
    for (const line of lines) {
      if (line === '') out += '\n'
      else if (out !== '' && !out.endsWith('\n')) out += ' ' + line
      else out += line
    }
    value = out
  } else {
    value = lines.join('\n')
  }
  if (chomp === 'clip' && value !== '') value += '\n'
  if (chomp === 'keep') value += '\n'
  return value.trim()
}

function decodeBlock(block) {
  const first = block.firstRest.trim()
  if (/^[|>][+-]?\d*$/.test(first)) return decodeBlockScalar(block, first)
  if (first === '') {
    const continuation = block.lines.slice(1).map(line => line.trim()).filter(line => line !== '' && !line.startsWith('#'))
    if (continuation.length === 0) return ''
    return continuation.join(' ')
  }
  // Quoted scalars may wrap across indented lines.
  const quote = first[0]
  if ((quote === '"' || quote === "'") && !(first.length >= 2 && first.endsWith(quote) && !first.endsWith('\\"'))) {
    const parts = [first]
    for (const line of block.lines.slice(1)) {
      if (line.trim() !== '') parts.push(line.trim())
    }
    return unquoteScalar(parts.join(' '))
  }
  const tail = block.lines.slice(1).map(line => line.trim()).filter(line => line !== '')
  return unquoteScalar(tail.length === 0 ? first : [unquoteScalar(first), ...tail].join(' '))
}

function parseBoolean(value, key) {
  if (typeof value === 'boolean') return value
  const text = String(value).trim().toLowerCase()
  if (['true', 'yes', 'on', '1'].includes(text)) return true
  if (['false', 'no', 'off', '0'].includes(text)) return false
  throw new SkillFormatError(`frontmatter 字段 "${key}" 必须是布尔值`)
}

/**
 * Parse YAML frontmatter into the fields DSH understands and preserve unknown
 * top-level blocks verbatim so editing a downloaded skill does not drop them.
 */
export function parseSkillMarkdown(raw) {
  const text = normalizeText(raw)
  const lines = text.split('\n')
  if (lines[0] !== '---') throw new SkillFormatError('缺少 YAML frontmatter（首行必须是 ---）')
  let closing = -1
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---') { closing = i; break }
  }
  if (closing < 0) throw new SkillFormatError('YAML frontmatter 没有结束标记 ---')
  const blocks = []
  let current = null
  for (const line of lines.slice(1, closing)) {
    if (line.trim() === '' || line.trimStart().startsWith('#')) {
      if (current) current.lines.push(line)
      continue
    }
    const match = /^([A-Za-z0-9_-]+):(.*)$/.exec(line)
    if (match && !/^\s/.test(line)) {
      if (current) blocks.push(current)
      current = { key: match[1], firstRest: match[2], lines: [line] }
    } else if (current) {
      current.lines.push(line)
    } else {
      throw new SkillFormatError('frontmatter 必须是顶层键值映射')
    }
  }
  if (current) blocks.push(current)
  const values = new Map()
  const extras = []
  for (const block of blocks) {
    const legacy = LEGACY_KEYS.get(block.key)
    if (legacy) throw new SkillFormatError(`不支持旧字段 "${block.key}"，请改用 "${legacy}"`)
    if (KNOWN_KEYS.has(block.key)) values.set(block.key, decodeBlock(block))
    else extras.push(block.lines.join('\n').replace(/\s+$/, ''))
  }
  const name = values.get('name') ?? ''
  const description = values.get('description') ?? ''
  if (typeof name !== 'string' || name.trim() === '') throw new SkillFormatError('frontmatter 缺少 name')
  if (!isSkillName(name)) throw new SkillFormatError('name 必须是小写字母、数字和连字符组成的 kebab-case，且不超过 64 个字符')
  if (typeof description !== 'string' || description.trim() === '') throw new SkillFormatError('frontmatter 缺少 description')
  if (description.length > LIMITS.description) throw new SkillFormatError('description 过长')
  const whenToUse = (values.get('whenToUse') ?? '').trim()
  if (whenToUse.length > LIMITS.whenToUse) throw new SkillFormatError('whenToUse 过长')
  const modelInvocable = values.has('disable-model-invocation')
    ? parseBoolean(values.get('disable-model-invocation'), 'disable-model-invocation') !== true
    : true
  const userInvocable = values.has('user-invocable')
    ? parseBoolean(values.get('user-invocable'), 'user-invocable') !== false
    : true
  const body = lines.slice(closing + 1).join('\n').trim()
  if (body === '') throw new SkillFormatError('SKILL.md 缺少指令正文')
  return {
    name,
    description: description.trim(),
    whenToUse: whenToUse || undefined,
    modelInvocable,
    userInvocable,
    extras: extras.join('\n'),
    body,
  }
}

/** Serialize normalized fields into a portable SKILL.md document. */
export function serializeSkillMarkdown(fields, extras = '') {
  const lines = [
    '---',
    `name: ${JSON.stringify(fields.name)}`,
    `description: ${JSON.stringify(fields.description)}`,
  ]
  if (fields.whenToUse) lines.push(`whenToUse: ${JSON.stringify(fields.whenToUse)}`)
  if (fields.modelInvocable === false) lines.push('disable-model-invocation: true')
  if (fields.userInvocable === false) lines.push('user-invocable: false')
  if (extras && extras.trim() !== '') lines.push(extras.trim())
  lines.push('---', '', fields.body.trim(), '')
  return lines.join('\n')
}

function normalizeSkillFields(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new HubError(400, 'invalid-skill', '技能数据格式不正确')
  }
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const description = typeof input.description === 'string' ? input.description.trim() : ''
  const whenToUse = typeof input.whenToUse === 'string' ? input.whenToUse.trim() : ''
  const body = typeof input.body === 'string' ? normalizeText(input.body).trim() : ''
  const modelInvocable = input.modelInvocable !== false
  const userInvocable = input.userInvocable !== false
  if (!isSkillName(name)) throw new HubError(400, 'invalid-skill', '名称须为小写字母、数字和连字符（如 weekly-report），最长 64 个字符')
  if (description === '') throw new HubError(400, 'invalid-skill', '请填写技能简介')
  if (description.length > LIMITS.description) throw new HubError(400, 'invalid-skill', `技能简介不能超过 ${LIMITS.description} 个字符`)
  if (whenToUse.length > LIMITS.whenToUse) throw new HubError(400, 'invalid-skill', `适用时机不能超过 ${LIMITS.whenToUse} 个字符`)
  if (body === '') throw new HubError(400, 'invalid-skill', '请填写技能指令正文')
  if (body.length > LIMITS.body) throw new HubError(400, 'invalid-skill', '技能正文过长（上限 256 KiB）')
  if (!modelInvocable && !userInvocable) throw new HubError(400, 'invalid-skill', '至少保留一种调用方式')
  return { name, description, whenToUse, body, modelInvocable, userInvocable }
}

function normalizeRelativePath(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 240) {
    throw new HubError(422, 'unsafe-file', '远程技能包含非法文件路径')
  }
  if (value.includes('\\') || value.includes('\0') || value.startsWith('/') || /^[A-Za-z]:/.test(value)) {
    throw new HubError(422, 'unsafe-file', `远程技能包含不安全的文件路径：${value}`)
  }
  const normalized = value.replace(/^\.\//, '')
  const parts = normalized.split('/')
  if (parts.some(part => part === '' || part === '.' || part === '..')) {
    throw new HubError(422, 'unsafe-file', `远程技能包含不安全的文件路径：${value}`)
  }
  if (parts.some(part => part === '.git' || part === META_FILE || part.startsWith('.staging-') || part.startsWith('.backup-') || part.startsWith('.trash-'))) {
    throw new HubError(422, 'unsafe-file', `远程技能包含被保留的文件名：${value}`)
  }
  return normalized
}

function toBuffer(contents) {
  if (Buffer.isBuffer(contents)) return contents
  if (contents instanceof Uint8Array) return Buffer.from(contents)
  if (typeof contents === 'string') return Buffer.from(contents, 'utf8')
  throw new HubError(422, 'invalid-skill', '远程技能文件内容格式不正确')
}

function buildRemotePayload(entries, meta) {
  if (!Array.isArray(entries) || entries.length === 0) throw new HubError(422, 'invalid-skill', '远程来源没有返回任何技能文件')
  const normalized = entries.map((entry) => {
    if (entry === null || typeof entry !== 'object') throw new HubError(422, 'invalid-skill', '远程技能文件格式不正确')
    const p = normalizeRelativePath(entry.path)
    return { path: p, data: toBuffer(entry.contents) }
  })
  const skillFiles = normalized.filter(file => file.path === 'SKILL.md' || file.path.endsWith('/SKILL.md'))
  if (skillFiles.length === 0) throw new HubError(422, 'missing-skill-md', '远程来源中没有找到 SKILL.md')
  const chosen = skillFiles.sort((a, b) => a.path.length - b.path.length)[0]
  const prefix = chosen.path === 'SKILL.md' ? '' : chosen.path.slice(0, -'SKILL.md'.length)
  const files = normalized.filter(file => file.path.startsWith(prefix)).map((file) => ({
    path: file.path.slice(prefix.length),
    data: file.data,
  }))
  const seen = new Set()
  let total = 0
  for (const file of files) {
    normalizeRelativePath(file.path)
    if (seen.has(file.path)) throw new HubError(422, 'invalid-skill', `远程技能包含重复文件：${file.path}`)
    seen.add(file.path)
    if (file.data.length > LIMITS.remoteFileBytes) throw new HubError(413, 'too-large', `远程文件超过 1 MiB 上限：${file.path}`)
    total += file.data.length
  }
  if (files.length > LIMITS.remoteFiles) throw new HubError(413, 'too-large', `远程技能文件数量超过 ${LIMITS.remoteFiles} 个上限`)
  if (total > LIMITS.remoteTotalBytes) throw new HubError(413, 'too-large', '远程技能总大小超过 8 MiB 上限')
  files.sort((a, b) => (a.path === 'SKILL.md' ? -1 : b.path === 'SKILL.md' ? 1 : a.path.localeCompare(b.path)))
  let parsed
  try {
    parsed = parseSkillMarkdown(files.find(file => file.path === 'SKILL.md').data.toString('utf8'))
  } catch (error) {
    throw new HubError(422, 'invalid-skill', `远程 SKILL.md 无效：${error.message}`)
  }
  if (parsed.description.length > LIMITS.description) throw new HubError(422, 'invalid-skill', '远程技能的 description 过长')
  return {
    ...parsed,
    files,
    totalBytes: total,
    ...meta,
  }
}

function stripTrailingSlash(value) {
  return value.replace(/\/+$/, '')
}

function parseSkillHubRow(row) {
  if (row === null || typeof row !== 'object') return null
  const slug = typeof row.slug === 'string' ? row.slug.trim() : ''
  const name = typeof row.name === 'string' ? row.name.trim() : ''
  if (!slug || !name || slug.length > 200) return null
  const namespace = row.namespace && typeof row.namespace === 'object' ? row.namespace : {}
  const owner = typeof namespace.handle === 'string' && namespace.handle !== ''
    ? namespace.handle
    : (typeof row.ownerName === 'string' && row.ownerName !== '' ? row.ownerName : 'skillhub')
  const canonical = typeof namespace.canonicalName === 'string' && namespace.canonicalName !== ''
    ? namespace.canonicalName
    : `@${owner}/${slug}`
  const description = typeof row.description_zh === 'string' && row.description_zh.trim() !== ''
    ? row.description_zh.trim()
    : (typeof row.description === 'string' ? row.description.trim() : '')
  const downloads = Number.isFinite(row.downloads) ? row.downloads : (Number.isFinite(row.installs) ? row.installs : 0)
  const installs = Number.isFinite(row.installs) ? row.installs : 0
  const stars = Number.isFinite(row.stars) ? row.stars : 0
  const labels = row.labels && typeof row.labels === 'object' ? row.labels : {}
  const subCategories = Array.isArray(row.subCategories)
    ? row.subCategories.map(item => item && typeof item.name === 'string' ? item.name : '').filter(Boolean).slice(0, 4)
    : []
  const publisher = row.publisher && typeof row.publisher === 'object' ? row.publisher : {}
  const sourceTag = row.source === 'clawhub' && row.claim_state !== 'claimed'
    ? 'ClawHub'
    : (row.source === 'enterprise' ? 'enterprise' : 'SkillHub')
  return {
    id: `skillhub:${canonical}`,
    origin: 'skillhub',
    name,
    skillId: slug,
    slug,
    namespace: owner,
    source: owner,
    sourceLabel: canonical,
    canonicalName: canonical,
    version: typeof row.version === 'string' ? row.version : '',
    description: description.slice(0, 800),
    installs: downloads,
    downloads,
    realInstalls: installs,
    stars,
    category: typeof row.category === 'string' ? row.category : '',
    subCategories,
    requiresApiKey: labels.requires_api_key === 'true' || labels.requires_api_key === true || row.requires_api_key === true,
    isPaid: labels.pricing_type === 'paid' || labels.pricing_type === 'alipay' || row.pricing_type === 'paid',
    publisherVerified: publisher.verified === true,
    publisherName: typeof publisher.name === 'string' ? publisher.name : '',
    sourceTag,
    url: `${SKILLHUB_SITE_URL}/skills/${encodeURIComponent(owner)}/${encodeURIComponent(slug)}`,
    installable: true,
  }
}

function previewOfPayload(payload) {
  return {
    name: payload.name,
    description: payload.description,
    ...(payload.whenToUse ? { whenToUse: payload.whenToUse } : {}),
    modelInvocable: payload.modelInvocable,
    userInvocable: payload.userInvocable,
    body: payload.body,
    files: payload.files.map(file => ({ path: file.path, size: file.data.length })),
    totalBytes: payload.totalBytes,
    origin: payload.origin,
    sourceUrl: payload.sourceUrl ?? null,
    sourceLabel: payload.sourceLabel ?? null,
    author: payload.author ?? null,
    installs: typeof payload.installs === 'number' ? payload.installs : null,
    version: typeof payload.version === 'string' && payload.version !== '' ? payload.version : null,
  }
}

function defaultValueMeta() {
  return { version: 1, origin: 'manual', sourceUrl: null, sourceLabel: null, author: null, installs: null }
}

function cleanMeta(raw) {
  const base = defaultValueMeta()
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return base
  const origin = ['manual', 'skills.sh', 'skillhub', 'link'].includes(raw.origin) ? raw.origin : 'manual'
  return {
    version: 1,
    origin,
    sourceUrl: typeof raw.sourceUrl === 'string' ? raw.sourceUrl.slice(0, 2048) : null,
    sourceLabel: typeof raw.sourceLabel === 'string' ? raw.sourceLabel.slice(0, 200) : null,
    author: typeof raw.author === 'string' ? raw.author.slice(0, 120) : null,
    installs: Number.isFinite(raw.installs) ? raw.installs : null,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
    updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now(),
  }
}

function parseHttpUrl(input) {
  if (typeof input !== 'string' || input.trim() === '' || input.length > 2048) {
    throw new HubError(400, 'invalid-url', '请输入有效的链接')
  }
  let url
  try { url = new URL(input.trim()) } catch { throw new HubError(400, 'invalid-url', '链接格式不正确') }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new HubError(400, 'invalid-url', '仅支持 http/https 链接')
  if (url.username || url.password) throw new HubError(400, 'invalid-url', '链接中不能包含用户名或密码')
  url.hash = ''
  return url
}

const encodePath = (value) => value.split('/').map(encodeURIComponent).join('/')

export class SkillHub {
  constructor(options = {}) {
    const dataDir = typeof options.dataDir === 'string' && options.dataDir.trim() !== ''
      ? path.resolve(options.dataDir.trim())
      : DEFAULT_DATA_DIR
    this.dataDir = dataDir
    this.skillsDir = path.join(dataDir, 'skills')
    this.fetch = options.fetchImpl ?? globalThis.fetch
    this.logger = options.logger
    this.now = options.now ?? Date.now
    this.onChange = null
    this.imports = new Map()
    this._lock = Promise.resolve()
  }

  async init() {
    await fsp.mkdir(this.skillsDir, { recursive: true })
    void this.cleanupStale().catch(() => {})
  }

  async cleanupStale() {
    const cutoff = this.now() - 24 * 60 * 60 * 1000
    for (const entry of await fsp.readdir(this.skillsDir, { withFileTypes: true }).catch(() => [])) {
      if (!entry.isDirectory() || !/^\.(staging|backup|trash)-/.test(entry.name)) continue
      const target = path.join(this.skillsDir, entry.name)
      try {
        const stat = await fsp.stat(target)
        if (stat.mtimeMs < cutoff) await fsp.rm(target, { recursive: true, force: true })
      } catch { /* another cleanup owns it */ }
    }
  }

  withLock(task) {
    const run = this._lock.then(task, task)
    this._lock = run.then(() => undefined, () => undefined)
    return run
  }

  skillDir(name) {
    if (!isSkillName(name)) throw new HubError(400, 'invalid-skill', '技能名称不合法')
    const dir = path.resolve(this.skillsDir, name)
    if (!isInside(this.skillsDir, dir)) throw new HubError(400, 'invalid-skill', '技能名称不合法')
    return dir
  }

  async hasSkill(name) {
    if (!isSkillName(name)) return false
    try {
      const stat = await fsp.stat(this.skillDir(name))
      return stat.isDirectory()
    } catch { return false }
  }

  async readMeta(dir) {
    try {
      return cleanMeta(JSON.parse(await fsp.readFile(path.join(dir, META_FILE), 'utf8')))
    } catch { return cleanMeta(undefined) }
  }

  async summaryFromDir(name, dir) {
    const raw = await fsp.readFile(path.join(dir, 'SKILL.md'), 'utf8')
    const parsed = parseSkillMarkdown(raw)
    if (parsed.name !== name) throw new SkillFormatError('目录名与 SKILL.md 的 name 不一致')
    const meta = await this.readMeta(dir)
    const files = await this.listFiles(dir, name)
    return {
      ...parsed,
      ...meta,
      fileCount: files.length,
      bytes: files.reduce((sum, file) => sum + file.size, 0),
      directory: dir,
      skillFile: path.join(dir, 'SKILL.md'),
      provider: PROVIDER_NAME,
    }
  }

  async listFiles(dir, prefix = '') {
    const result = []
    const entries = await fsp.readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.name === META_FILE) continue
      const full = path.join(dir, entry.name)
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        result.push(...await this.listFiles(full, rel))
      } else if (entry.isFile()) {
        const stat = await fsp.stat(full)
        result.push({ path: rel, size: stat.size })
      }
    }
    return result.sort((a, b) => (a.path === 'SKILL.md' ? -1 : b.path === 'SKILL.md' ? 1 : a.path.localeCompare(b.path)))
  }

  async listSkills() {
    await fsp.mkdir(this.skillsDir, { recursive: true })
    const entries = await fsp.readdir(this.skillsDir, { withFileTypes: true }).catch(() => [])
    const skills = []
    for (const entry of entries) {
      if (!entry.isDirectory() || !isSkillName(entry.name)) continue
      const dir = path.join(this.skillsDir, entry.name)
      try {
        skills.push(await this.summaryFromDir(entry.name, dir))
      } catch (error) {
        this.logger?.warn?.(`skill-hub: ignored ${entry.name}: ${error?.message ?? String(error)}`)
      }
    }
    return skills.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || a.name.localeCompare(b.name))
  }

  async getSkill(name) {
    if (!isSkillName(name)) throw new HubError(404, 'not-found', '技能不存在')
    const dir = this.skillDir(name)
    try {
      return await this.summaryFromDir(name, dir)
    } catch (error) {
      if (error?.code === 'ENOENT') throw new HubError(404, 'not-found', '技能不存在')
      if (error instanceof SkillFormatError) throw new HubError(422, 'invalid-skill', error.message)
      throw error
    }
  }

  async readRecord(name) {
    const dir = this.skillDir(name)
    const rawSkill = await fsp.readFile(path.join(dir, 'SKILL.md'), 'utf8')
    const parsed = parseSkillMarkdown(rawSkill)
    const meta = await this.readMeta(dir)
    const files = []
    const walk = async (current, prefix = '') => {
      for (const entry of await fsp.readdir(current, { withFileTypes: true })) {
        if (entry.name === META_FILE) continue
        const full = path.join(current, entry.name)
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name
        if (entry.isDirectory()) await walk(full, rel)
        else if (entry.isFile()) files.push({ path: rel, data: await fsp.readFile(full) })
      }
    }
    await walk(dir)
    return { dir, meta, parsed, files }
  }

  async writeStaging(files, meta) {
    await fsp.mkdir(this.skillsDir, { recursive: true })
    const staging = await fsp.mkdtemp(path.join(this.skillsDir, '.staging-'))
    try {
      for (const file of files) {
        const rel = normalizeRelativePath(file.path)
        const target = path.resolve(staging, rel)
        if (!isInside(staging, target)) throw new HubError(400, 'invalid-skill', '技能文件路径不合法')
        await fsp.mkdir(path.dirname(target), { recursive: true })
        await fsp.writeFile(target, file.data)
      }
      await fsp.writeFile(path.join(staging, META_FILE), JSON.stringify(meta, null, 2) + '\n', 'utf8')
      return staging
    } catch (error) {
      await fsp.rm(staging, { recursive: true, force: true }).catch(() => {})
      throw error
    }
  }

  notifyChange() {
    try { this.onChange?.() } catch (error) {
      this.logger?.warn?.(`skill-hub: change notification failed: ${error?.message ?? String(error)}`)
    }
  }

  async swapIn(staging, finalName, oldName = null) {
    const finalDir = this.skillDir(finalName)
    const oldDir = oldName ? this.skillDir(oldName) : null
    if (finalName === oldName) {
      if (!(await this.hasSkill(finalName))) throw new HubError(404, 'not-found', '技能不存在')
      const backup = path.join(this.skillsDir, `.backup-${randomUUID()}`)
      await fsp.rename(finalDir, backup)
      try {
        await fsp.rename(staging, finalDir)
      } catch (error) {
        await fsp.rename(backup, finalDir).catch(() => {})
        throw error
      }
      await fsp.rm(backup, { recursive: true, force: true }).catch(() => {})
      return
    }
    if (await this.hasSkill(finalName)) throw new HubError(409, 'already-exists', `已存在名为 ${finalName} 的技能，请先删除或换一个名称`)
    let oldBackup = null
    if (oldDir) {
      if (!(await fsp.stat(oldDir).catch(() => null))) throw new HubError(404, 'not-found', '技能不存在')
      oldBackup = path.join(this.skillsDir, `.backup-${randomUUID()}`)
      await fsp.rename(oldDir, oldBackup)
    }
    try {
      await fsp.rename(staging, finalDir)
    } catch (error) {
      if (oldBackup) await fsp.rename(oldBackup, oldDir).catch(() => {})
      throw error
    }
    if (oldBackup) await fsp.rm(oldBackup, { recursive: true, force: true }).catch(() => {})
  }

  async createSkill(input) {
    return this.withLock(async () => {
      const fields = normalizeSkillFields(input)
      const timestamp = this.now()
      const meta = { ...defaultValueMeta(), createdAt: timestamp, updatedAt: timestamp }
      const markdown = serializeSkillMarkdown(fields, '')
      parseSkillMarkdown(markdown)
      const staging = await this.writeStaging([{ path: 'SKILL.md', data: Buffer.from(markdown, 'utf8') }], meta)
      try {
        await this.swapIn(staging, fields.name, null)
      } catch (error) {
        await fsp.rm(staging, { recursive: true, force: true }).catch(() => {})
        throw error
      }
      this.notifyChange()
      return this.getSkill(fields.name)
    })
  }

  async updateSkill(originalName, input) {
    return this.withLock(async () => {
      if (!isSkillName(originalName)) throw new HubError(404, 'not-found', '技能不存在')
      const fields = normalizeSkillFields(input)
      let record
      try { record = await this.readRecord(originalName) } catch (error) {
        if (error?.code === 'ENOENT') throw new HubError(404, 'not-found', '技能不存在')
        if (error instanceof SkillFormatError) throw new HubError(422, 'invalid-skill', error.message)
        throw error
      }
      const markdown = serializeSkillMarkdown(fields, record.parsed.extras)
      parseSkillMarkdown(markdown)
      const files = record.files.filter(file => file.path !== 'SKILL.md')
      files.unshift({ path: 'SKILL.md', data: Buffer.from(markdown, 'utf8') })
      const meta = { ...record.meta, updatedAt: this.now(), createdAt: record.meta.createdAt ?? this.now() }
      const staging = await this.writeStaging(files, meta)
      try {
        await this.swapIn(staging, fields.name, originalName)
      } catch (error) {
        await fsp.rm(staging, { recursive: true, force: true }).catch(() => {})
        throw error
      }
      this.notifyChange()
      return this.getSkill(fields.name)
    })
  }

  async deleteSkill(name) {
    return this.withLock(async () => {
      if (!isSkillName(name)) throw new HubError(404, 'not-found', '技能不存在')
      const dir = this.skillDir(name)
      const trash = path.join(this.skillsDir, `.trash-${randomUUID()}`)
      try {
        await fsp.rename(dir, trash)
      } catch (error) {
        if (error?.code === 'ENOENT') throw new HubError(404, 'not-found', '技能不存在')
        throw error
      }
      await fsp.rm(trash, { recursive: true, force: true }).catch(() => {})
      this.notifyChange()
      return { removed: true, name }
    })
  }

  async fetchLimited(url, options = {}) {
    const { maxBytes = LIMITS.jsonBytes, headers = {}, timeoutMs = 20000, as = 'text' } = options
    if (typeof this.fetch !== 'function') throw new HubError(502, 'network-error', '当前环境不支持网络请求')
    let response
    try {
      response = await this.fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': 'DSH-SkillHub/1.0', Accept: 'application/json, text/plain, */*', ...headers },
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError'
      throw new HubError(502, 'network-error', timeout ? '请求超时，请检查网络后重试' : `无法连接远程来源：${error?.message ?? String(error)}`)
    }
    if (!response.ok) {
      throw new HubError(502, 'upstream-error', `远程来源返回 HTTP ${response.status}`, { upstreamStatus: response.status })
    }
    const declared = Number(response.headers.get('content-length') ?? 0)
    if (Number.isFinite(declared) && declared > maxBytes) throw new HubError(413, 'too-large', '远程内容超过大小限制')
    let bytes
    try {
      if (response.body && typeof response.body.getReader === 'function') {
        const reader = response.body.getReader()
        const chunks = []
        let total = 0
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          total += value.byteLength
          if (total > maxBytes) {
            await reader.cancel().catch(() => {})
            throw new HubError(413, 'too-large', '远程内容超过大小限制')
          }
          chunks.push(Buffer.from(value))
        }
        bytes = Buffer.concat(chunks, total)
      } else {
        const buffer = Buffer.from(await response.arrayBuffer())
        if (buffer.length > maxBytes) throw new HubError(413, 'too-large', '远程内容超过大小限制')
        bytes = buffer
      }
    } catch (error) {
      if (error instanceof HubError) throw error
      throw new HubError(502, 'network-error', '读取远程内容失败，请重试')
    }
    if (as === 'buffer') return bytes
    return bytes.toString('utf8')
  }

  async fetchJson(url, options = {}) {
    const text = await this.fetchLimited(url, options)
    try {
      return JSON.parse(text)
    } catch {
      throw new HubError(502, 'invalid-response', '远程来源返回了无法识别的数据')
    }
  }

  async fetchGithubFile(owner, repo, ref, filePath, rawFallbackUrl) {
    const api = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodePath(filePath)}?ref=${encodeURIComponent(ref)}`
    try {
      return await this.fetchLimited(api, {
        maxBytes: LIMITS.remoteFileBytes,
        as: 'buffer',
        headers: { Accept: 'application/vnd.github.raw+json' },
      })
    } catch (error) {
      if (error instanceof HubError && error.status === 413) throw error
      if (typeof rawFallbackUrl === 'string' && rawFallbackUrl.startsWith('https://')) {
        return this.fetchLimited(rawFallbackUrl, { maxBytes: LIMITS.remoteFileBytes, as: 'buffer', headers: { Accept: '*/*' } })
      }
      throw error
    }
  }

  async searchSkillsSh(query) {
    const url = `https://skills.sh/api/search?q=${encodeURIComponent(query)}&limit=16`
    const data = await this.fetchJson(url, { headers: { Accept: 'application/json' } })
    const rows = Array.isArray(data?.skills) ? data.skills : []
    const results = []
    for (const row of rows) {
      if (row === null || typeof row !== 'object') continue
      const id = typeof row.id === 'string' ? row.id.trim() : ''
      const source = typeof row.source === 'string' ? row.source.trim() : ''
      const name = typeof row.name === 'string' ? row.name.trim() : ''
      if (!id || !source || !name || id.length > 240) continue
      const slug = typeof row.skillId === 'string' ? row.skillId : id.slice(source.length + 1)
      results.push({
        id: `skills.sh:${id}`,
        origin: 'skills.sh',
        name,
        skillId: slug,
        source,
        sourceLabel: source,
        installs: Number.isFinite(row.installs) ? row.installs : 0,
        url: `https://skills.sh/${id}`,
        installable: source.split('/').length === 2,
      })
      if (results.length >= 16) break
    }
    return results
  }

  async searchSkillHub(query) {
    const url = `${SKILLHUB_BASE_URL}/api/skills?keyword=${encodeURIComponent(query)}&page=1&pageSize=16&sortBy=downloads&order=desc`
    const data = await this.fetchJson(url, { headers: { Accept: 'application/json' } })
    if (data?.code !== 0 || !Array.isArray(data?.data?.skills)) {
      throw new HubError(502, 'invalid-response', 'SkillHub 返回了无法识别的搜索结果')
    }
    const results = []
    for (const row of data.data.skills) {
      const item = parseSkillHubRow(row)
      if (item) results.push(item)
      if (results.length >= 16) break
    }
    return results
  }

  async getSkillHubCategories() {
    const now = this.now()
    if (this._skillHubCategories && now < (this._skillHubCategoriesExpires ?? 0)) return this._skillHubCategories
    const data = await this.fetchJson(`${SKILLHUB_BASE_URL}/api/v1/categories`, {
      headers: { Accept: 'application/json' },
    })
    const items = (Array.isArray(data?.items) ? data.items : [])
      .filter(item => item && item.active !== false && typeof item.key === 'string' && typeof item.name === 'string')
      .map(item => ({
        key: item.key,
        name: item.name,
        nameEn: typeof item.nameEn === 'string' ? item.nameEn : item.name,
        sortOrder: Number.isFinite(item.sortOrder) ? item.sortOrder : 0,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder)
    if (items.length === 0) throw new HubError(502, 'invalid-response', 'SkillHub 没有返回可用的技能分类')
    this._skillHubCategories = items
    this._skillHubCategoriesExpires = now + 10 * 60 * 1000
    return items
  }

  async browseSkillHub(options = {}) {
    const page = Number.isInteger(options.page) ? options.page : 1
    const pageSize = Number.isInteger(options.pageSize) ? options.pageSize : 24
    if (page < 1 || page > 100000) throw new HubError(400, 'invalid-query', '页码超出范围')
    if (pageSize < 1 || pageSize > 60) throw new HubError(400, 'invalid-query', '每页数量超出范围')
    const keyword = typeof options.keyword === 'string' ? options.keyword.trim() : ''
    if (keyword.length > 80) throw new HubError(400, 'invalid-query', '搜索关键词不能超过 80 个字符')
    const source = typeof options.source === 'string' && options.source !== '' ? options.source : 'all'
    if (!['all', 'clawhub', 'community'].includes(source)) throw new HubError(400, 'invalid-source', '不支持的发布来源')
    const category = typeof options.category === 'string' ? options.category.trim() : ''
    if (category !== '' && !/^[a-z0-9][a-z0-9-]{0,59}$/.test(category)) throw new HubError(400, 'invalid-query', '技能分类不合法')
    const apiKey = typeof options.apiKey === 'string' && options.apiKey !== '' ? options.apiKey : 'all'
    if (!['all', 'required', 'none'].includes(apiKey)) throw new HubError(400, 'invalid-query', 'API Key 筛选条件不合法')
    const price = typeof options.price === 'string' && options.price !== '' ? options.price : 'all'
    if (!['all', 'paid', 'free'].includes(price)) throw new HubError(400, 'invalid-query', '付费筛选条件不合法')
    const sort = typeof options.sort === 'string' && options.sort !== '' ? options.sort : 'stars'
    const sortMap = {
      stars: { sortBy: 'stars', order: 'desc' },
      trending: { sortBy: 'score', order: 'desc' },
      updated_at: { sortBy: 'updated_at', order: 'desc' },
      downloads: { sortBy: 'downloads', order: 'desc' },
      score: { sortBy: 'score', order: 'desc' },
    }
    if (!Object.hasOwn(sortMap, sort)) throw new HubError(400, 'invalid-query', '排序方式不合法')
    const params = new URLSearchParams({
      page: String(page), pageSize: String(pageSize), sortBy: sortMap[sort].sortBy, order: sortMap[sort].order,
    })
    if (keyword !== '') params.set('keyword', keyword)
    if (category !== '') params.set('category', category)
    if (source !== 'all') params.set('source', source)
    const labels = []
    if (price === 'paid') labels.push('pricing_type:paid')
    else if (price === 'free') labels.push('pricing_type:!paid')
    if (apiKey === 'required') labels.push('requires_api_key:true')
    else if (apiKey === 'none') labels.push('requires_api_key:false')
    if (labels.length > 0) params.set('labels', labels.join(','))
    const data = await this.fetchJson(`${SKILLHUB_BASE_URL}/api/skills?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    })
    if (data?.code !== 0 || !Array.isArray(data?.data?.skills)) {
      throw new HubError(502, 'invalid-response', 'SkillHub 返回了无法识别的技能列表')
    }
    const items = data.data.skills.map(parseSkillHubRow).filter(Boolean)
    const total = Number.isFinite(data.data.total) ? data.data.total : items.length
    return {
      items,
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
      filters: { keyword, source, category, apiKey, price, sort },
    }
  }

  async search(query, options = {}) {
    const q = typeof query === 'string' ? query.trim() : ''
    if (q === '' || q.length > 80) throw new HubError(400, 'invalid-query', '请输入 1–80 个字符的搜索关键词')
    const source = options.source === undefined || options.source === null || options.source === '' ? 'all' : options.source
    if (!['all', 'skillhub', 'skills.sh'].includes(source)) throw new HubError(400, 'invalid-source', '不支持的搜索来源')
    const jobs = source === 'all' ? ['skillhub', 'skills.sh'] : [source]
    const settled = await Promise.allSettled(jobs.map(job => (
      job === 'skillhub' ? this.searchSkillHub(q) : this.searchSkillsSh(q)
    )))
    const results = []
    const sources = {}
    const failures = []
    for (let index = 0; index < jobs.length; index++) {
      const job = jobs[index]
      const outcome = settled[index]
      if (outcome.status === 'fulfilled') {
        sources[job] = { ok: true, count: outcome.value.length }
        results.push(...outcome.value)
      } else {
        const error = outcome.reason
        const message = error?.message ?? String(error)
        sources[job] = { ok: false, error: message }
        failures.push(error)
        this.logger?.warn?.(`skill-hub: ${job} search failed: ${message}`)
      }
    }
    if (failures.length === jobs.length) {
      throw failures[0] instanceof HubError ? failures[0] : new HubError(502, 'search-failed', '所有技能来源都暂时不可用，请稍后重试')
    }
    return { query: q, results, count: results.length, sources, partial: failures.length > 0 }
  }

  async resolveSkillsShId(id, originalUrl = null) {
    const segments = id.split('/').filter(Boolean)
    if (segments.length < 2 || segments.length > 3 || segments.some(part => !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(part))) {
      throw new HubError(400, 'invalid-url', '无法识别 skills.sh 技能地址')
    }
    const downloadUrl = `https://skills.sh/api/download/${segments.map(encodeURIComponent).join('/')}`
    let data
    try {
      data = await this.fetchJson(downloadUrl, { maxBytes: LIMITS.downloadBytes, headers: { Accept: 'application/json' } })
    } catch (error) {
      if (error instanceof HubError && error.upstreamStatus === 404) {
        throw new HubError(422, 'no-snapshot', 'skills.sh 暂未提供该技能的下载快照（常见于非 GitHub 来源）。请打开来源仓库，粘贴 SKILL.md 或技能目录的 GitHub 链接。')
      }
      throw error
    }
    if (!Array.isArray(data?.files) || data.files.length === 0) {
      throw new HubError(422, 'no-snapshot', 'skills.sh 没有返回该技能的文件')
    }
    const entries = data.files.map(file => ({ path: file?.path, contents: file?.contents }))
    const sourceLabel = segments.slice(0, -1).join('/')
    return buildRemotePayload(entries, {
      origin: 'skills.sh',
      sourceUrl: originalUrl ?? `https://skills.sh/${id}`,
      sourceLabel,
      author: segments[0],
      installs: null,
    })
  }

  async resolveGithubRepoRoot(owner, repo, ref) {
    let branch = ref
    if (!branch) {
      const info = await this.fetchJson(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
        headers: { Accept: 'application/vnd.github+json' },
      })
      branch = typeof info?.default_branch === 'string' ? info.default_branch : ''
    }
    if (!branch) throw new HubError(422, 'invalid-source', '无法确定 GitHub 仓库的默认分支')
    const tree = await this.fetchJson(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`, {
      maxBytes: 4 * 1024 * 1024,
      headers: { Accept: 'application/vnd.github+json' },
    })
    const candidates = (Array.isArray(tree?.tree) ? tree.tree : [])
      .filter(item => item?.type === 'blob' && typeof item.path === 'string' && (item.path === 'SKILL.md' || item.path.endsWith('/SKILL.md')))
      .map(item => item.path === 'SKILL.md' ? '' : item.path.slice(0, -'/SKILL.md'.length))
    if (candidates.length === 0) throw new HubError(422, 'missing-skill-md', '这个仓库里没有找到 SKILL.md')
    if (candidates.length > 1) {
      const names = candidates.slice(0, 6).map(item => item || '(仓库根目录)').join('、')
      throw new HubError(422, 'multiple-skills', `这个仓库包含多个技能（${names}${candidates.length > 6 ? ' 等' : ''}）。请粘贴具体技能目录的 GitHub 链接，或使用“发现技能”搜索。`)
    }
    return this.resolveGithubDirectory(owner, repo, branch, candidates[0])
  }

  async resolveGithubDirectory(owner, repo, ref, dir) {
    const files = []
    const walk = async (current, depth) => {
      if (depth > 6) throw new HubError(422, 'too-deep', '技能目录层级过深')
      const api = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodePath(current)}?ref=${encodeURIComponent(ref)}`
      const listing = await this.fetchJson(api, { maxBytes: 4 * 1024 * 1024, headers: { Accept: 'application/vnd.github+json' } })
      if (!Array.isArray(listing)) throw new HubError(422, 'invalid-source', 'GitHub 链接指向的不是目录')
      for (const item of listing) {
        if (!item || typeof item.path !== 'string') continue
        if (item.type === 'dir') {
          await walk(item.path, depth + 1)
        } else if (item.type === 'file') {
          if (files.length >= LIMITS.remoteFiles) throw new HubError(413, 'too-large', `远程技能文件数量超过 ${LIMITS.remoteFiles} 个上限`)
          if (Number(item.size) > LIMITS.remoteFileBytes) throw new HubError(413, 'too-large', `远程文件超过 1 MiB 上限：${item.path}`)
          const rawFallback = typeof item.download_url === 'string' && item.download_url.startsWith('https://') ? item.download_url : undefined
          const data = await this.fetchGithubFile(owner, repo, ref, item.path, rawFallback)
          files.push({ path: item.path.slice(dir ? dir.replace(/\/+$/, '').length + 1 : 0), contents: data })
        }
      }
    }
    await walk(dir.replace(/^\/+|\/+$/g, ''), 0)
    return buildRemotePayload(files, {
      origin: 'link',
      sourceUrl: `https://github.com/${owner}/${repo}/tree/${encodeURIComponent(ref)}/${encodePath(dir)}`,
      sourceLabel: `${owner}/${repo}`,
      author: owner,
      installs: null,
    })
  }

  async resolveGithubUrl(url) {
    const host = url.hostname.toLowerCase()
    const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent)
    if (host === 'raw.githubusercontent.com' || host === 'www.raw.githubusercontent.com') {
      if (parts.length < 4) throw new HubError(400, 'invalid-url', 'GitHub 原始文件链接不完整')
      const [owner, repo, ref, ...filePath] = parts
      if (filePath[filePath.length - 1] !== 'SKILL.md') throw new HubError(422, 'invalid-source', '原始文件链接请指向 SKILL.md；包含资源的技能建议使用 GitHub 目录或 skills.sh 链接')
      const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(ref)}/${encodePath(filePath.join('/'))}`
      const text = (await this.fetchGithubFile(owner, repo, ref, filePath.join('/'), rawUrl)).toString('utf8')
      return buildRemotePayload([{ path: 'SKILL.md', contents: text }], {
        origin: 'link', sourceUrl: url.href, sourceLabel: `${owner}/${repo}`, author: owner, installs: null,
      })
    }
    if (parts.length < 2) throw new HubError(400, 'invalid-url', 'GitHub 仓库链接不完整')
    const [owner, repo] = parts
    if (parts.length === 2) return this.resolveGithubRepoRoot(owner, repo, null)
    const [, , kind, ref, ...rest] = parts
    if (kind === 'tree' && ref) {
      if (rest.length === 0) return this.resolveGithubRepoRoot(owner, repo, ref)
      return this.resolveGithubDirectory(owner, repo, ref, rest.join('/'))
    }
    if ((kind === 'blob' || kind === 'raw') && ref && rest.length > 0) {
      if (rest[rest.length - 1] !== 'SKILL.md') {
        throw new HubError(422, 'invalid-source', '请选择技能目录下的 SKILL.md 文件，或使用技能目录链接')
      }
      const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(ref)}/${encodePath(rest.join('/'))}`
      const text = (await this.fetchGithubFile(owner, repo, ref, rest.join('/'), rawUrl)).toString('utf8')
      return buildRemotePayload([{ path: 'SKILL.md', contents: text }], {
        origin: 'link',
        sourceUrl: `https://github.com/${owner}/${repo}/blob/${encodeURIComponent(ref)}/${encodePath(rest.join('/'))}`,
        sourceLabel: `${owner}/${repo}`, author: owner, installs: null,
      })
    }
    throw new HubError(400, 'invalid-url', '无法识别该 GitHub 链接，请使用仓库、技能目录或 SKILL.md 文件链接')
  }

  async resolveSkillHubSlug(slug, originalUrl = null, version = null, namespaceHint = null) {
    const cleanSlug = typeof slug === 'string' ? slug.trim() : ''
    if (cleanSlug === '' || cleanSlug.length > 200 || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(cleanSlug)) {
      throw new HubError(400, 'invalid-url', '无法识别 SkillHub 技能 slug')
    }
    const requestedVersion = typeof version === 'string' && /^[0-9A-Za-z][0-9A-Za-z._+-]{0,63}$/.test(version) ? version : null
    const normalizedNamespace = typeof namespaceHint === 'string' ? namespaceHint.trim().replace(/^@/, '') : ''
    const requestedNamespace = normalizedNamespace !== '' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/.test(normalizedNamespace)
      ? normalizedNamespace
      : null
    const encodedSlug = encodeURIComponent(cleanSlug)
    let detail
    try {
      detail = await this.fetchJson(`${SKILLHUB_BASE_URL}/api/v1/skills/${encodedSlug}${requestedNamespace ? `?namespace=${encodeURIComponent(requestedNamespace)}` : ''}`, {
        headers: { Accept: 'application/json' },
      })
    } catch (error) {
      if (error instanceof HubError && error.upstreamStatus === 404) {
        throw new HubError(404, 'skillhub-not-found', `SkillHub 未找到技能「${cleanSlug}」，或该技能暂不公开`)
      }
      throw error
    }
    let fileInfo
    try {
      const fileQuery = new URLSearchParams()
      if (requestedVersion) fileQuery.set('version', requestedVersion)
      if (requestedNamespace) fileQuery.set('namespace', requestedNamespace)
      fileInfo = await this.fetchJson(
        `${SKILLHUB_BASE_URL}/api/v1/skills/${encodedSlug}/files${fileQuery.size > 0 ? `?${fileQuery.toString()}` : ''}`,
        { headers: { Accept: 'application/json' } },
      )
    } catch (error) {
      if (error instanceof HubError && error.upstreamStatus === 404) {
        throw new HubError(404, 'skillhub-not-found', `SkillHub 技能「${cleanSlug}」没有可读取的版本或文件`)
      }
      throw error
    }
    const rows = Array.isArray(fileInfo?.files) ? fileInfo.files : []
    if (rows.length === 0) throw new HubError(422, 'missing-files', 'SkillHub 技能没有返回任何文件')
    if (rows.length > LIMITS.remoteFiles) {
      throw new HubError(413, 'too-large', `SkillHub 技能包含 ${rows.length} 个文件，超过 ${LIMITS.remoteFiles} 个上限`)
    }
    const normalizedRows = []
    const seenPaths = new Set()
    let declaredTotal = 0
    for (const row of rows) {
      if (row === null || typeof row !== 'object') throw new HubError(502, 'invalid-response', 'SkillHub 文件清单格式不正确')
      const filePath = normalizeRelativePath(row.path)
      if (seenPaths.has(filePath)) throw new HubError(502, 'invalid-response', `SkillHub 文件清单包含重复路径：${filePath}`)
      seenPaths.add(filePath)
      const size = Number(row.size)
      if (!Number.isFinite(size) || size < 0) throw new HubError(502, 'invalid-response', `SkillHub 文件大小无效：${filePath}`)
      if (size > LIMITS.remoteFileBytes) {
        throw new HubError(413, 'too-large', `SkillHub 文件「${filePath}」超过单文件 1 MiB 限制，当前技能中心暂无法导入`)
      }
      declaredTotal += size
      normalizedRows.push({ path: filePath, size, sha256: typeof row.sha256 === 'string' ? row.sha256.toLowerCase() : '' })
    }
    if (declaredTotal > LIMITS.remoteTotalBytes) {
      throw new HubError(413, 'too-large', 'SkillHub 技能总大小超过 8 MiB 限制，当前技能中心暂无法导入')
    }
    const resolvedVersion = typeof fileInfo.version === 'string' && fileInfo.version !== ''
      ? fileInfo.version
      : (requestedVersion || (typeof detail?.latestVersion?.version === 'string' ? detail.latestVersion.version : ''))
    const entries = []
    for (const file of normalizedRows) {
      const fileQuery = new URLSearchParams({ path: file.path })
      if (resolvedVersion) fileQuery.set('version', resolvedVersion)
      if (requestedNamespace) fileQuery.set('namespace', requestedNamespace)
      const fileUrl = `${SKILLHUB_BASE_URL}/api/v1/skills/${encodedSlug}/file?${fileQuery.toString()}`
      const data = await this.fetchLimited(fileUrl, {
        maxBytes: LIMITS.remoteFileBytes,
        as: 'buffer',
        headers: { Accept: '*/*' },
      })
      if (data.length !== file.size) {
        throw new HubError(502, 'skillhub-checksum', `SkillHub 文件大小校验失败：${file.path}`)
      }
      if (file.sha256 !== '' && createHash('sha256').update(data).digest('hex') !== file.sha256) {
        throw new HubError(502, 'skillhub-checksum', `SkillHub 文件 SHA-256 校验失败：${file.path}`)
      }
      entries.push({ path: file.path, contents: data })
    }
    const skill = detail?.skill && typeof detail.skill === 'object' ? detail.skill : {}
    const namespace = detail?.namespace && typeof detail.namespace === 'object' ? detail.namespace : {}
    const owner = typeof detail?.owner?.handle === 'string' && detail.owner.handle !== ''
      ? detail.owner.handle
      : (typeof namespace.handle === 'string' && namespace.handle !== ''
        ? namespace.handle
        : (typeof skill.ownerName === 'string' && skill.ownerName !== '' ? skill.ownerName : 'skillhub'))
    const canonicalName = typeof namespace.canonicalName === 'string' && namespace.canonicalName !== ''
      ? namespace.canonicalName
      : `@${owner}/${cleanSlug}`
    const pageUrl = `${SKILLHUB_SITE_URL}/skills/${encodeURIComponent(owner)}/${encodeURIComponent(cleanSlug)}`
    let sourceUrl = typeof originalUrl === 'string' ? originalUrl : pageUrl
    try {
      if (new URL(sourceUrl).hostname.toLowerCase() === 'api.skillhub.cn') sourceUrl = pageUrl
    } catch { sourceUrl = pageUrl }
    const stats = skill.stats && typeof skill.stats === 'object' ? skill.stats : {}
    const installs = Number.isFinite(stats.downloads) ? stats.downloads : (Number.isFinite(stats.installs) ? stats.installs : null)
    return buildRemotePayload(entries, {
      origin: 'skillhub',
      sourceUrl,
      sourceLabel: canonicalName,
      author: owner,
      installs,
      version: resolvedVersion || null,
    })
  }

  async resolveUrl(rawUrl) {
    const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : ''
    const canonical = /^@([A-Za-z0-9][A-Za-z0-9._-]*)\/([A-Za-z0-9][A-Za-z0-9._-]*)$/.exec(trimmed)
    if (canonical) {
      const payload = await this.resolveSkillHubSlug(
        canonical[2],
        `${SKILLHUB_SITE_URL}/skills/${encodeURIComponent(canonical[1])}/${encodeURIComponent(canonical[2])}`,
        null,
        canonical[1],
      )
      return this.registerImport(payload)
    }
    const url = parseHttpUrl(rawUrl)
    const host = url.hostname.toLowerCase()
    let payload
    if (host === 'skillhub.cn' || host === 'www.skillhub.cn' || host === 'api.skillhub.cn') {
      const parts = url.pathname.split('/').filter(Boolean).map((part) => {
        try { return decodeURIComponent(part) } catch { return part }
      })
      let slug = url.searchParams.get('slug') ?? ''
      let namespace = url.searchParams.get('namespace') ?? ''
      if (slug.includes('/')) {
        const slugParts = slug.split('/').filter(Boolean)
        slug = slugParts.pop() ?? ''
        if (namespace === '' && slugParts.length > 0) namespace = slugParts.pop().replace(/^@/, '')
      }
      if (namespace === '' && parts[0] === 'skills' && parts.length >= 3) namespace = parts[1]
      else if (namespace === '' && parts.length >= 2 && !['api', 'install', 'tutorials', 'dashboard', 'enterprise-zone', 'skillpay', 'support', 'topic', 'publish', 'skills'].includes(parts[0])) namespace = parts[0]
      if (slug === '') {
        if (parts[0] === 'api' && parts[1] === 'v1' && parts[2] === 'skills' && parts[3]) slug = parts[3]
        else if (parts[0] === 'skills' && parts.length >= 3) slug = parts[2]
        else if (parts[0] === 'skills' && parts.length === 2) slug = parts[1]
        else if (parts.length >= 2 && !['api', 'install', 'tutorials', 'dashboard', 'enterprise-zone', 'skillpay', 'support', 'topic', 'publish'].includes(parts[0])) {
          slug = parts[parts.length - 1]
        }
      }
      if (slug === '') throw new HubError(400, 'invalid-url', '请粘贴具体的 SkillHub 技能页面链接，例如 https://skillhub.cn/skills/owner/skill')
      const version = url.searchParams.get('version')
      payload = await this.resolveSkillHubSlug(slug, url.href, version, namespace || null)
    } else if (host === 'skills.sh' || host === 'www.skills.sh') {
      const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent)
      let idParts
      if (parts[0] === 'api' && parts[1] === 'download') idParts = parts.slice(2)
      else if (parts.length >= 3) idParts = parts.slice(0, 3)
      else if (parts.length === 2) idParts = parts
      else throw new HubError(400, 'invalid-url', '请粘贴具体的 skills.sh 技能页面链接')
      payload = await this.resolveSkillsShId(idParts.join('/'), url.href)
    } else if (host === 'github.com' || host === 'www.github.com' || host === 'raw.githubusercontent.com' || host === 'www.raw.githubusercontent.com') {
      payload = await this.resolveGithubUrl(url)
    } else {
      const text = await this.fetchLimited(url.href, { maxBytes: LIMITS.remoteFileBytes })
      payload = buildRemotePayload([{ path: 'SKILL.md', contents: text }], {
        origin: 'link', sourceUrl: url.href, sourceLabel: url.hostname, author: url.hostname, installs: null,
      })
    }
    return this.registerImport(payload)
  }

  async resolveContent(content, sourceUrl = null) {
    if (typeof content !== 'string' || content.trim() === '') throw new HubError(400, 'invalid-content', '请粘贴 SKILL.md 原文')
    if (Buffer.byteLength(content, 'utf8') > LIMITS.pasteBytes) throw new HubError(413, 'too-large', '粘贴内容超过 1 MiB 上限')
    let safeSource = null
    if (typeof sourceUrl === 'string' && sourceUrl.trim() !== '') {
      try {
        const parsed = parseHttpUrl(sourceUrl)
        safeSource = parsed.href
      } catch { safeSource = null }
    }
    const payload = buildRemotePayload([{ path: 'SKILL.md', contents: content }], {
      origin: 'link',
      sourceUrl: safeSource,
      sourceLabel: safeSource ? new URL(safeSource).hostname : '粘贴内容',
      author: null,
      installs: null,
    })
    return this.registerImport(payload)
  }

  pruneImports() {
    const now = this.now()
    for (const [key, entry] of this.imports) {
      if (entry.expiresAt <= now) this.imports.delete(key)
    }
    while (this.imports.size >= LIMITS.importTokens) {
      const first = this.imports.keys().next().value
      if (first === undefined) break
      this.imports.delete(first)
    }
  }

  registerImport(payload) {
    this.pruneImports()
    const importId = randomUUID()
    const preview = previewOfPayload(payload)
    this.imports.set(importId, { payload, preview, expiresAt: this.now() + 15 * 60 * 1000 })
    return { importId, ...preview }
  }

  async installImport(importId) {
    if (typeof importId !== 'string' || importId === '') throw new HubError(400, 'invalid-import', '导入凭据无效，请重新读取预览')
    const entry = this.imports.get(importId)
    if (!entry) throw new HubError(410, 'import-expired', '预览已过期或已安装，请重新读取来源')
    if (entry.expiresAt <= this.now()) {
      this.imports.delete(importId)
      throw new HubError(410, 'import-expired', '预览已过期，请重新读取来源')
    }
    return this.withLock(async () => {
      const payload = entry.payload
      if (await this.hasSkill(payload.name)) {
        throw new HubError(409, 'already-exists', `已存在名为 ${payload.name} 的技能，请先删除或重命名已有技能`)
      }
      const timestamp = this.now()
      const meta = {
        version: 1,
        origin: payload.origin,
        sourceUrl: payload.sourceUrl ?? null,
        sourceLabel: payload.sourceLabel ?? null,
        author: payload.author ?? null,
        installs: payload.installs ?? null,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      const staging = await this.writeStaging(payload.files, meta)
      try {
        await this.swapIn(staging, payload.name, null)
      } catch (error) {
        await fsp.rm(staging, { recursive: true, force: true }).catch(() => {})
        throw error
      }
      this.imports.delete(importId)
      this.notifyChange()
      return this.getSkill(payload.name)
    })
  }

  async importFromUrl(rawUrl) {
    const resolved = await this.resolveUrl(rawUrl)
    if (await this.hasSkill(resolved.name)) {
      throw new HubError(409, 'already-exists', `已存在名为 ${resolved.name} 的技能，请先删除或重命名已有技能`)
    }
    return this.installImport(resolved.importId)
  }

  provider() {
    const hub = this
    const toCandidate = (skill) => ({
      name: skill.name,
      description: skill.description,
      ...(skill.whenToUse ? { whenToUse: skill.whenToUse } : {}),
      invocation: { modelInvocable: skill.modelInvocable, userInvocable: skill.userInvocable },
      source: 'custom',
      provider: PROVIDER_NAME,
      path: skill.skillFile,
      resourceBase: { kind: 'directory', path: skill.directory },
      rank: PROVIDER_RANK,
      locator: { name: skill.name },
      metadata: { origin: skill.origin, sourceUrl: skill.sourceUrl, author: skill.author },
    })
    const load = async (name, options) => {
      options?.signal?.throwIfAborted?.()
      let skill
      try {
        skill = await hub.getSkill(name)
      } catch (error) {
        if (error instanceof HubError && error.status === 404) return undefined
        if (error instanceof HubError) {
          const wrapped = new Error(error.message)
          wrapped.name = 'SkillError'
          wrapped.code = 'SKILL_READ_FAILED'
          throw wrapped
        }
        throw error
      }
      options?.signal?.throwIfAborted?.()
      return {
        name: skill.name,
        description: skill.description,
        ...(skill.whenToUse ? { whenToUse: skill.whenToUse } : {}),
        invocation: { modelInvocable: skill.modelInvocable, userInvocable: skill.userInvocable },
        source: 'custom',
        provider: PROVIDER_NAME,
        path: skill.skillFile,
        resourceBase: { kind: 'directory', path: skill.directory },
        content: skill.body,
        metadata: { origin: skill.origin, sourceUrl: skill.sourceUrl, author: skill.author },
      }
    }
    return {
      name: PROVIDER_NAME,
      async list() {
        const skills = await hub.listSkills()
        return skills.map(toCandidate)
      },
      async get(candidate, options) {
        if (!candidate || typeof candidate.name !== 'string' || !isSkillName(candidate.name)) return undefined
        return load(candidate.name, options)
      },
    }
  }
}
