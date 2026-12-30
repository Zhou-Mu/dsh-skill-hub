# DSH Skill Hub（技能中心）

一个给 DeepSeek Harness（DSH）Web GUI 用的技能管理插件：从 SkillHub（国内优先）和 skills.sh 发现并导入别人的技能，把自己的工作方法保存成技能，然后直接在输入框里选技能来用。

> A Skill Hub plugin for DeepSeek Harness: discover and import skills from SkillHub and skills.sh, save your own reusable skills, and pick them straight from the composer.

## 功能

- **侧栏独立的“技能”页面**：在“插件市场”和“自动化任务”之间新增入口，点击后查看“我的技能”和“发现技能”。
- **输入框直接选技能**：对话输入框左侧新增“技能”按钮，可按名称或简介筛选，点击后自动把 `/技能名 ` 填进当前消息，并回到输入框继续输入。
- **SkillHub 技能广场**：“发现技能”默认进入 **SkillHub 技能广场**，可浏览全部公开技能，不需要先输入关键词。每页 24 个技能，可不断“加载更多”直到全部展示；页面顶部显示接口返回的实时总数。筛选与排序复刻 `skillhub.cn`：收藏榜 / 飙升榜 / 最近上新 / Pay Skill、发布来源、场景分类、是否需要 API Key、关键词搜索和一键清除筛选。
- **skills.sh 搜索**：同一个“发现技能”页可切换到 **skills.sh 搜索**，按关键词检索并预览导入 GitHub 来源的社区技能。
- **多种导入方式**：
  - SkillHub 技能页面链接，或 `@作者/技能名` 规范名
  - skills.sh 技能页面链接
  - GitHub 技能目录链接
  - GitHub 上的 `SKILL.md` 文件链接或 `raw.githubusercontent.com` 链接
  - 直接粘贴 `SKILL.md` 全文
- **保存自己的技能**：填写名称、简介、适用时机和 Markdown 指令正文；支持“模型自动加载”和“使用 `/名称` 手动调用”两个独立开关。
- **标准、可迁移的存储格式**：每个技能都是一个普通目录，核心文件为标准 `SKILL.md`，可以随时备份、复制或迁移。
- **真正接入 DSH 技能系统**：插件把本地技能库注册为 DSH 的 `skills` 提供方。保存后技能会出现在模型可用技能目录中，也支持用户显式 `/名称` 调用。
- **实时刷新**：新建、导入、编辑、改名或删除技能后自动使 DSH 技能目录失效并重新发现。
- **安全校验**：校验技能名称、frontmatter、调用开关、空正文、文件数量与大小；拒绝路径穿越、绝对路径、`.git` 和内部保留文件名。SkillHub 导入会按官方文件清单逐个校验文件大小和 SHA-256；导入过程不会执行第三方技能中的脚本。

## 环境要求

- DeepSeek Harness `0.4.0-rc.2` 或兼容的 `0.4.x` 版本（清单中声明 `engines.dsh: ^0.4.0-rc.2`）
- 无需额外安装依赖：Host 端只使用 Node.js 内置模块，客户端使用 DSH Web 自带的 React 和插槽系统

## 安装

### 方式一：在 DSH 中安装本地目录

1. 克隆本仓库到本地，例如 `E:\dsh\plugins\dsh-skill-hub`：

   ```powershell
   git clone https://github.com/Zhou-Mu/dsh-skill-hub.git E:\dsh\plugins\dsh-skill-hub
   ```

2. 打开 DSH，进入左侧 **插件** → **添加插件**。
3. 选择本地插件目录 `E:\dsh\plugins\dsh-skill-hub`。
4. 确认插件已启用。刷新页面或新建会话后，左侧栏会出现 **技能**，输入框左侧会出现 **技能** 选择按钮。

### 方式二：通过插件管理工具安装

在 DSH 会话中让 Agent 把 `E:\dsh\plugins\dsh-skill-hub` 作为本地 bundle 安装，或使用 DSH 插件管理器的 `install_bundle` 能力。

## 使用

### 保存自己的技能

1. 打开左侧栏 **技能**，点击右上角 **新建技能**。
2. 填写：
   - **名称**：必须是小写字母、数字和连字符，例如 `weekly-report`；
   - **简介**：告诉模型这个技能是做什么的；
   - **适用时机**（可选）：补充说明什么时候该用它；
   - **指令正文**：写给模型看的具体步骤、约束和输出格式。
3. 按需要选择调用方式：
   - 勾选“允许模型按需自动加载”：技能出现在模型的可用技能目录里；
   - 勾选“允许在输入框用 `/名称` 调用”：技能出现在输入框的技能选择器中，也可以直接在消息里写 `/名称`。
4. 点击 **保存技能**。

### 在对话框里直接选择技能

1. 在任意会话的输入框左侧点击 **技能**。
2. 在弹出菜单中按名称或简介筛选，点击选中一个技能（支持 `↑` `↓`、`Enter`、`Esc`）。
3. 输入框会插入 `/技能名 `，紧接着补充你的任务内容并发送即可。

也可以不点按钮，直接在输入框里输入 `/技能名` 后发送。首次保存技能后，如果 `/` 补全列表尚未刷新，刷新页面或新建会话即可。

