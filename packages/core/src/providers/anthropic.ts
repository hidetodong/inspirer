import Anthropic from '@anthropic-ai/sdk';
import { zodToJsonSchema } from 'zod-to-json-schema';
import type { LLMProvider } from './types.js';
import type { InputType } from '../schema/fields.js';

const TOOL_NAME = 'submit_result';
const SUGGEST_TOOL_NAME = 'submit_suggestions';

const LANGUAGE_NAME_ZH: Record<string, string> = {
  en: '英语', ja: '日语', zh: '中文', ko: '韩语',
  de: '德语', fr: '法语', es: '西班牙语', it: '意大利语',
  pt: '葡萄牙语', ru: '俄语', ar: '阿拉伯语', hi: '印地语',
  vi: '越南语', th: '泰语', nl: '荷兰语', pl: '波兰语',
  tr: '土耳其语', sv: '瑞典语', el: '希腊语', la: '拉丁语',
};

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
    async query({ input, inputType, schema, model, forcedLanguage }) {
      const jsonSchema = zodToJsonSchema(schema, { target: 'openApi3' });
      const response = await client.messages.create({
        model: model ?? defaultModel,
        max_tokens: 4096,
        system: buildSystemPrompt(inputType, forcedLanguage ?? null),
        tools: [{
          name: TOOL_NAME,
          description: '提交针对查询输入的结构化分段释义',
          input_schema: jsonSchema as never,
        }],
        tool_choice: { type: 'tool', name: TOOL_NAME },
        messages: [{ role: 'user', content: buildUserPrompt(input, inputType, forcedLanguage ?? null) }],
      });
      const tool = response.content.find((b) => b.type === 'tool_use');
      if (!tool || tool.type !== 'tool_use') {
        throw new Error('Anthropic response contained no tool_use block');
      }
      return { data: tool.input, modelUsed: response.model };
    },
    async suggestExpressions({ input, targetLanguage, schema, model }) {
      const jsonSchema = zodToJsonSchema(schema, { target: 'openApi3' });
      const response = await client.messages.create({
        model: model ?? defaultModel,
        max_tokens: 4096,
        system: buildSuggestSystemPrompt(targetLanguage),
        tools: [{
          name: SUGGEST_TOOL_NAME,
          description: '返回多条目标语言里地道的表达候选，供用户选择',
          input_schema: jsonSchema as never,
        }],
        tool_choice: { type: 'tool', name: SUGGEST_TOOL_NAME },
        messages: [{ role: 'user', content: buildSuggestUserPrompt(input, targetLanguage) }],
      });
      const tool = response.content.find((b) => b.type === 'tool_use');
      if (!tool || tool.type !== 'tool_use') {
        throw new Error('Anthropic response contained no tool_use block');
      }
      return { data: tool.input, modelUsed: response.model };
    },
  };
}

function languageNameZh(code: string): string {
  return LANGUAGE_NAME_ZH[code.toLowerCase()] ?? code;
}

function buildSuggestSystemPrompt(targetLanguage: string): string {
  const langZh = languageNameZh(targetLanguage);
  return [
    `你是一个高水平的双语表达助手。用户会用中文（或其它语言）描述一个想表达的意思，你的任务是给出在 ${langZh}（${targetLanguage}）里地道、自然的多种表达候选。`,
    '',
    '调用 submit_suggestions 工具返回结果，字段含义：',
    `- query：复述用户输入。`,
    `- sourceLanguage：用户输入的语言（ISO 639-1，如 zh）。`,
    `- targetLanguage：必须返回 "${targetLanguage}"。`,
    '- candidates：3-6 条候选，按地道度/常用度从高到低排序。',
    '',
    '每条 candidate 字段含义：',
    `- expression：在 ${langZh} 里的具体表达，可以是单词、短语、句子；尽量是母语者真的会说/写的形式，不要直译。`,
    '- inputType：该候选属于 word / phrase / sentence 中的哪一类（用户后续会查这个表达，要据此选 schema）。',
    '- briefZh：一行简短中文说明，点出"什么时候用 / 跟其他候选有什么差别"。',
    '- register：可选，formal / neutral / casual / slang / written / spoken 之一，标出语体。',
    '- notes：可选，更细的使用提示或文化注意事项（一两句话）。',
    '',
    '硬性要求：',
    '- 候选必须各有差异：不同语体 / 不同正式程度 / 不同语境，不要给同义改写。',
    '- 不要堆砌过于生僻或老旧的表达；以当代母语者真实使用为准。',
    `- expression 必须是 ${langZh} 文本本身，不要带任何中文翻译；中文解释只放在 briefZh / notes。`,
    '- briefZh 用简体中文。',
  ].join('\n');
}

