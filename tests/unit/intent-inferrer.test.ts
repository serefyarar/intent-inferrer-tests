import { test, expect } from 'bun:test';

// Tests will import from the solution repo
const { inferIntentsMinimal } = require('../../../solution/src/intent-inferrer');

test('should extract explicit intents from direct statements', async () => {
  const content = "I want to build a REST API for user authentication";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  const explicitIntent = intents.find(i => i.type === 'explicit');
  expect(explicitIntent).toBeDefined();
  // Explicit intent should be meaningful and self-contained
  expect(explicitIntent?.intent.length).toBeGreaterThan(10);
  expect(explicitIntent?.confidence).toBeGreaterThanOrEqual(0);
  expect(explicitIntent?.confidence).toBeLessThanOrEqual(1);
  // Explicit intents should have reasonable confidence
  expect(explicitIntent?.confidence).toBeGreaterThan(0.3);
});

test('should extract implicit intents from exploratory content', async () => {
  const content = "Looking at different database options, PostgreSQL vs MongoDB for storing user sessions";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  const implicitIntent = intents.find(i => i.type === 'implicit');
  expect(implicitIntent).toBeDefined();
  // Implicit intent should be meaningful and self-contained
  expect(implicitIntent?.intent.length).toBeGreaterThan(10);
  expect(implicitIntent?.confidence).toBeGreaterThanOrEqual(0);
  // Implicit intents should have reduced confidence (0.8x multiplier applied)
  expect(implicitIntent?.confidence).toBeLessThanOrEqual(0.8);
});

test('should remove temporal markers from intents', async () => {
  const content = "I'm currently working on a payment system and just finished the API integration";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  intents.forEach(intent => {
    expect(intent.intent.toLowerCase()).not.toContain('currently');
    expect(intent.intent.toLowerCase()).not.toContain('just');
    expect(intent.intent.toLowerCase()).not.toContain('now');
  });
});

test('should filter out calls-to-action and procedural lines', async () => {
  const content = "Please review the code. Click here to submit. Follow these steps: 1) Install dependencies 2) Run tests";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThanOrEqual(0);
  intents.forEach(intent => {
    expect(intent.intent.toLowerCase()).not.toContain('click here');
    expect(intent.intent.toLowerCase()).not.toContain('please review');
    expect(intent.intent.toLowerCase()).not.toMatch(/follow.*steps|step \d/);
  });
});

test('should combine related technical items into cohesive intents', async () => {
  const content = "Need to implement Redis caching, set up load balancing, configure CDN, and optimize database queries";
  const intents = await inferIntentsMinimal(content);
  
  // Should combine related items into fewer cohesive intents
  expect(intents.length).toBeLessThan(4); // Should be fewer than individual items
  
  // Each intent should be meaningful and self-contained
  intents.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(10);
    expect(intent.confidence).toBeGreaterThan(0);
  });
});

test('should preserve technical tone in technical content', async () => {
  const content = "Implementing OAuth2 flow with PKCE, JWT tokens, and refresh token rotation";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  const technicalIntent = intents[0];
  // Technical content should produce technical intents
  expect(technicalIntent.intent.length).toBeGreaterThan(15);
  // Should not use vague language
  expect(technicalIntent.intent.toLowerCase()).not.toContain('thing');
  expect(technicalIntent.intent.toLowerCase()).not.toContain('stuff');
  expect(technicalIntent.intent.toLowerCase()).not.toContain('something');
});

test('should preserve casual tone in casual content', async () => {
  const content = "Just trying to figure out how to make my app faster, maybe add some caching or something";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  const casualIntent = intents[0];
  // Should extract meaningful intent from casual content
  expect(casualIntent.intent.length).toBeGreaterThan(5);
  expect(casualIntent.confidence).toBeGreaterThan(0);
  // Temporal markers should be removed
  expect(casualIntent.intent.toLowerCase()).not.toContain('just');
});

