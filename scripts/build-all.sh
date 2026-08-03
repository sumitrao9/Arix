#!/bin/bash
set -euo pipefail

echo "=== Arix Build Automation ==="
echo ""

echo "Step 1: Installing dependencies..."
npm ci

echo "Step 2: Running lint..."
npm run lint

echo "Step 3: Running type check..."
npm run typecheck

echo "Step 4: Running unit tests..."
npm run test:unit

echo "Step 5: Building application..."
npm run build

echo "Step 6: Building platform packages..."

PLATFORM="${1:-all}"

case "$PLATFORM" in
  win|windows)
    echo "Building for Windows..."
    npm run build:win
    ;;
  mac|macos)
    echo "Building for macOS..."
    npm run build:mac
    ;;
  linux)
    echo "Building for Linux..."
    npm run build:linux
    ;;
  all)
    echo "Building for all platforms..."
    npm run build:win
    npm run build:mac
    npm run build:linux
    ;;
  *)
    echo "Unknown platform: $PLATFORM"
    echo "Usage: ./scripts/build-all.sh [win|mac|linux|all]"
    exit 1
    ;;
esac

echo ""
echo "=== Build complete ==="
echo "Artifacts are in the dist/ directory"