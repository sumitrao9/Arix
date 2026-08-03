#!/bin/bash
set -euo pipefail

echo "=== Arix Deployment Automation ==="
echo ""

VERSION=$(node -p "require('./package.json').version")
TAG="v${VERSION}"

echo "Version: ${VERSION}"
echo "Tag: ${TAG}"

echo ""
echo "Step 1: Running full CI pipeline..."
npm ci
npm run lint
npm run typecheck
npm run test:unit -- --coverage
npm run test:e2e

echo ""
echo "Step 2: Building all platform packages..."
npm run build:win
npm run build:mac
npm run build:linux

echo ""
echo "Step 3: Creating Git tag..."
git tag -a "${TAG}" -m "Release ${TAG}"
git push origin "${TAG}"

echo ""
echo "=== Deployment initiated ==="
echo "GitHub Actions release workflow will create the release."