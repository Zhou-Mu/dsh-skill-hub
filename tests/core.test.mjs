import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { SkillHub, HubError, parseSkillMarkdown, serializeSkillMarkdown } from '../core.js'

async function makeHub(fetchImpl) {
  const tmpRoot = process.env.DSH_SKILL_HUB_TEST_TMP || path.resolve(process.cwd(), '.test-tmp')
  await fs.mkdir(tmpRoot, { recursive: true })
  const root = await fs.mkdtemp(path.join(tmpRoot, 'dsh-skill-hub-test-'))
  const hub = new SkillHub({ dataDir: root, fetchImpl })
  await hub.init()
  return { root, hub, cleanup: () => fs.rm(root, { recursive: true, force: true }) }
}

const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } })

test('frontmatter parser and serializer preserve unknown blocks and invocation flags', () => {
  const raw = [
    '---',
    'name: demo-skill',
    'description: >-',
    '  A folded description',
    '  that spans two lines.',
    'whenToUse: When testing',
    'disable-model-invocation: false',
    'user-invocable: false',
    'license: MIT',
    'metadata:',
    '  owner: example',
    '---',
    '',
    '# Body',
    'Do the thing.',
  ].join('\n')
  const parsed = parseSkillMarkdown(raw)
  assert.equal(parsed.name, 'demo-skill')
  assert.equal(parsed.description, 'A folded description that spans two lines.')
  assert.equal(parsed.modelInvocable, true)
  assert.equal(parsed.userInvocable, false)
  assert.match(parsed.extras, /license: MIT/)
  assert.match(parsed.extras, /owner: example/)
  assert.equal(parsed.body, '# Body\nDo the thing.')
  const round = parseSkillMarkdown(serializeSkillMarkdown(parsed, parsed.extras))
  assert.equal(round.description, parsed.description)
  assert.equal(round.userInvocable, false)
  assert.match(round.extras, /owner: example/)
})

test('invalid names and legacy invocation keys are rejected', () => {
  assert.throws(() => parseSkillMarkdown('---\nname: Bad_Name\ndescription: x\n---\nbody'), /kebab-case/)
  assert.throws(() => parseSkillMarkdown('---\nname: ok-name\ndescription: x\nmodelInvocable: true\n---\nbody'), /旧字段/)
  assert.throws(() => parseSkillMarkdown('no frontmatter'), /frontmatter/)
  assert.throws(() => parseSkillMarkdown('---\nname: empty-body\ndescription: x\n---\n'), /缺少指令正文/)
})

test('create, edit, rename, list and delete own skills', async () => {
  const { root, hub, cleanup } = await makeHub()
  try {
    let changes = 0
    hub.onChange = () => { changes += 1 }
    const skill = await hub.createSkill({
      name: 'weekly-report', description: 'Build a weekly report', whenToUse: 'Friday',
      body: '# Report\nSummarize progress.', modelInvocable: true, userInvocable: true,
    })
    assert.equal(skill.name, 'weekly-report')
    assert.equal(skill.origin, 'manual')
    assert.equal(skill.fileCount, 1)
    assert.equal(changes, 1)
    const file = path.join(root, 'skills', 'weekly-report', 'SKILL.md')
    assert.match(await fs.readFile(file, 'utf8'), /name: "weekly-report"/)
    await assert.rejects(() => hub.createSkill({ name: 'weekly-report', description: 'x', body: 'x' }), (error) => error.status === 409)
    await assert.rejects(() => hub.createSkill({ name: 'bad name', description: 'x', body: 'x' }), (error) => error.status === 400)

    await fs.mkdir(path.join(root, 'skills', 'weekly-report', 'references'), { recursive: true })
    await fs.writeFile(path.join(root, 'skills', 'weekly-report', 'references', 'notes.md'), 'keep me')
    const edited = await hub.updateSkill('weekly-report', {
      name: 'weekly-digest', description: 'Updated description', whenToUse: '',
      body: '# Digest\nUpdated.', modelInvocable: true, userInvocable: false,
    })
    assert.equal(edited.name, 'weekly-digest')
    assert.equal(edited.origin, 'manual')
    assert.equal(edited.fileCount, 2)
    assert.equal(await fs.readFile(path.join(root, 'skills', 'weekly-digest', 'references', 'notes.md'), 'utf8'), 'keep me')
    await assert.rejects(() => fs.stat(path.join(root, 'skills', 'weekly-report')), { code: 'ENOENT' })
    assert.equal((await hub.listSkills()).length, 1)
    assert.equal((await hub.getSkill('weekly-digest')).body, '# Digest\nUpdated.')

    const candidate = (await hub.provider().list())[0]
    assert.equal(candidate.name, 'weekly-digest')
    assert.equal(candidate.invocation.userInvocable, false)
    const loaded = await hub.provider().get(candidate)
    assert.equal(loaded.content, '# Digest\nUpdated.')
    assert.equal(loaded.resourceBase.kind, 'directory')

    await hub.deleteSkill('weekly-digest')
    assert.equal((await hub.listSkills()).length, 0)
    await assert.rejects(() => hub.getSkill('weekly-digest'), (error) => error.status === 404)
  } finally { await cleanup() }
})