### 发现和导入别人的技能

- 打开 **技能 → 发现技能**，默认显示 **SkillHub 技能广场**：顶部有搜索框、榜单标签和筛选下拉框，底部每次加载 24 个技能。点击任意技能的 **预览并获取**，确认简介、指令正文和文件清单后保存。
- 技能广场的筛选项：
  - 榜单：**收藏榜**、**飙升榜**、**最近上新**；
  - **Pay Skill**：只看付费技能；开启后按收藏榜排序并自动清除 `pay-skill` 分类，切回其他榜单会自动退出 Pay Skill；
  - **所有来源 / ClawHub / SkillHub**：对应 SkillHub API 的 `source=clawhub / community`；
  - **所有场景分类**：运行时从 `/api/v1/categories` 获取，包含“`pay-skill` 分类在 Pay Skill 模式下禁用”的原站联动；
  - **API Key（不限）/ 需要 API Key / 无需 API Key**：对应 `requires_api_key` 标签；
  - **清除筛选**：仅在关键词、来源、分类、API Key 或 Pay Skill 生效时出现。
- 切换到 **skills.sh 搜索** 后，可输入关键词或点击推荐主题（React、Next.js、Testing 等）搜索 skills.sh；点击 **预览并获取** 确认后保存。
- 点击右上角 **从链接导入**，粘贴 SkillHub 或 skills.sh 页面、GitHub 技能目录、`SKILL.md` 原文链接，输入 `@作者/技能名`，或者直接粘贴完整的 `SKILL.md` 内容后保存。

支持的链接示例：

```text
https://skillhub.cn/skills/clawhub_biostartechnology/humanizer
@clawhub_biostartechnology/humanizer
https://skills.sh/vercel-labs/agent-skills/vercel-react-best-practices
https://github.com/anthropics/skills/tree/main/skills/webapp-testing
https://github.com/<owner>/<repo>/blob/main/skills/<name>/SKILL.md
https://raw.githubusercontent.com/<owner>/<repo>/main/skills/<name>/SKILL.md
```

SkillHub 导入、GitHub 技能目录链接和 skills.sh 快照会一并保存 `references/`、`scripts/` 等配套文件；直接粘贴或原始 `SKILL.md` 链接只包含 `SKILL.md`。

### 编辑和移除

在 **我的技能** 中：

- **编辑**：可以修改名称、简介、适用时机、正文和调用开关；已有脚本和参考资料会保留。改名时目录名会同步更新。
- **移除**：删除本地技能目录及元数据，操作不可撤销。
- **来源**：从网页导入的技能保留了原始来源链接，方便回看。

## 数据存储

默认技能库位于 `E:\dsh\skill-hub`，可以在插件配置中修改 `dataDir`。

```text
E:\dsh\skill-hub\
  skills\
    <技能名>\
      SKILL.md              # 标准技能定义与指令正文
      .skill-hub.json       # 来源、作者、安装时间等本地元数据
      references\ ...       # 导入时保留的配套资料
      scripts\ ...
```

建议把技能库放在空间较充足的盘符，而不是默认落到系统盘用户目录。`SKILL.md` 的格式与 DSH 文件系统技能提供方兼容，可以复制到 `.dsh/skills`、`.agents/skills` 或 `customSkillDirs` 中使用。

## DSH 如何加载这些技能

1. 插件通过 `ctx.skills.registerProvider()` 注册一个名为 `skill-hub` 的提供方，优先级 rank 为 260，高于用户级目录（400）和自定义目录（300），低于项目目录（100/200）。
2. DSH 的技能注册表把技能合并为一个目录。模型只看到每项技能的 `name` 和 `description`；当任务匹配时，模型调用内置的 `skill` 工具加载完整正文。
3. 当用户在消息中写入 `/技能名`，或从输入框技能选择器插入 `/技能名` 时，DSH 的 Host 会在模型步骤前识别该名称并直接注入完整技能内容，无需模型再次调用加载工具。
4. 配套脚本和参考资料不会自动运行；模型若需要，会用普通的文件或终端工具按技能目录中的相对路径读取和使用，是否允许执行仍由 DSH 的工具权限策略决定。

## 技能来源

### SkillHub（`https://skillhub.cn/`，国内优先）

SkillHub 的接入方式参考了其官方安装说明与开源 Open API 文档：

- 搜索：`GET https://api.skillhub.cn/api/skills?keyword=...&page=1&pageSize=16&sortBy=downloads&order=desc`
- 技能广场列表：`GET https://api.skillhub.cn/api/skills?page=1&pageSize=24&sortBy=stars&order=desc`，可附加 `keyword`、`category`、`source` 和 `labels`；榜单映射为 `stars`（收藏榜）、`score`（飙升榜）、`updated_at`（最近上新）、`downloads`（下载量），Pay Skill 对应 `labels=pricing_type:paid`
- 分类字典：`GET https://api.skillhub.cn/api/v1/categories`
- 详情：`GET https://api.skillhub.cn/api/v1/skills/{slug}`
- 文件清单：`GET https://api.skillhub.cn/api/v1/skills/{slug}/files`
- 单文件内容：`GET https://api.skillhub.cn/api/v1/skills/{slug}/file?path=...&version=...`

