import test from 'node:test'
import assert from 'node:assert/strict'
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
    const found = await hub.search('react')
    assert.equal(found.results.length, 2)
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