function buildSuggestUserPrompt(input: string, targetLanguage: string): string {
  const langZh = languageNameZh(targetLanguage);
  return `请给出"${input}"在 ${langZh}（${targetLanguage}）里地道的表达候选。`;
}

function buildSystemPrompt(inputType: InputType, forcedLanguage: string | null): string {
  return [
    '你是一个高质量的多语→中文释义助手。',
    `当前输入被识别为：${inputType}。`,
    forcedLanguage
      ? `用户强制要求把输入当作 ${forcedLanguage} 语言来解析（而不是按内容自动检测），detectedLanguage 必须返回 "${forcedLanguage}"。如果输入在该语言中存在多个解读，按最自然/常用的处理。`
      : '',
    '请严格按提供的工具 schema 调用 submit_result，把结构化释义提交回来。',
    '注意：所有面向中文用户的释义/翻译/讲解必须使用简体中文。',
    'detectedLanguage 必须是 ISO 639-1 两位代码（如 en/zh/ja/de/ko/fr）。',
    'inputType 必须复述传入类型。original 必须复述原始输入。',
    '',
    '关于 senses（释义）字段：',
    '- 必须穷尽该词的主要义项，按使用频率从高到低排列；常见词典型有 2-5 个义项，多义词可能更多。',
    '- 不同词性（动词 / 名词 / 形容词…）必须分开成独立的 sense 条目，不要合并到同一条释义里。',
    '- 同一词性下若有显著不同的引申义、专业义或语境义（如比喻义、口语义、计算机术语义），也要单独成条。',
    '- 每条 definitionZh 简明扼要，避免冗长解释；详细背景、用法对比、文化含义放进 cultural 字段。',
    '- 不要为了"简洁"而省略次要义项；宁可多给，让用户自己取舍。',
    '',
    '关于 pronunciation 字段（按检测到的语言填写对应子字段，其余可省略）：',
    '- 日语 (ja)：必须填写 kana（完整假名读音，汉字也要标读音；按出现顺序拼接）和 romaji（修正版 Hepburn 体系：',
    '  ・长音用 ō / ū / ē / ā / ī（如「東京」→ Tōkyō，「お父さん」→ otōsan，不写 oo / ou / oh）；',
    '  ・促音「っ」用双辅音（如「学校」→ gakkō；「っち」→ tchi 或 cchi）；',
    '  ・撥音「ん」在 b/m/p 前写 m，否则 n（「新聞」→ shinbun，「散歩」→ sanpo）；',
    '  ・拗音用 ya/yu/yo（「東京」→ Tōkyō，「客」→ kyaku）；',
    '  ・助词读音：は→wa，へ→e，を→o；',
    '  ・し→shi、ち→chi、つ→tsu、ふ→fu、じ→ji、しゃ→sha、しゅ→shu、しょ→sho、ちゃ→cha、じゃ→ja。',
    '  ・整词通常按词内空格分开，专有名词首字母大写）。kana 和 romaji 必须严格对应同一读音；填写前请逐音核对。可不填 ipa。',
    '- 中文 (zh)：必须填写 pinyin（带声调符号 ā/á/ǎ/à，多音节空格分隔；轻声不标），可不填 ipa。',
    '- 韩语 (ko)：可填 romaji 字段为修订版罗马字（Revised Romanization）。',
    '- 其他语言：填 ipa（国际音标）。',
  ].join('\n');
}

function buildUserPrompt(input: string, inputType: InputType, forcedLanguage: string | null): string {
  const langHint = forcedLanguage ? `（请按 ${forcedLanguage} 语言解析）` : '';
  return `请对以下 ${inputType}${langHint} 进行结构化释义：\n\n${input}`;
}
