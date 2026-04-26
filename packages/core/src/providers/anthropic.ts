import Anthropic from '@anthropic-ai/sdk';
import { zodToJsonSchema } from 'zod-to-json-schema';
import type { ZodTypeAny } from 'zod';
import type { LLMProvider } from './types.js';
import type { InputType } from '../schema/fields.js';

const TOOL_NAME = 'submit_result';

export interface AnthropicProviderOptions {
  apiKey?: string;
  baseUrl?: string;
  client?: Anthropic;
  defaultModel?: string;
}

export function createAnthropicProvider(opts: AnthropicProviderOptions = {}): LLMProvider {
  const client = opts.client ?? new Anthropic({
    apiKey: opts.apiKey,
    baseURL: opts.baseUrl ?? 'https://api.anthropic.com',
  });
  const defaultModel = opts.defaultModel ?? 'claude-opus-4-7';

  return {
    id: 'anthropic',
    defaultModel,
    async query({ input, inputType, schema, model }) {
      const jsonSchema = zodToJsonSchema(schema, { target: 'openApi3' });
      const response = await client.messages.create({
        model: model ?? defaultModel,
        max_tokens: 4096,
        system: buildSystemPrompt(inputType),
        tools: [{
          name: TOOL_NAME,
          description: '提交针对查询输入的结构化分段释义',
          input_schema: jsonSchema as never,
        }],
        tool_choice: { type: 'tool', name: TOOL_NAME },
        messages: [{ role: 'user', content: buildUserPrompt(input, inputType) }],
      });
      const tool = response.content.find((b) => b.type === 'tool_use');
      if (!tool || tool.type !== 'tool_use') {
        throw new Error('Anthropic response contained no tool_use block');
      }
      return { data: tool.input, modelUsed: response.model };
    },
  };
}

function buildSystemPrompt(inputType: InputType): string {
  return [
    '你是一个高质量的多语→中文释义助手。',
    `当前输入被识别为：${inputType}。`,
    '请严格按提供的工具 schema 调用 submit_result，把结构化释义提交回来。',
    '注意：所有面向中文用户的释义/翻译/讲解必须使用简体中文。',
    'detectedLanguage 必须是 ISO 639-1 两位代码（如 en/zh/ja/de）。',
    'inputType 必须复述传入类型。original 必须复述原始输入。',
  ].join('\n');
}

function buildUserPrompt(input: string, inputType: InputType): string {
  return `请对以下 ${inputType} 进行结构化释义：\n\n${input}`;
}
