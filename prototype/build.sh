#!/usr/bin/env bash
# Release builds with env/dev.json or env/prod.json (FVM).
#
# Distribution defaults:
#   --dev   Release testing — Android APK + iOS ad-hoc IPA (OTA / sideload)
#   --prod  Store release — Android App Bundle + iOS App Store IPA (TestFlight / Play)
#
# Usage:
#   ./build.sh --dev              # testing APK + ad-hoc IPA (parallel on macOS)
#   ./build.sh --prod             # store AAB + App Store IPA (parallel on macOS)
#   ./build.sh --dev apk          # Android testing APK only
#   ./build.sh --prod ipa         # iOS App Store IPA only
#
# See env/README.md · docs/decisions/android-build.md
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

FLAVOR=""
TARGET="all"
SPLIT_ABI=0
IOS_EXPORT_METHOD=""

usage() {
  cat <<'EOF'
Usage: ./build.sh --dev|--prod [target] [options]

Flavors (required):
  --dev, -d     env/dev.json — release **testing** (test API · DEV badge · QA)
  --prod, -p    env/prod.json — **store** release (API_BASE_URL required)

Default target (all):
  dev           Android APK (sideload / web download) + iOS ad-hoc IPA (OTA to registered devices)
  prod          Android App Bundle (Play Store) + iOS App Store IPA (TestFlight / App Store)

Explicit targets:
  apk           Android APK only (dev testing install)
  appbundle     Android AAB only (Play Store upload)
  ipa, ios      iOS IPA only (export method follows flavor)

Options:
  --split-per-abi   APK builds only — one APK per CPU ABI
  -h, --help        Show this help

Examples:
  ./build.sh --dev
  ./build.sh --prod
  ./build.sh --dev apk
  ./build.sh --prod appbundle
  ./build.sh --prod ipa
EOF
}

die() {
  echo "build.sh: $*" >&2
  exit 1
}

require_fvm() {
  if ! command -v fvm >/dev/null 2>&1; then
    die "fvm not found — install FVM and run 'fvm use' in the project root."
  fi
}

assert_prod_env() {
  local env_file="env/prod.json"
  [[ -f "$env_file" ]] || die "missing $env_file"

  local url
  url="$(grep -E '"API_BASE_URL"' "$env_file" | sed -E 's/.*"API_BASE_URL"[[:space:]]*:[[:space:]]*"([^"]*)".*/\1/')"
  if [[ -z "$url" ]]; then
    die "env/prod.json API_BASE_URL is empty — set production API before prod builds."
  fi
}

resolve_ios_export_method() {
  case "$FLAVOR" in
    dev) IOS_EXPORT_METHOD="ad-hoc" ;;
    prod) IOS_EXPORT_METHOD="app-store" ;;
    *) die "internal error: unknown flavor $FLAVOR" ;;
  esac
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dev | -d)
      FLAVOR="dev"
      ;;
    --prod | -p)
      FLAVOR="prod"
      ;;
    apk | appbundle | aab | ipa | ios)
      TARGET="${1/aab/appbundle}"
      [[ "$1" == "ios" ]] && TARGET="ipa"
      ;;
    --split-per-abi)
      SPLIT_ABI=1
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      die "unknown argument: $1 (try --help)"
      ;;
  esac
  shift
done

[[ -n "$FLAVOR" ]] || {
  usage >&2
  die "flavor required: --dev or --prod"
}

ENV_FILE="env/${FLAVOR}.json"
[[ -f "$ENV_FILE" ]] || die "missing $ENV_FILE"

if [[ "$FLAVOR" == "prod" ]]; then
  assert_prod_env
fi

require_fvm
resolve_ios_export_method

DEFINE_ARGS=(--dart-define-from-file="$ENV_FILE" --release)

build_apk() {
  echo "==> Android APK — release testing (flavor=$FLAVOR)"
  local cmd=(fvm flutter build apk "${DEFINE_ARGS[@]}")
  [[ "$SPLIT_ABI" -eq 1 ]] && cmd+=(--split-per-abi)
  "${cmd[@]}"
  echo "Output: build/app/outputs/flutter-apk/ (sideload or host for web download)"
}

build_appbundle() {
  echo "==> Android App Bundle — Play Store (flavor=$FLAVOR)"
  fvm flutter build appbundle "${DEFINE_ARGS[@]}"
  echo "Output: build/app/outputs/bundle/release/app-release.aab"
}

build_ipa() {
  if [[ "$(uname -s)" != "Darwin" ]]; then
    die "iOS IPA build requires macOS (or run: ./build.sh --$FLAVOR ipa on a Mac)"
  fi
  local channel="ad-hoc OTA / registered devices"
  [[ "$IOS_EXPORT_METHOD" == "app-store" ]] && channel="TestFlight / App Store"
  echo "==> iOS IPA — $channel (flavor=$FLAVOR · export=$IOS_EXPORT_METHOD)"
  fvm flutter build ipa "${DEFINE_ARGS[@]}" --export-method "$IOS_EXPORT_METHOD"
  echo "Output: build/ios/ipa/ (see Xcode / Transporter / OTA manifest)"
}

build_android_default() {
  if [[ "$FLAVOR" == "prod" ]]; then
    build_appbundle
  else
    build_apk
  fi
}

build_all_parallel() {
  local android_label="APK"
  [[ "$FLAVOR" == "prod" ]] && android_label="App Bundle"

  echo "==> Parallel: Android $android_label + iOS IPA (flavor=$FLAVOR)"
  local log_dir
  log_dir="$(mktemp -d "${TMPDIR:-/tmp}/enjoy-build.XXXXXX")"
  local android_log="$log_dir/android.log"
  local ipa_log="$log_dir/ipa.log"
  local android_status=0 ipa_status=0

  (build_android_default) >"$android_log" 2>&1 &
  local android_pid=$!
  (build_ipa) >"$ipa_log" 2>&1 &
  local ipa_pid=$!

  wait "$android_pid" || android_status=$?
  wait "$ipa_pid" || ipa_status=$?

  echo ""
  echo "--- Android ($android_label) ---"
  cat "$android_log"
  echo ""
  echo "--- iOS IPA ($IOS_EXPORT_METHOD) ---"
  cat "$ipa_log"
  rm -rf "$log_dir"

  [[ "$android_status" -eq 0 ]] || die "Android build failed (exit $android_status)"
  [[ "$ipa_status" -eq 0 ]] || die "iOS IPA build failed (exit $ipa_status)"
}

echo "==> flavor=$FLAVOR env=$ENV_FILE target=$TARGET ios_export=$IOS_EXPORT_METHOD"
echo ""

case "$TARGET" in
  all)
    if [[ "$(uname -s)" == "Darwin" ]]; then
      build_all_parallel
    else
      build_android_default
      echo ""
      echo "build.sh: skip IPA — macOS required for iOS builds." >&2
    fi
    ;;
  apk)
    if [[ "$FLAVOR" == "prod" ]]; then
      echo "build.sh: note — prod store release normally uses appbundle; building APK anyway." >&2
    fi
    build_apk
    ;;
  appbundle)
    if [[ "$FLAVOR" == "dev" ]]; then
      echo "build.sh: note — dev testing normally uses apk; building App Bundle anyway." >&2
    fi
    build_appbundle
    ;;
  ipa)
    build_ipa
    ;;
  *)
    die "unsupported target: $TARGET"
    ;;
esac
