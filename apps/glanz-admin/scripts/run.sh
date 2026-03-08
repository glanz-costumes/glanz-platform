#!/usr/bin/env bash
# Glanz Admin - run on Android or iOS
# Usage: ./run.sh [android|ios]
# From repo root: apps/glanz-admin/scripts/run.sh android
# From glanz-admin: ./scripts/run.sh android

set -e
cd "$(dirname "$0")/.."

echo "Getting dependencies..."
flutter pub get

if [ -z "$1" ]; then
  echo "Running on default device..."
  flutter run
elif [ "$1" = "android" ]; then
  echo "Running on Android..."
  flutter run -d android
elif [ "$1" = "ios" ]; then
  echo "Running on iOS..."
  flutter run -d ios
else
  echo "Usage: ./run.sh [android|ios]"
  echo "Listing devices..."
  flutter devices
  exit 1
fi
