# TapTalk Adaptive Backend Architecture

## Configuration precedence

1. System security constraints (for example, `AI_COST_POLICY=free_only`)
2. Deployment environment variables
3. Database-managed and structured application configuration
4. Explicit user preferences
5. Session-specific overrides

User preferences cannot enable a paid provider or bypass verification.

## Registries

- `config/adaptive.json` contains default enabled languages, sign languages, provider priority, recovery policies and confidence profiles.
- `config/phrase_mappings.json` contains approved deterministic translation resources.
- `config/regional_resources.json` contains consent-gated regional vocabulary seeds.
- Migration `0002_adaptive_resources.py` adds database-backed tables for dynamic language, sign-language, locality, provider, model, recovery and knowledge resources.

## Provider adapters

The provider registry uses the common `BaseProvider` interface. Gemini, Groq,
OpenRouter and Ollama implement the same completion and health-check contract.
Provider order is configuration-driven and every provider is checked against
the system free-only cost policy.

## Recognition and translation

ES-01 remains the authority for trained recognition and returns explicit
`MODEL_NOT_CONFIGURED` or error states when weights and runtime dependencies
are unavailable. ES-02 reconstructs the intermediate linguistic representation
and uses provider adapters only for sentence generation. The independent safety
engine performs verification and can reject or request confirmation.
