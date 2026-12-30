window.__ModuleLoader__.load({
  id: '@local/dsh-skill-hub',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback, useMemo, useSyncExternalStore } = React
    const NS = 'dshSkillHub'
    const API = '/api/dsh-skill-hub'
    const PANEL_ID = 'skill-hub'
    const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

    const en = {
      'nav.skills': 'Skills',
      'tabs.label': 'Skill Hub sections',
      'tab.library': 'My skills',
      'tab.discover': 'Discover',
      'title': 'Skill Hub',
      'subtitle': 'Collect useful skills and turn your own workflow into reusable instructions. Saved skills are picked up by DSH and load on demand.',
      'action.new': 'New skill',
      'action.import': 'Import from link',
      'action.refresh': 'Refresh',
      'search.placeholder': 'Search skills.sh — React, testing, docs…',
      'search.button': 'Search',
      'search.hint': 'Search is powered by skills.sh. GitHub-hosted skills can be saved after preview.',
      'search.try': 'Try',
      'search.sourcesLabel': 'Sources',
      'search.sourceAll': 'All sources',
      'search.sourceSkillHub': 'SkillHub',
      'search.sourceSkillsSh': 'skills.sh',
      'search.degraded': '{source} is temporarily unavailable; showing results from the other source.',
      'search.downloads': 'downloads',
      'search.stars': 'stars',
      'search.loading': 'Searching skills.sh…',
      'search.empty': 'No skills matched. Try another keyword.',
      'search.emptyPrompt': 'Search by task, tool, or topic to discover community skills.',
      'search.error': 'Search failed',
      'search.source': 'Source',
      'search.installs': 'installs',
      'search.preview': 'Preview & get',
      'search.view': 'View source',
      'search.count': '{count} results',
      'search.noSnapshot': 'No snapshot',
      'discover.modeLabel': 'Discovery mode',
      'discover.modeSkillHub': 'SkillHub catalog',
      'discover.modeSkillsSh': 'skills.sh search',
      'catalog.title': 'All skills',
      'catalog.subtitle': 'Browse the complete public SkillHub catalog with the same rankings and filters as skillhub.cn.',
      'catalog.total': '{total} skills · {loaded} loaded',
      'catalog.searchPlaceholder': 'Search skill name, description, or keyword…',
      'catalog.sortLabel': 'Ranking and pricing',
      'catalog.sortStars': 'Most starred',
      'catalog.sortTrending': 'Trending',
      'catalog.sortNew': 'Recently added',
      'catalog.paySkill': 'Pay Skill',
      'catalog.sourceAll': 'All publishers',
      'catalog.sourceClawhub': 'ClawHub',
      'catalog.sourceSkillHub': 'SkillHub',
      'catalog.categoryAll': 'All categories',
      'catalog.categoryLoadFailed': 'Couldn’t load categories',
      'catalog.apiKeyAll': 'API key (any)',
      'catalog.apiKeyRequired': 'Needs API key',
      'catalog.apiKeyNone': 'No API key',
      'catalog.clearFilters': 'Clear filters',
      'catalog.clearAll': 'Clear all filters',
      'catalog.loading': 'Loading the SkillHub catalog…',
      'catalog.loadingMore': 'Loading more…',
      'catalog.loadMore': 'Load more',
      'catalog.loadedCount': 'Showing {loaded} of {total}',
      'catalog.allShown': 'All {count} skills loaded',
      'catalog.emptyTitle': 'No matching skills',
      'catalog.emptyBody': 'Try a different keyword or clear some filters.',
      'catalog.apiKeyBadge': 'Needs API key',
      'catalog.paidBadge': 'Paid',
      'catalog.verifiedBadge': 'Verified publisher',
      'catalog.enterpriseBadge': 'Enterprise',
      'catalog.noDescription': 'No description',
      'library.loading': 'Loading saved skills…',
      'library.emptyTitle': 'No saved skills yet',
      'library.emptyBody': 'Write your own workflow as a reusable skill, or import one from skills.sh or a link.',
      'library.emptyNew': 'Create first skill',
      'library.emptyDiscover': 'Discover skills',
      'library.count': '{count} saved · available to sessions',
      'library.path': 'Library folder',
      'library.copyPath': 'Copy path',
      'library.copied': 'Path copied',
      'library.copyFailed': 'Could not copy the path',
      'library.edit': 'Edit',
      'library.delete': 'Remove',
      'library.source': 'Source',
      'library.modelOff': 'Model auto-load off',
      'library.userOff': 'Slash call off',
      'library.loadFailed': 'Couldn’t load the skill library',
      'library.retry': 'Retry',
      'origin.manual': 'My skill',
      'origin.skills.sh': 'From skills.sh',
      'origin.skillhub': 'From SkillHub',
      'origin.link': 'Imported link',
      'editor.newTitle': 'New skill',
      'editor.editTitle': 'Edit skill',
      'editor.subtitle': 'Saved as a portable SKILL.md and picked up by DSH automatically.',
      'editor.name': 'Name',
      'editor.nameHint': 'Lowercase letters, digits, and hyphens, e.g. weekly-report.',
      'editor.description': 'Description',
      'editor.descriptionHint': 'DSH shows this to the model so it can decide when to load the skill.',
      'editor.when': 'When to use (optional)',
      'editor.whenHint': 'Extra routing context kept in the skill metadata.',
      'editor.body': 'Instructions',
      'editor.bodyHint': 'Write concrete steps, constraints, and output format. Relative scripts and references resolve from this skill’s folder.',
      'editor.bodyPlaceholder': '# Workflow\n\n## When to use\n\n## Steps\n\n1. …\n\n## Output\n\n- …',
      'editor.invocation': 'Invocation',
      'editor.model': 'Model can load it automatically',
      'editor.modelHint': 'Appears in the model’s available-skills catalog.',
      'editor.user': 'I can call it with /{name}',
      'editor.userHint': 'Appears in the composer skill picker and slash invocation.',
      'editor.invocationError': 'Keep at least one invocation method enabled.',
      'editor.cancel': 'Cancel',
      'editor.save': 'Save skill',
      'editor.saving': 'Saving…',
      'editor.saved': 'Saved “{name}”. Use /{name} in a conversation to try it.',
      'editor.savedModelOnly': 'Saved “{name}”. It will load automatically when a task matches.',
      'editor.error.name': 'Use lowercase letters, digits, and hyphens only.',
      'editor.error.required': 'This field is required.',
      'editor.error.body': 'Instructions cannot be empty.',
      'editor.resourcesNote': 'Existing scripts and references in this skill are kept when you edit it.',
      'import.title': 'Import from the web',
      'import.subtitle': 'Supports SkillHub and skills.sh pages, GitHub skill folders, SKILL.md raw links, pasted SKILL.md content, and SkillHub names like @owner/skill.',
      'import.urlTab': 'Link',
      'import.pasteTab': 'Paste SKILL.md',
      'import.url': 'Link',
      'import.urlHint': 'Paste a SkillHub or skills.sh skill page, GitHub skill folder, raw SKILL.md URL, or a SkillHub canonical name such as @owner/skill.',
      'import.urlPlaceholder': 'https://skillhub.cn/skills/owner/skill',
      'import.paste': 'SKILL.md content',
      'import.pasteHint': 'Paste the whole file, including its YAML frontmatter with name and description.',
      'import.pastePlaceholder': '---\nname: my-skill\ndescription: What this skill does\n---\n\n# Instructions\n\n1. …',
      'import.read': 'Read preview',
      'import.reading': 'Reading source…',
      'import.resubmit': 'Re-read source',
      'import.save': 'Save to library',
      'import.saving': 'Saving…',
      'import.saved': 'Imported “{name}” into your skill library.',
      'import.previewTitle': 'Preview',
      'import.files': 'Files ({count})',
      'import.notIncluded': 'Only SKILL.md is included for direct raw or pasted imports. Use a GitHub skill folder link to bring references and scripts.',
      'import.trust': 'Third-party skill — review the instructions before saving. Importing never runs its scripts.',
      'import.exists': 'A skill named “{name}” already exists. Remove or rename it first.',
      'import.existsShort': 'Already in library',
      'import.quota': 'Up to 80 files, 1 MiB per file, 8 MiB total.',
      'import.urlRequired': 'Enter a link first.',
      'import.contentRequired': 'Paste the SKILL.md content first.',
      'remote.loading': 'Loading remote skill…',
      'remote.failed': 'Couldn’t load this skill',
      'remote.close': 'Close',
      'remote.retry': 'Retry',
      'delete.title': 'Remove skill?',
      'delete.body': '“{name}” and its local files will be deleted from the library. This cannot be undone.',
      'delete.cancel': 'Cancel',
      'delete.confirm': 'Remove skill',
      'delete.removing': 'Removing…',
      'delete.done': 'Removed “{name}”.',
      'modal.close': 'Close dialog',
      'picker.button': 'Skills',
      'picker.tooltip': 'Pick a saved skill for this message',
      'picker.search': 'Filter skills…',
      'picker.emptyTitle': 'No saved skills to pick',
      'picker.emptyBody': 'Create or import a skill in Skill Hub.',
      'picker.noMatch': 'No matching skills.',
      'picker.manage': 'Open Skill Hub',
      'picker.modelOnly': 'Model only',
      'picker.loadFailed': 'Couldn’t load skills',
      'picker.retry': 'Retry',
      'picker.busy': 'Finish sending the current message first.',
      'picker.stale': 'The message changed while picking. Please pick again.',
      'picker.hint': '↑↓ to move · Enter to pick · Esc to close',
      'common.loading': 'Loading…',
    }
    const zh = {
      'nav.skills': '技能',
      'tabs.label': '技能中心分区',
      'tab.library': '我的技能',
      'tab.discover': '发现技能',
      'title': '技能中心',
      'subtitle': '把好用的技能收进来，也把自己的工作方法沉淀成可复用的指令。保存后自动接入 DSH，按需加载。',
      'action.new': '新建技能',
      'action.import': '从链接导入',
      'action.refresh': '刷新',
      'search.placeholder': '搜索 skills.sh，例如 React、测试、文档…',
      'search.button': '搜索',
      'search.hint': '搜索由 skills.sh 提供；GitHub 来源的社区技能可在预览后一键保存到技能库。',
      'search.try': '试试',
      'search.sourcesLabel': '来源',
      'search.sourceAll': '全部来源',
      'search.sourceSkillHub': 'SkillHub',
      'search.sourceSkillsSh': 'skills.sh',
      'search.degraded': '{source} 暂时不可用，当前仅显示其他来源的结果。',
      'search.downloads': '次下载',
      'search.stars': '收藏',
      'search.loading': '正在搜索 skills.sh…',
      'search.empty': '没有找到相关技能，换个关键词试试。',
      'search.emptyPrompt': '按任务、工具或主题搜索社区技能，例如 React、设计、文档。',
      'search.error': '搜索失败',
      'search.source': '来源',
      'search.installs': '次安装',
      'search.preview': '预览并获取',
      'search.view': '查看来源',
      'search.count': '找到 {count} 个技能',
      'search.noSnapshot': '暂无下载快照',
      'discover.modeLabel': '发现方式',
      'discover.modeSkillHub': 'SkillHub 技能广场',
      'discover.modeSkillsSh': 'skills.sh 搜索',
      'catalog.title': '全部技能',
      'catalog.subtitle': '浏览 SkillHub 全部公开技能，提供与 skillhub.cn 相同的榜单、来源、分类和 API Key 筛选。',
      'catalog.total': '共 {total} 个技能 · 已加载 {loaded} 个',
      'catalog.searchPlaceholder': '搜索技能名称、描述或关键词…',
      'catalog.sortLabel': '榜单与付费筛选',
      'catalog.sortStars': '收藏榜',
      'catalog.sortTrending': '飙升榜',
      'catalog.sortNew': '最近上新',
      'catalog.paySkill': 'Pay Skill',
      'catalog.sourceAll': '所有来源',
      'catalog.sourceClawhub': 'ClawHub',
      'catalog.sourceSkillHub': 'SkillHub',
      'catalog.categoryAll': '所有场景分类',
      'catalog.categoryLoadFailed': '分类加载失败',
      'catalog.apiKeyAll': 'API Key（不限）',
      'catalog.apiKeyRequired': '需要 API Key',
      'catalog.apiKeyNone': '无需 API Key',
      'catalog.clearFilters': '清除筛选',
      'catalog.clearAll': '清除所有筛选',
      'catalog.loading': '正在读取 SkillHub 技能广场…',
      'catalog.loadingMore': '正在加载更多…',
      'catalog.loadMore': '加载更多',
      'catalog.loadedCount': '已展示 {loaded} / {total}',
      'catalog.allShown': '已展示全部 {count} 个 Skill',
      'catalog.emptyTitle': '没有找到匹配的技能',
      'catalog.emptyBody': '换个关键词，或清除部分筛选条件后再试。',
      'catalog.apiKeyBadge': '需配置 API Key',
      'catalog.paidBadge': '付费',
      'catalog.verifiedBadge': '企业认证',
      'catalog.enterpriseBadge': '企业',
      'catalog.noDescription': '暂无简介',
      'library.loading': '正在读取技能库…',
      'library.emptyTitle': '还没有保存的技能',
      'library.emptyBody': '把自己的工作方法写成可复用的技能，或者从 skills.sh 与链接导入别人的技能。',
      'library.emptyNew': '新建第一个技能',
      'library.emptyDiscover': '去发现技能',
      'library.count': '已保存 {count} 个技能 · 会话中可用',
      'library.path': '技能库目录',
      'library.copyPath': '复制路径',
      'library.copied': '已复制路径',
      'library.copyFailed': '复制路径失败',
      'library.edit': '编辑',
      'library.delete': '移除',
      'library.source': '来源',
      'library.modelOff': '模型不自动加载',
      'library.userOff': '不能用 / 名称调用',
      'library.loadFailed': '技能库读取失败',
      'library.retry': '重试',
      'origin.manual': '我的创作',
      'origin.skills.sh': '来自 skills.sh',
      'origin.skillhub': '来自 SkillHub',
      'origin.link': '链接导入',
      'editor.newTitle': '新建技能',
      'editor.editTitle': '编辑技能',
      'editor.subtitle': '保存为标准 SKILL.md，并自动接入 DSH。',
      'editor.name': '名称',
      'editor.nameHint': '小写字母、数字和连字符，例如 weekly-report。',
      'editor.description': '简介',
      'editor.descriptionHint': '模型根据它判断何时加载该技能。',
      'editor.when': '适用时机（可选）',
      'editor.whenHint': '补充说明适用场景，保存在技能元数据中。',
      'editor.body': '指令正文',
      'editor.bodyHint': '写清步骤、约束与输出格式；同目录下的脚本与参考资料可在正文中引用。',
      'editor.bodyPlaceholder': '# 工作流程\n\n## 适用场景\n\n## 步骤\n\n1. …\n\n## 输出格式\n\n- …',
      'editor.invocation': '调用方式',
      'editor.model': '允许模型按需自动加载',
      'editor.modelHint': '出现在模型的可用技能目录中。',
      'editor.user': '允许我在输入框用 /{name} 调用',
      'editor.userHint': '出现在输入框的技能选择和 / 调用中。',
      'editor.invocationError': '至少保留一种调用方式。',
      'editor.cancel': '取消',
      'editor.save': '保存技能',
      'editor.saving': '保存中…',
      'editor.saved': '已保存「{name}」，现在可以在会话里用 /{name} 调用。',
      'editor.savedModelOnly': '已保存「{name}」，模型会在任务匹配时自动加载。',
      'editor.error.name': '名称只能包含小写字母、数字和连字符。',
      'editor.error.required': '请填写此项。',
      'editor.error.body': '请填写指令正文。',
      'editor.resourcesNote': '编辑技能时会保留该技能已有的脚本和参考资料。',
      'import.title': '从网页导入技能',
      'import.subtitle': '支持 SkillHub 与 skills.sh 技能页、GitHub 技能目录、SKILL.md 原始链接、粘贴原文，以及 @作者/技能名。',
      'import.urlTab': '链接',
      'import.pasteTab': '粘贴 SKILL.md',
      'import.url': '链接',
      'import.urlHint': '粘贴 SkillHub 或 skills.sh 技能页、GitHub 技能目录、原始 SKILL.md 链接，也可以输入 SkillHub 规范名 @作者/技能名。',
      'import.urlPlaceholder': 'https://skillhub.cn/skills/owner/skill',
      'import.paste': 'SKILL.md 原文',
      'import.pasteHint': '粘贴完整文件，包括以 --- 包裹的 YAML frontmatter（含 name、description）。',
      'import.pastePlaceholder': '---\nname: my-skill\ndescription: What this skill does\n---\n\n# Instructions\n\n1. …',
      'import.read': '读取预览',
      'import.reading': '正在读取来源…',
      'import.resubmit': '重新读取来源',
      'import.save': '保存到技能库',
      'import.saving': '保存中…',
      'import.saved': '已把「{name}」导入技能库。',
      'import.previewTitle': '预览',
      'import.files': '文件（{count}）',
      'import.notIncluded': '直接粘贴或原始 SKILL.md 链接只包含 SKILL.md；如需一并保存参考资料和脚本，请使用 GitHub 技能目录链接。',
      'import.trust': '第三方技能：保存前请检查指令内容；导入过程不会执行其中的脚本。',
      'import.exists': '已存在同名技能「{name}」，请先移除或重命名。',
      'import.existsShort': '已在技能库中',
      'import.quota': '最多 80 个文件，单文件 1 MiB、总计 8 MiB。',
      'import.urlRequired': '请先输入链接。',
      'import.contentRequired': '请先粘贴 SKILL.md 原文。',
      'remote.loading': '正在读取远程技能…',
      'remote.failed': '无法读取该技能',
      'remote.close': '关闭',
      'remote.retry': '重试',
      'delete.title': '移除技能？',
      'delete.body': '将从技能库删除「{name}」及其本地文件，且无法撤销。',
      'delete.cancel': '取消',
      'delete.confirm': '移除技能',
      'delete.removing': '移除中…',
      'delete.done': '已移除「{name}」。',
      'modal.close': '关闭对话框',
      'picker.button': '技能',
      'picker.tooltip': '为这条消息选择一个已保存的技能',
      'picker.search': '筛选技能…',
      'picker.emptyTitle': '还没有可选择的技能',
      'picker.emptyBody': '请先到技能中心新建或导入技能。',
      'picker.noMatch': '没有匹配的技能。',
      'picker.manage': '打开技能中心',
      'picker.modelOnly': '仅模型调用',
      'picker.loadFailed': '读取技能失败',
      'picker.retry': '重试',
      'picker.busy': '请先完成当前消息的发送。',
      'picker.stale': '选择时输入框内容发生变化，请重试。',
      'picker.hint': '↑↓ 选择 · Enter 确认 · Esc 关闭',
      'common.loading': '加载中…',
    }

    const css = `
.dshub-page {
  height: 100%;
  overflow: auto;
  box-sizing: border-box;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
}
.dshub-page *, .dshub-modal-overlay *, .dshub-pick-pop * { box-sizing: border-box; }
.dshub-page-inner { max-width: 1080px; margin: 0 auto; padding: 26px 28px 72px; }
.dshub-hero { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px 24px; flex-wrap: wrap; }
.dshub-title { margin: 0; font-size: 22px; line-height: 30px; font-weight: 650; letter-spacing: -0.01em; }
.dshub-subtitle { margin: 6px 0 0; max-width: 620px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dshub-hero-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dshub-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 34px; padding: 0 12px; border-radius: 9px; border: 1px solid transparent;
  font: inherit; font-size: 13px; line-height: 20px; font-weight: 550; white-space: nowrap;
  cursor: pointer; transition: background 120ms ease, border-color 120ms ease, opacity 120ms ease;
}
.dshub-btn:focus-visible, .dshub-icon-btn:focus-visible, .dshub-tab:focus-visible, .dshub-card-btn:focus-visible,
.dshub-pick-trigger:focus-visible, .dshub-pick-item:focus-visible, .dshub-link-btn:focus-visible, .dshub-chip:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px;
}
.dshub-btn:disabled { opacity: 0.45; cursor: default; }
.dshub-btn-primary { background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); border-color: var(--dsw-alias-label-primary); }
.dshub-btn-primary:hover:not(:disabled) { opacity: 0.88; }
.dshub-btn-secondary { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.dshub-btn-secondary:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.dshub-btn-ghost { background: transparent; color: var(--dsw-alias-label-secondary); padding: 0 8px; }
.dshub-btn-ghost:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dshub-btn-danger { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.dshub-btn-danger:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.dshub-btn-sm { height: 30px; padding: 0 10px; font-size: 12px; border-radius: 8px; }
.dshub-icon-btn {
  width: 34px; height: 34px; padding: 0; display: inline-flex; align-items: center; justify-content: center;
  border: 0; border-radius: 9px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer;
}
.dshub-icon-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dshub-icon-btn:disabled { opacity: 0.4; cursor: default; }
.dshub-tabs { display: flex; align-items: center; gap: 6px; margin: 22px 0 18px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.dshub-tab {
  position: relative; display: inline-flex; align-items: center; gap: 7px; height: 38px; padding: 0 11px;
  border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px;
  font-weight: 550; cursor: pointer; border-radius: 8px 8px 0 0;
}
.dshub-tab:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.dshub-tab[aria-selected="true"] { color: var(--dsw-alias-label-primary); }
.dshub-tab[aria-selected="true"]::after {
  content: ""; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 2px;
  border-radius: 2px; background: var(--dsw-alias-brand-primary);
}
.dshub-tab-count {
  min-width: 20px; height: 18px; padding: 0 5px; display: inline-flex; align-items: center; justify-content: center;
  border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary);
  font-size: 11px; font-variant-numeric: tabular-nums;
}
.dshub-spinner {
  width: 16px; height: 16px; display: inline-block; flex: none; border-radius: 50%;
  border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary);
  animation: dshub-spin 720ms linear infinite;
}
.dshub-spinner-lg { width: 26px; height: 26px; border-width: 2.5px; }
@keyframes dshub-spin { to { transform: rotate(360deg); } }
.dshub-loading-row { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 56px 16px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
.dshub-error {
  display: flex; align-items: flex-start; gap: 9px; padding: 11px 12px; border-radius: 10px;
  border: 1px solid var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 19px;
}
.dshub-error > svg { flex: none; margin-top: 1px; color: var(--dsw-alias-state-error-primary); }
.dshub-error-text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.dshub-error .dshub-btn { flex: none; }
.dshub-notice {
  display: flex; align-items: flex-start; gap: 9px; padding: 10px 12px; border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px;
}
.dshub-notice > svg { flex: none; margin-top: 1px; }
.dshub-notice-warn { border-color: var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-label-primary); }
.dshub-notice-warn > svg { color: var(--dsw-alias-state-warn-primary); }
.dshub-library-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px 16px; flex-wrap: wrap;
  margin-bottom: 14px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px;
}
.dshub-library-count { font-weight: 550; color: var(--dsw-alias-label-primary); }
.dshub-path { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
.dshub-path-label { margin-right: 3px; }
.dshub-path code {
  max-width: 330px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 2px 6px;
  border-radius: 6px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px;
}
.dshub-link-btn {
  border: 0; background: transparent; color: var(--dsw-alias-brand-primary); cursor: pointer; padding: 2px 4px;
  border-radius: 5px; font: inherit; font-size: 12px; display: inline-flex; align-items: center; gap: 4px; text-decoration: none;
}
.dshub-link-btn:hover { text-decoration: underline; }
.dshub-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(286px, 1fr)); gap: 14px; }
.dshub-card {
  display: flex; flex-direction: column; min-width: 0; padding: 16px; border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  transition: border-color 120ms ease;
}
.dshub-card:hover { border-color: var(--dsw-alias-border-l2); }
.dshub-card-head { display: flex; align-items: flex-start; gap: 11px; min-width: 0; }
.dshub-skill-glyph {
  flex: none; width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center;
  border-radius: 10px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary);
  font-size: 15px; font-weight: 700; text-transform: uppercase;
}
.dshub-card-heading { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }
.dshub-card-name {
  margin: 0; font-size: 14px; line-height: 20px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.dshub-card-source { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dshub-badges { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
.dshub-badge {
  display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 6px;
  border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary);
  font-size: 10.5px; line-height: 15px; white-space: nowrap; background: var(--dsw-alias-bg-base);
}
.dshub-badge-muted { color: var(--dsw-alias-label-secondary); }
.dshub-badge-warn { border-color: var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-label-primary); }
.dshub-badge-accent { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.dshub-card-desc {
  margin: 11px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 19px;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; min-height: 38px;
  overflow-wrap: anywhere;
}
.dshub-result-desc {
  margin: 10px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  min-height: 36px; overflow-wrap: anywhere;
}
.dshub-card-when {
  margin: 7px 0 0; padding: 7px 8px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 17px;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.dshub-card-meta {
  display: flex; align-items: center; flex-wrap: wrap; gap: 5px 9px; margin-top: 12px;
  color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px;
}
.dshub-meta-dot { width: 2px; height: 2px; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); }
.dshub-card-actions {
  display: flex; align-items: center; gap: 6px; margin-top: 13px; padding-top: 11px;
  border-top: 1px solid var(--dsw-alias-border-l1);
}
.dshub-card-actions .dshub-spacer { flex: 1; }
.dshub-empty {
  display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
  padding: 56px 20px 60px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 16px;
}
.dshub-empty-icon {
  width: 58px; height: 58px; display: inline-flex; align-items: center; justify-content: center;
  border-radius: 18px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); margin-bottom: 14px;
}
.dshub-empty h3 { margin: 0; font-size: 16px; line-height: 23px; font-weight: 650; }
.dshub-empty p { margin: 7px 0 0; max-width: 430px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dshub-empty-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: center; margin-top: 18px; }
.dshub-search-block { display: flex; flex-direction: column; gap: 12px; }
.dshub-search-form { display: flex; align-items: center; gap: 8px; }
.dshub-search-box {
  position: relative; flex: 1; min-width: 0; display: flex; align-items: center;
}
.dshub-search-box > svg { position: absolute; left: 12px; color: var(--dsw-alias-label-secondary); pointer-events: none; }
.dshub-input, .dshub-textarea {
  width: 100%; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px;
  outline: none; transition: border-color 120ms ease, box-shadow 120ms ease;
}
.dshub-input { height: 38px; padding: 0 11px; }
.dshub-input::placeholder, .dshub-textarea::placeholder { color: var(--dsw-alias-state-idle-primary); opacity: 0.85; }
.dshub-input:focus, .dshub-textarea:focus { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 2px var(--dsw-alias-bg-base), 0 0 0 3.5px var(--dsw-alias-brand-primary); }
.dshub-input:disabled, .dshub-textarea:disabled { opacity: 0.6; cursor: default; }
.dshub-input-invalid { border-color: var(--dsw-alias-state-error-primary); }
.dshub-textarea { padding: 9px 11px; line-height: 19px; resize: vertical; min-height: 68px; }
.dshub-search-box .dshub-input { padding-left: 35px; height: 40px; font-size: 13.5px; }
.dshub-search-submit { height: 40px; padding: 0 16px; }
.dshub-try-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dshub-chip {
  height: 26px; padding: 0 9px; display: inline-flex; align-items: center; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11.5px; cursor: pointer;
}
.dshub-chip:hover { border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.dshub-chip[aria-pressed="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); font-weight: 600; }
.dshub-search-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dshub-results-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 22px 0 10px; }
.dshub-results-count { font-size: 12px; font-weight: 550; color: var(--dsw-alias-label-secondary); }
.dshub-result-installs { color: var(--dsw-alias-label-secondary); font-size: 11px; white-space: nowrap; }
.dshub-card-topline { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.dshub-result-actions { display: flex; align-items: center; gap: 8px; margin-top: 13px; padding-top: 11px; border-top: 1px solid var(--dsw-alias-border-l1); flex-wrap: wrap; }
.dshub-discover { display: flex; flex-direction: column; gap: 14px; }
.dshub-discover-mode { align-self: flex-start; }
.dshub-mode-note { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dshub-catalog { display: flex; flex-direction: column; gap: 13px; }
.dshub-catalog-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px 16px; flex-wrap: wrap; }
.dshub-sort-tabs {
  display: inline-flex; align-items: center; gap: 2px; padding: 3px; max-width: 100%;
  border-radius: 10px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); flex-wrap: wrap;
}
.dshub-sort-tab {
  height: 30px; padding: 0 12px; border: 0; border-radius: 7px; background: transparent;
  color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12.5px; font-weight: 550;
  white-space: nowrap; cursor: pointer; transition: background 120ms ease, color 120ms ease;
}
.dshub-sort-tab:hover { color: var(--dsw-alias-label-primary); }
.dshub-sort-tab[aria-pressed="true"] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
.dshub-sort-tab:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dshub-filter-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dshub-select-wrap { position: relative; display: inline-flex; align-items: center; min-width: 0; max-width: 100%; }
.dshub-select-icon { position: absolute; left: 10px; pointer-events: none; color: var(--dsw-alias-label-secondary); }
.dshub-select-chevron { position: absolute; right: 9px; pointer-events: none; color: var(--dsw-alias-label-secondary); }
.dshub-select {
  appearance: none; -webkit-appearance: none; height: 34px; max-width: 230px; padding: 0 28px 0 31px;
  border-radius: 9px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 550; cursor: pointer; outline: none;
}
.dshub-select:hover { background: var(--dsw-alias-bg-layer-2); }
.dshub-select:focus-visible { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 2px var(--dsw-alias-bg-base), 0 0 0 3.5px var(--dsw-alias-brand-primary); }
.dshub-select:disabled { opacity: 0.55; cursor: default; }
.dshub-select option { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
.dshub-select-range { max-width: 250px; }
.dshub-catalog-summary { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px 14px; flex-wrap: wrap; margin-top: 3px; }
.dshub-section-title { margin: 0; font-size: 16px; line-height: 23px; font-weight: 650; }
.dshub-catalog-meta { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; font-variant-numeric: tabular-nums; }
.dshub-catalog-card { min-height: 100%; }
.dshub-catalog-card .dshub-result-actions { margin-top: auto; padding-top: 12px; }
.dshub-catalog-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px; }
.dshub-catalog-card .dshub-result-desc { -webkit-line-clamp: 3; min-height: 54px; }
.dshub-catalog-no-desc { color: var(--dsw-alias-state-idle-primary); }
.dshub-catalog-card .dshub-badges { margin-top: 9px; }
.dshub-catalog-stats {
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: 11px;
  color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 16px;
}
.dshub-catalog-stats strong { color: var(--dsw-alias-label-primary); font-weight: 600; font-variant-numeric: tabular-nums; }
.dshub-catalog-version {
  margin-left: auto; padding: 2px 6px; border-radius: 6px; background: var(--dsw-alias-bg-layer-2);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10.5px; line-height: 15px;
}
.dshub-catalog-footer { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 8px 0 2px; }
.dshub-catalog-footer-text { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dshub-skeleton.dshub-catalog-skeleton { height: 236px; }
.dshub-skeleton { height: 170px; border-radius: 14px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); opacity: 0.65; position: relative; overflow: hidden; }
.dshub-skeleton::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, var(--dsw-alias-bg-layer-2), transparent); animation: dshub-shimmer 1.3s ease-in-out infinite; }
@keyframes dshub-shimmer { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
.dshub-modal-overlay {
  position: fixed; inset: 0; z-index: 2100; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  padding: 18px; background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.5));
  backdrop-filter: blur(2px);
}
.dshub-modal {
  width: min(680px, calc(100vw - 24px)); max-height: min(88vh, 880px); display: flex; flex-direction: column;
  overflow: hidden; border-radius: var(--dsw-radius-panel, 16px); border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent, 0 16px 48px rgba(0, 0, 0, 0.3)); outline: none;
}
.dshub-modal-wide { width: min(760px, calc(100vw - 24px)); }
.dshub-modal-header {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 20px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none;
}
.dshub-modal-heading { min-width: 0; }
.dshub-modal-title { margin: 0; font-size: 17px; line-height: 24px; font-weight: 650; }
.dshub-modal-subtitle { margin: 5px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dshub-modal-body { padding: 16px 20px 18px; overflow: auto; display: flex; flex-direction: column; gap: 14px; min-height: 0; }
.dshub-modal-footer {
  display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; padding: 12px 20px 16px;
  border-top: 1px solid var(--dsw-alias-border-l1); flex: none; background: var(--dsw-alias-bg-layer-1);
}
.dshub-form-grid { display: flex; flex-direction: column; gap: 14px; }
.dshub-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.dshub-field-label { font-size: 12.5px; line-height: 18px; font-weight: 600; }
.dshub-field-label .dshub-req { color: var(--dsw-alias-state-error-primary); margin-left: 2px; }
.dshub-field-hint { margin: -2px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 17px; }
.dshub-field-error { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 11.5px; line-height: 17px; }
.dshub-field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.dshub-code-area { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 18px; min-height: 230px; tab-size: 2; }
.dshub-import-textarea { min-height: 190px; }
.dshub-segmented {
  display: inline-flex; align-items: center; padding: 3px; gap: 2px; align-self: flex-start;
  border-radius: 10px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1);
}
.dshub-segmented button {
  height: 28px; padding: 0 11px; border: 0; border-radius: 7px; background: transparent;
  color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; font-weight: 550; cursor: pointer;
}
.dshub-segmented button[aria-pressed="true"] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
.dshub-segmented button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dshub-switch-list { display: flex; flex-direction: column; gap: 8px; }
.dshub-switch-row {
  display: flex; align-items: flex-start; gap: 10px; padding: 10px 11px; border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); cursor: pointer;
}
.dshub-switch-row input { width: 15px; height: 15px; margin: 2px 0 0; accent-color: var(--dsw-alias-brand-primary); flex: none; }
.dshub-switch-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dshub-switch-title { font-size: 12.5px; line-height: 18px; font-weight: 550; }
.dshub-switch-hint { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 17px; }
.dshub-preview { display: flex; flex-direction: column; gap: 12px; padding: 14px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); }
.dshub-preview-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.dshub-preview-id { min-width: 0; flex: 1; display: flex; align-items: flex-start; gap: 11px; }
.dshub-preview-name { margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 14px; line-height: 20px; font-weight: 650; overflow-wrap: anywhere; }
.dshub-preview-desc { margin: 7px 0 0; color: var(--dsw-alias-label-primary); font-size: 12.5px; line-height: 19px; overflow-wrap: anywhere; white-space: pre-wrap; }
.dshub-preview-when { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dshub-preview-body {
  margin: 0; padding: 12px; border-radius: 9px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  max-height: 210px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 18px; color: var(--dsw-alias-label-primary);
}
.dshub-files-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12px; font-weight: 600; }
.dshub-files-size { color: var(--dsw-alias-label-secondary); font-weight: 400; font-size: 11.5px; }
.dshub-files { display: flex; flex-wrap: wrap; gap: 5px; }
.dshub-file-chip {
  display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 3px 7px; border-radius: 6px;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10.5px; line-height: 15px;
  overflow-wrap: anywhere;
}
.dshub-loading-panel { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 46px 16px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
.dshub-inline-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.dshub-inline-meta { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dshub-toast {
  position: fixed; right: 24px; bottom: 24px; z-index: 2200; max-width: min(440px, calc(100vw - 32px));
  display: flex; align-items: flex-start; gap: 9px; padding: 11px 14px; border-radius: 11px;
  border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent, 0 10px 30px rgba(0, 0, 0, 0.25)); font-size: 12.5px; line-height: 18px; overflow-wrap: anywhere;
}
.dshub-toast > svg { flex: none; margin-top: 1px; }
.dshub-toast-error { border-color: var(--dsw-alias-state-error-primary); }
.dshub-toast-error > svg { color: var(--dsw-alias-state-error-primary); }
.dshub-toast-success > svg { color: var(--dsw-alias-state-success-primary); }
.dshub-pick-trigger {
  flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  height: 30px; padding: 0 8px; border: 0; border-radius: 8px; background: transparent;
  color: var(--dsw-alias-label-secondary); cursor: pointer; font: inherit; font-size: 12px; font-weight: 550;
  transition: background 120ms ease, color 120ms ease;
}
.dshub-pick-trigger:hover, .dshub-pick-trigger[aria-expanded="true"] { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.dshub-pick-trigger svg { display: block; }
.dshub-pick-pop {
  position: fixed; z-index: 2050; display: flex; flex-direction: column; gap: 6px; padding: 8px;
  border-radius: 13px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary); box-shadow: var(--dsw-elevation-prominent, 0 16px 42px rgba(0, 0, 0, 0.3));
  outline: none; overflow: hidden;
}
.dshub-pick-search { position: relative; display: flex; align-items: center; flex: none; }
.dshub-pick-search > svg { position: absolute; left: 9px; color: var(--dsw-alias-label-secondary); pointer-events: none; }
.dshub-pick-search input {
  width: 100%; height: 32px; padding: 0 9px 0 29px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; outline: none;
}
.dshub-pick-search input:focus { border-color: var(--dsw-alias-brand-primary); }
.dshub-pick-list { overflow: auto; min-height: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; padding: 1px; }
.dshub-pick-item {
  width: 100%; text-align: left; display: flex; align-items: flex-start; gap: 9px; padding: 8px 8px; border: 0; border-radius: 8px;
  background: transparent; color: var(--dsw-alias-label-primary); font: inherit; cursor: pointer;
}
.dshub-pick-item:hover, .dshub-pick-item[data-active="true"] { background: var(--dsw-alias-bg-layer-2); }
.dshub-pick-item:disabled { opacity: 0.52; cursor: default; }
.dshub-pick-item-glyph {
  flex: none; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center;
  border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-brand-primary); font-size: 12px; font-weight: 700; text-transform: uppercase;
}
.dshub-pick-item-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.dshub-pick-item-name { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 17px; font-weight: 650; overflow-wrap: anywhere; }
.dshub-pick-item-desc { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dshub-pick-item-badge { flex: none; margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 5px; padding: 1px 4px; }
.dshub-pick-empty { padding: 22px 14px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dshub-pick-empty strong { color: var(--dsw-alias-label-primary); font-size: 13px; }
.dshub-pick-footer { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 4px 2px; border-top: 1px solid var(--dsw-alias-border-l1); flex-wrap: wrap; }
.dshub-pick-hint { color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 15px; }
.dshub-pick-footer .dshub-link-btn { font-size: 12px; font-weight: 550; padding: 3px 4px; }
@media (max-width: 720px) {
  .dshub-page-inner { padding: 18px 16px 60px; }
  .dshub-title { font-size: 20px; }
  .dshub-hero-actions { width: 100%; }
  .dshub-hero-actions .dshub-btn { flex: 1; }
  .dshub-search-form { flex-wrap: wrap; }
  .dshub-search-box { flex-basis: 100%; }
  .dshub-search-submit { width: 100%; }
  .dshub-field-row { grid-template-columns: 1fr; }
  .dshub-modal-overlay { padding: 10px; align-items: flex-end; }
  .dshub-modal, .dshub-modal-wide { width: 100%; max-height: 91vh; border-radius: 16px 16px 12px 12px; }
  .dshub-modal-header { padding: 15px 16px 12px; }
  .dshub-modal-body { padding: 14px 16px 16px; }
  .dshub-modal-footer { padding: 11px 16px 14px; }
  .dshub-toast { right: 12px; left: 12px; bottom: 12px; max-width: none; }
}
@media (prefers-reduced-motion: reduce) {
  .dshub-spinner { animation-duration: 1.6s; }
  .dshub-skeleton::after { animation: none; }
  .dshub-btn, .dshub-card, .dshub-pick-trigger { transition: none; }
}
`

    function Glyph({ name, size = 16, strokeWidth = 1.7, className }) {
      const common = {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
        className: className || undefined, style: { display: 'block', flex: 'none' },
      }
      switch (name) {
        case 'search':
          return h('svg', common, h('circle', { cx: 11, cy: 11, r: 6.5 }), h('path', { d: 'm16 16 4.2 4.2' }))
        case 'plus':
          return h('svg', common, h('path', { d: 'M12 5v14M5 12h14' }))
        case 'link':
          return h('svg', common, h('path', { d: 'M10.2 13.8a4 4 0 0 0 5.66 0l2.2-2.2a4 4 0 0 0-5.66-5.66l-1.1 1.1' }), h('path', { d: 'M13.8 10.2a4 4 0 0 0-5.66 0l-2.2 2.2a4 4 0 0 0 5.66 5.66l1.1-1.1' }))
        case 'book':
          return h('svg', common, h('path', { d: 'M5.5 5.2A2.5 2.5 0 0 1 8 2.7h9.5v15.8H8a2.5 2.5 0 0 0-2.5 2.5V5.2Z' }), h('path', { d: 'M5.5 21a2.5 2.5 0 0 0 2.5-2.5V5.2' }))
        case 'compass':
          return h('svg', common, h('circle', { cx: 12, cy: 12, r: 8.5 }), h('path', { d: 'm15.4 8.6-1.8 5-5 1.8 1.8-5 5-1.8Z' }))
        case 'key':
          return h('svg', common, h('circle', { cx: 7.5, cy: 15, r: 3.5 }), h('path', { d: 'm10.2 12.7 8.3-8.3 2.4 2.4M15.3 7.6l2.4 2.4' }))
        case 'refresh':
          return h('svg', common, h('path', { d: 'M20 11a8 8 0 0 0-14.2-4.5L4 8.3' }), h('path', { d: 'M4 4v4.3h4.3M4 13a8 8 0 0 0 14.2 4.5L20 15.7' }), h('path', { d: 'M20 20v-4.3h-4.3' }))
        case 'copy':
          return h('svg', common, h('rect', { x: 8.5, y: 8.5, width: 11, height: 11, rx: 2 }), h('path', { d: 'M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5' }))
        case 'edit':
          return h('svg', common, h('path', { d: 'M4 20h4.2L19.3 8.9a2.8 2.8 0 0 0-4-4L4.2 16 4 20Z' }), h('path', { d: 'm13.8 6.4 3.8 3.8' }))
        case 'trash':
          return h('svg', common, h('path', { d: 'M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2h9.4L17.5 7M10 11v4.5M14 11v4.5' }))
        case 'close':
          return h('svg', common, h('path', { d: 'm6 6 12 12M18 6 6 18' }))
        case 'external':
          return h('svg', common, h('path', { d: 'M13 5h6v6M19 5l-8 8M9 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3' }))
        case 'chevronDown':
          return h('svg', common, h('path', { d: 'm6.5 9.5 5.5 5.5 5.5-5.5' }))
        case 'alert':
          return h('svg', common, h('path', { d: 'M12 4 21 20H3L12 4Z' }), h('path', { d: 'M12 10v4.5M12 17.3v.2' }))
        case 'file':
          return h('svg', common, h('path', { d: 'M7 3.5h6.5L18.5 8v12.5h-11V3.5Z' }), h('path', { d: 'M13.5 3.5V8h5' }))
        case 'check':
          return h('svg', common, h('path', { d: 'm5 12.5 4.5 4.5L19 7.5' }))
        case 'sparkles':
          return h('svg', common, h('path', { d: 'm12 3 1.7 4.7L18.5 9.5l-4.8 1.8L12 16l-1.7-4.7L5.5 9.5l4.8-1.8L12 3Z' }), h('path', { d: 'm18.5 15 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z' }))
        case 'skills':
          return h('svg', { ...common, width: size, height: size, viewBox: '0 0 36 36', strokeWidth: 2.4 },
            h('path', { d: 'M8.5 8.5a2 2 0 0 1 2-2h8.2a2 2 0 0 1 1.5.68L27.5 15.3a2 2 0 0 1 0 2.72l-5.3 5.3a2 2 0 0 1-2.83 0L9.06 13.01A2 2 0 0 1 8.5 11.6V8.5Z' }),
            h('circle', { cx: 14.1, cy: 12.2, r: 1.65, fill: 'currentColor', stroke: 'none' }),
            h('path', { d: 'M9.5 25.5c4.1 3.4 9.2 3.7 14.1.9 1.6-.9 2.9-2.1 4.1-3.6M25.6 20.6v3.5h-3.5', stroke: 'currentColor' }))
        default:
          return h('svg', common, h('circle', { cx: 12, cy: 12, r: 8 }))
      }
    }

    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes < 0) return ''
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KiB`
      return `${(bytes / 1024 / 1024).toFixed(1)} MiB`
    }

    function formatCount(value) {
      const n = Number(value) || 0
      if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
      if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K`
      return String(n)
    }

    function formatNumber(value) {
      const n = Number(value)
      return Number.isFinite(n) ? n.toLocaleString() : '0'
    }

    function formatDate(value) {
      if (!Number.isFinite(value)) return ''
      try {
        return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value))
      } catch { return '' }
    }

    function fill(template, vars) {
      if (!vars) return template
      return template.replace(/\{(\w+)\}/g, (match, key) => Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match)
    }

    async function api(path, body) {
      let response
      try {
        response = await fetch(`${API}/${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body || {}),
        })
      } catch {
        return { ok: false, error: { code: 'network-error', message: '无法连接本机 DSH，请检查应用是否仍在运行' } }
      }
      let payload
      try { payload = await response.json() } catch { return { ok: false, error: { code: 'bad-response', message: 'DSH 返回了无法识别的响应' } } }
      if (!response.ok || payload?.ok !== true) {
        const error = payload?.error && typeof payload.error === 'object' ? payload.error : {}
        return { ok: false, error: { code: error.code || 'unknown', message: error.message || `请求失败（HTTP ${response.status}）` } }
      }
      return { ok: true, value: payload.value }
    }

    function ErrorBanner({ message, t, onRetry, busy }) {
      return h('div', { className: 'dshub-error', role: 'alert' },
        h(Glyph, { name: 'alert', size: 16 }),
        h('div', { className: 'dshub-error-text' }, message),
        onRetry ? h('button', { type: 'button', className: 'dshub-btn dshub-btn-secondary dshub-btn-sm', disabled: busy, onClick: onRetry }, t('library.retry')) : null)
    }

    function Modal({ title, subtitle, onClose, busy = false, wide = false, children, footer, t }) {
      const titleIdRef = useRef(null)
      if (titleIdRef.current === null) titleIdRef.current = `dshub-modal-title-${Math.random().toString(36).slice(2)}`
      const cardRef = useRef(null)
      const busyRef = useRef(busy)
      const closeRef = useRef(onClose)
      busyRef.current = busy
      closeRef.current = onClose
      useEffect(() => {
        const previous = typeof document !== 'undefined' ? document.activeElement : null
        const node = cardRef.current
        if (node) {
          const first = node.querySelector('.dshub-modal-body input:not([disabled]), .dshub-modal-body textarea:not([disabled]), .dshub-modal-body select:not([disabled]), .dshub-modal-body button:not([disabled])')
            || node.querySelector('.dshub-modal-footer button:not([disabled])')
            || node.querySelector('.dshub-modal-header button:not([disabled]), a[href]')
          const target = first || node
          try { target.focus({ preventScroll: true }) } catch { /* older focus options are harmless */ }
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape' && !busyRef.current) {
            event.preventDefault()
            event.stopPropagation()
            closeRef.current?.()
            return
          }
          if (event.key !== 'Tab' || !node) return
          const focusable = Array.from(node.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
            .filter((el) => el.offsetParent !== null || el === document.activeElement)
          if (focusable.length === 0) { event.preventDefault(); node.focus(); return }
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) {
            event.preventDefault(); last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault(); first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          if (previous && typeof previous.focus === 'function') {
            try { previous.focus({ preventScroll: true }) } catch { /* restored focus is best effort */ }
          }
        }
      }, [])
      const overlay = h('div', {
        className: 'dshub-modal-overlay',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget && !busyRef.current) closeRef.current?.()
        },
      }, h('div', {
        className: `dshub-modal${wide ? ' dshub-modal-wide' : ''}`,
        role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleIdRef.current, tabIndex: -1, ref: cardRef,
      },
      h('div', { className: 'dshub-modal-header' },
        h('div', { className: 'dshub-modal-heading' },
          h('h2', { className: 'dshub-modal-title', id: titleIdRef.current }, title),
          subtitle ? h('p', { className: 'dshub-modal-subtitle' }, subtitle) : null),
        h('button', {
          type: 'button', className: 'dshub-icon-btn', 'aria-label': t('modal.close'), disabled: busy, onClick: () => closeRef.current?.(),
        }, h(Glyph, { name: 'close', size: 18 }))),
      h('div', { className: 'dshub-modal-body' }, children),
      footer ? h('div', { className: 'dshub-modal-footer' }, footer) : null))
      if (ReactDOM && typeof ReactDOM.createPortal === 'function' && typeof document !== 'undefined') {
        return ReactDOM.createPortal(overlay, document.body)
      }
      return overlay
    }

    function OriginBadge({ origin, t }) {
      const key = origin === 'skills.sh' ? 'origin.skills.sh' : origin === 'skillhub' ? 'origin.skillhub' : origin === 'link' ? 'origin.link' : 'origin.manual'
      return h('span', { className: `dshub-badge${origin === 'manual' || origin === 'skillhub' ? ' dshub-badge-accent' : ''}` }, t(key))
    }

    function RemotePreview({ preview, t, showSingleFileNote }) {
      const sorted = Array.isArray(preview.files) ? preview.files : []
      return h('div', { className: 'dshub-preview' },
        h('div', { className: 'dshub-preview-head' },
          h('div', { className: 'dshub-preview-id' },
            h('div', { className: 'dshub-skill-glyph', 'aria-hidden': true }, (preview.name || '?').slice(0, 1)),
            h('div', { style: { minWidth: 0, flex: 1 } },
              h('h3', { className: 'dshub-preview-name' }, preview.name),
              h('div', { className: 'dshub-badges', style: { marginTop: '5px' } },
                h(OriginBadge, { origin: preview.origin, t }),
                preview.version ? h('span', { className: 'dshub-badge dshub-badge-muted' }, `v${preview.version}`) : null,
                preview.sourceLabel ? h('span', { className: 'dshub-badge dshub-badge-muted' }, preview.sourceLabel) : null,
                preview.author ? h('span', { className: 'dshub-badge dshub-badge-muted' }, preview.author) : null))),
          preview.sourceUrl ? h('a', {
            className: 'dshub-link-btn', href: preview.sourceUrl, target: '_blank', rel: 'noopener noreferrer',
          }, t('search.view'), h(Glyph, { name: 'external', size: 12 })) : null),
        h('p', { className: 'dshub-preview-desc' }, preview.description),
        preview.whenToUse ? h('p', { className: 'dshub-preview-when' }, preview.whenToUse) : null,
        preview.origin !== 'manual' ? h('div', { className: 'dshub-notice dshub-notice-warn' },
          h(Glyph, { name: 'alert', size: 15 }), h('span', null, t('import.trust'))) : null,
        showSingleFileNote && sorted.length <= 1 ? h('p', { className: 'dshub-search-hint' }, t('import.notIncluded')) : null,
        h('div', { className: 'dshub-files-head' },
          h('span', null, fill(t('import.files'), { count: sorted.length })),
          h('span', { className: 'dshub-files-size' }, formatBytes(preview.totalBytes))),
        h('div', { className: 'dshub-files' },
          sorted.map((file) => h('span', { key: file.path, className: 'dshub-file-chip' },
            h(Glyph, { name: 'file', size: 11 }), file.path, h('span', { style: { opacity: 0.65 } }, formatBytes(file.size))))),
        h('pre', { className: 'dshub-preview-body', tabIndex: 0, 'aria-label': t('editor.body') }, preview.body || ''))
    }

    const TOPICS = ['React', 'Next.js', 'Testing', 'Design', 'Documentation', 'Database', 'Agent']

    function SkillCard({ skill, t, onEdit, onDelete, onCopyPath }) {
      const warnings = []
      if (!skill.modelInvocable) warnings.push(t('library.modelOff'))
      if (!skill.userInvocable) warnings.push(t('library.userOff'))
      return h('article', { className: 'dshub-card' },
        h('div', { className: 'dshub-card-head' },
          h('div', { className: 'dshub-skill-glyph', 'aria-hidden': true }, (skill.name || '?').slice(0, 1)),
          h('div', { className: 'dshub-card-heading' },
            h('h3', { className: 'dshub-card-name', title: skill.name }, skill.name),
            h('div', { className: 'dshub-badges' },
              h(OriginBadge, { origin: skill.origin, t }),
              skill.userInvocable ? h('span', { className: 'dshub-badge dshub-badge-muted', title: t('picker.tooltip') }, `/${skill.name}`) : null,
              warnings.map((warning) => h('span', { key: warning, className: 'dshub-badge dshub-badge-warn' }, warning))))),
        h('p', { className: 'dshub-card-desc', title: skill.description }, skill.description),
        skill.whenToUse ? h('p', { className: 'dshub-card-when' }, skill.whenToUse) : null,
        h('div', { className: 'dshub-card-meta' },
          skill.fileCount > 1 ? h('span', null, fill(t('import.files'), { count: skill.fileCount })) : null,
          skill.fileCount > 1 ? h('span', { className: 'dshub-meta-dot', 'aria-hidden': true }) : null,
          h('span', null, formatBytes(skill.bytes)),
          h('span', { className: 'dshub-meta-dot', 'aria-hidden': true }),
          h('span', { title: new Date(skill.updatedAt || Date.now()).toLocaleString() }, formatDate(skill.updatedAt))),
        h('div', { className: 'dshub-card-actions' },
          h('button', { type: 'button', className: 'dshub-btn dshub-btn-secondary dshub-btn-sm', onClick: () => onEdit(skill) },
            h(Glyph, { name: 'edit', size: 13 }), t('library.edit')),
          h('span', { className: 'dshub-spacer' }),
          skill.sourceUrl ? h('a', { className: 'dshub-link-btn', href: skill.sourceUrl, target: '_blank', rel: 'noopener noreferrer', title: skill.sourceUrl },
            t('library.source'), h(Glyph, { name: 'external', size: 12 })) : null,
          h('button', {
            type: 'button', className: 'dshub-btn dshub-btn-ghost dshub-btn-sm', 'aria-label': `${t('library.delete')} ${skill.name}`, onClick: () => onDelete(skill),
          }, h(Glyph, { name: 'trash', size: 13 }), t('library.delete'))))
    }

    function DiscoverCard({ result, t, onPreview }) {
      const available = result.installable !== false
      const isSkillHub = result.origin === 'skillhub'
      const metric = isSkillHub ? t('search.downloads') : t('search.installs')
      const sourceText = isSkillHub ? result.sourceLabel : result.source
      return h('article', { className: 'dshub-card' },
        h('div', { className: 'dshub-card-topline' },
          h('span', { className: `dshub-badge${isSkillHub ? ' dshub-badge-accent' : ' dshub-badge-muted'}` },
            h(Glyph, { name: 'file', size: 11 }), isSkillHub ? 'SkillHub' : 'skills.sh'),
          h('span', { className: 'dshub-result-installs' }, `${formatCount(result.installs)} ${metric}`)),
        h('div', { className: 'dshub-card-head' },
          h('div', { className: 'dshub-skill-glyph', 'aria-hidden': true }, (result.name || '?').slice(0, 1)),
          h('div', { className: 'dshub-card-heading' },
            h('h3', { className: 'dshub-card-name', title: result.name }, result.name),
            h('div', { className: 'dshub-card-source', title: sourceText }, result.version ? `${sourceText} · v${result.version}` : sourceText))),
        result.description ? h('p', { className: 'dshub-result-desc', title: result.description }, result.description) : null,
        h('div', { className: 'dshub-result-actions' },
          available
            ? h('button', { type: 'button', className: 'dshub-btn dshub-btn-primary dshub-btn-sm', onClick: () => onPreview(result) },
              h(Glyph, { name: 'sparkles', size: 13 }), t('search.preview'))
            : h('span', { className: 'dshub-badge dshub-badge-muted' }, h(Glyph, { name: 'file', size: 11 }), t('search.noSnapshot')),
          h('span', { style: { flex: 1 } }),
          h('a', { className: 'dshub-link-btn', href: result.url, target: '_blank', rel: 'noopener noreferrer' },
            t('search.view'), h(Glyph, { name: 'external', size: 12 }))))
    }

    const SORT_OPTIONS = [
      ['stars', 'catalog.sortStars'],
      ['trending', 'catalog.sortTrending'],
      ['updated_at', 'catalog.sortNew'],
    ]
    const INITIAL_CATALOG_FILTERS = { keyword: '', source: 'all', category: '', apiKey: 'all', price: 'all', sort: 'stars' }
    const CATALOG_PAGE_SIZE = 24

    function CatalogCard({ item, t, categoriesMap, onPreview }) {
      const categoryName = item.category ? (categoriesMap.get(item.category) || item.category) : ''
      const sourceTag = item.sourceTag === 'enterprise' ? t('catalog.enterpriseBadge') : item.sourceTag
      const subCategories = Array.isArray(item.subCategories) ? item.subCategories.slice(0, 2) : []
      const hasTags = item.requiresApiKey || item.isPaid || subCategories.length > 0
      return h('article', { className: 'dshub-card dshub-catalog-card' },
        h('div', { className: 'dshub-catalog-tags' },
          h('span', { className: `dshub-badge${item.sourceTag === 'ClawHub' ? ' dshub-badge-muted' : ' dshub-badge-accent'}` }, sourceTag),
          categoryName ? h('span', { className: 'dshub-badge dshub-badge-muted' }, categoryName) : null,
          item.publisherVerified ? h('span', { className: 'dshub-badge dshub-badge-accent' }, h(Glyph, { name: 'check', size: 10 }), t('catalog.verifiedBadge')) : null),
        h('div', { className: 'dshub-card-head' },
          h('div', { className: 'dshub-skill-glyph', 'aria-hidden': true }, (item.name || '?').slice(0, 1)),
          h('div', { className: 'dshub-card-heading' },
            h('h3', { className: 'dshub-card-name', title: item.name }, item.name),
            h('div', { className: 'dshub-card-source', title: item.sourceLabel }, item.sourceLabel))),
        h('p', { className: `dshub-result-desc${item.description ? '' : ' dshub-catalog-no-desc'}`, title: item.description || '' }, item.description || t('catalog.noDescription')),
        hasTags ? h('div', { className: 'dshub-badges' },
          item.isPaid ? h('span', { className: 'dshub-badge dshub-badge-accent' }, t('catalog.paidBadge')) : null,
          item.requiresApiKey ? h('span', { className: 'dshub-badge dshub-badge-warn' }, t('catalog.apiKeyBadge')) : null,
          subCategories.map((name) => h('span', { key: name, className: 'dshub-badge dshub-badge-muted' }, name))) : null,
        h('div', { className: 'dshub-catalog-stats' },
          h('span', null, h('strong', null, formatCount(item.downloads)), ' ', t('search.downloads')),
          h('span', { className: 'dshub-meta-dot', 'aria-hidden': true }),
          h('span', null, h('strong', null, formatCount(item.stars)), ' ', t('search.stars')),
          item.version ? h('span', { className: 'dshub-catalog-version' }, `v${item.version}`) : null),
        h('div', { className: 'dshub-result-actions' },
          h('button', { type: 'button', className: 'dshub-btn dshub-btn-primary dshub-btn-sm', onClick: () => onPreview(item) },
            h(Glyph, { name: 'sparkles', size: 13 }), t('search.preview')),
          h('span', { style: { flex: 1 } }),
          h('a', { className: 'dshub-link-btn', href: item.url, target: '_blank', rel: 'noopener noreferrer' },
            t('search.view'), h(Glyph, { name: 'external', size: 12 }))))
    }

    function SkillHubCatalog({ t, onPreview, preferEnglish }) {
      const [filters, setFilters] = useState(INITIAL_CATALOG_FILTERS)
      const [searchInput, setSearchInput] = useState('')
      const [catalog, setCatalog] = useState({ items: [], total: 0, page: 0, hasMore: false, loading: true, loadingMore: false, error: null, loadMoreError: null })
      const [categories, setCategories] = useState({ items: [], loading: true, error: null })
      const catalogSeq = useRef(0)
      const categorySeq = useRef(0)

      const loadCategories = useCallback(async () => {
        const seq = ++categorySeq.current
        setCategories((prev) => ({ ...prev, loading: true, error: null }))
        const result = await api('skillhub/categories', {})
        if (seq !== categorySeq.current) return
        if (result.ok) setCategories({ items: result.value.items || [], loading: false, error: null })
        else setCategories((prev) => ({ ...prev, loading: false, error: result.error.message }))
      }, [])

      const loadCatalog = useCallback(async (pageToLoad, append, activeFilters) => {
        const seq = ++catalogSeq.current
        if (append) setCatalog((prev) => ({ ...prev, loadingMore: true, loadMoreError: null }))
        else setCatalog((prev) => ({
          ...prev, items: [], total: 0, page: 0, hasMore: false, loading: true, loadingMore: false, error: null, loadMoreError: null,
        }))
        const result = await api('skillhub/browse', { ...activeFilters, page: pageToLoad, pageSize: CATALOG_PAGE_SIZE })
        if (seq !== catalogSeq.current) return
        if (!result.ok) {
          if (append) setCatalog((prev) => ({ ...prev, loadingMore: false, loadMoreError: result.error.message }))
          else setCatalog((prev) => ({ ...prev, loading: false, loadingMore: false, error: result.error.message }))
          return
        }
        const value = result.value
        setCatalog((prev) => {
          if (append) {
            const seen = new Set(prev.items.map((item) => item.id))
            return {
              ...prev, items: [...prev.items, ...(value.items || []).filter((item) => !seen.has(item.id))],
              total: value.total || 0, page: value.page || pageToLoad, hasMore: Boolean(value.hasMore),
              loadingMore: false, loadMoreError: null, error: null,
            }
          }
          return {
            items: value.items || [], total: value.total || 0, page: value.page || pageToLoad,
            hasMore: Boolean(value.hasMore), loading: false, loadingMore: false, error: null, loadMoreError: null,
          }
        })
      }, [])

      useEffect(() => {
        void loadCategories()
        return () => {
          categorySeq.current += 1
          catalogSeq.current += 1
        }
      }, [loadCategories])
      useEffect(() => { void loadCatalog(1, false, filters) }, [filters, loadCatalog])
      useEffect(() => {
        const timer = setTimeout(() => {
          const keyword = searchInput.trim()
          setFilters((prev) => prev.keyword === keyword ? prev : { ...prev, keyword })
        }, 360)
        return () => clearTimeout(timer)
      }, [searchInput])

      const categoryLabel = useCallback((category) => (
        preferEnglish && typeof category.nameEn === 'string' && category.nameEn !== '' ? category.nameEn : category.name
      ), [preferEnglish])
      const categoriesMap = useMemo(() => new Map(categories.items.map((item) => [item.key, categoryLabel(item)])), [categories.items, categoryLabel])
      const hasActiveFilters = filters.keyword !== '' || filters.source !== 'all' || filters.category !== '' || filters.apiKey !== 'all' || filters.price !== 'all'

      const submitSearch = (event) => {
        event.preventDefault()
        const keyword = searchInput.trim()
        if (filters.keyword === keyword) {
          if (!catalog.loading) void loadCatalog(1, false, filters)
        } else {
          setFilters((prev) => ({ ...prev, keyword }))
        }
      }
      const selectSort = (value) => {
        setFilters((prev) => prev.sort === value && prev.price === 'all' ? prev : { ...prev, sort: value, price: 'all' })
      }
      const togglePaid = () => {
        setFilters((prev) => prev.price === 'paid'
          ? { ...prev, price: 'all' }
          : { ...prev, price: 'paid', sort: 'stars', category: prev.category === 'pay-skill' ? '' : prev.category })
      }
      const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }))
      const clearFilters = () => {
        setSearchInput('')
        setFilters({ ...INITIAL_CATALOG_FILTERS })
      }
      const loadMore = () => {
        if (catalog.loading || catalog.loadingMore || !catalog.hasMore) return
        void loadCatalog(catalog.page + 1, true, filters)
      }

      let resultsNode
      if (catalog.loading && catalog.items.length === 0) {
        resultsNode = h('div', { className: 'dshub-grid', 'aria-busy': 'true', 'aria-label': t('catalog.loading') },
          Array.from({ length: 6 }, (_, index) => h('div', { key: index, className: 'dshub-skeleton dshub-catalog-skeleton' })))
      } else if (catalog.error && catalog.items.length === 0) {
        resultsNode = h(ErrorBanner, { message: catalog.error, t, busy: catalog.loading, onRetry: () => void loadCatalog(1, false, filters) })
      } else if (!catalog.loading && catalog.items.length === 0) {
        resultsNode = h('div', { className: 'dshub-empty' },
          h('div', { className: 'dshub-empty-icon' }, h(Glyph, { name: 'search', size: 26 })),
          h('h3', null, t('catalog.emptyTitle')),
          h('p', null, t('catalog.emptyBody')),
          hasActiveFilters ? h('div', { className: 'dshub-empty-actions' },
            h('button', { type: 'button', className: 'dshub-btn dshub-btn-secondary', onClick: clearFilters }, t('catalog.clearAll'))) : null)
      } else {
        resultsNode = [
          h('div', { key: 'grid', className: 'dshub-grid' },
            catalog.items.map((item) => h(CatalogCard, { key: item.id, item, t, categoriesMap, onPreview }))),
          h('div', { key: 'footer', className: 'dshub-catalog-footer' },
            catalog.loadMoreError ? h(ErrorBanner, {
              message: catalog.loadMoreError, t, busy: catalog.loadingMore,
              onRetry: () => void loadCatalog(catalog.page + 1, true, filters),
            }) : null,
            catalog.hasMore
              ? h('button', { type: 'button', className: 'dshub-btn dshub-btn-secondary', disabled: catalog.loadingMore, onClick: loadMore },
                catalog.loadingMore ? h('span', { className: 'dshub-spinner' }) : h(Glyph, { name: 'chevronDown', size: 15 }),
                catalog.loadingMore ? t('catalog.loadingMore') : t('catalog.loadMore'),
                h('span', { className: 'dshub-pick-hint' }, `· ${fill(t('catalog.loadedCount'), { loaded: formatNumber(catalog.items.length), total: formatNumber(catalog.total) })}`))
              : h('span', { className: 'dshub-catalog-footer-text' }, fill(t('catalog.allShown'), { count: formatNumber(catalog.items.length) }))),
        ]
      }

      return h('div', { className: 'dshub-catalog' },
        h('div', { className: 'dshub-catalog-summary' },
          h('div', null,
            h('h3', { className: 'dshub-section-title' }, t('catalog.title')),
            h('p', { className: 'dshub-mode-note' }, t('catalog.subtitle'))),
          h('span', { className: 'dshub-catalog-meta' },
            catalog.loading && catalog.items.length === 0
              ? t('catalog.loading')
              : fill(t('catalog.total'), { total: formatNumber(catalog.total), loaded: formatNumber(catalog.items.length) }))),
        h('form', { className: 'dshub-search-form', role: 'search', onSubmit: submitSearch },
          h('div', { className: 'dshub-search-box' },
            h(Glyph, { name: 'search', size: 16 }),
            h('input', {
              className: 'dshub-input', type: 'search', value: searchInput, 'aria-label': t('catalog.searchPlaceholder'),
              placeholder: t('catalog.searchPlaceholder'), maxLength: 80, autoComplete: 'off', spellCheck: false,
              onChange: (event) => setSearchInput(event.target.value),
            })),
          h('button', { type: 'submit', className: 'dshub-btn dshub-btn-primary dshub-search-submit' }, t('search.button'))),
        h('div', { className: 'dshub-catalog-bar' },
          h('div', { className: 'dshub-sort-tabs', role: 'group', 'aria-label': t('catalog.sortLabel') },
            SORT_OPTIONS.map(([value, label]) => h('button', {
              key: value, type: 'button', className: 'dshub-sort-tab',
              'aria-pressed': filters.price !== 'paid' && filters.sort === value || false, onClick: () => selectSort(value),
            }, t(label))),
            h('button', {
              type: 'button', className: 'dshub-sort-tab', 'aria-pressed': filters.price === 'paid', onClick: togglePaid,
            }, t('catalog.paySkill'))),
          hasActiveFilters ? h('button', { type: 'button', className: 'dshub-link-btn', onClick: clearFilters }, t('catalog.clearFilters')) : null),
        h('div', { className: 'dshub-filter-row' },
          h('label', { className: 'dshub-select-wrap' },
            h(Glyph, { name: 'link', size: 14, className: 'dshub-select-icon' }),
            h('select', {
              className: 'dshub-select', 'aria-label': t('catalog.sourceAll'), value: filters.source,
              onChange: (event) => setFilter('source', event.target.value),
            },
            h('option', { value: 'all' }, t('catalog.sourceAll')),
            h('option', { value: 'clawhub' }, t('catalog.sourceClawhub')),
            h('option', { value: 'community' }, t('catalog.sourceSkillHub'))),
            h(Glyph, { name: 'chevronDown', size: 12, className: 'dshub-select-chevron' })),
          h('label', { className: 'dshub-select-wrap' },
            h(Glyph, { name: 'compass', size: 14, className: 'dshub-select-icon' }),
            h('select', {
              className: 'dshub-select', 'aria-label': t('catalog.categoryAll'), value: filters.category,
              disabled: categories.loading && categories.items.length === 0,
              onChange: (event) => setFilter('category', event.target.value),
            },
            h('option', { value: '' }, t('catalog.categoryAll')),
            categories.items.map((category) => h('option', {
              key: category.key, value: category.key, disabled: filters.price === 'paid' && category.key === 'pay-skill',
            }, categoryLabel(category)))),
            h(Glyph, { name: 'chevronDown', size: 12, className: 'dshub-select-chevron' })),
          h('label', { className: 'dshub-select-wrap' },
            h(Glyph, { name: 'key', size: 14, className: 'dshub-select-icon' }),
            h('select', {
              className: 'dshub-select', 'aria-label': t('catalog.apiKeyAll'), value: filters.apiKey,
              onChange: (event) => setFilter('apiKey', event.target.value),
            },
            h('option', { value: 'all' }, t('catalog.apiKeyAll')),
            h('option', { value: 'required' }, t('catalog.apiKeyRequired')),
            h('option', { value: 'none' }, t('catalog.apiKeyNone'))),
            h(Glyph, { name: 'chevronDown', size: 12, className: 'dshub-select-chevron' })),
          categories.error ? h('button', { type: 'button', className: 'dshub-link-btn', onClick: () => void loadCategories() },
            h(Glyph, { name: 'alert', size: 13 }), `${t('catalog.categoryLoadFailed')} · ${t('library.retry')}`) : null,
          categories.loading && categories.items.length === 0 ? h('span', { className: 'dshub-meta-dot', 'aria-hidden': true }) : null),
        resultsNode)
    }

    function SkillsShSearch({ t, onPreview }) {
      const [state, setState] = useState({ query: '', results: [], loading: false, error: null, searched: false })
      const seq = useRef(0)
      useEffect(() => () => { seq.current += 1 }, [])
      const runSearch = async (query) => {
        const q = (query ?? state.query).trim()
        if (q === '') return
        const current = ++seq.current
        setState((prev) => ({ ...prev, query: q, loading: true, error: null, searched: true }))
        const result = await api('search', { query: q, source: 'skills.sh' })
        if (current !== seq.current) return
        if (result.ok) setState({ query: q, results: result.value.results || [], loading: false, error: null, searched: true })
        else setState((prev) => ({ ...prev, query: q, results: [], loading: false, error: result.error.message, searched: true }))
      }
      const searchFor = (topic) => {
        setState((prev) => ({ ...prev, query: topic }))
        void runSearch(topic)
      }
      let resultsNode
      if (state.loading) {
        resultsNode = h('div', { className: 'dshub-loading-row' }, h('span', { className: 'dshub-spinner' }), h('span', null, t('search.loading')))
      } else if (state.error) {
        resultsNode = h('div', { style: { marginTop: '6px' } }, h(ErrorBanner, { message: `${t('search.error')}: ${state.error}`, t, busy: state.loading, onRetry: () => void runSearch(state.query) }))
      } else if (!state.searched) {
        resultsNode = h('div', { className: 'dshub-empty', style: { marginTop: '4px', padding: '44px 20px' } },
          h('div', { className: 'dshub-empty-icon' }, h(Glyph, { name: 'compass', size: 28 })),
          h('p', { style: { marginTop: 0 } }, t('search.emptyPrompt')))
      } else if (state.results.length === 0) {
        resultsNode = h('div', { className: 'dshub-empty', style: { marginTop: '4px', padding: '44px 20px' } },
          h('div', { className: 'dshub-empty-icon' }, h(Glyph, { name: 'search', size: 26 })),
          h('p', { style: { marginTop: 0 } }, t('search.empty')))
      } else {
        resultsNode = [
          h('div', { key: 'head', className: 'dshub-results-head' },
            h('span', { className: 'dshub-results-count' }, fill(t('search.count'), { count: state.results.length })),
            h('span', { className: 'dshub-inline-meta' }, 'skills.sh')),
          h('div', { key: 'grid', className: 'dshub-grid' },
            state.results.map((result) => h(DiscoverCard, { key: result.id, result, t, onPreview }))),
        ]
      }
      return h('div', { className: 'dshub-search-block' },
        h('form', {
          className: 'dshub-search-form', role: 'search',
          onSubmit: (event) => { event.preventDefault(); void runSearch(state.query) },
        },
        h('div', { className: 'dshub-search-box' },
          h(Glyph, { name: 'search', size: 16 }),
          h('input', {
            className: 'dshub-input', type: 'search', value: state.query, 'aria-label': t('search.placeholder'),
            placeholder: t('search.placeholder'), maxLength: 80, autoComplete: 'off', spellCheck: false,
            onChange: (event) => { const value = event.target.value; setState((prev) => ({ ...prev, query: value })) },
          })),
        h('button', { type: 'submit', className: 'dshub-btn dshub-btn-primary dshub-search-submit', disabled: state.loading || state.query.trim() === '' },
          state.loading ? h('span', { className: 'dshub-spinner' }) : null, t('search.button'))),
        h('div', { className: 'dshub-try-row' },
          h('span', null, `${t('search.try')}: `),
          ...TOPICS.map((topic) => h('button', { key: topic, type: 'button', className: 'dshub-chip', disabled: state.loading, onClick: () => searchFor(topic) }, topic))),
        h('p', { className: 'dshub-search-hint' }, t('search.hint')),
        resultsNode)
    }

    function DiscoverView({ t, onPreview, preferEnglish }) {
      const [mode, setMode] = useState('skillhub')
      return h('div', { className: 'dshub-discover' },
        h('div', { className: 'dshub-segmented dshub-discover-mode', role: 'group', 'aria-label': t('discover.modeLabel') },
          h('button', { type: 'button', 'aria-pressed': mode === 'skillhub', onClick: () => setMode('skillhub') }, t('discover.modeSkillHub')),
          h('button', { type: 'button', 'aria-pressed': mode === 'skills.sh', onClick: () => setMode('skills.sh') }, t('discover.modeSkillsSh'))),
        mode === 'skillhub' ? h(SkillHubCatalog, { t, onPreview, preferEnglish }) : h(SkillsShSearch, { t, onPreview }))
    }

    function EditModal({ t, modal, setModal, onClose, onSaved, seq, book }) {
      const editing = Boolean(modal.originalName)
      const [values, setValues] = useState({
        name: modal.name || '',
        description: modal.description || '',
        whenToUse: modal.whenToUse || '',
        body: modal.body || '',
        modelInvocable: modal.modelInvocable !== false,
        userInvocable: modal.userInvocable !== false,
      })
      const [error, setError] = useState(null)
      const [fieldErrors, setFieldErrors] = useState({})
      const busy = Boolean(modal.busy)
      const update = (key, value) => setValues((prev) => ({ ...prev, [key]: value }))
      const submit = async (event) => {
        if (event) event.preventDefault()
        if (busy) return
        const errors = {}
        const name = values.name.trim()
        if (name === '') errors.name = t('editor.error.required')
        else if (!NAME_RE.test(name) || name.length > 64) errors.name = t('editor.error.name')
        if (values.description.trim() === '') errors.description = t('editor.error.required')
        if (values.body.trim() === '') errors.body = t('editor.error.body')
        if (!values.modelInvocable && !values.userInvocable) errors.invocation = t('editor.invocationError')
        setFieldErrors(errors)
        if (Object.keys(errors).length > 0) return
        setError(null)
        setModal((prev) => prev && prev._seq === seq ? { ...prev, busy: true } : prev)
        const result = await api('save', {
          originalName: modal.originalName || undefined,
          name,
          description: values.description.trim(),
          whenToUse: values.whenToUse.trim(),
          body: values.body,
          modelInvocable: values.modelInvocable,
          userInvocable: values.userInvocable,
        })
        if (result.ok) {
          onSaved(result.value.skill)
        } else {
          setModal((prev) => prev && prev._seq === seq ? { ...prev, busy: false } : prev)
          setError(result.error.message)
        }
      }
      const showName = values.name.trim() || '…'
      return h(Modal, {
        t, title: t(editing ? 'editor.editTitle' : 'editor.newTitle'), subtitle: t('editor.subtitle'), busy, onClose,
        footer: [
          h('button', { key: 'cancel', type: 'button', className: 'dshub-btn dshub-btn-secondary', disabled: busy, onClick: onClose }, t('editor.cancel')),
          h('button', { key: 'save', type: 'button', className: 'dshub-btn dshub-btn-primary', disabled: busy, onClick: submit },
            busy ? h('span', { className: 'dshub-spinner' }) : h(Glyph, { name: 'check', size: 15 }),
            busy ? t('editor.saving') : t('editor.save')),
        ],
      },
      error ? h(ErrorBanner, { message: error, t }) : null,
      h('form', { className: 'dshub-form-grid', onSubmit: submit, noValidate: true },
        h('div', { className: 'dshub-field' },
          h('label', { className: 'dshub-field-label', htmlFor: 'dshub-edit-name' }, t('editor.name'), h('span', { className: 'dshub-req' }, '*')),
          h('input', {
            id: 'dshub-edit-name', className: `dshub-input${fieldErrors.name ? ' dshub-input-invalid' : ''}`, value: values.name,
            placeholder: 'weekly-report', disabled: busy, autoComplete: 'off', spellCheck: false,
            onChange: (event) => update('name', event.target.value),
          }),
          fieldErrors.name ? h('p', { className: 'dshub-field-error' }, fieldErrors.name) : h('p', { className: 'dshub-field-hint' }, t('editor.nameHint'))),
        h('div', { className: 'dshub-field' },
          h('label', { className: 'dshub-field-label', htmlFor: 'dshub-edit-description' }, t('editor.description'), h('span', { className: 'dshub-req' }, '*')),
          h('textarea', {
            id: 'dshub-edit-description', className: `dshub-textarea${fieldErrors.description ? ' dshub-input-invalid' : ''}`,
            rows: 2, value: values.description, disabled: busy, maxLength: 1024,
            onChange: (event) => update('description', event.target.value),
          }),
          fieldErrors.description ? h('p', { className: 'dshub-field-error' }, fieldErrors.description) : h('p', { className: 'dshub-field-hint' }, t('editor.descriptionHint'))),
        h('div', { className: 'dshub-field' },
          h('label', { className: 'dshub-field-label', htmlFor: 'dshub-edit-when' }, t('editor.when')),
          h('textarea', {
            id: 'dshub-edit-when', className: 'dshub-textarea', rows: 2, value: values.whenToUse, disabled: busy, maxLength: 600,
            onChange: (event) => update('whenToUse', event.target.value),
          }),
          h('p', { className: 'dshub-field-hint' }, t('editor.whenHint'))),
        h('div', { className: 'dshub-field' },
          h('label', { className: 'dshub-field-label', htmlFor: 'dshub-edit-body' }, t('editor.body'), h('span', { className: 'dshub-req' }, '*')),
          h('textarea', {
            id: 'dshub-edit-body', className: `dshub-textarea dshub-code-area${fieldErrors.body ? ' dshub-input-invalid' : ''}`,
            value: values.body, disabled: busy, placeholder: t('editor.bodyPlaceholder'), spellCheck: false,
            onChange: (event) => update('body', event.target.value),
          }),
          fieldErrors.body ? h('p', { className: 'dshub-field-error' }, fieldErrors.body) : h('p', { className: 'dshub-field-hint' }, t('editor.bodyHint'))),
        editing ? h('p', { className: 'dshub-search-hint' }, t('editor.resourcesNote')) : null,
        h('div', { className: 'dshub-field' },
          h('div', { className: 'dshub-field-label' }, t('editor.invocation')),
          h('div', { className: 'dshub-switch-list' },
            h('label', { className: 'dshub-switch-row' },
              h('input', { type: 'checkbox', checked: values.modelInvocable, disabled: busy, onChange: (event) => update('modelInvocable', event.target.checked) }),
              h('span', { className: 'dshub-switch-copy' },
                h('span', { className: 'dshub-switch-title' }, t('editor.model')),
                h('span', { className: 'dshub-switch-hint' }, t('editor.modelHint')))),
            h('label', { className: 'dshub-switch-row' },
              h('input', { type: 'checkbox', checked: values.userInvocable, disabled: busy, onChange: (event) => update('userInvocable', event.target.checked) }),
              h('span', { className: 'dshub-switch-copy' },
                h('span', { className: 'dshub-switch-title' }, fill(t('editor.user'), { name: showName })),
                h('span', { className: 'dshub-switch-hint' }, t('editor.userHint'))))),
          fieldErrors.invocation ? h('p', { className: 'dshub-field-error' }, fieldErrors.invocation) : null),
        h('button', { type: 'submit', style: { display: 'none' }, tabIndex: -1, 'aria-hidden': 'true' })))
    }

    function ImportModal({ t, modal, setModal, onClose, onInstalled, seq, libraryNames }) {
      const busy = Boolean(modal.busy)
      const preview = modal.preview || null
      const existing = Boolean(preview && libraryNames.has(preview.name))
      const patch = (changes) => setModal((prev) => prev && prev._seq === seq ? { ...prev, ...changes } : prev)
      const read = async () => {
        if (busy) return
        const mode = modal.mode || 'url'
        const value = mode === 'url' ? (modal.url || '').trim() : (modal.content || '')
        if (value === '') {
          patch({ error: mode === 'url' ? t('import.urlRequired') : t('import.contentRequired') })
          return
        }
        patch({ busy: true, error: null, preview: null })
        const result = mode === 'url'
          ? await api('resolve', { url: value })
          : await api('resolve-content', { content: modal.content, sourceUrl: (modal.sourceUrl || '').trim() || undefined })
        if (result.ok) patch({ busy: false, error: null, preview: result.value })
        else patch({ busy: false, error: result.error.message })
      }
      const install = async () => {
        if (busy || !preview || existing) return
        patch({ busy: true, error: null })
        const result = await api('install', { importId: preview.importId })
        if (result.ok) onInstalled(result.value.skill)
        else patch({ busy: false, error: result.error.message })
      }
      const primary = preview
        ? h('button', {
          key: 'install', type: 'button', className: 'dshub-btn dshub-btn-primary', disabled: busy || existing, onClick: install,
        }, busy ? h('span', { className: 'dshub-spinner' }) : h(Glyph, { name: 'check', size: 15 }),
        busy ? t('import.saving') : existing ? t('import.existsShort') : t('import.save'))
        : h('button', { key: 'read', type: 'button', className: 'dshub-btn dshub-btn-primary', disabled: busy, onClick: read },
          busy ? h('span', { className: 'dshub-spinner' }) : h(Glyph, { name: 'search', size: 15 }),
          busy ? t('import.reading') : t('import.read'))
      const setMode = (mode) => {
        if (mode === (modal.mode || 'url') || busy) return
        patch({ mode, preview: null, error: null })
      }
      const formSubmit = (event) => {
        event.preventDefault()
        if (preview) install()
        else read()
      }
      return h(Modal, {
        t, title: t('import.title'), subtitle: t('import.subtitle'), onClose, busy, wide: true,
        footer: [
          graphKeyButton('cancel', 'cancel'),
          preview ? h('button', { key: 'reread', type: 'button', className: 'dshub-btn dshub-btn-secondary', disabled: busy, onClick: read },
            h(Glyph, { name: 'refresh', size: 14 }), t('import.resubmit')) : null,
          primary,
        ].filter(Boolean),
      },
      h('div', { className: 'dshub-segmented', role: 'group', 'aria-label': t('import.title') },
        h('button', { type: 'button', 'aria-pressed': (modal.mode || 'url') === 'url', disabled: busy, onClick: () => setMode('url') }, t('import.urlTab')),
        h('button', { type: 'button', 'aria-pressed': modal.mode === 'paste', disabled: busy, onClick: () => setMode('paste') }, t('import.pasteTab'))),
      errorBanner(modal.error),
      h('form', { className: 'dshub-form-grid', onSubmit: formSubmit },
        (modal.mode || 'url') === 'url'
          ? h('div', { className: 'dshub-field' },
            h('label', { className: 'dshub-field-label', htmlFor: 'dshub-import-url' }, t('import.url')),
            h('input', {
              id: 'dshub-import-url', className: 'dshub-input', type: 'url', inputMode: 'url', autoComplete: 'off', spellCheck: false,
              placeholder: t('import.urlPlaceholder'), value: modal.url || '', disabled: busy,
              onChange: (event) => patch({ url: event.target.value, preview: null, error: null }),
            }),
            h('p', { className: 'dshub-field-hint' }, t('import.urlHint')))
          : h('div', { className: 'dshub-field' },
            h('label', { className: 'dshub-field-label', htmlFor: 'dshub-import-content' }, t('import.paste')),
            h('textarea', {
              id: 'dshub-import-content', className: 'dshub-textarea dshub-code-area dshub-import-textarea',
              placeholder: t('import.pastePlaceholder'), value: modal.content || '', disabled: busy, spellCheck: false,
              onChange: (event) => patch({ content: event.target.value, preview: null, error: null }),
            }),
            h('p', { className: 'dshub-field-hint' }, t('import.pasteHint'))),
        !preview ? h('p', { className: 'dshub-search-hint' }, t('import.quota')) : null,
        preview ? h('div', { className: 'dshub-inline-row' },
          h('span', { className: 'dshub-field-label' }, t('import.previewTitle')),
          h('span', { className: 'dshub-inline-meta' }, preview.sourceLabel || '')) : null,
        preview ? h(ErrorBanner, { message: fill(t('import.exists'), { name: preview.name }), t }) : null,
        preview ? h(RemotePreview, { preview, t, showSingleFileNote: true }) : null,
        h('button', { type: 'submit', style: { display: 'none' }, tabIndex: -1, 'aria-hidden': 'true' })))

      function graphKeyButton(key, kind) {
        if (kind === 'cancel') return h('button', { key, type: 'button', className: 'dshub-btn dshub-btn-secondary', disabled: busy, onClick: onClose }, t('editor.cancel'))
        return null
      }
      function errorBanner(message) {
        return message ? h(ErrorBanner, { message, t }) : null
      }
    }

    function RemoteModal({ t, modal, setModal, onClose, onInstalled, onRetry, seq, libraryNames }) {
      const busy = Boolean(modal.busy)
      const preview = modal.preview || null
      const loading = Boolean(modal.loading)
      const existing = Boolean(preview && libraryNames.has(preview.name))
      const loadError = modal.loadError || null
      const installError = modal.installError || null
      const patch = (changes) => setModal((prev) => prev && prev._seq === seq ? { ...prev, ...changes } : prev)
      const install = async () => {
        if (busy || loading || !preview || existing) return
        patch({ busy: true, installError: null })
        const result = await api('install', { importId: preview.importId })
        if (result.ok) onInstalled(result.value.skill)
        else patch({ busy: false, installError: result.error.message })
      }
      const footer = [
        h('button', { key: 'close', type: 'button', className: 'dshub-btn dshub-btn-secondary', disabled: busy, onClick: onClose }, t('remote.close')),
        !loading && preview
          ? h('button', { key: 'install', type: 'button', className: 'dshub-btn dshub-btn-primary', disabled: busy || existing, onClick: install },
            busy ? h('span', { className: 'dshub-spinner' }) : h(Glyph, { name: 'check', size: 15 }),
            busy ? t('import.saving') : existing ? t('import.existsShort') : t('import.save'))
          : h('button', { key: 'retry', type: 'button', className: 'dshub-btn dshub-btn-primary', disabled: busy || loading, onClick: onRetry },
            h(Glyph, { name: 'refresh', size: 14 }), t('remote.retry')),
      ]
      return h(Modal, {
        t, title: modal.result?.name || t('search.preview'), subtitle: modal.result?.source || '', onClose, busy, wide: true, footer,
      },
      loading
        ? h('div', { className: 'dshub-loading-panel' }, h('span', { className: 'dshub-spinner dshub-spinner-lg' }), h('span', null, t('remote.loading')))
        : h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
          loadError || installError ? h(ErrorBanner, { message: loadError || installError, t }) : null,
          loadError && modal.result?.url ? h('a', { className: 'dshub-link-btn', href: modal.result.url, target: '_blank', rel: 'noopener noreferrer' }, t('search.view'), h(Glyph, { name: 'external', size: 12 })) : null,
          preview && existing ? h(ErrorBanner, { message: fill(t('import.exists'), { name: preview.name }), t }) : null,
          preview ? h(RemotePreview, { preview, t, showSingleFileNote: false }) : null))
    }

    function DeleteModal({ t, modal, onClose, onDeleted, seq, setModal }) {
      const busy = Boolean(modal.busy)
      const confirm = async () => {
        if (busy) return
        setModal((prev) => prev && prev._seq === seq ? { ...prev, busy: true, error: null } : prev)
        const result = await api('delete', { name: modal.skill.name })
        if (result.ok) onDeleted(modal.skill)
        else setModal((prev) => prev && prev._seq === seq ? { ...prev, busy: false, error: result.error.message } : prev)
      }
      return h(Modal, {
        t, title: t('delete.title'), onClose, busy,
        footer: [
          h('button', { key: 'cancel', type: 'button', className: 'dshub-btn dshub-btn-secondary', disabled: busy, onClick: onClose }, t('delete.cancel')),
          h('button', { key: 'confirm', type: 'button', className: 'dshub-btn dshub-btn-danger', disabled: busy, onClick: confirm },
            busy ? h('span', { className: 'dshub-spinner' }) : h(Glyph, { name: 'trash', size: 15 }),
            busy ? t('delete.removing') : t('delete.confirm')),
        ],
      },
      modal.error ? h(ErrorBanner, { message: modal.error, t }) : null,
      h('p', { style: { margin: 0, fontSize: '13px', lineHeight: '21px', color: 'var(--dsw-alias-label-secondary)' } }, fill(t('delete.body'), { name: modal.skill.name })))
    }

    function SkillHubPage({ t, readLocale, subscribeLocale }) {
      const activeLocale = useSyncExternalStore(subscribeLocale, readLocale, () => 'zh')
      const preferEnglish = String(activeLocale || '').toLowerCase().startsWith('en')
      const [tab, setTab] = useState('library')
      const [library, setLibrary] = useState({ skills: [], dataDir: '', loading: true, error: null })
      const [modal, setModal] = useState(null)
      const [toast, setToast] = useState(null)
      const modalSeq = useRef(0)
      const toastTimer = useRef(null)
      const librarySeq = useRef(0)
      const libraryNames = useMemo(() => new Set(library.skills.map((skill) => skill.name)), [library.skills])

      const notify = useCallback((text, kind = 'success') => {
        if (toastTimer.current !== null) clearTimeout(toastTimer.current)
        setToast({ text, kind })
        toastTimer.current = setTimeout(() => { setToast(null); toastTimer.current = null }, 4400)
      }, [])
      useEffect(() => () => {
        if (toastTimer.current !== null) clearTimeout(toastTimer.current)
        modalSeq.current += 1
        librarySeq.current += 1
      }, [])

      const loadLibrary = useCallback(async () => {
        const seq = ++librarySeq.current
        setLibrary((prev) => ({ ...prev, loading: true, error: null }))
        const result = await api('list', {})
        if (seq !== librarySeq.current) return
        if (result.ok) setLibrary({ skills: result.value.skills || [], dataDir: result.value.dataDir || '', loading: false, error: null })
        else setLibrary((prev) => ({ ...prev, loading: false, error: result.error.message }))
      }, [])
      useEffect(() => { void loadLibrary() }, [loadLibrary, tab])

      const closeModal = useCallback(() => {
        modalSeq.current += 1
        setModal(null)
      }, [])
      const openModal = useCallback((next) => {
        modalSeq.current += 1
        const seq = modalSeq.current
        setModal({ ...next, _seq: seq })
        return seq
      }, [])

      const openEdit = async (skill) => {
        const seq = openModal({ type: 'edit', loading: true })
        const result = await api('get', { name: skill.name })
        if (modalSeq.current !== seq) return
        if (!result.ok) {
          setModal(null)
          notify(result.error.message, 'error')
          return
        }
        const full = result.value.skill
        setModal((prev) => prev && prev._seq === seq ? {
          ...prev, loading: false, originalName: full.name, name: full.name, description: full.description,
          whenToUse: full.whenToUse || '', body: full.body || '', modelInvocable: full.modelInvocable !== false,
          userInvocable: full.userInvocable !== false, busy: false,
        } : prev)
      }
      const openNew = () => openModal({
        type: 'edit', name: '', description: '', whenToUse: '', body: '', modelInvocable: true, userInvocable: true, busy: false,
      })
      const openDelete = (skill) => openModal({ type: 'delete', skill, busy: false, error: null })
      const openImport = () => openModal({ type: 'import', mode: 'url', url: '', content: '', preview: null, busy: false, error: null })
      const openRemote = (result) => {
        const seq = openModal({ type: 'remote', result, loading: true, preview: null, loadError: null, installError: null, busy: false })
        void resolveRemote(seq, result)
      }
      const resolveRemote = async (seq, result) => {
        if (modalSeq.current !== seq) return
        setModal((prev) => prev && prev._seq === seq ? { ...prev, loading: true, loadError: null, installError: null, preview: null } : prev)
        const response = await api('resolve', { url: result.url })
        if (modalSeq.current !== seq) return
        if (response.ok) setModal((prev) => prev && prev._seq === seq ? { ...prev, loading: false, loadError: null, preview: response.value } : prev)
        else setModal((prev) => prev && prev._seq === seq ? { ...prev, loading: false, loadError: response.error.message } : prev)
      }

      const onSaved = (skill) => {
        closeModal()
        notify(fill(skill.userInvocable ? t('editor.saved') : t('editor.savedModelOnly'), { name: skill.name }))
        setTab('library')
        void loadLibrary()
      }
      const onInstalled = (skill) => {
        closeModal()
        notify(fill(t('import.saved'), { name: skill.name }))
        setTab('library')
        void loadLibrary()
      }
      const onDeleted = (skill) => {
        closeModal()
        notify(fill(t('delete.done'), { name: skill.name }))
        void loadLibrary()
      }

      const copyPath = async () => {
        try {
          if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable')
          await navigator.clipboard.writeText(library.dataDir)
          notify(t('library.copied'))
        } catch { notify(t('library.copyFailed'), 'error') }
      }

      const header = h('div', { className: 'dshub-hero' },
        h('div', null,
          h('h2', { className: 'dshub-title' }, t('title')),
          h('p', { className: 'dshub-subtitle' }, t('subtitle'))),
        h('div', { className: 'dshub-hero-actions' },
          h('button', { type: 'button', className: 'dshub-icon-btn', title: t('action.refresh'), 'aria-label': t('action.refresh'), disabled: library.loading, onClick: () => void loadLibrary() },
            h(Glyph, { name: 'refresh', size: 17 })),
          h('button', { type: 'button', className: 'dshub-btn dshub-btn-secondary', onClick: openImport },
            h(Glyph, { name: 'link', size: 15 }), t('action.import')),
          h('button', { type: 'button', className: 'dshub-btn dshub-btn-primary', onClick: openNew },
            h(Glyph, { name: 'plus', size: 16 }), t('action.new'))))

      const onTabKeyDown = (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        const next = tab === 'library' ? 'discover' : 'library'
        setTab(next)
        if (typeof document !== 'undefined') {
          requestAnimationFrame(() => {
            const node = document.getElementById(`dshub-tab-${next}`)
            if (node && typeof node.focus === 'function') node.focus()
          })
        }
      }
      const tabs = h('div', { className: 'dshub-tabs', role: 'tablist', 'aria-label': t('tabs.label'), onKeyDown: onTabKeyDown },
        h('button', {
          type: 'button', role: 'tab', id: 'dshub-tab-library', 'aria-controls': 'dshub-panel-library',
          'aria-selected': tab === 'library', tabIndex: tab === 'library' ? 0 : -1, className: 'dshub-tab', onClick: () => setTab('library'),
        },
          h(Glyph, { name: 'book', size: 15 }), t('tab.library'),
          h('span', { className: 'dshub-tab-count' }, String(library.skills.length))),
        h('button', {
          type: 'button', role: 'tab', id: 'dshub-tab-discover', 'aria-controls': 'dshub-panel-discover',
          'aria-selected': tab === 'discover', tabIndex: tab === 'discover' ? 0 : -1, className: 'dshub-tab', onClick: () => setTab('discover'),
        },
          h(Glyph, { name: 'compass', size: 15 }), t('tab.discover')))

      let content = null
      if (tab === 'library') {
        if (library.loading && library.skills.length === 0) {
          content = h('div', { className: 'dshub-loading-row' }, h('span', { className: 'dshub-spinner' }), h('span', null, t('library.loading')))
        } else if (library.error && library.skills.length === 0) {
          content = h('div', { style: { padding: '18px 0' } }, h(ErrorBanner, { message: `${t('library.loadFailed')}: ${library.error}`, t, busy: library.loading, onRetry: () => void loadLibrary() }))
        } else if (library.skills.length === 0) {
          content = h('div', { className: 'dshub-empty' },
            h('div', { className: 'dshub-empty-icon' }, h(Glyph, { name: 'book', size: 28 })),
            h('h3', null, t('library.emptyTitle')),
            h('p', null, t('library.emptyBody')),
            h('div', { className: 'dshub-empty-actions' },
              h('button', { type: 'button', className: 'dshub-btn dshub-btn-primary', onClick: openNew }, h(Glyph, { name: 'plus', size: 16 }), t('library.emptyNew')),
              h('button', { type: 'button', className: 'dshub-btn dshub-btn-secondary', onClick: () => setTab('discover') }, h(Glyph, { name: 'compass', size: 15 }), t('library.emptyDiscover'))))
        } else {
          content = [
            h('div', { key: 'bar', className: 'dshub-library-bar' },
              h('span', { className: 'dshub-library-count' }, fill(t('library.count'), { count: library.skills.length })),
              library.dataDir ? h('span', { className: 'dshub-path' },
                h('span', { className: 'dshub-path-label' }, t('library.path')),
                h('code', { title: library.dataDir }, library.dataDir),
                h('button', { type: 'button', className: 'dshub-link-btn', onClick: copyPath }, h(Glyph, { name: 'copy', size: 12 }), t('library.copyPath'))) : null),
            library.error ? h('div', { key: 'err', style: { marginBottom: '12px' } }, h(ErrorBanner, { message: library.error, t, onRetry: () => void loadLibrary() })) : null,
            h('div', { key: 'grid', className: 'dshub-grid' },
              library.skills.map((skill) => h(SkillCard, { key: skill.name, skill, t, onEdit: openEdit, onDelete: openDelete, onCopyPath: copyPath }))),
          ]
        }
      } else {
        content = h(DiscoverView, { t, onPreview: openRemote, preferEnglish })
      }

      let modalNode = null
      if (modal) {
        const common = { t, modal, setModal, onClose: closeModal, seq: modal._seq, libraryNames }
        if (modal.type === 'edit') {
          if (modal.loading) {
            modalNode = h(Modal, {
              t, title: t('editor.editTitle'), subtitle: t('editor.subtitle'), onClose: closeModal, busy: false,
              footer: h('button', { type: 'button', className: 'dshub-btn dshub-btn-secondary', onClick: closeModal }, t('editor.cancel')),
            }, h('div', { className: 'dshub-loading-panel' }, h('span', { className: 'dshub-spinner dshub-spinner-lg' }), h('span', null, t('common.loading'))))
          } else {
            modalNode = h(EditModal, { ...common, onSaved })
          }
        } else if (modal.type === 'import') {
          modalNode = h(ImportModal, { ...common, onInstalled })
        } else if (modal.type === 'remote') {
          modalNode = h(RemoteModal, { ...common, onInstalled, onRetry: () => { void resolveRemote(modal._seq, modal.result) } })
        } else if (modal.type === 'delete') {
          modalNode = h(DeleteModal, { ...common, onDeleted })
        }
      }

      return h('div', { className: 'dshub-page' },
        h('style', null, css),
        h('div', { className: 'dshub-page-inner' }, header, tabs,
          h('div', {
            role: 'tabpanel', id: `dshub-panel-${tab}`, 'aria-labelledby': `dshub-tab-${tab}`,
          }, content)),
        modalNode,
        toast ? h('div', {
          className: `dshub-toast ${toast.kind === 'error' ? 'dshub-toast-error' : 'dshub-toast-success'}`, role: 'status', 'aria-live': 'polite',
        }, h(Glyph, { name: toast.kind === 'error' ? 'alert' : 'check', size: 16 }), h('span', null, toast.text)) : null)
    }

    const selectInputState = (state) => state

    function ComposerSkillPicker({ t, openHub, inputActions, useInput }) {
      const input = useInput(selectInputState)
      const [open, setOpen] = useState(false)
      const [pos, setPos] = useState(null)
      const [state, setState] = useState({ loading: false, skills: [], error: null, query: '' })
      const [active, setActive] = useState(0)
      const [insertError, setInsertError] = useState(null)
      const triggerRef = useRef(null)
      const popRef = useRef(null)
      const searchRef = useRef(null)
      const editorRef = useRef(null)
      const loadSeq = useRef(0)

      const rememberEditorFocus = () => {
        if (typeof document === 'undefined') return
        const active = document.activeElement
        if (active && active.isContentEditable && active !== triggerRef.current) editorRef.current = active
      }

      const load = useCallback(async () => {
        const seq = ++loadSeq.current
        setState((prev) => ({ ...prev, loading: true, error: null }))
        const result = await api('list', {})
        if (seq !== loadSeq.current) return
        if (result.ok) setState((prev) => ({ ...prev, loading: false, skills: result.value.skills || [], error: null }))
        else setState((prev) => ({ ...prev, loading: false, error: result.error.message }))
      }, [])

      const close = useCallback((restoreFocus = false) => {
        setOpen(false)
        setInsertError(null)
        if (restoreFocus && triggerRef.current) {
          try { triggerRef.current.focus({ preventScroll: true }) } catch { /* best effort */ }
        }
      }, [])

      const toggle = () => {
        if (open) { close(); return }
        const rect = triggerRef.current?.getBoundingClientRect()
        if (rect && typeof window !== 'undefined') {
          const width = Math.min(348, window.innerWidth - 20)
          const left = Math.max(10, Math.min(rect.left, window.innerWidth - width - 10))
          const above = rect.top - 12
          const below = window.innerHeight - rect.bottom - 12
          const placeAbove = above >= 280 || above >= below
          setPos({
            left, width,
            ...(placeAbove ? { bottom: Math.max(10, window.innerHeight - rect.top + 8) } : { top: rect.bottom + 8 }),
            maxHeight: Math.max(180, Math.min(470, placeAbove ? above : below)),
          })
        }
        setInsertError(null)
        setActive(0)
        setOpen(true)
        void load()
      }

      useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          if (popRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return
          close()
        }
        const onViewportChange = () => close()
        const onScroll = (event) => {
          if (popRef.current && event.target instanceof Node && popRef.current.contains(event.target)) return
          close()
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        window.addEventListener('resize', onViewportChange)
        window.addEventListener('scroll', onScroll, true)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          window.removeEventListener('resize', onViewportChange)
          window.removeEventListener('scroll', onScroll, true)
        }
      }, [open, close])

      useEffect(() => {
        if (!open || state.loading || state.error) return
        try { searchRef.current?.focus({ preventScroll: true }) } catch { /* best effort */ }
      }, [open, state.loading, state.error])
      useEffect(() => () => { loadSeq.current += 1 }, [])

      const query = state.query.trim().toLowerCase()
      const filtered = useMemo(() => state.skills.filter((skill) => {
        if (query === '') return true
        return skill.name.toLowerCase().includes(query) || (skill.description || '').toLowerCase().includes(query)
      }), [state.skills, query])
      const selectable = useMemo(() => filtered.filter((skill) => skill.userInvocable !== false), [filtered])
      useEffect(() => { setActive(0) }, [query])
      useEffect(() => { if (active >= selectable.length) setActive(Math.max(0, selectable.length - 1)) }, [active, selectable.length])

      const pick = (skill) => {
        if (!skill || skill.userInvocable === false) return
        if (!input || input.phase !== 'plain') {
          setInsertError(t('picker.busy'))
          return
        }
        const span = inputActions.captureInsertion()
        const before = span.start > 0 ? input.draft[span.start - 1] : ''
        const prefix = span.start > 0 && !/\s/.test(before) ? ' ' : ''
        const token = `${prefix}/${skill.name} `
        const inserted = inputActions.insertText(token, span)
        if (!inserted) {
          setInsertError(t('picker.stale'))
          return
        }
        setOpen(false)
        setInsertError(null)
        const editor = editorRef.current
        if (editor && editor.isConnected) {
          requestAnimationFrame(() => {
            try { editor.focus({ preventScroll: true }) } catch { /* best effort */ }
          })
        } else if (triggerRef.current) {
          try { triggerRef.current.focus({ preventScroll: true }) } catch { /* best effort */ }
        }
      }

      const onSearchKeyDown = (event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          if (selectable.length > 0) setActive((index) => (index + 1) % selectable.length)
        } else if (event.key === 'ArrowUp') {
          event.preventDefault()
          if (selectable.length > 0) setActive((index) => (index - 1 + selectable.length) % selectable.length)
        } else if (event.key === 'Enter') {
          event.preventDefault()
          if (selectable[active]) pick(selectable[active])
        } else if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          close(true)
        }
      }

      let popover = null
      if (open) {
        let body = null
        if (state.loading && state.skills.length === 0) {
          body = h('div', { className: 'dshub-pick-empty' }, h('span', { className: 'dshub-spinner' }), h('span', null, t('common.loading')))
        } else if (state.error) {
          body = h('div', { className: 'dshub-pick-empty', role: 'alert' },
            h(Glyph, { name: 'alert', size: 20 }),
            h('strong', null, t('picker.loadFailed')),
            h('span', null, state.error),
            h('button', { type: 'button', className: 'dshub-btn dshub-btn-secondary dshub-btn-sm', onClick: () => void load() }, h(Glyph, { name: 'refresh', size: 13 }), t('picker.retry')))
        } else if (state.skills.length === 0) {
          body = h('div', { className: 'dshub-pick-empty' },
            h(Glyph, { name: 'book', size: 22 }),
            h('strong', null, t('picker.emptyTitle')),
            h('span', null, t('picker.emptyBody')),
            h('button', { type: 'button', className: 'dshub-btn dshub-btn-primary dshub-btn-sm', onClick: () => { close(); openHub() } }, h(Glyph, { name: 'plus', size: 14 }), t('picker.manage')))
        } else if (filtered.length === 0) {
          body = h('div', { className: 'dshub-pick-empty' }, h('span', null, t('picker.noMatch')))
        } else {
          body = h('div', { className: 'dshub-pick-list', role: 'listbox', 'aria-label': t('picker.button') },
            filtered.map((skill) => {
              const enabled = skill.userInvocable !== false
              const selectIndex = enabled ? selectable.findIndex((item) => item.name === skill.name) : -1
              return h('button', {
                key: skill.name, type: 'button', role: 'option', className: 'dshub-pick-item',
                'aria-selected': enabled && selectIndex === active, 'aria-disabled': !enabled,
                'data-active': enabled && selectIndex === active ? 'true' : 'false',
                disabled: !enabled, title: skill.description || skill.name,
                onMouseEnter: enabled ? () => setActive(selectIndex) : undefined,
                onClick: enabled ? () => pick(skill) : undefined,
              },
              h('span', { className: 'dshub-pick-item-glyph', 'aria-hidden': true }, skill.name.slice(0, 1)),
              h('span', { className: 'dshub-pick-item-copy' },
                h('span', { className: 'dshub-pick-item-name' }, `/${skill.name}`),
                h('span', { className: 'dshub-pick-item-desc' }, skill.description || '')),
              enabled ? null : h('span', { className: 'dshub-pick-item-badge' }, t('picker.modelOnly')))
            }))
        }
        popover = h('div', {
          ref: popRef, className: 'dshub-pick-pop', role: 'dialog', 'aria-label': t('picker.button'),
          style: pos ? { left: pos.left, width: pos.width, maxHeight: pos.maxHeight, ...(pos.top !== undefined ? { top: pos.top } : {}), ...(pos.bottom !== undefined ? { bottom: pos.bottom } : {}) } : undefined,
          onKeyDown: (event) => { if (event.key === 'Escape') { event.preventDefault(); close(true) } },
        },
        h('div', { className: 'dshub-pick-search' },
          h(Glyph, { name: 'search', size: 14 }),
          h('input', {
            ref: searchRef, type: 'text', value: state.query, placeholder: t('picker.search'), 'aria-label': t('picker.search'),
            autoComplete: 'off', spellCheck: false, disabled: state.loading && state.skills.length === 0,
            onChange: (event) => { const value = event.target.value; setState((prev) => ({ ...prev, query: value })); setInsertError(null) },
            onKeyDown: onSearchKeyDown,
          })),
        insertError ? h('div', { className: 'dshub-error', role: 'alert', style: { padding: '8px 9px', fontSize: '11.5px' } },
          h(Glyph, { name: 'alert', size: 14 }), h('div', { className: 'dshub-error-text' }, insertError)) : null,
        body,
        h('div', { className: 'dshub-pick-footer' },
          h('span', { className: 'dshub-pick-hint' }, selectable.length > 0 ? t('picker.hint') : ''),
          h('button', { type: 'button', className: 'dshub-link-btn', onClick: () => { close(); openHub() } }, t('picker.manage'), h(Glyph, { name: 'external', size: 12 }))))
        if (ReactDOM && typeof ReactDOM.createPortal === 'function' && typeof document !== 'undefined') {
          popover = ReactDOM.createPortal(popover, document.body)
        }
      }

      return h(React.Fragment, null,
        h('style', null, css),
        h('button', {
          ref: triggerRef, type: 'button', className: 'dshub-pick-trigger', 'aria-haspopup': 'dialog', 'aria-expanded': open,
          title: t('picker.tooltip'), 'aria-label': t('picker.tooltip'), onPointerDown: rememberEditorFocus, onClick: toggle,
        },
        h(Glyph, { name: 'skills', size: 17 }), h('span', { className: 'dshub-pick-label' }, t('picker.button')),
        h(Glyph, { name: 'chevronDown', size: 12, strokeWidth: 2 })),
        popover)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { en, zh, ja: en, es: en, fr: en, de: en, ru: en, pt: en }), 'skill-hub: locale')
        const openHub = () => {
          const layout = ctx.get('layout')
          if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(PANEL_ID)
        }
        const readLocale = () => {
          try {
            const snapshot = ctx.locale.getSnapshot()
            return snapshot && typeof snapshot.active === 'string' ? snapshot.active : 'zh'
          } catch { return 'zh' }
        }
        const subscribeLocale = (listener) => ctx.locale.subscribe(listener)
        const Page = (props) => h(SkillHubPage, { t: props.t || t, readLocale, subscribeLocale })
        const Icon = (owner = {}) => h(Glyph, { name: 'skills', size: owner.size || 16 })
        const Picker = (props) => h(ComposerSkillPicker, { t: props.t || t, openHub, inputActions: props.inputActions, useInput: props.useInput })

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS, inject: () => ({ t }),
        }, Page))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 5, label: () => t('nav.skills'), locale: NS,
        }, Icon))
        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left', id: 'dsh-skill-hub.picker', order: 30, locale: NS,
          inject: () => ({ t }),
        }, Picker))
      },
    }
  },
})
