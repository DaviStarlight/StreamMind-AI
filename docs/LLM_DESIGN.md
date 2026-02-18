# LLM Design — StreamMind AI

> This document explains the LLM orchestration layer, hallucination prevention strategy, JSON enforcement, and future multi-LLM support.

---

## 1. Orchestrator Architecture

The LLM layer follows a **three-stage pipeline** design:

```
┌─────────────────────────────────────────────────┐
│              LLM Orchestrator                    │
│                                                 │
│  Stage 1: Prompt Construction                    │
│  ┌───────────────────────────────────────────┐   │
│  │ PromptBuilder                             │   │
│  │ - System prompt (constrains behavior)     │   │
│  │ - User prompt (query + catalog context)   │   │
│  └─────────────────────┬─────────────────────┘   │
│                        │                         │
│  Stage 2: LLM Execution                         │
│  ┌─────────────────────┴─────────────────────┐   │
│  │ LLMProvider (interface)                   │   │
│  │ → OpenAIAdapter  (implemented)            │   │
│  │ → AnthropicAdapter (planned)              │   │
│  │ → GoogleAdapter   (planned)               │   │
│  └─────────────────────┬─────────────────────┘   │
│                        │                         │
│  Stage 3: Validation & Cross-Check              │
│  ┌─────────────────────┴─────────────────────┐   │
│  │ ResponseValidator                         │   │
│  │ 1. Parse JSON (handle markdown fences)    │   │
│  │ 2. Zod schema validation                  │   │
│  │ 3. Catalog cross-check (hallucination)    │   │
│  │ 4. Accept / Reject / Retry               │   │
│  └───────────────────────────────────────────┘   │
└─────────────────────────────────────────────────┘
```

---

## 2. Hallucination Prevention Strategy

### The Problem

LLMs will confidently recommend movies that don't exist. This is unacceptable for a production application.

### Our Solution: Defense in Depth

We use **three layers of defense** against hallucinations:

#### Layer 1: Prompt Constraining

The system prompt explicitly tells the LLM:
- **ONLY** recommend movies from the provided catalog list
- Each movie ID and title must **exactly match** the catalog
- If it can't find good matches, return fewer recommendations rather than bad ones

```
"CRITICAL: Every movie ID and title MUST exactly match an entry from the 
provided catalog. If you reference a movie not in the catalog, your 
response will be rejected."
```

#### Layer 2: Structural Validation (Zod)

Every LLM response is parsed and validated against strict Zod schemas:

```typescript
const RecommendationItemSchema = z.object({
  movie: z.object({
    id: z.number().int().positive(),
    title: z.string().min(1),
  }),
  confidence: z.number().min(0).max(1),
  reason: z.string().min(10).max(500),
  tags: z.array(z.string()).max(5),
});
```

If the JSON structure doesn't match → **rejected and retried**.

#### Layer 3: Catalog Cross-Check

After Zod validation, every recommended movie ID is checked against the actual catalog:

```typescript
for (const item of recommendations) {
  if (!validMovieIds.has(item.movie.id)) {
    hallucinations.push(item.movie.id);
  }
}
```

If hallucinated movies are detected:
1. **Filter them out** from the results
2. If enough valid movies remain → return the valid subset
3. If too few remain → **retry** the request once
4. If still failing → **fail gracefully** with a clear error

### Hallucination Decision Matrix

| Scenario | Valid Items | Hallucinations | Action |
|----------|-----------|----------------|--------|
| All valid | 5 | 0 | ✅ Return all |
| Some hallucinated | 3+ | 2 | ⚠️ Return valid subset |
| Too many hallucinated | 0-1 | 4+ | 🔄 Retry once |
| Retry also fails | 0-1 | 4+ | ❌ Fail gracefully |

---

## 3. JSON Enforcement Strategy

### Problem

LLMs sometimes wrap JSON in markdown code blocks, add explanatory text, or return malformed JSON.

### Solution

#### 3.1 OpenAI JSON Mode