插件不会安装或执行 SkillHub CLI，也不会一次性下载全部几十万个技能；技能广场通过上面的分页接口按需加载，页面上显示实时总数，点击“加载更多”可一直翻到最后一页。导入技能时，插件先按文件清单预检数量和大小，再逐个下载文件并核对大小与 SHA-256，最后写入技能库。下载和文件读取都受插件原有的 80 个文件、单文件 1 MiB、总计 8 MiB 限制；如果 SkillHub 技能超出限制，会在预览阶段给出明确错误。官方接口采用共享资源，遇到 `429` 或网络失败时可以在界面重试，或在技能页面复制 `SKILL.md` 后使用“粘贴 SKILL.md”导入。

SkillHub 中可能存在“同一 slug、不同命名空间/作者”的技能（例如不同企业各有一个 `agent-browser`）。技能广场会保留这些独立条目，不会按 slug 错误合并；读取详情和文件时会附带 `namespace` 参数，确保预览和导入对应到卡片上的正确作者。

SkillHub 官方资料：

- [SkillHub 安装说明](https://skillhub.cn/install/skillhub.md)
- [Tencent/skillhub 官方仓库与 Open API 文档](https://github.com/Tencent/skillhub/tree/main/docs)

### skills.sh（备用与补充）

skills.sh 的来源逻辑保持不变：使用搜索接口和技能快照下载，GitHub 来源可直接导入；部分非 GitHub 来源没有下载快照，卡片会显示“暂无下载快照”，此时可以打开来源仓库后粘贴 `SKILL.md`、GitHub 目录链接或 `@作者/技能名`。

## 安全与限制

- SkillHub 技能会按官方文件清单和 SHA-256 校验完整性；校验不一致或下载失败时不会保存任何文件。
- skills.sh 上部分非 GitHub 来源（例如 `domain.com/skill`）没有提供下载快照，搜索卡片会显示“暂无下载快照”。这类技能可以打开来源仓库后，用 `SKILL.md` 链接或粘贴文本导入。
- 单个导入技能最多 **80 个文件**，单文件最大 **1 MiB**，总计最大 **8 MiB**。
- 技能名称最长 64 个字符，必须匹配 `^[a-z0-9]+(?:-[a-z0-9]+)*$`。
- 技能正文不能为空，最长 256 KiB；简介最长 1024 个字符。
- 远程或粘贴的 `SKILL.md` 必须包含以 `---` 包裹的 YAML frontmatter，至少包含 `name` 和 `description`。
- 不支持 `disableModelInvocation`、`modelInvocable`、`userInvocable` 这类旧 frontmatter 字段，插件会提示改用当前字段。
- 导入不会执行技能中的任何脚本。技能是给模型的指令和资料包，保存第三方技能前请自行检查内容与来源。
- 修改技能后，模型的技能目录会在后续请求刷新；输入框的 `/` 补全由 DSH 客户端缓存，最稳妥的验证方式是刷新页面或新建会话。
- 代码级测试和真实网络导入已验证；桌面窗口截图与端到端点击测试受本机 CUA 捕获限制未完成时，会在对应交付说明中注明。

## 开发与测试

```powershell
cd E:\dsh\plugins\dsh-skill-hub
npm test
npm run check
```

说明：测试直接使用 Node.js 内置测试模块运行，不需要安装任何依赖。`npm test` 不需要会生成子进程的测试隔离，如果系统限制子进程，可直接运行：

```powershell
node tests/core.test.mjs
node tests/host.test.mjs
```

测试覆盖：

- frontmatter 解析与序列化，未知字段保留，旧字段拒绝
- 新建、编辑、改名、删除、冲突处理与 provider 输出
- SkillHub 搜索、详情/文件清单读取、SHA-256 校验、页面与 `@作者/技能名` 导入
- SkillHub 技能广场：分类字典、关键词/来源/分类/API Key/Pay Skill 筛选、榜单映射、分页合并与分类缓存
- skills.sh 搜索、技能快照解析、确认后安装及过期导入凭据
- 两个搜索来源的合并结果与单源故障降级
- GitHub 技能目录递归导入
- 路径穿越、绝对路径与非法文件名拒绝
- Host 路由注册、错误返回和 provider 激活

## 项目结构

| 文件 | 说明 |
|---|---|
| `index.js` | Host 入口：注册技能 provider 和 `/api/dsh-skill-hub/*` 路由 |
| `core.js` | 技能库核心：解析、存储、远程下载、校验和 provider 适配 |
| `client.js` | Web 客户端：侧栏技能页、弹窗、输入框技能选择器 |
| `package.json` | DSH bundle 清单、导出、引擎版本和脚本 |
| `cordis.patch.yml` | 安装时插入的 Host 行和默认数据目录 |
| `locale/*.json` | 插件管理器显示标题与描述 |
| `icon.svg` | 原创插件图标 |
| `tests/` | 核心与 Host 回归测试 |

## License

[MIT](LICENSE) © 2026 Zhou-Mu
