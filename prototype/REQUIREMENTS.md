# 构建工具需求规格 — Agent 实现 Prompt

> 将本文档交给新 Agent，在 `flutter-build2pgyer` 仓库内实现或重构构建 CLI。  
> **行为真源：** enjoy_ai_oversea_app 根目录 `build.sh`（约 224 行 bash）。

---

## 1. 背景

| 项 | 值 |
|----|-----|
| 参考 App | `enjoy_ai_oversea_app` |
| Bundle ID | `com.whalesbot.enjoyai.app` |
| 显示名 | Enjoy AI |
| Flutter | **3.41.9**（FVM 锁定） |
| Dart | **3.11.5** |
| 命令约定 | **必须** `fvm flutter`，禁止裸 `flutter` |
| 环境注入 | `--dart-define-from-file=env/<flavor>.json` |

**参考文档（来源仓库，实现后须保持语义一致）：**

- `env/README.md`
- `docs/decisions/android-build.md`
- `docs/decisions/project-config.md`
- `README.md` 构建段落

---

## 2. 核心设计：Flavor × 分发目标

构建必须区分 **环境 flavor** 与 **分发渠道**，二者不可混为一谈。

### 2.1 Flavor（必填，二选一）

| Flag | 环境文件 | 用途 |
|------|----------|------|
| `--dev` / `-d` | `env/dev.json` | Release **内测**：测试 API、DEV 角标、QA 诊断 |
| `--prod` / `-p` | `env/prod.json` | **商店发布**：生产 API，无 DEV 角标 |

**prod 门禁：** 构建前校验 `env/prod.json` 中 `API_BASE_URL` 非空，否则 **fail-fast** 退出。

**dev 默认 API：** `https://test-enjoyai-api.whalesbot.com`（`env/dev.json`）。Apifox Mock 仅本地开发覆盖，不进入 prod 构建流程。

### 2.2 默认产物（target = `all`）

| Flavor | Android 默认 | iOS `export-method` | 典型用途 |
|--------|--------------|----------------------|----------|
| **dev** | **APK** | **ad-hoc** | 网页下载 sideload、OTA 到已注册设备 |
| **prod** | **App Bundle (AAB)** | **app-store** | Play 上架、TestFlight / App Store |

### 2.3 显式 target

| Target | 说明 |
|--------|------|
| `all`（默认） | 按 flavor 默认矩阵构建 Android + iOS |
| `apk` | 仅 Android APK |
| `appbundle` / `aab` | 仅 Android App Bundle |
| `ipa` / `ios` | 仅 iOS IPA |

**非默认组合：** 允许执行，但必须 **warning**（如 `--prod apk`、`--dev appbundle`）。

### 2.4 Android 选项

- `--split-per-abi`：仅 **APK** 构建有效，按 ABI 拆分多个 APK。

---

## 3. Flutter 命令映射（必须与当前 `build.sh` 等价）

所有构建均为 **`--release`**，且带：

```bash
--dart-define-from-file=env/<flavor>.json
```

| 场景 | 命令 |
|------|------|
| dev Android 内测 | `fvm flutter build apk --release --dart-define-from-file=env/dev.json` |
| prod Play 上架 | `fvm flutter build appbundle --release --dart-define-from-file=env/prod.json` |
| dev iOS OTA | `fvm flutter build ipa ... --export-method ad-hoc` |
| prod iOS 商店 | `fvm flutter build ipa ... --export-method app-store` |

### 3.1 产物路径（构建成功后须打印）

| 类型 | 路径 |
|------|------|
| APK | `build/app/outputs/flutter-apk/` |
| 分 ABI APK | `build/app/outputs/flutter-apk/app-*-release.apk` |
| AAB | `build/app/outputs/bundle/release/app-release.aab` |
| IPA | `build/ios/ipa/` |

---

## 4. 并行构建

| 条件 | 行为 |
|------|------|
| macOS + `target=all` | Android 与 iOS **并行**（子进程 + 临时 log）；结束后分别打印日志；任一侧失败 → 整体失败 |
| 非 macOS + `target=all` | 仅 Android 默认产物；**跳过 IPA**，stderr 提示需 macOS |
| 单 target | 不并行 |

并行实现参考（来源仓库）：

```bash
# 临时目录 capture stdout/stderr
# wait 两侧 pid，汇总 exit code
```

---

## 5. 前置条件与校验

| # | 检查项 | 失败行为 |
|---|--------|----------|
| 1 | `fvm` 在 PATH | die，提示 `fvm use` |
| 2 | `env/<flavor>.json` 存在 | die |
| 3 | prod：`API_BASE_URL` 非空 | die |
| 4 | iOS IPA 在非 macOS | die |
| 5 | Android Gradle patch | **提示**运行 `./tool/patch_flutter_android_gradle.sh`（勿静默改 SDK） |
| 6 | Android release 签名 | 缺失时构建失败，指向 `android/signing/README.md` |
| 7 | iOS ad-hoc | 设备须在 Provisioning Profile 注册 |

