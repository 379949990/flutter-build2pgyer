# flutter-build2pgyer

Flutter multi-platform release build & Pgyer distribution CLI.

```bash
npx build2pgyer --dev           # Dev: APK + ad-hoc IPA
npx build2pgyer --prod          # Prod: AAB + App Store IPA
npx build2pgyer --dev --upload  # Build + upload to Pgyer
npx build2pgyer --dev apk -y    # APK only, CI mode (skip warnings)
```

## Quick Start

```bash
# 1. Generate config in your Flutter project
npx build2pgyer init

# 2. Edit build2pgyer.config.yaml — set env paths and Pgyer key

# 3. Check environment
npx build2pgyer doctor

# 4. Build
npx build2pgyer --dev
```

## Commands

| Command | Description |
|---------|-------------|
| `build2pgyer --dev` | Dev: APK + ad-hoc IPA |
| `build2pgyer --prod` | Prod: AAB + App Store IPA |
| `build2pgyer --dev apk` | Android APK only |
| `build2pgyer --prod ipa` | iOS App Store IPA only |
| `build2pgyer doctor` | Check build environment |
| `build2pgyer upload <file>` | Upload .apk/.ipa to Pgyer |
| `build2pgyer init` | Generate `build2pgyer.config.yaml` |

## Options

| Option | Description |
|--------|-------------|
| `--upload` | Upload to Pgyer after build |
| `--split-per-abi` | Split APK per CPU ABI |
| `--clean` | Run flutter clean before build |
| `-y, --yes` | CI mode: skip warnings, use defaults |
| `--json` | Output artifact manifest as JSON |
| `--verbose` | Verbose logging |
| `--config <path>` | Explicit config file path |

## Configuration

Create `build2pgyer.config.yaml` (with comments!):

```yaml
version: "1.0.0"

environments:
  dev:
    env_file: env/dev.json
    android_target: apk
    ios_export_method: ad-hoc

  prod:
    env_file: env/prod.json
    android_target: appbundle
    ios_export_method: app-store
    required_fields:           # safety gate
      - API_BASE_URL

flutter:
  use_fvm: auto                # auto | true | false

pgyer:
  api_key: "${PGYER_API_KEY}"
  install_type: 2
  password: ""
  update_description: ""       # shown on Pgyer download page
  build_name: ""               # custom display name
  channel_shortcut: ""         # short link id, e.g. "beta"

logging:
  level: info
```

Sensitive values (`api_key`, `password`) support `${ENV_VAR}` interpolation and `.env` file loading.

## Requirements

- Node.js ≥ 18
- Flutter SDK (FVM optional, auto-detected)
- Pgyer account (for `--upload`)

## Development

```bash
pnpm install && pnpm build && pnpm test
```

See [docs/v1.0.0/dev-guide.md](./docs/v1.0.0/dev-guide.md) for full development guide.

## License

MIT
