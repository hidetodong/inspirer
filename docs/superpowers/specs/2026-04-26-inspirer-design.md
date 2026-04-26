# Inspirer 设计文档

- **日期**：2026-04-26
- **作者**：hidetoxic + Claude Code
- **状态**：草案待评审

## 1. 项目目标

一个本地 TUI 工具，让用户可以随时查询任意 **单词 / 短语 / 句子** 的释义。底层调用 LLM，按预定义 schema 返回**结构化分段结果**。核心查询逻辑封装为独立包 `@inspirer/core`，未来可移植到 Web、浏览器扩展、Electron 等多种前端形态。

输入语种不限（多语言），输出固定为中文释义为主。

## 2. 关键决策摘要

| 决策点 | 选型 | 理由 |
|---|---|---|
| 形态 | TUI + 可复用核心包 | 用户场景：随时查 + 未来多端复用 |
| 技术栈 | TypeScript + Node.js | 生态成熟、跨前端最顺畅 |
| TUI 框架 | Ink (React for CLI) | 与 React 心智模型一致，便于复用组件思维 |
| 模型层 | Provider 抽象，首发 Anthropic | 未来可加 OpenAI 等；首发不过度设计 |
| 字段配置作用层 | 渲染层 | 永远请求全字段，TUI 按 config 显示；缓存简单、配置切换无需重查 |
| TUI 模式 | 双模 (one-shot + persistent) | 兼顾脚本/快捷键 与 浏览/复习 |
| 持久化模式功能 | 历史列表 + 详情 + 收藏 + 删除 | YAGNI：导出/标签/复习留待后续 |
| 存储 | SQLite (better-sqlite3) | 同步 API、单文件、SQL 查询友好 |
| 配置 | TOML 文件 + 环境变量分离 | 敏感信息 (API Key) 不落盘 |
| 项目结构 | pnpm workspace monorepo | 从第一天画清核心/前端边界 |

## 3. 整体架构

```
┌─────────────────────────────────────────────┐
│  @inspirer/tui  (Ink + React)               │
│   ├─ 一次性模式  inspirer "hello"           │
│   └─ 持久化模式  inspirer                   │
└──────────────┬──────────────────────────────┘
               │ 仅依赖核心包公开 API
               ▼
┌─────────────────────────────────────────────┐
│  @inspirer/core                             │
│   ├─ Query API     (lookup, getHistory…)   │
│   ├─ Provider 抽象 (LLMProvider 接口)       │
│   │    └─ providers/anthropic.ts (首发)    │
│   ├─ Schema 层     (按 input_type 分支)     │
│   ├─ Storage       (better-sqlite3)         │
│   └─ Config        (toml + env)             │
└─────────────────────────────────────────────┘
```

**边界原则**

- `@inspirer/tui` 只 import `@inspirer/core` 的公开 API，不直接依赖 SQLite / Anthropic SDK
- 核心包零 UI 依赖
- Provider 抽象做最小可用层，不过度设计

## 4. 目录结构

```
inspirer/
├── package.json              # workspace root, pnpm
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .ai/                      # Butler 基地车（部署后产生）
├── docs/superpowers/specs/   # 设计文档归档
└── packages/
    ├── core/
    │   ├── src/
    │   │   ├── index.ts              # 公开 API barrel
    │   │   ├── query.ts              # lookup() 主流程
    │   │   ├── input-type.ts         # word/phrase/sentence 启发式判断
    │   │   ├── providers/
    │   │   │   ├── types.ts          # LLMProvider 接口
    │   │   │   └── anthropic.ts
    │   │   ├── schema/
    │   │   │   ├── fields.ts         # 全字段定义（Zod）
    │   │   │   └── by-type.ts        # word/phrase/sentence 子集
    │   │   ├── storage/
    │   │   │   ├── db.ts             # SQLite 连接 + 迁移
    │   │   │   ├── history.ts        # CRUD
    │   │   │   └── cache.ts          # 命中/写入
    │   │   └── config/
    │   │       └── index.ts
    │   ├── package.json              # name: @inspirer/core
    │   └── tsconfig.json
    └── tui/
        ├── src/
        │   ├── cli.ts                # 入口，参数分流
        │   ├── one-shot.tsx          # 一次性模式视图
        │   ├── app.tsx               # 持久化模式根
        │   ├── views/
        │   │   ├── history-list.tsx
        │   │   ├── detail.tsx
        │   │   └── input.tsx
        │   └── components/
        │       └── result-card.tsx   # 按 config 渲染字段
        ├── package.json              # name: @inspirer/tui, bin: inspirer
        └── tsconfig.json
```