**Java / Android SDK：** 见来源仓库 `docs/decisions/sdk-toolchain.md`（`JAVA_HOME`、`ANDROID_HOME`、`apksigner`）。

---

## 6. CLI 接口（向后兼容）

```bash
./build.sh --dev              # 内测：APK + ad-hoc IPA（macOS 并行）
./build.sh --prod             # 商店：AAB + App Store IPA（macOS 并行）
./build.sh --dev apk
./build.sh --dev ipa
./build.sh --prod appbundle
./build.sh --prod ipa
./build.sh --dev apk --split-per-abi
./build.sh -h | --help
```

**Shell 约定：** `set -euo pipefail`；统一 `die "build.sh: ..."` → stderr。

---

## 7. 明确非目标（v0）

- 不自动 `git commit` / 不 push
- 不自动上传 Play / App Store Connect（v0）
- 不替换 `fvm flutter run` 开发流程
- 不管理 Apple / Google 凭据（仅调用 Flutter build）
- **staging flavor 已废弃**，勿恢复

---

## 8. 期望扩展（v1+ — 本仓库 `flutter-build2pgyer`）

在 **§2–§6 行为不变** 前提下，设计更完善工具：

### 8.1 结构

```text
build.sh（薄入口）
  └── tool/build/
        ├── parse.sh / cli
        ├── validate.sh
        ├── android.sh
        ├── ios.sh
        ├── parallel.sh
        └── upload/pgyer.sh   # v1
```

### 8.2 子命令

| 命令 | 用途 |
|------|------|
| `build` | 默认构建（等同当前 build.sh） |
| `doctor` | 预检 fvm / java / ANDROID_HOME / signing / prod API / Xcode |
| `upload` | 上传产物到 Pgyer（见 §8.3） |

### 8.3 Pgyer（蒲公英）上传 — 规划

| 项 | 说明 |
|----|------|
| 适用产物 | dev **APK**、dev **ad-hoc IPA**（内测分发） |
| 配置 | 环境变量或 `pgyer.json`（`apiKey` · 可选 `password` · `installType`） |
| 流程 | build 成功 → 调用 Pgyer API v2 → 输出短链 / QR |
| prod | 默认 **不上传** Pgyer（商店包走 Play / TestFlight） |

**注意：** API Key 不得进 git；提供 `.env.example`。

### 8.4 可观测性

- 构建开始/结束时间、耗时
- 读取 `pubspec.yaml` 版本 `x.y.z+build`
- 可选 `git rev-parse --short HEAD`
- 产物文件大小列表
- `--verbose` · 日志目录 `build/logs/<timestamp>/`
- CI：`--json` 输出 artifact 路径

### 8.5 可选钩子

- `--clean` 构建前 `fvm flutter clean`
- `--verify-apk` 构建后 `apksigner verify`
- `--install` 构建后 `adb install`（仅 dev apk + 已连接设备）

### 8.6 测试

- 参数解析 smoke（bats 或 dart test wrapper）
- flavor/target 矩阵 fixture
- prod `API_BASE_URL` 空值门禁

### 8.7 文档

- 本仓库 `README.md` + `docs/` 与来源 App 文档 **语义同步**（不要求复制 enjoy_ai 业务 PRD）

---

## 9. 验收标准

- [ ] `--help` 清晰描述 dev/prod 与分发矩阵
- [ ] `--dev` / `--prod` 默认产物与 §2.2 一致
- [ ] macOS 无 target 时 Android + iOS 并行
- [ ] 非 macOS `--dev` 仅 APK，exit 0，跳过 IPA
- [ ] `--prod` 在 `API_BASE_URL` 为空时拒绝构建
- [ ] 全部使用 `fvm flutter` + 正确 `--dart-define-from-file`
- [ ] iOS `export-method`：dev→ad-hoc，prod→app-store
- [ ] （v1）Pgyer upload 可选、失败时不污染 build exit code 策略有文档说明

---

## 10. 来源仓库参考路径

| 路径 | 说明 |
|------|------|
| `build.sh` | 当前 bash 实现 |
| `env/dev.json` · `env/prod.json` | dart-define |
| `tool/patch_flutter_android_gradle.sh` | FVM SDK Gradle patch |
| `android/signing/` | release PKCS12 |
| `docs/decisions/android-build.md` | Android/iOS 构建决策 |
| `docs/decisions/project-config.md` | Bundle ID · flavor · API |

---

*版本：2026-06-18 · 整理自 enjoy_ai_oversea_app 构建需求会话*
