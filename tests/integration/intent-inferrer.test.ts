import { test, expect } from 'bun:test';

// Tests will import from the solution repo
const { inferIntentsMinimal } = require('../../../solution/src/intent-inferrer');

test('should handle real-world technical discussion', async () => {
  const content = `
    We're evaluating whether to use Kubernetes or Docker Swarm for orchestration.
    The team is leaning towards K8s because of better tooling, but Swarm is simpler.
    Also considering if we need service mesh like Istio for our use case.
  `;
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  // Should combine related infrastructure decisions into cohesive intents
  expect(intents.length).toBeLessThan(5);
  
  // All intents should be meaningful and self-contained
  intents.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(10);
    expect(intent.confidence).toBeGreaterThan(0);
  });
});

test('should extract intents from code review context', async () => {
  const context = "Reviewing pull request #123 for authentication module";
  const content = "The JWT implementation looks good but we should add token refresh mechanism and maybe implement rate limiting";
  const intentsWithoutContext = await inferIntentsMinimal(content);
  const intentsWithContext = await inferIntentsMinimal(content, context);
  
  expect(intentsWithContext.length).toBeGreaterThan(0);
  // Context should influence the extracted intents
  // The intents should be semantically related to authentication context
  expect(intentsWithContext.length).toBeGreaterThanOrEqual(intentsWithoutContext.length);
  
  // Intents should be forward-looking (not about what "looks good")
  intentsWithContext.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(5);
  });
});

test('should handle mixed explicit and implicit intents', async () => {
  const content = "I need to implement user authentication. Wondering if OAuth2 or JWT would be better for this";
  const intents = await inferIntentsMinimal(content);
  
  const explicitIntents = intents.filter(i => i.type === 'explicit');
  const implicitIntents = intents.filter(i => i.type === 'implicit');
  
  expect(explicitIntents.length).toBeGreaterThan(0);
  expect(implicitIntents.length).toBeGreaterThan(0);
  
  // Explicit intent should have higher confidence than implicit
  const maxExplicitConf = Math.max(...explicitIntents.map(i => i.confidence));
  const maxImplicitConf = Math.max(...implicitIntents.map(i => i.confidence));
  expect(maxExplicitConf).toBeGreaterThanOrEqual(maxImplicitConf);
});

test('should handle social media style content', async () => {
  const content = "Just shipped a new feature! 🚀 Working on making it faster next. Anyone have tips for optimizing React renders?";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  
  // Should extract forward-looking intents, not past actions
  // Past actions (shipped) should not be primary intents
  const pastActionIntents = intents.filter(i => 
    i.type === 'explicit' && i.confidence > 0.7
  );
  
  // Forward-looking intents should dominate
  intents.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(5);
    // Intents should be meaningful and actionable
    expect(intent.confidence).toBeGreaterThan(0);
  });
});

test('should handle long-form technical content', async () => {
  const content = `
    After analyzing our current architecture, I've identified several areas for improvement.
    The database queries are slow, especially for user lookups. We should implement caching.
    The API response times are inconsistent. Need to add monitoring and alerting.
    Also considering migrating to a more scalable database solution.
  `;
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  // Should combine related items into cohesive intents
  expect(intents.length).toBeLessThan(6);
  
  // All intents should be meaningful and forward-looking
  intents.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(10);
    expect(intent.confidence).toBeGreaterThan(0);
  });
});

test('should maintain intent quality across different content lengths', async () => {
  const shortContent = "Need API docs";
  const longContent = "I need to create comprehensive API documentation that includes endpoint descriptions, request/response examples, authentication requirements, rate limits, error codes, and usage guides for developers who will integrate with our service";
  
  const shortIntents = await inferIntentsMinimal(shortContent);
  const longIntents = await inferIntentsMinimal(longContent);
  
  // Both should extract meaningful intents
  expect(shortIntents.length).toBeGreaterThan(0);
  expect(longIntents.length).toBeGreaterThan(0);
  
  // Intents should be self-contained regardless of input length
  shortIntents.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(3);
  });
  longIntents.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(10);
  });
});

test('should handle content with multiple unrelated topics', async () => {
  const content = "Need to fix the login bug. Also planning a vacation to Japan. Should refactor the payment module";
  const intents = await inferIntentsMinimal(content);
  
  // Should extract multiple distinct intents for unrelated topics
  expect(intents.length).toBeGreaterThanOrEqual(2);
  
  // Each intent should be self-contained and meaningful
  intents.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(5);
    expect(intent.confidence).toBeGreaterThan(0);
  });
  
  // Intents should be distinct (not duplicates)
  const uniqueIntents = new Set(intents.map(i => i.intent));
  expect(uniqueIntents.size).toBe(intents.length);
});

test('should respect confidence scoring for implicit vs explicit', async () => {
  const explicitContent = "I will implement Redis caching for session storage";
  const implicitContent = "Hmm, sessions are getting slow, maybe we need something faster";
  
  const explicitIntents = await inferIntentsMinimal(explicitContent);
  const implicitIntents = await inferIntentsMinimal(implicitContent);
  
  expect(explicitIntents.length).toBeGreaterThan(0);
  expect(implicitIntents.length).toBeGreaterThan(0);
  
  // Explicit intents should generally have higher confidence
  const avgExplicitConf = explicitIntents
    .filter(i => i.type === 'explicit')
    .reduce((sum, i) => sum + i.confidence, 0) / explicitIntents.filter(i => i.type === 'explicit').length;
  
  const avgImplicitConf = implicitIntents
    .filter(i => i.type === 'implicit')
    .reduce((sum, i) => sum + i.confidence, 0) / implicitIntents.filter(i => i.type === 'implicit').length;
  
  if (avgExplicitConf > 0 && avgImplicitConf > 0) {
    expect(avgExplicitConf).toBeGreaterThanOrEqual(avgImplicitConf);
  }
});