## 5. @inspirer/core 详细设计

### 5.1 公开 API

```ts
export interface LookupOptions {
  input: string;
  inputType?: 'word' | 'phrase' | 'sentence';  // 不传则启发式判断
  forceRefresh?: boolean;                       // 绕过缓存
  providerId?: string;                          // 不传用配置默认
  modelId?: string;
}

export interface LookupResult {
  id: string;                  // 历史记录主键
  input: string;
  inputType: 'word' | 'phrase' | 'sentence';
  detectedLanguage: string;    // ISO 639-1，由模型返回
  fields: ResultFields;        // 完整字段，渲染层决定显示哪些
  meta: { provider: string; model: string; createdAt: number; cached: boolean };
}

export function lookup(opts: LookupOptions): Promise<LookupResult>;
export function getHistory(opts?: {
  search?: string;
  favoriteOnly?: boolean;
  limit?: number;
  offset?: number;
}): Promise<LookupResult[]>;
export function getById(id: string): Promise<LookupResult | null>;
export function toggleFavorite(id: string): Promise<boolean>;  // 返回新状态
export function deleteEntry(id: string): Promise<void>;
export function loadConfig(): Promise<Config>;
export function saveConfig(patch: Partial<Config>): Promise<Config>;

// 类型导出
export type ResultFields = z.infer<typeof FieldsSchema>;
export interface Config {
  defaultProvider: string;
  defaultModel: string;
  display: { fields: string[] };
  ui: { language: string };
}
```

### 5.2 LLMProvider 接口

```ts
export interface LLMProvider {
  id: string;                  // 'anthropic' | 'openai' | ...
  defaultModel: string;
  query(args: {
    input: string;
    inputType: 'word' | 'phrase' | 'sentence';
    schema: ZodSchema;         // 由 core 按 type 选择并传入
    model?: string;
  }): Promise<{ data: unknown; modelUsed: string }>;
}
```

Anthropic 实现走 **tool use** 强约束 schema：把字段 schema 转为 Anthropic tool input schema，模型必须以 tool input 形式返回 → 直接 Zod parse。新加 provider 只需实现一次 `query`。

### 5.3 输入类型启发式

简单规则、本地零成本：

- 含句末标点（`.!?。！？`）或词数 ≥ 6 → `sentence`
- 词数 2–5 且无句末标点 → `phrase`
- 词数 1 → `word`
- 用户可通过 `LookupOptions.inputType` 强制覆盖
- **已知局限**：对无空格分词语种（中/日），无标点的多字句会被判为 `word`；首版依赖用户手动 `--type` 覆盖，不引入分词依赖

### 5.4 字段 Schema

全字段集合 Zod 定义（所有进阶字段都是 optional，便于按 input_type 裁剪）：

```ts
const FieldsSchema = z.object({
  // 基础
  original: z.string(),
  detectedLanguage: z.string(),
  inputType: z.enum(['word','phrase','sentence']),
  pronunciation: z.object({
    ipa: z.string().optional(),
    audioHint: z.string().optional()
  }).optional(),
  senses: z.array(z.object({
    pos: z.string().optional(),          // 词性
    definitionZh: z.string(),            // 中文释义
    definitionNative: z.string().optional(),
  })),
  translationZh: z.string(),             // 整体中文翻译

  // 进阶
  examples: z.array(z.object({ text: z.string(), zh: z.string() })).optional(),
  synonyms: z.array(z.string()).optional(),
  antonyms: z.array(z.string()).optional(),
  collocations: z.array(z.string()).optional(),
  etymology: z.string().optional(),
  grammar: z.string().optional(),         // 句子专用：结构/语法点
  cultural: z.string().optional(),        // 俚语/正式度/文化背景

  // 实用
  mnemonic: z.string().optional(),
  difficulty: z.string().optional(),      // CET4/6/IELTS/TOEFL/...
});
```

