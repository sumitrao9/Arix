#!/bin/bash
set -euo pipefail

echo "========================================="
echo "  Arix — Full Automation Pipeline"
echo "  One-click, no AI, no manual steps"
echo "========================================="
echo ""

FAIL=0

step() {
  echo ""
  echo ">>> Step: $1"
  echo "---"
}

step "Install dependencies"
npm ci || { echo "FATAL: npm ci failed"; exit 1; }

step "Lint"
npm run lint || { echo "FATAL: lint failed"; FAIL=1; }

step "Type check"
npm run typecheck || { echo "FATAL: typecheck failed"; FAIL=1; }

step "Unit tests"
npm run test:unit -- --coverage || { echo "FATAL: unit tests failed"; FAIL=1; }

step "Install Playwright browsers"
npx playwright install --with-deps || { echo "FATAL: playwright install failed"; FAIL=1; }

step "Build application"
npm run build || { echo "FATAL: build failed"; FAIL=1; }

step "E2E tests"
npm run test:e2e || { echo "FATAL: E2E tests failed"; FAIL=1; }

step "Build Windows package"
npm run build:win || { echo "WARNING: Windows build failed"; }

step "Build macOS package"
npm run build:mac || { echo "WARNING: macOS build failed"; }

step "Build Linux package"
npm run build:linux || { echo "WARNING: Linux build failed"; }

step "Generate version tag"
VERSION=$(node -p "require('./package.json').version")
TAG="v${VERSION}"
git tag -a "${TAG}" -m "Release ${TAG}" 2>/dev/null || true

step "Summary"
if [ "$FAIL" -eq 0 ]; then
  echo "  ALL STEPS PASSED"
  echo "  Version: ${VERSION}"
  echo "  Tag: ${TAG}"
  echo "  Artifacts in: dist/"
else
  echo "  SOME STEPS FAILED — check output above"
  exit 1
fi

echo ""
echo "========================================="
echo "  Automation complete"
echo "========================================="