import { describe, it, expect, vi } from 'vitest';
import { z } from 'zod';
import { createAnthropicProvider } from '../src/providers/anthropic';

describe('anthropic provider', () => {
  it('passes the schema as a tool and parses tool_use response', async () => {
    const fakeMessages = {
      create: vi.fn().mockResolvedValue({
        model: 'claude-opus-4-7',
        content: [
          { type: 'tool_use', name: 'submit_result', input: { hello: 'world' } },
        ],
      }),
    };
    const provider = createAnthropicProvider({
      // injected client for testability
      client: { messages: fakeMessages } as never,
      apiKey: 'fake',
    });
    const result = await provider.query({
      input: 'hi',
      inputType: 'word',
      schema: z.object({ hello: z.string() }),
    });
    expect(result.data).toEqual({ hello: 'world' });
    expect(result.modelUsed).toBe('claude-opus-4-7');
    expect(fakeMessages.create).toHaveBeenCalledTimes(1);
    const call = fakeMessages.create.mock.calls[0]![0];
    expect(call.tools[0].name).toBe('submit_result');
    expect(call.tool_choice).toEqual({ type: 'tool', name: 'submit_result' });
  });

  it('throws when the response contains no tool_use block', async () => {
    const fakeMessages = {
      create: vi.fn().mockResolvedValue({ model: 'claude-opus-4-7', content: [{ type: 'text', text: 'oops' }] }),
    };
    const provider = createAnthropicProvider({ client: { messages: fakeMessages } as never, apiKey: 'fake' });
    await expect(provider.query({
      input: 'hi', inputType: 'word', schema: z.object({}),
    })).rejects.toThrow(/no tool_use/i);
  });
});
