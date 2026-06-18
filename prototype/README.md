# flutter-build2pgyer

Flutter 多平台 Release 构建与分发工具 — 需求与规格文档。

> **来源项目：** [enjoy_ai_oversea_app](https://github.com/whalesbot/enjoy-ai-oversea-app)（当前 `build.sh` 行为真源）  
> **目标：** 重构/扩充为可维护的 CLI 工具，覆盖 dev 内测与 prod 商店发布，并预留 **Pgyer（蒲公英）** 等分发上传能力。

---

## 文档索引

| 文档 | 用途 |
|------|------|
| [REQUIREMENTS.md](./REQUIREMENTS.md) | 完整功能需求（交给 Agent 实现） |
| [MATRIX.md](./MATRIX.md) | Flavor × 平台 × 分发渠道对照表 |
| [REFERENCE-enjoy-ai.md](./REFERENCE-enjoy-ai.md) | 来源仓库当前实现与路径索引 |

---

## 一句话目标

```text
fvm flutter build（dev/prod × APK/AAB/IPA）→ 可选上传 Pgyer / 输出 artifact 清单
```

---

## 当前范围（v0 — 对齐 enjoy_ai `build.sh`）

| Flavor | 默认 Android | 默认 iOS | 用途 |
|--------|--------------|----------|------|
| `--dev` | APK | ad-hoc IPA | 内测 sideload / OTA |
| `--prod` | App Bundle | app-store IPA | Play / TestFlight |

**工具链：** FVM · `fvm flutter` · `--dart-define-from-file=env/<flavor>.json` · `--release`

---

## 规划范围（v1+ — 本仓库扩展）

- 模块化 CLI（`build` · `doctor` · `upload`）
- Pgyer API 上传（dev APK / ad-hoc IPA）
- 构建摘要（版本号 · git SHA · 产物大小 · 耗时）
- CI 友好 exit code 与 `--json` 输出

详见 [REQUIREMENTS.md](./REQUIREMENTS.md) §期望扩展。

---

## 快速命令（目标 CLI 草案）

```bash
# 与现有 build.sh 等价
./build --dev
./build --prod
./build --dev apk
./build --prod ipa

# 预检
./build doctor

# 未来：构建并上传 Pgyer
./build --dev --upload pgyer
```

---

*文档生成自 enjoy_ai_oversea_app 构建需求整理（2026-06）。*