test('search maps skills.sh results and resolve/install saves all files', async () => {
  const calls = []
  const fetchImpl = async (url) => {
    calls.push(String(url))
    if (String(url).startsWith('https://skills.sh/api/search')) {
      return json({ skills: [
        { id: 'vercel-labs/agent-skills/react-rules', source: 'vercel-labs/agent-skills', skillId: 'react-rules', name: 'react-rules', installs: 12345 },
        { id: 'open.feishu.cn/lark-event', source: 'open.feishu.cn', skillId: 'lark-event', name: 'lark-event', installs: 4 },
        { id: 12 },
      ] })
    }
    if (String(url) === 'https://skills.sh/api/download/vercel-labs/agent-skills/react-rules') {
      return json({ files: [
        { path: 'SKILL.md', contents: '---\nname: react-rules\ndescription: React guidance\nlicense: MIT\n---\n\n# React\nFollow rules.\n' },
        { path: 'references/checklist.md', contents: 'Checklist' },
        { path: 'scripts/check.mjs', contents: 'console.log("not executed")' },
      ] })
    }
    return json({}, 404)
  }
  const { root, hub, cleanup } = await makeHub(fetchImpl)
  try {
    const found = await hub.search('react', { source: 'skills.sh' })
    assert.equal(found.results.length, 2)
    assert.equal(found.sources['skills.sh'].ok, true)
    assert.equal(found.results[0].origin, 'skills.sh')
    assert.match(found.results[0].id, /^skills\.sh:/)
    assert.equal(found.results[0].installable, true)
    assert.equal(found.results[1].installable, false)
    assert.match(found.results[0].url, /skills\.sh/)

    const resolved = await hub.resolveUrl('https://skills.sh/vercel-labs/agent-skills/react-rules')
    assert.equal(resolved.name, 'react-rules')
    assert.equal(resolved.files.length, 3)
    assert.equal(resolved.origin, 'skills.sh')
    assert.equal(resolved.files.find((file) => file.path === 'SKILL.md').size > 0, true)
    assert.equal(resolved.body, '# React\nFollow rules.')
    const installed = await hub.installImport(resolved.importId)
    assert.equal(installed.origin, 'skills.sh')
    assert.equal(installed.sourceLabel, 'vercel-labs/agent-skills')
    const dir = path.join(root, 'skills', 'react-rules')
    assert.equal(await fs.readFile(path.join(dir, 'references', 'checklist.md'), 'utf8'), 'Checklist')
    assert.equal(await fs.readFile(path.join(dir, 'scripts', 'check.mjs'), 'utf8'), 'console.log("not executed")')
    assert.match(await fs.readFile(path.join(dir, 'SKILL.md'), 'utf8'), /license: MIT/)
    await assert.rejects(() => hub.installImport(resolved.importId), (error) => error.status === 410)

    await assert.rejects(
      () => hub.resolveUrl('https://skills.sh/open.feishu.cn/lark-event'),
      (error) => error instanceof HubError && error.code === 'no-snapshot',
    )
    assert.ok(calls.some((url) => url.includes('/api/search')))
  } finally { await cleanup() }
})

