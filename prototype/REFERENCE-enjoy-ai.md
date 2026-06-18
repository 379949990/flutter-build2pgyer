# 来源仓库索引 — enjoy_ai_oversea_app

> 实现 `flutter-build2pgyer` 时对照的只读参考。路径相对于 enjoy_ai 仓库根目录。

## 当前 `build.sh` 结构摘要

```text
parse args (--dev|--prod, target, --split-per-abi)
  → validate (fvm, env file, prod API_BASE_URL)
  → resolve_ios_export_method
  → case TARGET:
       all     → parallel (macOS) or android-only
       apk     → build_apk
       appbundle → build_appbundle
       ipa     → build_ipa
```

## 关键代码片段

### prod API 门禁

```bash
url="$(grep -E '"API_BASE_URL"' env/prod.json | sed ...)"
[[ -z "$url" ]] && die "API_BASE_URL is empty"
```

### define 参数

```bash
DEFINE_ARGS=(--dart-define-from-file="env/${FLAVOR}.json" --release)
```

### iOS export

```bash
dev  → --export-method ad-hoc
prod → --export-method app-store
```

### 并行（macOS）

```bash
(build_android_default) >"$android_log" 2>&1 &
(build_ipa) >"$ipa_log" 2>&1 &
wait both → cat logs → fail if either non-zero
```

## 环境 JSON 示例

**env/dev.json**

```json
{
  "APP_FLAVOR": "dev",
  "API_BASE_URL": "https://test-enjoyai-api.whalesbot.com"
}
```

**env/prod.json**

```json
{
  "APP_FLAVOR": "prod",
  "API_BASE_URL": ""
}
```

## 签名与 Gradle

| 平台 | 路径 | 备注 |
|------|------|------|
| Android | `android/signing/` | PKCS12 · EC P256 · alias `enjoy-ai` |
| Android patch | `tool/patch_flutter_android_gradle.sh` | FVM SDK 内 Gradle settings |
| iOS | Xcode / Apple Team | Bundle ID `com.whalesbot.enjoyai.app` |

## 常见问题（来源 `android-build.md`）

| 现象 | 处理 |
|------|------|
| Gradle `repository 'maven' was added by settings file` | 跑 patch 脚本 |
| `Unable to locate a Java Runtime` | 配置 `JAVA_HOME` |
| release APK 仍是 debug 签名 | 检查 `android/signing/key.properties` |
| iOS 模拟器 path_provider 崩溃 | 见 android-build.md §iOS 模拟器 |

## 与业务 App 的集成方式（可选）

1. **子模块 / git submodule：** `flutter-build2pgyer` 作为独立 repo，App 通过 symlink 或 `make build-dev` 调用
2. **复制到 App：** `tool/build/` 目录，App 根 `build.sh` 一行 delegate
3. **全局安装：** `~/bin/flutter-build` + 项目内 `build.config.yaml`

由 Agent 在实现阶段选定一种并写进 README。

## 仓库位置（本地）

```text
/Users/wb_hc/WhalesBot/DEV/enjoy-ai-oversea-app
```
