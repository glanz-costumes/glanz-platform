#!/usr/bin/env bash
# Run Glanz Admin with credentials from .env (Supabase only).
# Usage: ./run_with_env.sh [android|ios]

set -e
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "No .env found. Copy .env.example to .env and add your credentials."
  echo "See ENV_SETUP.md for where to copy from."
  exit 1
fi

DEFINES=""
while IFS= read -r line || [ -n "$line" ]; do
  line=$(echo "$line" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
  [[ -z "$line" || "$line" =~ ^# ]] && continue
  key="${line%%=*}"
  key=$(echo "$key" | tr -d ' ')
  val="${line#*=}"
  val=$(echo "$val" | sed 's/^["'\'']//;s/["'\'']$//')
  case "$key" in
    SUPABASE_URL)       DEFINES="$DEFINES --dart-define=SUPABASE_URL=$val" ;;
    SUPABASE_ANON_KEY)  DEFINES="$DEFINES --dart-define=SUPABASE_ANON_KEY=$val" ;;
  esac
done < .env

echo "Getting dependencies..."
flutter pub get

DEVICE="${1:-android}"
echo "Running on $DEVICE with .env credentials..."
if [ "$DEVICE" = "android" ]; then
  flutter run -d android $DEFINES
elif [ "$DEVICE" = "ios" ]; then
  flutter run -d ios $DEFINES
else
  echo "Usage: ./run_with_env.sh [android|ios]"
  exit 1
fi
