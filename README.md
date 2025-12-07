# Intent Inferrer Challenge Tests

This repository contains test cases for the Intent Inferrer challenge. The solution repository should implement the `inferIntentsMinimal` function that extracts social intents from content.

## Challenge Description

Implement an intent inference function that extracts valuable, forward-looking social intents from text content. The function should:

- Extract both explicit (directly stated) and implicit (explored/thought about) intents
- Remove temporal markers (now, currently, just)
- Filter out calls-to-action and procedural instructions
- Combine related technical items into cohesive intents
- Preserve the user's tone (technical vs casual)
- Avoid role constructions unless explicitly stated
- Return intents with confidence scores (0-1)

## Function Signature

```typescript
export async function inferIntentsMinimal(
  content: string,
  context?: string,
  timeoutMs: number = 30000
): Promise<Intent[]>

export interface Intent {
  intent: string;
  type: 'explicit' | 'implicit';
  confidence: number;
}
```

## Expected Behavior

The function should use a large language model to analyze content and extract meaningful intents following these rules:

1. **Meaningful and Forward-Looking**: Intents should be valuable and point to future actions or considerations
2. **Self-Contained**: Each intent should make sense on its own
3. **Temporal Marker Removal**: Strip words like "now", "currently", "just" from extracted intents
4. **Filter CTAs**: Skip calls-to-action like "Click here", "Please review", "Follow these steps"
5. **Combine Related Items**: Group related technical concerns into single cohesive intents
6. **Tone Preservation**: Keep technical language technical, casual language casual
7. **No Role Constructions**: Avoid phrases like "seeking X" unless explicitly in content
8. **Confidence Scoring**: Explicit intents should have higher confidence than implicit (which are reduced by 0.8x)

## Running Tests

```bash
bun test
```

Or run specific test suites:

```bash
bun test tests/unit
bun test tests/integration
```

## Solution Repository Structure

Your solution repository should have the following structure:

```
solution/
├── src/
│   └── intent-inferrer.ts  # Export inferIntentsMinimal function
├── package.json
└── README.md
```

The tests will import from `../../../solution/src/intent-inferrer`.

## Test Coverage

- Basic intent extraction (explicit and implicit)
- Temporal marker removal
- Call-to-action filtering
- Technical vs casual tone preservation
- Context handling
- Edge cases (empty content, whitespace)
- Complex multi-intent scenarios
- Confidence scoring validation
- Timeout handling
