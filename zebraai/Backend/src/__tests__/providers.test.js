/**
 * Unit tests for provider adapters.
 */

const {
  translateRequestToAnthropic,
  translateResponseToOpenAI,
} = require('../providers/anthropic');
const { getProvider, listProviders } = require('../providers/factory');

// ── Anthropic Schema Translation Tests ──────────────────────────────
describe('Anthropic Provider - Request Translation', () => {
  const tenantConfig = { model: 'claude-sonnet-4-20250514', apiKey: 'test-key' };

  test('should extract system messages to system field', () => {
    const openaiBody = {
      messages: [
        { role: 'system', content: 'You are helpful.' },
        { role: 'user', content: 'Hi' },
      ],
      max_tokens: 1024,
    };

    const result = translateRequestToAnthropic(openaiBody, tenantConfig);
    expect(result.system).toBe('You are helpful.');
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0].role).toBe('user');
  });

  test('should concatenate multiple system messages', () => {
    const openaiBody = {
      messages: [
        { role: 'system', content: 'Rule 1' },
        { role: 'system', content: 'Rule 2' },
        { role: 'user', content: 'Hi' },
      ],
      max_tokens: 500,
    };

    const result = translateRequestToAnthropic(openaiBody, tenantConfig);
    expect(result.system).toBe('Rule 1\n\nRule 2');
  });

  test('should use tenant model', () => {
    const openaiBody = {
      messages: [{ role: 'user', content: 'Hi' }],
      model: 'gpt-4o', // should be overridden
      max_tokens: 500,
    };

    const result = translateRequestToAnthropic(openaiBody, tenantConfig);
    expect(result.model).toBe('claude-sonnet-4-20250514');
  });

  test('should map optional parameters', () => {
    const openaiBody = {
      messages: [{ role: 'user', content: 'Hi' }],
      temperature: 0.5,
      top_p: 0.9,
      stop: ['END'],
      max_tokens: 2000,
    };

    const result = translateRequestToAnthropic(openaiBody, tenantConfig);
    expect(result.temperature).toBe(0.5);
    expect(result.top_p).toBe(0.9);
    expect(result.stop_sequences).toEqual(['END']);
    expect(result.max_tokens).toBe(2000);
  });
});

describe('Anthropic Provider - Response Translation', () => {
  test('should convert Anthropic response to OpenAI format', () => {
    const anthropicResponse = {
      id: 'msg_123',
      model: 'claude-sonnet-4-20250514',
      content: [{ type: 'text', text: 'Hello! How can I help?' }],
      usage: { input_tokens: 10, output_tokens: 8 },
      stop_reason: 'end_turn',
    };

    const result = translateResponseToOpenAI(anthropicResponse);

    expect(result.object).toBe('chat.completion');
    expect(result.choices).toHaveLength(1);
    expect(result.choices[0].message.role).toBe('assistant');
    expect(result.choices[0].message.content).toBe('Hello! How can I help?');
    expect(result.choices[0].finish_reason).toBe('stop');
    expect(result.usage.prompt_tokens).toBe(10);
    expect(result.usage.completion_tokens).toBe(8);
    expect(result.usage.total_tokens).toBe(18);
  });

  test('should handle max_tokens stop reason', () => {
    const anthropicResponse = {
      id: 'msg_456',
      model: 'claude-sonnet-4-20250514',
      content: [{ type: 'text', text: 'Partial...' }],
      usage: { input_tokens: 5, output_tokens: 100 },
      stop_reason: 'max_tokens',
    };

    const result = translateResponseToOpenAI(anthropicResponse);
    expect(result.choices[0].finish_reason).toBe('length');
  });
});

// ── Provider Factory Tests ──────────────────────────────────────────
describe('Provider Factory', () => {
  test('should return openai provider', () => {
    const provider = getProvider('openai');
    expect(provider).toBeDefined();
    expect(provider.chatCompletion).toBeInstanceOf(Function);
  });

  test('should return anthropic provider', () => {
    const provider = getProvider('anthropic');
    expect(provider).toBeDefined();
    expect(provider.chatCompletion).toBeInstanceOf(Function);
  });

  test('should throw on unsupported provider', () => {
    expect(() => getProvider('gemini')).toThrow();
  });

  test('should list supported providers', () => {
    const providers = listProviders();
    expect(providers).toContain('openai');
    expect(providers).toContain('anthropic');
  });
});
