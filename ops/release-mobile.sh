#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
MOBILE_DIR="$ROOT_DIR/apps/mobile"
platform=''
action=''
dry_run=false

if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then
  bold=$'\033[1m'; accent=$'\033[36m'; reset=$'\033[0m'
else
  bold=''; accent=''; reset=''
fi

usage() {
  cat <<'HELP'
Splidly Mobile Release

  pnpm release:mobile
  pnpm release:mobile --platform ios --action build --dry-run

Options:
  --platform ios|android|both
  --action config|build|build-submit|submit|login
  --dry-run   Show commands without invoking Expo
  --help      Show help

Production builds: iOS -> production, Android -> production-android.
Submit: iOS -> TestFlight, Android -> Google Play Internal Testing.
With "submit", select an existing build directly in EAS.
HELP
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --platform|--action)
      [[ $# -ge 2 ]] || { printf 'Missing value for %s\n' "$1" >&2; exit 2; }
      if [[ "$1" == --platform ]]; then platform="$2"; else action="$2"; fi
      shift 2 ;;
    --dry-run) dry_run=true; shift ;;
    --help|-h) usage; exit 0 ;;
    *) printf 'Unknown option: %s\n' "$1" >&2; exit 2 ;;
  esac
done

choose() {
  local heading="$1"
  shift
  local option index
  while true; do
    printf '\n%s%s%s\n' "$bold" "$heading" "$reset"
    index=1
    for option in "$@"; do
      printf '  %s%d%s  %s\n' "$accent" "$index" "$reset" "$option"
      index=$((index + 1))
    done
    printf '  %s0%s  Cancel\n\nSelection: ' "$accent" "$reset"
    if ! IFS= read -r REPLY; then printf '\nCancelled.\n'; exit 0; fi
    case "$REPLY" in
      0|q|Q) printf 'Cancelled.\n'; exit 0 ;;
      [1-9]) if [[ "$REPLY" -lt "$index" ]]; then return; fi ;;
    esac
    printf 'Please enter one of the listed numbers.\n'
  done
}

printf '\n%sSplidly%s  /  Mobile Release\n' "$bold" "$reset"
if [[ -z "$action" ]]; then
  choose 'What would you like to do?' 'Check configuration' 'Create a cloud build' \
    'Create a cloud build and submit automatically' 'Submit an existing build' 'Log in to Expo'
  case "$REPLY" in
    1) action=config ;; 2) action=build ;; 3) action=build-submit ;; 4) action=submit ;; 5) action=login ;;
  esac
fi
case "$action" in
  config|build|build-submit|submit|login) ;;
  *) printf 'Invalid action: %s\n' "$action" >&2; exit 2 ;;
esac
if [[ -z "$platform" && "$action" != login ]]; then
  choose 'Which platform?' 'iOS' 'Android' 'iOS and Android'
  case "$REPLY" in 1) platform=ios ;; 2) platform=android ;; 3) platform=both ;; esac
fi
case "$platform" in
  ios|android|both) ;;
  '') [[ "$action" == login ]] || exit 2 ;;
  *) printf 'Invalid platform: %s\n' "$platform" >&2; exit 2 ;;
esac

command -v node >/dev/null || { printf 'Node.js is required.\n' >&2; exit 1; }
command -v pnpm >/dev/null || { printf 'pnpm is required.\n' >&2; exit 1; }
cd "$MOBILE_DIR"
# Keep the CLI version in sync with eas.json without a second version pin.
eas_version="$(node -p 'require("./eas.json").cli.version')"
[[ "$eas_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { printf 'EAS CLI must be pinned to an exact version.\n' >&2; exit 1; }

run() {
  printf '\n%s›%s ' "$accent" "$reset"
  printf '%q ' "$@"
  printf '\n'
  if [[ "$dry_run" == false ]]; then "$@"; fi
}

if [[ "$action" == login ]]; then
  run pnpm dlx "eas-cli@$eas_version" login
  exit 0
fi

printf '\nEnvironment: production | Action: %s | Platform: %s\n' "$action" "$platform"
if [[ "$action" == submit || "$action" == build-submit ]]; then
  printf 'Destination: TestFlight (iOS) / Internal Testing (Android).\n'
fi
platforms=("$platform")
if [[ "$platform" == both ]]; then platforms=(ios android); fi
for selected in "${platforms[@]}"; do
  profile=production
  android_enabled=false
  if [[ "$selected" == android ]]; then profile=production-android; android_enabled=true; fi
  args=(pnpm dlx "eas-cli@$eas_version")
  case "$action" in
    config) args+=(config --platform "$selected" --profile "$profile" --non-interactive) ;;
    build) args+=(build --platform "$selected" --profile "$profile") ;;
    build-submit) args+=(build --platform "$selected" --profile "$profile" --auto-submit-with-profile production) ;;
    submit) args+=(submit --platform "$selected" --profile production) ;;
  esac
  # env:exec evaluates a shell command. Every token below is controlled here;
  # no user input or credentials are interpolated into that command.
  printf -v inner '%s ' env APP_ENV=production "ANDROID_ENABLED=$android_enabled" "${args[@]}"
  # The wrapper must inherit terminal streams so child EAS prompts can redraw.
  # This flag applies only to env:exec; the child command stays interactive.
  run pnpm dlx "eas-cli@$eas_version" env:exec production "$inner" --non-interactive
done
printf '\n%sDone.%s\n' "$bold" "$reset"