按 `inputType` 选择 schema 子集传给 provider：

| 字段 | word | phrase | sentence |
|---|:-:|:-:|:-:|
| pronunciation | ✓ | – | – |
| senses (词性+释义) | ✓ | ✓ | – |
| translationZh | ✓ | ✓ | ✓ |
| examples | ✓ | ✓ | – |
| synonyms / antonyms | ✓ | ✓ | – |
| collocations | ✓ | ✓ | – |
| etymology | ✓ | – | – |
| grammar | – | – | ✓ |
| cultural | ✓ | ✓ | ✓ |
| mnemonic | ✓ | ✓ | – |
| difficulty | ✓ | ✓ | – |

### 5.5 查询流程

```
lookup(input, opts)
  ├─ normalize(input)           # trim + lowercase（仅 word/phrase）
  ├─ detectType()               # 启发式
  ├─ cache.get({normalizedInput, providerId, modelId})
  │     ├─ HIT  → 返回 (cached: true)
  │     └─ MISS → provider.query() → Zod parse → cache.put + history.insert
  └─ return LookupResult
```

- `forceRefresh: true` 跳过 `cache.get`，但仍写入新记录到 history（旧记录保留）
- 缓存即历史；不分两张表，靠 `is_favorite` / 时间戳维护

### 5.6 SQLite Schema

```sql
CREATE TABLE entries (
  id TEXT PRIMARY KEY,                 -- nanoid
  input TEXT NOT NULL,
  input_normalized TEXT NOT NULL,
  input_type TEXT NOT NULL,
  detected_language TEXT,
  provider_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  fields_json TEXT NOT NULL,           -- 完整 LookupResult.fields
  is_favorite INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL          -- ms timestamp
);
CREATE INDEX idx_entries_lookup ON entries(input_normalized, provider_id, model_id, created_at DESC);
CREATE INDEX idx_entries_recent ON entries(created_at DESC);
CREATE INDEX idx_entries_favorite ON entries(is_favorite, created_at DESC);
```

- 缓存命中 = 取该 `(input_normalized, provider, model)` 的最新一条
- 历史搜索走 `LIKE` on `input` 列（量级不大，足够）
- 数据库文件路径：`~/.inspirer/inspirer.db`

### 5.7 配置

文件位置：`~/.inspirer/config.toml`

```toml
default_provider = "anthropic"
default_model = "claude-opus-4-7"

[display]
# 渲染层勾选；缺失字段不显示
fields = [
  "pronunciation",
  "senses",
  "translationZh",
  "examples",
  "synonyms",
  "collocations",
  "etymology",
  "grammar",
  "cultural",
  "mnemonic",
  "difficulty"
]

[ui]
language = "zh-CN"
```

API key 仅从环境变量读取：`ANTHROPIC_API_KEY`。配置文件不存敏感信息。

## 6. @inspirer/tui 详细设计

### 6.1 入口分流（`cli.ts`）

```bash
inspirer                          # → 持久化模式
inspirer "hello world"            # → 一次性模式
inspirer "hello" --type word      # 强制 input_type
inspirer "hello" --refresh        # 跳过缓存重查
inspirer --help / --version
```

参数解析使用 `meow`。

### 6.2 一次性模式

执行步骤：

```
[loading spinner] 查询中…
       ↓
┌─ Result Card ─────────────────────────┐
│ hello  /həˈləʊ/   [word · en]         │
│                                        │
│ ▸ 释义                                 │
│   int. 你好；喂                         │
│   n.  招呼，问候                        │
│                                        │
│ ▸ 例句                                 │
│   • Hello, how are you?                │
│     你好，最近怎么样？                  │
│ … （按 config 显示勾选字段）            │
│                                        │
│ [cached · anthropic/claude-opus-4-7]  │
└────────────────────────────────────────┘
```

打印完即退出。**不进入交互**。
失败时打印错误（缺 key、网络、parse 失败）非 0 退出码。