test('SkillHub search, page/canonical import, file verification, and install', async () => {
  const skillMd = '---\nname: skillhub-demo\ndescription: 来自 SkillHub 的演示技能\nversion: 1.2.3\n---\n\n# Demo\nDo the thing.'
  const guide = '# Guide\n中文说明'
  const files = [
    { path: 'SKILL.md', contents: skillMd },
    { path: 'references/guide.md', contents: guide },
  ]
  const sha = (value) => createHash('sha256').update(value).digest('hex')
  let corrupt = false
  const calls = []
  const fetchImpl = async (url) => {
    calls.push(String(url))
    const parsed = new URL(url)
    if (parsed.hostname === 'api.skillhub.cn' && parsed.pathname === '/api/skills') {
      return json({ code: 0, message: 'success', data: { total: 1, skills: [{
        slug: 'skillhub-demo', name: 'SkillHub 演示', ownerName: 'demo', version: '1.2.3',
        namespace: { canonicalName: '@demo/skillhub-demo', handle: 'demo', publicSlug: 'skillhub-demo' },
        downloads: 1234, stars: 56, installs: 1200, description_zh: '演示技能中文描述',
      }] } })
    }
    if (parsed.hostname === 'api.skillhub.cn' && parsed.pathname === '/api/v1/skills/skillhub-demo') {
      return json({
        slug: 'skillhub-demo',
        skill: { slug: 'skillhub-demo', displayName: 'SkillHub 演示', summary_zh: '演示技能中文描述', stats: { downloads: 1234, installs: 1200, stars: 56 } },
        namespace: { canonicalName: '@demo/skillhub-demo', handle: 'demo' },
        owner: { handle: 'demo' },
        latestVersion: { version: '1.2.3' },
      })
    }
    if (parsed.hostname === 'api.skillhub.cn' && parsed.pathname === '/api/v1/skills/skillhub-demo/files') {
      return json({ version: '1.2.3', count: files.length, files: files.map(file => ({
        path: file.path, size: Buffer.byteLength(file.contents), sha256: sha(file.contents + (corrupt ? '-bad' : '')),
      })) })
    }
    if (parsed.hostname === 'api.skillhub.cn' && parsed.pathname === '/api/v1/skills/skillhub-demo/file') {
      const file = files.find(item => item.path === parsed.searchParams.get('path'))
      return file ? new Response(file.contents) : json({ error: 'file not found' }, 404)
    }
    return json({}, 404)
  }
  const { root, hub, cleanup } = await makeHub(fetchImpl)
  try {
    const searched = await hub.search('周报', { source: 'skillhub' })
    assert.equal(searched.results.length, 1)
    assert.equal(searched.results[0].origin, 'skillhub')
    assert.equal(searched.results[0].name, 'SkillHub 演示')
    assert.equal(searched.results[0].installs, 1234)
    assert.equal(searched.results[0].version, '1.2.3')
    assert.equal(searched.results[0].sourceLabel, '@demo/skillhub-demo')
    assert.equal(searched.results[0].url, 'https://skillhub.cn/skills/demo/skillhub-demo')
    assert.equal(searched.sources.skillhub.ok, true)
    assert.ok(calls.some(url => url.includes('keyword=%E5%91%A8%E6%8A%A5')))

    const resolved = await hub.resolveUrl('https://skillhub.cn/skills/demo/skillhub-demo?version=1.2.3')
    assert.equal(resolved.name, 'skillhub-demo')
    assert.equal(resolved.origin, 'skillhub')
    assert.equal(resolved.version, '1.2.3')
    assert.equal(resolved.sourceLabel, '@demo/skillhub-demo')
    assert.equal(resolved.description, '来自 SkillHub 的演示技能')
    assert.match(resolved.sourceUrl, /^https:\/\/skillhub\.cn\/skills\/demo\/skillhub-demo/)
    assert.deepEqual(resolved.files.map(file => file.path), ['SKILL.md', 'references/guide.md'])
    assert.equal(resolved.body, '# Demo\nDo the thing.')
    assert.ok(calls.some(url => url === 'https://api.skillhub.cn/api/v1/skills/skillhub-demo?namespace=demo'))
    assert.ok(calls.some(url => url.includes('/files?version=1.2.3&namespace=demo')))

    const installed = await hub.installImport(resolved.importId)
    assert.equal(installed.origin, 'skillhub')
    assert.equal(installed.sourceLabel, '@demo/skillhub-demo')
    const dir = path.join(root, 'skills', 'skillhub-demo')
    assert.equal(await fs.readFile(path.join(dir, 'references', 'guide.md'), 'utf8'), guide)
    assert.match(await fs.readFile(path.join(dir, 'SKILL.md'), 'utf8'), /version: 1\.2\.3/)
    const provider = hub.provider()
    const candidates = await provider.list()
    assert.equal(candidates[0].name, 'skillhub-demo')
    assert.equal((await provider.get(candidates[0])).content, '# Demo\nDo the thing.')

    const canonical = await hub.resolveUrl('@demo/skillhub-demo')
    assert.equal(canonical.name, 'skillhub-demo')
    assert.equal(canonical.origin, 'skillhub')

    corrupt = true
    await assert.rejects(
      () => hub.resolveUrl('https://skillhub.cn/skills/demo/skillhub-demo'),
      (error) => error instanceof HubError && error.code === 'skillhub-checksum',
    )
  } finally { await cleanup() }
})

