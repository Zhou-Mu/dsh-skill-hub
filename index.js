/**
 * Host half of Skill Hub: registers the saved-skill provider on DSH's skill
 * service and exposes owner-authenticated CRUD/import routes to the Web UI.
 */
import path from 'node:path'
import { HubError, PROVIDER_NAME, SkillHub } from './core.js'

export const inject = ['connection', 'skills']

const ROUTE_BASE = '/api/dsh-skill-hub'
const MAX_REQUEST_CHARS = 1536 * 1024

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

async function readJsonObject(request) {
  const text = await request.text()
  if (text.length > MAX_REQUEST_CHARS) throw new HubError(413, 'too-large', '请求内容过大')
  let parsed
  try { parsed = text === '' ? {} : JSON.parse(text) } catch { throw new HubError(400, 'invalid-request', '请求格式不正确') }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new HubError(400, 'invalid-request', '请求格式不正确')
  return parsed
}

function publicSkill(skill, withBody = false) {
  const { body, extras, ...rest } = skill
  return withBody ? { ...rest, body } : rest
}

export function apply(ctx, config = {}) {
  const configured = typeof config?.dataDir === 'string' && config.dataDir.trim() !== ''
    ? path.resolve(config.dataDir.trim())
    : (typeof process.env.DSH_SKILL_HUB_DIR === 'string' && path.isAbsolute(process.env.DSH_SKILL_HUB_DIR)
      ? path.resolve(process.env.DSH_SKILL_HUB_DIR)
      : undefined)
  const hub = new SkillHub({ dataDir: configured, logger: ctx.logger })
  void hub.init().catch((error) => ctx.logger?.warn?.(`skill-hub: init failed: ${error?.message ?? String(error)}`))

  ctx.effect(() => ctx.skills.registerProvider((control) => {
    hub.onChange = () => control.invalidate()
    if (typeof control.signal?.addEventListener === 'function') {
      control.signal.addEventListener('abort', () => {
        if (hub.onChange) hub.onChange = null
      }, { once: true })
    }
    return hub.provider()
  }), 'skill-hub: skill provider')

  async function route(_name, request, handler) {
    try {
      const body = await readJsonObject(request)
      const value = await handler(body)
      return jsonResponse(200, { ok: true, value })
    } catch (error) {
      if (error instanceof HubError) {
        return jsonResponse(error.status, { ok: false, error: { code: error.code, message: error.message } })
      }
      ctx.logger?.warn?.('skill-hub: %s failed: %s', _name, error?.stack ?? String(error))
      return jsonResponse(500, { ok: false, error: { code: 'internal-error', message: '技能中心遇到意外问题，请稍后重试' } })
    }
  }

  const routes = [
    ['list', async () => {
      const skills = await hub.listSkills()
      return { skills: skills.map(skill => publicSkill(skill, false)), dataDir: hub.dataDir, provider: PROVIDER_NAME, count: skills.length }
    }],
    ['get', async (body) => {
      if (typeof body.name !== 'string') throw new HubError(400, 'invalid-skill', '缺少技能名称')
      return { skill: publicSkill(await hub.getSkill(body.name), true) }
    }],
    ['search', async (body) => hub.search(body.query, { source: body.source })],
    ['skillhub/browse', async (body) => hub.browseSkillHub({
      page: body.page,
      pageSize: body.pageSize,
      keyword: body.keyword,
      source: body.source,
      category: body.category,
      apiKey: body.apiKey,
      price: body.price,
      sort: body.sort,
    })],
    ['skillhub/categories', async () => ({ items: await hub.getSkillHubCategories() })],
    ['resolve', async (body) => hub.resolveUrl(body.url)],
    ['resolve-content', async (body) => hub.resolveContent(body.content, body.sourceUrl)],
    ['install', async (body) => ({ skill: publicSkill(await hub.installImport(body.importId), false) })],
    ['save', async (body) => {
      const fields = {
        name: body.name,
        description: body.description,
        whenToUse: body.whenToUse,
        body: body.body,
        modelInvocable: body.modelInvocable,
        userInvocable: body.userInvocable,
      }
      if (typeof body.originalName === 'string' && body.originalName !== '') {
        return { skill: publicSkill(await hub.updateSkill(body.originalName, fields), false) }
      }
      return { skill: publicSkill(await hub.createSkill(fields), false) }
    }],
    ['delete', async (body) => hub.deleteSkill(body.name)],
  ]

  for (const [name, handler] of routes) {
    ctx.effect(() => ctx.connection.fetch.register({
      path: `${ROUTE_BASE}/${name}`,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: (request) => route(name, request, handler),
    }), `skill-hub: ${name} route`)
  }
}