### 6.3 持久化模式

布局（响应式，最小宽度 80 列）：

```
┌─ inspirer ──────────────────────────────────────────────┐
│ 🔍 [_____________________________]  ⏎ 查询              │ ← 输入框（Header）
├──────────────┬──────────────────────────────────────────┤
│ 历史          │  详情                                    │
│ ▸ hello   ★  │  hello  /həˈləʊ/   [word · en]           │
│   ephemeral  │                                          │
│   serendip…  │  ▸ 释义 …                                │
│   …          │  ▸ 例句 …                                │
│              │                                          │
│ [/] 搜索      │                                          │
├──────────────┴──────────────────────────────────────────┤
│ ↑/↓ 导航  ⏎ 查看  f 收藏  d 删除  r 重查  q 退出         │
└──────────────────────────────────────────────────────────┘
```

三视图（用 `useState` 管路由，无需 router 库）：

- `InputView` — 输入框聚焦，回车触发 `lookup` → 进 `DetailView`
- `HistoryListView` — 左侧栏（兼搜索）；选中条目右侧实时同步详情
- `DetailView` — 渲染 `<ResultCard />`

### 6.4 键位

| 键 | 动作 |
|---|---|
| `i` / `/` | 聚焦输入框（i = input，/ = search 历史） |
| `Esc` | 取消聚焦 / 退出当前层 |
| `↑` `↓` `j` `k` | 历史列表导航 |
| `Enter` | 选中条目 → 详情 / 输入框确认 → 查询 |
| `f` | 收藏/取消收藏当前条目 |
| `d` | 删除当前条目（带二次确认） |
| `r` | 强制重查当前条目（forceRefresh） |
| `Tab` | 焦点切换：输入 / 列表 / 详情 |
| `q` | 退出 |
| `?` | 弹出键位帮助 |

### 6.5 组件清单

```
<App>
  <Header>             # 输入框 + 状态指示
  <Layout>
    <HistoryList>      # 左栏，订阅 history 变化
      <HistoryItem>
    <Detail>           # 右栏
      <ResultCard>     # 按 config.display.fields 顺序渲染
        <FieldSection> # 单字段折叠块
  <Footer>             # 键位提示 / 错误条
```

`<ResultCard>` 是**一次性模式与持久化模式共用**的纯展示组件，唯一输入是 `LookupResult` + `displayConfig`。

### 6.6 状态与副作用

- 用 `useReducer` 管 app state（current view / focused pane / selected entry id / search query）
- 数据获取层封装为 hooks：`useHistory(search)`, `useEntry(id)`, `useLookup()`
- 所有 hooks 内部调 `@inspirer/core` 的公开 API；TUI 层不感知 SQLite 存在

### 6.7 错误与边界

- 首次启动若 `ANTHROPIC_API_KEY` 缺失：显示一屏引导（"请设置 ANTHROPIC_API_KEY 后重启"），不崩
- 模型返回 schema 校验失败：详情区显示 raw error + "请重试"，不污染历史（不写入）
- 网络失败：toast 条 + 保留输入

## 7. 测试策略

- `@inspirer/core`
  - `input-type.ts` 启发式：单元测试覆盖 word/phrase/sentence 分类边界
  - `schema/by-type.ts`：单元测试每个 type 返回的字段集
  - `storage`：在临时目录建库做集成测试（CRUD、缓存命中、收藏/删除）
  - `providers/anthropic.ts`：mock Anthropic SDK 验证 tool use schema 转换；不做真实 API 调用测试
  - `query.ts`：组合测试（mock provider + 真实 SQLite）
- `@inspirer/tui`
  - 用 `ink-testing-library` 做组件快照 + 关键交互（输入回车、列表导航、收藏 toggle）
  - `<ResultCard>` 按字段勾选渲染的快照矩阵

## 8. 范围外（YAGNI）

明确不在首版范围：

- 导出（markdown / Anki / CSV）
- 复习模式 / SRS
- 标签 / 分组
- 多用户 / 同步
- 输出语言可配置（首版固定中文）
- 离线模式 / 本地模型
- 划词查询（属于浏览器扩展前端，未来事）