test('combined search keeps working when one source is unavailable', async () => {
  const fetchImpl = async (url) => {
    const parsed = new URL(url)
    if (parsed.hostname === 'api.skillhub.cn') return json({ error: 'service unavailable' }, 503)
    if (parsed.hostname === 'skills.sh' && parsed.pathname === '/api/search') {
      return json({ skills: [{ id: 'acme/skills/demo', source: 'acme/skills', skillId: 'demo', name: 'demo', installs: 9 }] })
    }
    return json({}, 404)
  }
  const { hub, cleanup } = await makeHub(fetchImpl)
  try {
    const found = await hub.search('demo')
    assert.equal(found.partial, true)
    assert.equal(found.sources.skillhub.ok, false)
    assert.equal(found.sources['skills.sh'].ok, true)
    assert.equal(found.results.length, 1)
    assert.equal(found.results[0].origin, 'skills.sh')
  } finally { await cleanup() }
})

test('SkillHub catalog browsing mirrors website filters and pagination', async () => {
  let categoryCalls = 0
  const calls = []
  const fetchImpl = async (url) => {
    calls.push(String(url))
    const parsed = new URL(url)
    if (parsed.pathname === '/api/v1/categories') {
      categoryCalls += 1
      return json({ count: 2, items: [
        { key: 'content-creation', name: '内容创作', nameEn: 'Content Creation', sortOrder: 20, active: true },
        { key: 'office-efficiency', name: '办公效率', nameEn: 'Office Efficiency', sortOrder: 10, active: true },
        { key: 'inactive', name: '已下线', sortOrder: 0, active: false },
      ] })
    }
    if (parsed.pathname === '/api/skills') {
      return json({ code: 0, message: 'success', data: { total: 55, skills: [
        {
          slug: 'weekly-demo', name: '周报演示', ownerName: 'demo', version: '1.4.0',
          namespace: { canonicalName: '@demo/weekly-demo', handle: 'demo', publicSlug: 'weekly-demo' },
          downloads: 100, installs: 10, stars: 5, description_zh: '生成周报的演示技能',
          category: 'office-efficiency', subCategories: [{ key: 'docs', name: '文档处理' }],
          labels: { requires_api_key: 'true', pricing_type: 'paid' }, source: 'community',
          publisher: { verified: true, name: 'Demo Inc' }, claim_state: 'unclaimed',
        },
        {
          slug: 'weekly-demo', name: '周报演示（企业版）', ownerName: 'zcwl', version: '0.1.0',
          namespace: { canonicalName: '@zcwl/weekly-demo', handle: 'zcwl', publicSlug: 'weekly-demo' },
          downloads: 20, installs: 0, stars: 1, description_zh: '同名不同命名空间的演示技能',
          category: 'office-efficiency', labels: { requires_api_key: 'false' }, source: 'enterprise',
          claim_state: 'unclaimed',
        },
      ] } })
    }
    return json({}, 404)
  }
  const { hub, cleanup } = await makeHub(fetchImpl)
  try {
    const first = await hub.getSkillHubCategories()
    const second = await hub.getSkillHubCategories()
    assert.deepEqual(first.map(item => item.key), ['office-efficiency', 'content-creation'])
    assert.equal(second.length, 2)
    assert.equal(categoryCalls, 1)

    const page = await hub.browseSkillHub({
      page: 2, pageSize: 24, keyword: '周报', source: 'community', category: 'office-efficiency',
      apiKey: 'required', price: 'paid', sort: 'trending',
    })
    assert.equal(page.total, 55)
    assert.equal(page.page, 2)
    assert.equal(page.hasMore, true)
    assert.equal(page.items.length, 2)
    const item = page.items[0]
    assert.equal(item.slug, 'weekly-demo')
    assert.equal(item.name, '周报演示')
    assert.equal(item.version, '1.4.0')
    assert.equal(item.requiresApiKey, true)
    assert.equal(item.isPaid, true)
    assert.equal(item.publisherVerified, true)
    assert.equal(item.sourceTag, 'SkillHub')
    assert.deepEqual(item.subCategories, ['文档处理'])
    assert.equal(item.category, 'office-efficiency')
    assert.equal(item.downloads, 100)
    assert.equal(item.stars, 5)
    assert.equal(item.url, 'https://skillhub.cn/skills/demo/weekly-demo')
    assert.equal(item.namespace, 'demo')
    assert.equal(page.items[0].id, 'skillhub:@demo/weekly-demo')
    assert.equal(page.items[1].id, 'skillhub:@zcwl/weekly-demo')
    assert.notEqual(page.items[0].id, page.items[1].id)

    const request = new URL(calls[calls.length - 1])
    assert.equal(request.searchParams.get('page'), '2')
    assert.equal(request.searchParams.get('pageSize'), '24')
    assert.equal(request.searchParams.get('sortBy'), 'score')
    assert.equal(request.searchParams.get('order'), 'desc')
    assert.equal(request.searchParams.get('keyword'), '周报')
    assert.equal(request.searchParams.get('source'), 'community')
    assert.equal(request.searchParams.get('category'), 'office-efficiency')
    assert.equal(request.searchParams.get('labels'), 'pricing_type:paid,requires_api_key:true')

    await assert.rejects(() => hub.browseSkillHub({ source: 'invalid' }), (error) => error.code === 'invalid-source')
    await assert.rejects(() => hub.browseSkillHub({ sort: 'bad' }), (error) => error.code === 'invalid-query')
    await assert.rejects(() => hub.browseSkillHub({ page: 0 }), (error) => error.code === 'invalid-query')
  } finally { await cleanup() }
})