test('should not create role constructions unless explicitly stated', async () => {
  const content = "Building a microservices architecture with service mesh";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  intents.forEach(intent => {
    expect(intent.intent.toLowerCase()).not.toMatch(/^seeking|^looking for|^wanting/);
  });
});

test('should handle empty content', async () => {
  const intents = await inferIntentsMinimal("");
  expect(intents).toEqual([]);
});

test('should handle whitespace-only content', async () => {
  const intents = await inferIntentsMinimal("   \n\t  ");
  expect(intents).toEqual([]);
});

test('should respect context when provided', async () => {
  const content = "Need to optimize this";
  const context = "Working on a real-time chat application with WebSocket connections";
  const intentsWithoutContext = await inferIntentsMinimal(content);
  const intentsWithContext = await inferIntentsMinimal(content, context);
  
  expect(intentsWithContext.length).toBeGreaterThan(0);
  // Context should influence the extracted intents
  // Intents with context should be more specific/meaningful
  intentsWithContext.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(5);
    expect(intent.confidence).toBeGreaterThan(0);
  });
  
  // Context should make intents more specific (longer/more detailed)
  const avgLengthWithContext = intentsWithContext.reduce((sum, i) => sum + i.intent.length, 0) / intentsWithContext.length;
  const avgLengthWithoutContext = intentsWithoutContext.length > 0 
    ? intentsWithoutContext.reduce((sum, i) => sum + i.intent.length, 0) / intentsWithoutContext.length
    : 0;
  
  if (avgLengthWithoutContext > 0) {
    expect(avgLengthWithContext).toBeGreaterThanOrEqual(avgLengthWithoutContext);
  }
});

test('should return valid intent structure', async () => {
  const content = "Creating a GraphQL API with subscription support";
  const intents = await inferIntentsMinimal(content);
  
  expect(Array.isArray(intents)).toBe(true);
  intents.forEach(intent => {
    expect(intent).toHaveProperty('intent');
    expect(intent).toHaveProperty('type');
    expect(intent).toHaveProperty('confidence');
    expect(typeof intent.intent).toBe('string');
    expect(['explicit', 'implicit']).toContain(intent.type);
    expect(intent.confidence).toBeGreaterThanOrEqual(0);
    expect(intent.confidence).toBeLessThanOrEqual(1);
  });
});

test('should handle complex multi-intent content', async () => {
  const content = "Planning to migrate from monolith to microservices. Also need to implement CI/CD pipeline and set up monitoring with Prometheus";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  expect(intents.length).toBeLessThanOrEqual(3); // Should extract multiple but related intents
});

test('should handle timeout correctly', async () => {
  const content = "Building a distributed system";
  const intents = await inferIntentsMinimal(content, undefined, 1000);
  
  // Should either return intents or timeout, but not hang
  expect(Array.isArray(intents)).toBe(true);
}, 2000); // Test timeout

test('should extract meaningful forward-looking intents', async () => {
  const content = "Yesterday I fixed a bug. Tomorrow I'll add error handling and next week deploy to production";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  
  // Should focus on forward-looking intents, not past actions
  // Past actions should not be primary intents (lower confidence or filtered out)
  const highConfidenceIntents = intents.filter(i => i.confidence > 0.6);
  
  // Forward-looking intents should dominate high-confidence results
  highConfidenceIntents.forEach(intent => {
    expect(intent.intent.length).toBeGreaterThan(5);
    // Should not be primarily about past actions
    expect(intent.intent.toLowerCase()).not.toMatch(/^yesterday|^fixed.*bug$/);
  });
});

test('should handle self-contained intents', async () => {
  const content = "Implement rate limiting";
  const intents = await inferIntentsMinimal(content);
  
  expect(intents.length).toBeGreaterThan(0);
  const intent = intents[0];
  // Intent should be self-contained and meaningful
  expect(intent.intent.length).toBeGreaterThan(5);
  // Should be a complete, understandable statement
  expect(intent.intent.split(' ').length).toBeGreaterThan(2);
  expect(intent.confidence).toBeGreaterThan(0);
});

