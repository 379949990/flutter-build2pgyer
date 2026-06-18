# flutter-build2pgyer

> A command-line tool for building Flutter Android & iOS release artifacts and uploading them to [Pgyer (蒲公英)](https://www.pgyer.com) for beta distribution.

[![npm version](https://img.shields.io/npm/v/flutter-build2pgyer)](https://www.npmjs.com/package/flutter-build2pgyer)
[![license](https://img.shields.io/npm/l/flutter-build2pgyer)](./LICENSE)
[![node](https://img.shields.io/node/v/flutter-build2pgyer)](https://nodejs.org)

```bash
npx build2pgyer --dev           # Build dev APK + ad-hoc IPA (parallel)
npx build2pgyer --prod          # Build prod AAB + App Store IPA
npx build2pgyer --dev --upload  # Build + upload to Pgyer for beta testing
npx build2pgyer --dev apk -y    # APK only, CI mode (skip prompts)
```

---

## Features

- **Multi-platform parallel builds** — Android APK / App Bundle + iOS IPA built concurrently with live progress spinners
- **Pgyer beta distribution** — one-command upload to Pgyer (蒲公英) with terminal QR code rendering
- **Configuration-driven** — YAML config file (`build2pgyer.config.yaml`) with inline comments; no hard-coded paths
- **FVM auto-detection** — uses `fvm flutter` when available, falls back to bare `flutter`
- **CI-friendly** — `--json` output, `-y` flag to skip prompts, structured exit codes
- **Environment flavor support** — separate dev/prod configurations with `--dart-define-from-file`
- **Build summary** — artifact sizes, timestamps, git SHA, build duration
- **Zero-install** — works via `npx` with no global installation required
- **Cross-platform** — macOS, Linux, Windows (iOS builds require macOS)

---

## Quick Start

```bash
# 1. Navigate to your Flutter project root
cd my-flutter-app

# 2. Generate configuration file
npx build2pgyer init

# 3. Edit build2pgyer.config.yaml — set your env paths and Pgyer credentials

# 4. Check your build environment
npx build2pgyer doctor

# 5. Build and upload to Pgyer
npx build2pgyer --dev --upload
```

---

## Commands

### Build

```bash
build2pgyer [--dev | --prod] [target] [options]
```

| Argument / Option | Description |
|-------------------|-------------|
| `--dev`, `-d` | Dev flavor — uses `env/dev.json` for dart-define |
| `--prod`, `-p` | Prod flavor — uses `env/prod.json` for dart-define |
| `target` | Build target: `all` (default), `apk`, `appbundle`/`aab`, `ipa`/`ios` |
| `--upload` | Upload built artifacts to Pgyer after build |
| `--split-per-abi` | Split Android APK per CPU architecture |
| `--clean` | Run `flutter clean` before building |
| `-y`, `--yes` | CI mode — skip warnings and prompts, use config defaults |
| `--json` | Output build report as structured JSON |
| `--verbose` | Enable debug-level logging |
| `--config <path>` | Explicit config file path |
| `-v`, `--version` | Print version |
| `-h`, `--help` | Print help |

**Default build matrix:**

| Command | Android | iOS |
|---------|---------|-----|
| `build2pgyer --dev` | APK | ad-hoc IPA |
| `build2pgyer --prod` | App Bundle (AAB) | App Store IPA |

### Doctor

```bash
build2pgyer doctor [--json]
```

Checks the build environment: Flutter SDK, FVM, Java, Android SDK, Xcode, signing configuration, environment files, Pgyer API key.

### Upload

```bash
build2pgyer upload <file>
```

Manually upload a `.apk` or `.ipa` file to Pgyer using the configured credentials.

### Init

```bash
build2pgyer init [--force]
```

Generate a `build2pgyer.config.yaml` template in the current directory. Automatically opens in VS Code or Cursor if detected.

---

## Configuration

Create `build2pgyer.config.yaml` in your Flutter project root:

```yaml
# build2pgyer v1.0.0 — Flutter multi-platform build & Pgyer distribution
# Place this file in your Flutter project root directory
# yaml-language-server: $schema=https://unpkg.com/flutter-build2pgyer/schema.json

version: "1.0.0"

# ====== Environment Configuration ======
environments:
  dev:
    env_file: env/dev.json        # path to dart-define JSON file
    android_target: apk           # apk | appbundle
    ios_export_method: ad-hoc     # ad-hoc | app-store | development | enterprise

  prod:
    env_file: env/prod.json
    android_target: appbundle
    ios_export_method: app-store

# ====== Flutter Toolchain ======
flutter:
  use_fvm: auto                   # auto = detect fvm | true = force fvm | false = bare flutter

# ====== Pgyer (蒲公英) Beta Distribution ======
# API documentation: https://www.pgyer.com/doc/view/api_upload
pgyer:
  # API Key — get this from Pgyer dashboard → App Management → API
  # Use environment variable or .env file to keep it out of version control
  api_key: "${PGYER_API_KEY}"
  # App identifiers on Pgyer (one per platform) — shown in upload results
  android_app_key: ""
  ios_app_key: ""
  # Install type: 1 = public, 2 = password-protected, 3 = invitation-only
  install_type: 1
  # Password (required when install_type = 2)
  password: ""
  # Update description — shown as version changelog on Pgyer download page
  update_description: ""
  # Custom build display name (leave empty to use APK/IPA internal name)
  build_name: ""
  # Channel short link identifier — e.g. "beta", "qa" for fixed download URLs
  channel_shortcut: ""

# ====== Logging ======
logging:
  level: info                     # debug | info | warn | error
```

### Environment Variables

Sensitive values support `${VAR_NAME}` interpolation. Also loads `.env` files from the working directory and config file directory:

```bash
# .env file (add to .gitignore)
PGYER_API_KEY=your_api_key_here
PGYER_PASSWORD=optional_password
```

---

## Requirements

- **Node.js** ≥ 18
- **Flutter SDK** (with optional [FVM](https://fvm.app) — auto-detected)
- **Pgyer account** (only required for `--upload`)
- **macOS + Xcode** (for iOS builds)
- **Android SDK** (for Android builds)

---

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | Success |
| 1 | Invalid arguments or configuration |
| 2 | Missing environment (Flutter/Xcode not found) |
| 3 | Build failure (`flutter build` returned non-zero) |
| 4 | Prod gate failure (API_BASE_URL is empty) |
| 5 | Upload failure (Pgyer API error) |

---

## CI / Automation

```bash
# GitHub Actions / Jenkins / GitLab CI example
PGYER_API_KEY=${{ secrets.PGYER_API_KEY }} \
  npx build2pgyer --prod --yes --json

# Build only Android APK for quick verification
npx build2pgyer --dev apk --yes
```

---

## Troubleshooting

**`fvm flutter: command not found`**

Install FVM and run `fvm use` in your project, or set `flutter.use_fvm: false` in configuration.

**`API_BASE_URL is empty in env/prod.json`**

This is a safety gate. Set a real production API URL in `env/prod.json` before building with `--prod`.

**`Pgyer API key not set`**

Set `PGYER_API_KEY` environment variable, add it to `.env` file, or configure `pgyer.api_key` in the config file.

**iOS build fails on Linux/Windows**

iOS builds require macOS with Xcode. The tool will report the failure; Android builds will still succeed.

---

## Development

```bash
git clone https://github.com/YOUR_USER/flutter-build2pgyer.git
cd flutter-build2pgyer
pnpm install
pnpm build          # tsup: CJS + ESM + DTS output
pnpm test           # vitest with 29 tests
pnpm dev            # watch mode
```

See [docs/v1.0.0/dev-guide.md](./docs/v1.0.0/dev-guide.md) for architecture and development guide.

---

## License

MIT
