# AI Provider Setup

TapTalk uses free-tier AI providers only. `AI_COST_POLICY=free_only` is enforced at the application level and cannot be overridden without a code change.

## Provider Priority

```
1. Gemini (primary)  →  2. Groq  →  3. OpenRouter  →  4. Ollama (local)
```

## Google Gemini (Primary)

1. Create a free account at [Google AI Studio](https://aistudio.google.com/)
2. Generate a free API key
3. Set in `.env`:
   ```
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-1.5-flash
   ```

Free tier limits (as of 2024): 15 requests/minute, 1 million tokens/day.

## Groq (Secondary)

1. Create a free account at [Groq Cloud](https://console.groq.com/)
2. Generate a free API key
3. Set in `.env`:
   ```
   GROQ_API_KEY=your_key_here
   GROQ_MODEL=llama3-8b-8192
   ```

## OpenRouter (Optional Tertiary)

1. Create a free account at [OpenRouter](https://openrouter.ai/)
2. Generate an API key
3. Set in `.env`:
   ```
   OPENROUTER_API_KEY=your_key_here
   OPENROUTER_MODEL=mistralai/mistral-7b-instruct:free
   ```

**Important:** Only `:free` model endpoints are permitted. The backend blocks any non-free model attempt.

## Important Notes

- API keys must stay in backend `.env` only — they are never sent to or from the frontend.
- Raw camera data is never transmitted to any AI provider.
- Rate limits are handled with exponential backoff and circuit breakers.
- When all providers fail, Ollama local inference activates automatically.
- If Ollama is also unavailable, deterministic phrase mappings are tried.
- If no option produces a confident result, the system degrades safely and asks the user to use the AAC board.
