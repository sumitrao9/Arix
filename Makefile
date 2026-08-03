.PHONY: help lint test build release clean install

help: ## Show this help message
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	npm ci

lint: ## Run ESLint
	npm run lint

format: ## Format code with Prettier
	npm run format

format-check: ## Check formatting with Prettier
	npm run format:check

typecheck: ## Run TypeScript type checking
	npm run typecheck

test: ## Run all tests (unit + e2e)
	npm run test

test-unit: ## Run unit tests
	npm run test:unit

test-unit-watch: ## Run unit tests in watch mode
	npm run test:unit:watch

test-unit-coverage: ## Run unit tests with coverage
	npm run test:unit:coverage

test-e2e: ## Run E2E tests
	npm run test:e2e

test-e2e-ui: ## Run E2E tests with UI
	npm run test:e2e:ui

test-all: ## Run full test suite (lint + typecheck + unit + e2e)
	npm run test:all

build: ## Build the application
	npm run build

build-win: ## Build for Windows
	npm run build:win

build-mac: ## Build for macOS
	npm run build:mac

build-linux: ## Build for Linux
	npm run build:linux

build-all: ## Build for all platforms
	npm run build:win
	npm run build:mac
	npm run build:linux

release: ## Run full release pipeline
	./scripts/deploy.sh

clean: ## Clean build artifacts
	rm -rf dist/ out/ coverage/ test-results/

dev: ## Start development server
	npm run dev

dev-debug: ## Start development server with debug
	npm run dev:debug