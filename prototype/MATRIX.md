# Flavor × 平台 × 分发矩阵

## 默认行为（`target=all`）

```
                    ┌─────────────────────────────────────────┐
                    │              ./build --<flavor>          │
                    └─────────────────────────────────────────┘
                                        │
              ┌─────────────────────────┴─────────────────────────┐
              │                     macOS                          │
              │    Android ║ iOS  （并行，两侧都跑默认产物）          │
              └─────────────────────────┬─────────────────────────┘
                                        │
              ┌─────────────────────────┴─────────────────────────┐
              │              Linux / Windows                       │
              │    Android only · iOS skipped (warn)               │
              └───────────────────────────────────────────────────┘
```

## 矩阵表

| Flavor | Target | Android 产物 | iOS export-method | 分发场景 |
|--------|--------|----------------|-------------------|----------|
| dev | all | APK | ad-hoc | 内测网页下载 + OTA |
| dev | apk | APK | — | 仅 Android sideload |
| dev | appbundle | AAB ⚠️ | — | 非推荐 |
| dev | ipa | — | ad-hoc | 仅 iOS OTA |
| prod | all | AAB | app-store | Play + TestFlight |
| prod | apk | APK ⚠️ | — | 非推荐 |
| prod | appbundle | AAB | — | 仅 Play 上传 |
| prod | ipa | — | app-store | 仅 TestFlight / App Store |

⚠️ = 允许但脚本应 warning

## iOS export-method 映射

```text
FLAVOR=dev  → ad-hoc
FLAVOR=prod → app-store
```

## 环境文件

| Flavor | 文件 | APP_FLAVOR | API_BASE_URL |
|--------|------|------------|--------------|
| dev | `env/dev.json` | `dev` | 测试环境（有默认值） |
| prod | `env/prod.json` | `prod` | **必填**，发版前由负责人填写 |

## Pgyer 上传映射（规划 v1）

| 构建结果 | 建议上传 | 说明 |
|----------|----------|------|
| dev APK | ✅ Pgyer | 内测 Android 分发 |
| dev ad-hoc IPA | ✅ Pgyer | 内测 iOS（需 plist / 短链） |
| prod AAB | ❌ | Play Console |
| prod app-store IPA | ❌ | App Store Connect |

## 并行 vs 串行

|  invocation | 并行 |
|-------------|------|
| `--dev` / `--prod`（无 target） | macOS：是 |
| `apk` / `appbundle` / `ipa` | 否 |
