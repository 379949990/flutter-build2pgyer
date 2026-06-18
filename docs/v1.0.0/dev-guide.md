# flutter-build2pgyer v1.0.0 — 开发指南

> Flutter 多平台 Release 构建与 Pgyer 分发 CLI 工具
>
> npm 包：`flutter-build2pgyer` · 命令：`build2pgyer` · 包管理器：pnpm
>
> 行为真源：[prototype/build.sh](../../prototype/build.sh)

---

## 目录

1. [项目概述](#1-项目概述)
2. [技术选型](#2-技术选型)
3. [架构设计](#3-架构设计)
4. [配置哲学：动静分离](#4-配置哲学动静分离)
5. [CLI 接口规格](#5-cli-接口规格)
6. [模块设计](#6-模块设计)
7. [构建流程](#7-构建流程)
8. [Pgyer 集成](#8-pgyer-集成)
9. [环境检测（doctor）](#9-环境检测doctor)
10. [开发计划与里程碑](#10-开发计划与里程碑)
11. [测试策略](#11-测试策略)
12. [发布与分发](#12-发布与分发)
13. [Git 工作流](#13-git-工作流)
14. [附录](#14-附录)

---

## 1. 项目概述

### 1.1 一句话定位

从 `build.sh` bash 脚本重构为 TypeScript CLI 工具：**静态配置文件**存放项目/凭据，**CLI 参数**控制构建行为，多平台并行 + 可视化进度，Pgyer 内测分发。

### 1.2 目标用户

- 使用 FVM 管理 Flutter SDK 的团队
- 需要 dev（内测）与 prod（商店）两套构建流程
- 有 Pgyer（蒲公英）内测分发需求

### 1.3 核心原则

| 原则 | 说明 |
|------|------|
| **动静分离** | 静态配置（项目、凭据）→ `build2pgyer.json`；动态决策（flavor、目标、上传）→ CLI 参数 |
| **零耦合** | 工具不硬编码任何项目路径、Bundle ID、API 地址 |
| **渐进增强** | 无配置文件仍可按默认行为运行 |
| **不静默覆盖** | 危险操作须 fail-fast 并给出清晰原因 |
| **平台无关** | 默认构建 Android + iOS 双包；某平台不可用（如非 macOS 缺 Xcode）时自然失败并报告 |

### 1.4 参考来源

本工具行为对齐 [enjoy_ai_oversea_app](https://github.com/whalesbot/enjoy-ai-oversea-app) 项目 `build.sh`，该脚本已归档至 [prototype/build.sh](../../prototype/build.sh)。

---

## 2. 技术选型

### 2.1 语言：TypeScript

- CLI 生态最成熟：`commander`（参数解析）、`execa`（子进程）、`zod`（配置校验）
- `npx` 零安装体验：`npx build2pgyer --dev` 即用即走
- 跨平台：Node.js 覆盖 macOS / Linux / Windows
- npm 分发：发布到 npm registry

### 2.2 包管理器：pnpm

- 开发阶段使用 pnpm（Node.js v24.16.0 · pnpm 11.5.3 已就绪）
- 发布到 npm registry

### 2.3 技术栈

| 层级 | 选择 | 用途 |
|------|------|------|
| 语言 | TypeScript 5.x | 类型安全 |
| 运行时 | Node.js ≥18 | 广泛可用 |
| CLI 框架 | `commander` | 参数解析、子命令、help 生成 |
| 进程管理 | `execa` | 增强子进程控制 |
| 任务列表 | `listr2` | 并行构建可视化进度（Android · iOS 双线 spinner） |
| 配置校验 | `zod` | 运行时类型校验 + TypeScript 类型推导 |
| 打包 | `tsup` | TS → CJS + ESM 双输出 |
| 测试 | `vitest` | 快、ESM 原生、watch 模式 |
| Lint | `eslint` + `prettier` | 代码风格 |

---

## 3. 架构设计

### 3.1 整体分层

```
┌─────────────────────────────────────────────────┐
│                  CLI Layer                        │
│  commander · 参数解析 · --help · 子命令路由        │
├─────────────────────────────────────────────────┤
│               Command Layer                       │
│  build · doctor · upload · init                   │
├─────────────────────────────────────────────────┤
│              Platform Layer                       │
│  android.ts  ·  ios.ts  ·  parallel.ts            │
│  (listr2 双边 spinner 可视化进度)                  │
├──────────────┬───────────────────────────────────┤
│ Config Layer │         Upload Layer               │
│ loader.ts    │         pgyer.ts                   │
│ schema.ts    │                                   │
└──────────────┴───────────────────────────────────┘
```

### 3.2 数据流（一次 build 调用）

```
CLI args (--dev, target, --upload, ...)
         │
         ▼
   ┌─────────────┐
   │ build2pgyer │ ← 静态配置（项目 · 凭据 · 偏好）
   │   .json     │
   └──────┬──────┘
          │ merge
          ▼
   resolve build plan (what to build, how)
          │
   ┌──────┴──────┐
   ▼             ▼
android       ios         ← 并行（listr2 可视化）
   │             │
   └──────┬──────┘
          ▼
   build summary
          │
   ┌──────┴──────┐
   ▼             ▼
--json       --upload      ← 动态决定
```

### 3.3 项目目录结构

```
flutter-build2pgyer/
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts
├── pnpm-lock.yaml
├── .gitignore
├── docs/
│   └── v1.0.0/
│       └── dev-guide.md          ← 本文档
├── prototype/                    ← 归档（v0 遗留，后续删除）
│   ├── build.sh
│   ├── README.md
│   ├── REQUIREMENTS.md
│   ├── MATRIX.md
│   └── REFERENCE-enjoy-ai.md
└── src/
    ├── index.ts                  # 入口 + CLI 注册
    ├── cli/
    │   ├── program.ts            # commander 定义
    │   └── args.ts               # 参数归一化 + 校验
    ├── config/
    │   ├── schema.ts             # Zod schema + TypeScript 类型
    │   ├── loader.ts             # 发现 → 读取 → 合并 → 校验
    │   └── defaults.ts           # 硬编码默认值
    ├── commands/
    │   ├── build.ts              # build 命令编排
    │   ├── doctor.ts             # 环境预检
    │   ├── upload.ts             # 手动上传子命令
    │   └── init.ts               # 初始化配置文件
    ├── platform/
    │   ├── android.ts            # fvm flutter build apk / appbundle
    │   ├── ios.ts                # fvm flutter build ipa --export-method
    │   └── parallel.ts           # listr2 并行编排 + 可视化
    ├── upload/
    │   └── pgyer.ts              # Pgyer API v2 上传
    ├── doctor/
    │   ├── checks.ts             # 各项检查实现
    │   └── reporters.ts          # 检查结果输出
    ├── utils/
    │   ├── exec.ts               # execa 封装（超时、cwd、日志捕捉）
    │   ├── find.ts               # 配置文件上溯查找
    │   ├── logger.ts             # 日志配置
    │   └── report.ts             # 构建摘要生成
    └── types/
        └── config.ts             # Zod 推导的 TypeScript 类型
```

---

## 4. 配置哲学：动静分离

### 4.1 两分法

| 类别 | 存放位置 | 举例 |
|------|----------|------|
| **静态配置** | `build2pgyer.json`（入 git） | 环境文件路径、Pgyer API Key、fvm 偏好 |
| **动态决策** | CLI 参数（每次构建传入） | flavor（`--dev`/`--prod`）、构建目标、是否上传 |

**为什么？** 同一份 `build2pgyer.json` 在团队内共享，但每次构建时 flavor、是否上传等决策由开发者自己在命令行决定。避免"忘改配置文件导致 prod 包上传到内测渠道"这类事故。

### 4.2 npx 场景下的配置可及性

`npx build2pgyer --dev` 时工具是临时下载的——用户需在 Flutter 项目根目录放置 `build2pgyer.json`。三种途径：

#### 途径 1：`build2pgyer init`（推荐）

```bash
cd my-flutter-project
npx build2pgyer init
```

执行后：生成模板 → 检测 IDE 并自动打开（VS Code → `code`，Cursor → `cursor`）→ 终端也打印绝对路径。

#### 途径 2：手动创建

从本文档 §4.4 复制模板。

#### 途径 3：零配置运行

无配置文件时按内置默认值运行，同时提示可通过 `init` 创建。

### 4.3 配置发现链

```
1. --config <path> 显式指定
2. 当前工作目录 → 逐级上溯到 git root 查找 build2pgyer.json
3. ~/.config/build2pgyer/config.json  （全局默认 / 用户级凭据）
4. 内置硬编码默认值
```

### 4.4 配置模板（build2pgyer.json）

```jsonc
{
  "$schema": "https://unpkg.com/flutter-build2pgyer/schema.json",

  // ====== 环境配置（静态：入 git，团队共享） ======
  "environments": {
    "dev": {
      "env_file": "env/dev.json",
      "android_target": "apk",
      "ios_export_method": "ad-hoc"
    },
    "prod": {
      "env_file": "env/prod.json",
      "android_target": "appbundle",
      "ios_export_method": "app-store",
      "required_fields": ["API_BASE_URL"]
    }
  },

  // ====== Flutter 工具链偏好（静态） ======
  "flutter": {
    // "auto" → 检测 fvm 存在则使用；true → 强制 fvm；false → 裸 flutter
    "use_fvm": "auto"
  },

  // ====== Pgyer 凭据（静态：含敏感信息，不入 git 的字段用环境变量） ======
  "pgyer": {
    "api_key": "${PGYER_API_KEY}",
    "install_type": 2,
    "password": ""
  },

  // ====== 日志（静态） ======
  "logging": {
    "level": "info"
  }
}
```

### 4.5 环境变量插值

JSON 中 `${VAR_NAME}` 替换为 `process.env.VAR_NAME`。同时查找 `build2pgyer.json` 同级目录的 `.env` 文件加载。

`.env` 示例：
```
PGYER_API_KEY=your_key_here
```

### 4.6 `use_fvm` 自动检测

当 `"use_fvm": "auto"`（默认）时：

1. 检查 PATH 中是否有 `fvm` 命令
2. 有 → 使用 `fvm flutter ...`
3. 无 → 使用 `flutter ...`

显式 `true` 但 fvm 不存在 → fail-fast 并提示安装 FVM。

---

## 5. CLI 接口规格

### 5.1 主命令

```
build2pgyer [--dev | --prod] [target] [options]
```

**Flavor（必选之一）：**

| 参数 | 说明 |
|------|------|
| `--dev`, `-d` | 内测 flavor |
| `--prod`, `-p` | 商店发布 flavor |

**Target（可选，默认 `all`）：**

| 值 | 说明 |
|----|------|
| `all`（默认） | Android + iOS 双包并发 |
| `apk` | 仅 Android APK |
| `appbundle` / `aab` | 仅 Android App Bundle |
| `ipa` / `ios` | 仅 iOS IPA |

**动态选项：**

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `--upload` | 构建成功后上传 Pgyer（仅 dev flavor 有意义） | 不传则跳过 |
| `--split-per-abi` | APK 按 CPU ABI 拆分 | false |
| `--clean` | 构建前 `fvm flutter clean` | false |
| `--verbose` | 详细日志 | false |
| `--json` | CI 模式：stdout 输出 JSON artifact 清单 | false |
| `--config <path>` | 显式指定配置文件 | 自动发现 |

### 5.2 子命令

```
build2pgyer doctor             # 环境预检
build2pgyer upload <file>      # 手动上传文件到 Pgyer
build2pgyer init               # 在当前目录生成 build2pgyer.json 模板
```

#### doctor

```
build2pgyer doctor [--json]

检测项：
  ✅ fvm / flutter 可用
  ✅ JAVA_HOME 已设置
  ✅ ANDROID_HOME 已设置
  ✅ Xcode 已安装（macOS 才检测）
  ✅ Android release 签名已配置
  ✅ env/{flavor}.json 文件存在
  ✅ prod：API_BASE_URL 非空
  ✅ build2pgyer.json 存在且合法
  ⚠ Pgyer API Key 已设置（用于 --upload）
```

#### upload

```
build2pgyer upload <file>

<file> 必须是 .apk 或 .ipa，使用 build2pgyer.json 中的 pgyer 凭据
```

#### init

```
build2pgyer init [--force] [--config-name <name>]

生成 build2pgyer.json 模板到当前目录
--force 覆盖已有文件
--config-name 自定义文件名（默认 build2pgyer.json）
```

### 5.3 使用示例

```bash
# 内测双包并发
npx build2pgyer --dev

# 内测双包 + 上传 Pgyer
PGYER_API_KEY=xxx npx build2pgyer --dev --upload

# 仅 iOS 商店包
npx build2pgyer --prod ipa

# 仅 Android APK + 分 ABI
npx build2pgyer --dev apk --split-per-abi

# 检查环境
npx build2pgyer doctor

# 手动上传
npx build2pgyer upload build/app/outputs/flutter-apk/app-release.apk

# 初始化配置
npx build2pgyer init
```

### 5.4 Exit Code

| Code | 含义 |
|------|------|
| 0 | 成功 |
| 1 | 参数错误 / 配置无效 |
| 2 | 环境缺失（fvm 未安装等） |
| 3 | 构建失败（flutter build 返回非零） |
| 4 | 门禁失败（prod required_fields 为空等） |
| 5 | 上传失败（Pgyer API 错误） |

---

## 6. 模块设计

### 6.1 config/schema.ts

```typescript
import { z } from 'zod';

const EnvironmentConfig = z.object({
  env_file: z.string(),
  android_target: z.enum(['apk', 'appbundle']),
  ios_export_method: z.enum(['ad-hoc', 'app-store', 'development', 'enterprise']),
  required_fields: z.array(z.string()).optional().default([]),
});

const PgyerConfig = z.object({
  api_key: z.string().optional().default(''),
  install_type: z.number().min(1).max(2).default(2),
  password: z.string().optional().default(''),
});

const FlutterConfig = z.object({
  use_fvm: z.union([z.boolean(), z.literal('auto')]).default('auto'),
});

const LoggingConfig = z.object({
  level: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export const Build2PgyerConfigSchema = z.object({
  version: z.literal('1'),
  environments: z.object({
    dev: EnvironmentConfig,
    prod: EnvironmentConfig,
  }),
  flutter: FlutterConfig.default({}),
  pgyer: PgyerConfig.optional().default({}),
  logging: LoggingConfig.default({}),
});

export type Build2PgyerConfig = z.infer<typeof Build2PgyerConfigSchema>;

// CLI 动态参数（不存储在 JSON 中）
export interface BuildOptions {
  flavor: 'dev' | 'prod';
  target: 'all' | 'apk' | 'appbundle' | 'ipa';
  upload: boolean;
  splitPerAbi: boolean;
  clean: boolean;
  verbose: boolean;
  json: boolean;
  configPath?: string;
}
```

### 6.2 config/loader.ts — 配置加载

```
loadConfig(options: BuildOptions): ResolvedConfig
  1. 确定配置文件路径（发现链）
  2. 不存在 → 返回内置默认值 + 提示 init
  3. 存在 → JSON.parse → Zod 校验
  4. 环境变量插值（${VAR} → process.env.VAR）
  5. 合并 CLI 动态参数覆盖（如 flavor 决定使用哪个 environment）
  6. 返回 ResolvedConfig
```

### 6.3 commands/build.ts — 构建编排

```
build(options: BuildOptions):
  1. loadConfig(options)
  2. 如果 prod，检查 required_fields 门禁
  3. 检查 fvm/flutter 可用性（根据 use_fvm）
  4. resolve 实际构建目标（target=all → Android+IOS）
  5. 如果 --clean，执行 fvm flutter clean
  6. 构建执行：
     - target=all → listr2 并行 (android, ios)
     - 单 target → 直接构建
  7. 收集构建结果：产物路径、文件大小、耗时
  8. 如果 --upload 且构建成功 → pgyer.upload()
  9. 输出摘要（--json 或文本）
```

### 6.4 platform/android.ts

```typescript
export async function buildAndroid(config: ResolvedConfig, target: 'apk' | 'appbundle', splitAbi: boolean) {
  const flutterCmd = resolveFlutterCmd(config); // 'fvm flutter' or 'flutter'
  const envConfig = config.env;

  const args = [
    'build', target,
    '--dart-define-from-file', envConfig.envFile,
    '--release',
  ];
  if (target === 'apk' && splitAbi) args.push('--split-per-abi');

  return execa(flutterCmd, args, {
    stdio: 'pipe',        // 抓取输出用于 listr2
    reject: true,
  });
}
```

### 6.5 platform/ios.ts

```typescript
export async function buildIos(config: ResolvedConfig) {
  const flutterCmd = resolveFlutterCmd(config);
  const envConfig = config.env;

  return execa(flutterCmd, [
    'build', 'ipa',
    '--dart-define-from-file', envConfig.envFile,
    '--release',
    '--export-method', envConfig.iosExportMethod,
  ], {
    stdio: 'pipe',
    reject: true,
  });
}
```

非 macOS 时 `flutter build ipa` 会自然失败——无需工具额外门禁，直接报告错误即可。

### 6.6 platform/parallel.ts — listr2 可视化

```typescript
import { Listr } from 'listr2';

export async function buildParallel(config: ResolvedConfig, options: BuildOptions) {
  const tasks = new Listr([
    {
      title: `Android ${config.env.androidTarget.toUpperCase()}`,
      task: async (ctx, task) => {
        task.output = 'Building...';
        const result = await buildAndroid(config, config.env.androidTarget, options.splitPerAbi);
        ctx.androidOutput = result.stdout;
        task.title = `✅ Android ${config.env.androidTarget.toUpperCase()} — done`;
      },
    },
    {
      title: `iOS ${config.env.iosExportMethod.toUpperCase()} IPA`,
      task: async (ctx, task) => {
        task.output = 'Building...';
        const result = await buildIos(config);
        ctx.iosOutput = result.stdout;
        task.title = `✅ iOS ${config.env.iosExportMethod.toUpperCase()} IPA — done`;
      },
    },
  ], {
    concurrent: true,
    rendererOptions: { collapseSkips: false },
  });

  await tasks.run();
}
```

效果：终端中两条并行的 spinner 线，各自显示构建状态，完成时切换为 ✅。

### 6.7 upload/pgyer.ts — Pgyer API v2

```typescript
interface PgyerUploadResponse {
  code: number;
  message: string;
  data: {
    buildKey: string;
    buildShortCutUrl: string;
    buildQRCodeURL: string;
    appKey: string;
  };
}

export async function uploadToPgyer(filePath: string, config: PgyerConfig): Promise<PgyerUploadResponse> {
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath));
  form.append('_api_key', config.api_key);
  form.append('installType', String(config.install_type));
  if (config.password) form.append('password', config.password);

  const res = await fetch('https://www.pgyer.com/apiv2/app/upload', {
    method: 'POST',
    body: form,
  });
  return res.json();
}
```

上传仅通过 `--upload` 显式触发。

### 6.8 commands/init.ts — 配置初始化

```typescript
export async function initConfig(options: { force?: boolean }) {
  const configPath = path.join(process.cwd(), 'build2pgyer.json');

  if (fs.existsSync(configPath) && !options.force) {
    console.log(`配置文件已存在: ${configPath}`);
    console.log('使用 --force 覆盖');
    return;
  }

  fs.writeFileSync(configPath, DEFAULT_TEMPLATE);

  // 检测 IDE 并打开
  const editors = ['code', 'cursor'];
  for (const editor of editors) {
    if (await commandExists(editor)) {
      execSync(`${editor} ${configPath}`);
      console.log(`已生成并打开: ${configPath}`);
      return;
    }
  }
  console.log(`已生成: ${configPath}`);
  console.log('请编辑后运行 build2pgyer');
}
```

---

## 7. 构建流程

### 7.1 Flavor × Target 默认矩阵

| Flavor | Target | Android 产物 | iOS export-method |
|--------|--------|-------------|-------------------|
| dev | all（默认） | APK | ad-hoc |
| dev | apk | APK | — |
| dev | appbundle | AAB ⚠️ | — |
| dev | ipa | — | ad-hoc |
| prod | all（默认） | AAB | app-store |
| prod | apk | APK ⚠️ | — |
| prod | appbundle | AAB | — |
| prod | ipa | — | app-store |

⚠️ = 非推荐组合，允许但输出 warning。

### 7.2 Flutter 命令映射

所有构建均为 `--release`，且带 `--dart-define-from-file`：

| 场景 | 命令 |
|------|------|
| dev Android | `fvm flutter build apk --release --dart-define-from-file=env/dev.json` |
| prod Android | `fvm flutter build appbundle --release --dart-define-from-file=env/prod.json` |
| dev iOS | `fvm flutter build ipa ... --export-method ad-hoc` |
| prod iOS | `fvm flutter build ipa ... --export-method app-store` |

### 7.3 产物路径

| 类型 | 路径 |
|------|------|
| APK | `build/app/outputs/flutter-apk/app-release.apk` |
| 分 ABI APK | `build/app/outputs/flutter-apk/app-*-release.apk` |
| AAB | `build/app/outputs/bundle/release/app-release.aab` |
| IPA | `build/ios/ipa/*.ipa` |

### 7.4 并行策略

| target | 行为 |
|--------|------|
| `all`（默认） | Android + iOS 并行（listr2 双线可视化） |
| 单 target（`apk` / `ipa` 等） | 仅构建指定平台 |
| 某平台不可用 | 自然失败，listr2 以 ❌ 标记，另一个继续 |

不设 macOS 门禁——iOS 构建在非 macOS 上由 Flutter 自身报告错误，工具如实展示即可。

### 7.5 门禁检查

| # | 检查项 | 阶段 |
|---|--------|------|
| 1 | fvm/flutter 在 PATH | pre-build |
| 2 | `env/<flavor>.json` 存在 | pre-build |
| 3 | prod：`required_fields` 中所有 key 非空 | pre-build |
| 4 | `--upload` 时 `pgyer.api_key` 已设置 | pre-upload |

---

## 8. Pgyer 集成

### 8.1 触发方式

上传仅通过 `--upload` 标志显式触发，不自动进行。典型用法：

```bash
PGYER_API_KEY=xxx npx build2pgyer --dev --upload
```

### 8.2 API 规格

- 接口：`POST https://www.pgyer.com/apiv2/app/upload`
- 参数：`file`（multipart）、`_api_key`、`installType`、`password`
- 返回：`buildKey`、`buildShortCutUrl`、`buildQRCodeURL`

### 8.3 输出格式

```
📦 已上传到 Pgyer:
   短链:    https://www.pgyer.com/xxxx
   QR 码:   https://www.pgyer.com/app/qrcode/xxxx
```

### 8.4 安全性

- API Key 不入 git：配置中使用 `${PGYER_API_KEY}` + `.env` 文件
- `.env` 加入 `.gitignore`

---

## 9. 环境检测（doctor）

### 9.1 检测项

| 类别 | 检测项 |
|------|--------|
| Flutter | fvm 或 flutter 可用 |
| Java | `JAVA_HOME` 已设置 |
| Android | `ANDROID_HOME` 已设置 |
| Android | release 签名文件存在 |
| iOS | Xcode 已安装（仅 macOS） |
| Env | `env/dev.json`、`env/prod.json` 存在 |
| Env | prod `API_BASE_URL` 非空 |
| Config | `build2pgyer.json` 存在且合法 |
| Pgyer | `PGYER_API_KEY` 已设置 |

### 9.2 输出

```
🔍 build2pgyer doctor

  ✅ fvm (3.8.5)
  ✅ flutter (3.41.9, via fvm)
  ✅ JAVA_HOME
  ✅ ANDROID_HOME
  ✅ Xcode 16.0
  ✅ env/dev.json
  ✅ env/prod.json
  ✅ build2pgyer.json
  ⚠ Pgyer API Key 未设置（--upload 时需要）

  全部通过 ✅ (8/9, 1 warning)
```

---

## 10. 开发计划与里程碑

### M1 — 基础骨架（目标：可构建、可启动、可加载配置）

| # | 任务 | 状态 |
|---|------|------|
| 1 | 项目脚手架：`package.json`、`tsconfig.json`、`.gitignore`、`tsup.config.ts` | 开发中 |
| 2 | `src/index.ts` CLI 入口 + `commander` 参数解析 + `--help` / `--version` | 待开发 |
| 3 | `src/config/schema.ts` Zod schema + TypeScript 类型 | 开发中 |
| 4 | `src/config/loader.ts` 配置发现 → 读取 → 合并 → 校验 | 开发中 |
| 5 | `src/config/defaults.ts` 内置默认值 | 开发中 |
| 6 | `src/utils/exec.ts` execa 封装 + `src/utils/logger.ts` | 开发中 |
| 7 | `src/utils/find.ts` 配置文件上溯查找 | 开发中 |

### M2 — doctor + 构建核心

| # | 任务 |
|---|------|
| 8 | `src/commands/doctor.ts` 环境预检 |
| 9 | `src/platform/android.ts` APK + AAB 构建 |
| 10 | `src/platform/ios.ts` IPA + export-method |
| 11 | `src/platform/parallel.ts` listr2 并行编排 |
| 12 | `src/commands/build.ts` 完整 build 编排 |
| 13 | prod `required_fields` 门禁 |
| 14 | `--split-per-abi` / `--clean` 选项 |

### M3 — Pgyer + init

| # | 任务 |
|---|------|
| 15 | `src/upload/pgyer.ts` Pgyer API v2 |
| 16 | `--upload` 构建后上传 |
| 17 | `src/commands/upload.ts` 手动上传 |
| 18 | 上传结果输出 |
| 19 | `src/commands/init.ts` init + IDE 检测 |
| 20 | 环境变量插值 + `.env` 加载 |

### M4 — 可观测性与 CI

| # | 任务 |
|---|------|
| 21 | `src/utils/report.ts` 构建摘要 |
| 22 | `--json` CI 输出 |
| 23 | `--verbose` 详细日志 |
| 24 | exit code 精细分类 |

### M5 — 测试、文档、发布

| # | 任务 |
|---|------|
| 25 | 参数解析 unit test |
| 26 | 配置加载 unit test |
| 27 | doctor 检测逻辑 unit test |
| 28 | 构建命令生成 unit test |
| 29 | Pgyer upload mock test |
| 30 | README.md |
| 31 | npm 发布 + `npx` 验证 |

---

## 11. 测试策略

### 11.1 框架：vitest

### 11.2 测试目录

```
src/
├── __tests__/
│   ├── cli/args.test.ts
│   ├── config/
│   │   ├── schema.test.ts
│   │   ├── loader.test.ts
│   │   └── fixtures/
│   │       ├── valid-config.json
│   │       ├── missing-env.json
│   │       └── bad-prod-api.json
│   ├── platform/
│   │   ├── android.test.ts
│   │   └── ios.test.ts
│   └── upload/pgyer.test.ts
```

### 11.3 关键测试用例

- 无配置文件 → 返回默认值
- JSON 格式错误 → 清晰校验错误
- `required_fields` 为空 → `ValidationError`
- 环境变量插值正确
- `--dev` 缺 target → flavor=dev, target=all
- `--prod ipa --upload` → 正确解析所有动态参数
- `--split-per-abi` + appbundle target → 忽略或 warning

---

## 12. 发布与分发

### 12.1 npm 包信息

| 字段 | 值 |
|------|-----|
| 包名 | `flutter-build2pgyer` |
| 版本 | `1.0.0` |
| 命令 | `build2pgyer` |
| registry | https://registry.npmjs.org |
| 许可 | MIT |

### 12.2 package.json 关键字段

```json
{
  "name": "flutter-build2pgyer",
  "version": "1.0.0",
  "bin": { "build2pgyer": "./dist/index.js" },
  "main": "./dist/index.js",
  "files": ["dist", "README.md"],
  "engines": { "node": ">=18" }
}
```

### 12.3 分发方式

| 方式 | 命令 |
|------|------|
| npx（零安装） | `npx build2pgyer --dev` |
| 全局安装 | `npm i -g flutter-build2pgyer` |

---

## 13. Git 工作流

遵循 `git-version-management` Codex skill。

```
v1.0.0_project-base  →  merge  →  dev  →  tag Version_1.0.0  →  squash  →  main
```

提交规范：Conventional Commits（`feat:`、`fix:`、`docs:`、`chore:`、`test:`、`refactor:`）

---

## 14. 附录

### 14.1 与 prototype/build.sh 的行为对齐

| 行为 | build.sh | build2pgyer v1.0.0 |
|------|----------|---------------------|
| 动静分离 | 硬编码在 bash | JSON 配置 + CLI 参数 |
| FVM | 强制 `require_fvm` | `use_fvm: "auto"` |
| macOS 门禁 | `uname -s` 手动检查 | 取消——自然失败 |
| 并行构建 | `&` + `wait` + 临时日志 | listr2 双线可视化 |
| Pgyer 上传 | ❌ | ✅（`--upload` 显式触发） |
| doctor | ❌ | ✅ |
| `--json` | ❌ | ✅ |
| `init` | ❌ | ✅ |

### 14.2 文档清单

| 文件 | 说明 |
|------|------|
| `docs/v1.0.0/dev-guide.md` | 本文档 |
| `prototype/build.sh` | 源 bash 脚本（归档） |
| `prototype/REQUIREMENTS.md` | 原始需求（归档） |
| `prototype/MATRIX.md` | 原始矩阵（归档） |
| `prototype/REFERENCE-enjoy-ai.md` | 原始参考（归档） |

---

*最后更新：2026-06-18 · 版本：v1.0.0-dev*