For OpenAI, we use the `response_format: { type: 'json_object' }` parameter, which forces the model to return valid JSON.

#### 3.2 Output Cleaning

The `ResponseValidator` handles common LLM quirks:

```typescript
// Strip markdown code fences
if (cleaned.startsWith('```json')) {
  cleaned = cleaned.slice(7);
}
if (cleaned.endsWith('```')) {
  cleaned = cleaned.slice(0, -3);
}
```

#### 3.3 Future: Provider-Specific Strategies

| Provider | JSON Strategy |
|----------|--------------|
| OpenAI | `response_format: { type: 'json_object' }` |
| Anthropic | System prompt + `<result>` XML tags (planned) |
| Google Gemini | `responseMimeType: 'application/json'` (planned) |

---

## 4. Prompt Engineering

### System Prompt Design Principles

1. **Explicit constraints** — Tell the LLM exactly what it can and cannot do
2. **Schema definition** — Include the exact JSON schema in the system prompt
3. **Failure guidance** — Tell the LLM what to do when unsure
4. **Output format enforcement** — Specify "JSON only, no markdown"

### User Prompt Design Principles

1. **Structured context** — Catalog presented as a clean list
2. **Query isolation** — User query clearly separated from catalog
3. **Limit specification** — Explicit max results
4. **Exclusion support** — Previously seen movies listed separately

---

## 5. Error Handling

```
LLM Request
    │
    ├─ Timeout → LLMOrchestratorError(TIMEOUT, retryable: true)
    │
    ├─ Auth Error → LLMOrchestratorError(INVALID_API_KEY, retryable: false)
    │
    ├─ Rate Limit → LLMOrchestratorError(RATE_LIMITED, retryable: true)
    │
    ├─ Invalid JSON → LLMOrchestratorError(VALIDATION_FAILED, retryable: true)
    │
    ├─ Hallucination → LLMOrchestratorError(HALLUCINATION_DETECTED, retryable: true)
    │
    └─ Max Retries → LLMOrchestratorError(MAX_RETRIES_EXCEEDED, retryable: false)
```

Each error code maps to an appropriate HTTP status code:
- `INVALID_API_KEY` → 401
- `RATE_LIMITED` → 429
- `TIMEOUT` → 504
- `VALIDATION_FAILED`, `HALLUCINATION_DETECTED` → 422
- `MAX_RETRIES_EXCEEDED` → 502

---

## 6. Future Multi-LLM Support

### Adding a New Provider

1. Create `packages/llm-adapter/src/providers/NewAdapter.ts`
2. Implement the `LLMProvider` interface
3. Handle provider-specific error mapping
4. Register in the provider factory (`createProviderAdapter`)
5. Add provider option to extension UI

### Provider Interface Contract

```typescript
interface LLMProvider {
  readonly name: string;
  
  complete(
    systemPrompt: string,
    userPrompt: string,
    config: LLMProviderConfig,
  ): Promise<RawLLMResponse>;
}
```

The orchestrator doesn't know or care which provider is being used. This is the **Dependency Inversion Principle** in action.

### Provider Comparison (Planned)

| Feature | OpenAI | Anthropic | Google |
|---------|--------|-----------|--------|
| JSON Mode | Native | Via prompting | Native |
| Structured Output | ✅ | Partial | ✅ |
| Cost (per 1M tokens) | $0.15-$10 | $0.25-$15 | $0.075-$5 |
| Latency | Fast | Medium | Fast |
| Quality | High | Highest | High |

---

## 7. Performance Considerations

- **Catalog size limit:** Sending 100+ movies in the prompt uses ~2-3K tokens. We cap at 100 for cost efficiency.
- **Response streaming:** Not implemented yet. Each recommendation request is a single round-trip.
- **Caching:** Planned for v0.2. Identical queries within a time window → cached response.
- **Token budget:** Default max_tokens=2048 is sufficient for 5-10 recommendations with reasons.

---

*Last updated: February 2026*
