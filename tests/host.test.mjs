import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { apply } from '../index.js'

function makeContext(dataDir) {
  const routes = new Map()
  const effects = []
  let providerFactory
  const ctx = {
    logger: { warn() {} },
    effect(fn) { const dispose = fn(); effects.push(dispose); return dispose },
    skills: { registerProvider(create) { providerFactory = create; return () => {} } },
    connection: { fetch: { register(route) { routes.set(route.path, route); return async () => {} } } },
  }
  apply(ctx, { dataDir })
  const call = async (name, body) => {
    const route = routes.get(`/api/dsh-skill-hub/${name}`)
    assert.ok(route, `route ${name} registered`)
    const response = await route.fetch(new Request(`http://127.0.0.1/api/dsh-skill-hub/${name}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}),
    }))
    return { status: response.status, payload: await response.json() }
  }
  return { ctx, routes, effects, call, getProviderFactory: () => providerFactory }
}

test('host registers routes, provider, and serves save/list/get/delete', async () => {
  const tmp = path.resolve('.test-tmp', `host-${Date.now()}-${Math.random().toString(36).slice(2)}`)
  await fs.mkdir(tmp, { recursive: true })
  try {
    const harness = makeContext(tmp)
    assert.deepEqual([...harness.routes.keys()].sort(), [
      'get', 'install', 'list', 'resolve', 'resolve-content', 'save', 'search', 'delete',
      'skillhub/browse', 'skillhub/categories',
    ].map((name) => `/api/dsh-skill-hub/${name}`).sort())
    assert.equal(typeof harness.getProviderFactory(), 'function')

    const saved = await harness.call('save', {
      name: 'host-test', description: 'A host route test', whenToUse: 'testing',
      body: '# Host Test\nRun the flow.', modelInvocable: true, userInvocable: true,
    })
    assert.equal(saved.status, 200)
    assert.equal(saved.payload.ok, true)
    assert.equal(saved.payload.value.skill.name, 'host-test')
    assert.equal('body' in saved.payload.value.skill, false)

    const listed = await harness.call('list', {})
    assert.equal(listed.payload.value.count, 1)
    assert.equal(listed.payload.value.skills[0].name, 'host-test')
    assert.equal('body' in listed.payload.value.skills[0], false)

    const got = await harness.call('get', { name: 'host-test' })
    assert.match(got.payload.value.skill.body, /Run the flow/)

    let invalidated = 0
    const provider = harness.getProviderFactory()({ signal: new AbortController().signal, invalidate: () => { invalidated += 1 } })
    const candidates = await provider.list()
    assert.equal(candidates.length, 1)
    assert.equal(candidates[0].provider, 'skill-hub')
    assert.equal(candidates[0].resourceBase.kind, 'directory')
    const loaded = await provider.get(candidates[0])
    assert.match(loaded.content, /Run the flow/)

    const duplicate = await harness.call('save', { name: 'host-test', description: 'dup', body: 'dup' })
    assert.equal(duplicate.status, 409)
    assert.equal(duplicate.payload.ok, false)
    assert.equal(duplicate.payload.error.code, 'already-exists')

    const removed = await harness.call('delete', { name: 'host-test' })
    assert.equal(removed.payload.value.removed, true)
    assert.equal(invalidated, 1)
    const missing = await harness.call('get', { name: 'host-test' })
    assert.equal(missing.status, 404)
  } finally {
    await fs.rm(tmp, { recursive: true, force: true })
  }
})