test('remote file validation rejects traversal and absolute paths', async () => {
  const fetchImpl = async () => json({ files: [
    { path: 'SKILL.md', contents: '---\nname: safe-skill\ndescription: x\n---\nbody' },
    { path: '../escape.txt', contents: 'bad' },
  ] })
  const { hub, cleanup } = await makeHub(fetchImpl)
  try {
    await assert.rejects(() => hub.resolveUrl('https://skills.sh/acme/repo/safe-skill'), (error) => error.code === 'unsafe-file')
    await assert.rejects(() => hub.resolveContent('---\nname: Bad\ndescription: x\n---\nbody'), (error) => error.code === 'invalid-skill')
    const pasted = await hub.resolveContent('---\nname: pasted-ok\ndescription: Works\n---\n# Hello')
    assert.equal(pasted.name, 'pasted-ok')
    assert.equal(pasted.origin, 'link')
  } finally { await cleanup() }
})

test('GitHub directory link imports nested resources', async () => {
  const fetchImpl = async (url) => {
    const parsed = new URL(url)
    if (parsed.pathname === '/repos/acme/skills/contents/skills/demo') {
      return json([
        { type: 'file', path: 'skills/demo/SKILL.md', size: 58, download_url: 'https://raw.githubusercontent.com/acme/skills/main/skills/demo/SKILL.md' },
        { type: 'dir', path: 'skills/demo/references' },
      ])
    }
    if (parsed.pathname === '/repos/acme/skills/contents/skills/demo/references') {
      return json([
        { type: 'file', path: 'skills/demo/references/guide.md', size: 5, download_url: 'https://raw.githubusercontent.com/acme/skills/main/skills/demo/references/guide.md' },
      ])
    }
    if (parsed.pathname.endsWith('/contents/skills/demo/SKILL.md')) return new Response('---\nname: demo\ndescription: GitHub demo\n---\n# Demo')
    if (url.endsWith('guide.md')) return new Response('Guide')
    return new Response('', { status: 404 })
  }
  const { hub, cleanup } = await makeHub(fetchImpl)
  try {
    const resolved = await hub.resolveUrl('https://github.com/acme/skills/tree/main/skills/demo')
    assert.equal(resolved.name, 'demo')
    assert.deepEqual(resolved.files.map((file) => file.path), ['SKILL.md', 'references/guide.md'])
    const installed = await hub.installImport(resolved.importId)
    assert.equal(installed.sourceUrl, 'https://github.com/acme/skills/tree/main/skills/demo')
    assert.equal(installed.origin, 'link')
  } finally { await cleanup() }
})
