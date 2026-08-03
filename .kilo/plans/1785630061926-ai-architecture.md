# 9. AI Architecture

## AI System Overview

ARIX does **not** have a dedicated AI service layer. Instead, AI functionality is embedded within business logic services and accessed via external API providers. The system uses OpenRouter and OpenAI as AI providers.

## AI Providers

### OpenRouter
- **Configuration Key**: `arix-openrouter-api-key` (encrypted via safeStorage)
- **Default Model**: `meta-llama/llama-3-8b-instruct:free`
- **API Endpoint**: `https://openrouter.ai/api/v1`
- **Usage**: Primary AI provider for all AI features

### OpenAI
- **Configuration Key**: `arix-openai-api-key` (encrypted via safeStorage)
- **API Endpoint**: `https://api.openai.com/v1`
- **Usage**: Fallback/alternative AI provider

### Configuration Storage
AI settings are stored in `electron-store` with the following keys:
- `arix-openrouter-api-key` — encrypted
- `arix-openai-api-key` — encrypted
- `arix-openrouter-model` — model identifier
- `arix-temperature` — sampling temperature (default 0.7)
- `arix-max-tokens` — max tokens (default 1000)
- `arix-system-prompt` — system prompt for AI (default cold outreach persona)

## AI Features and Their Locations

### 1. Email Tone Analysis (`src/main/services/email-tone.ts`)
- **Purpose**: Analyze email tone and suggest improvements for outreach
- **AI Call**: OpenRouter/OpenAI API with system prompt for tone analysis
- **Input**: Email body text
- **Output**: Tone classification and suggestions

### 2. Recommendation Engine (`src/main/services/recommendation-engine.ts`)
- **Purpose**: Generate AI-powered proposals and recommendations for leads
- **AI Call**: OpenRouter/OpenAI API
- **Input**: Lead data, opportunities, business profile
- **Output**: Personalized proposal text

### 3. Opportunity Analyzer (`src/main/services/opportunity-analyzer.ts`)
- **Purpose**: Identify business opportunities from lead data
- **AI Call**: OpenRouter/OpenAI API
- **Input**: Lead data, tech stack, website analysis, business profile
- **Output**: List of opportunity objects

### 4. Auto-Notes (`src/main/services/auto-notes.ts`)
- **Purpose**: Generate automatic notes for lead interactions
- **AI Call**: OpenRouter/OpenAI API
- **Input**: Lead data, score result, opportunities
- **Output**: Auto-generated note text

### 5. Sentiment Analysis (`src/main/services/sentiment-analyzer.ts`)
- **Purpose**: Categorize lead sentiment from email replies
- **AI Call**: OpenRouter/OpenAI API
- **Input**: Email reply text
- **Output**: Sentiment classification (positive, negative, neutral) with confidence score

### 6. Spam Scorer (`src/main/services/spam-scorer.ts`)
- **Purpose**: Check email content for spam indicators
- **AI Call**: OpenRouter/OpenAI API (or rule-based fallback)
- **Input**: Email address, subject, body
- **Output**: Spam score (0-100), grade, flags, suggestions

### 7. Sender Reputation (`src/main/services/sender-reputation.ts`)
- **Purpose**: Check domain/IP reputation for email deliverability
- **AI Call**: External APIs (not LLM-based)
- **Input**: Domain name
- **Output**: SPF/DKIM/DMARC status, spam trap hits, complaint rate, bounce rate, reputation score

## AI Routing and Fallback

```
AI Feature Request
  │
  ├─ Check settings for OpenRouter API key
  │   ├─ If present → Use OpenRouter API
  │   │   └─ Model: arix-openrouter-model (default: meta-llama/llama-3-8b-instruct:free)
  │   │   └─ Temperature: arix-temperature (default 0.7)
  │   │   └─ Max Tokens: arix-max-tokens (default 1000)
  │   │   └─ System Prompt: arix-system-prompt
  │   │
  │   └─ If API call fails → Fallback to OpenAI
  │       └─ Check settings for OpenAI API key
  │           ├─ If present → Use OpenAI API
  │           └─ If not present → Return error
  │
  └─ If no API keys configured → Return error "No AI provider configured"
```

## AI Memory and Context

- **No persistent AI memory** — each AI call is stateless
- **System prompts** are stored in `electron-store` (`arix-system-prompt`)
- **Conversation context** is built per-request from lead data, email history, and business profile
- **No RAG (Retrieval-Augmented Generation)** — no vector database or embedding system
- **No chat memory** — no conversation history tracking for AI interactions

## AI Caching

- **No AI response caching** — every request makes a fresh API call
- **Health check caching** (separate from AI): `HealthService` caches website health results with 1-hour TTL

## AI Failures and Retry Logic

- **No retry logic** for AI API calls — failures are returned as errors to the calling service
- **Circuit breaker** pattern is used for email sending but NOT for AI calls
- **Timeout**: Default fetch timeout (no explicit timeout configured for AI API calls)
- **Error handling**: AI errors are caught and returned as error messages in the UI

## AI Model Configuration

| Setting | Key | Default | Description |
|---------|-----|---------|-------------|
| Provider | — | OpenRouter | Primary AI provider |
| Model | `arix-openrouter-model` | `meta-llama/llama-3-8b-instruct:free` | Model identifier |
| Temperature | `arix-temperature` | 0.7 | Sampling temperature |
| Max Tokens | `arix-max-tokens` | 1000 | Maximum response tokens |
| System Prompt | `arix-system-prompt` | Cold outreach sales engineer persona | System prompt |

## Missing AI Capabilities

- No dedicated AI service layer (scattered across business services)
- No chat/conversation UI for AI interactions
- No streaming AI responses
- No AI tool calling (function calling)
- No embedding generation or vector storage
- No RAG pipeline
- No AI agent framework
- No AI response caching
- No AI usage tracking/analytics
- No multi-model support (only OpenRouter + OpenAI)
- No local AI model support (no Ollama, llama.cpp, etc.)
