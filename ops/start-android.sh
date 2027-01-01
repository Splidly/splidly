#!/bin/bash
set -euo pipefail

# Can be launched from any working directory.
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/splidly-temp/sdk}"
export ANDROID_AVD_HOME="${ANDROID_AVD_HOME:-$HOME/Android/splidly-temp/user/avd}"

emulator="$ANDROID_HOME/emulator/emulator"
log_directory="$HOME/Library/Logs/Splidly"

usage() {
  cat <<'HELP'
Usage: ./ops/start-android.sh [DEVICE | --list | --help]

Without arguments: interactive selection (without a terminal: medium_phone).

Device aliases:
  phone       medium_phone
  tablet      splidly_tablet_10
  tablet10    splidly_tablet_10
  tablet7     splidly_tablet_7

Alternatively, specify any device name shown by --list.
HELP
}

if [[ $# -gt 1 ]]; then
  usage >&2
  exit 1
fi
case "${1:-}" in
  --help|-h) usage; exit 0 ;;
esac

if [[ ! -x "$emulator" ]]; then
  printf 'Android Emulator not found: %s\n' "$emulator" >&2
  exit 1
fi

avd_output="$("$emulator" -list-avds)"
devices=()
while IFS= read -r device; do
  [[ -z "$device" ]] || devices+=("$device")
done <<< "$avd_output"

if [[ ${#devices[@]} -eq 0 ]]; then
  printf 'No Android devices found in: %s\n' "$ANDROID_AVD_HOME" >&2
  exit 1
fi

if [[ "${1:-}" == --list ]]; then
  printf '%s\n' "${devices[@]}"
  exit 0
fi

avd="${1:-medium_phone}"
if [[ $# -eq 0 && -t 0 ]]; then
  printf 'Which Android device would you like to start?\n'
  PS3='Enter a number (Ctrl-C to cancel): '
  select device in "${devices[@]}"; do
    if [[ -n "$device" ]]; then
      avd="$device"
      break
    fi
    printf 'Please enter a valid number.\n' >&2
  done
  # EOF cancels the selection instead of starting the default device.
  [[ -n "${device:-}" ]] || exit 0
fi

case "$avd" in
  phone) avd=medium_phone ;;
  tablet|tablet10) avd=splidly_tablet_10 ;;
  tablet7) avd=splidly_tablet_7 ;;
esac

found=false
for device in "${devices[@]}"; do
  if [[ "$device" == "$avd" ]]; then
    found=true
    break
  fi
done
if [[ "$found" != true ]]; then
  printf 'Android device not found: %s\nAvailable devices:\n' "$avd" >&2
  printf '  %s\n' "${devices[@]}" >&2
  exit 1
fi

log_file="$log_directory/android-emulator-${avd//[^a-zA-Z0-9._-]/_}.log"
mkdir -p "$log_directory"
nohup "$emulator" -avd "$avd" </dev/null >"$log_file" 2>&1 &
emulator_pid=$!

sleep 2
if ! kill -0 "$emulator_pid" 2>/dev/null; then
  printf 'Could not start the emulator. Details:\n' >&2
  tail -n 20 "$log_file" >&2
  exit 1
fi

printf 'Starting Android Emulator: %s\nYou can close this terminal window.\nLog: %s\n' "$avd" "$log_file"
