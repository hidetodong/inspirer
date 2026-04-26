import React from 'react';
import { Box, Text } from 'ink';
import type { LookupResult, ResultFields } from '@inspirer/core';
import { FieldSection } from './field-section.js';

export interface SectionWindow {
  offset: number;
  max: number;
}

export interface ResultCardProps {
  result: LookupResult;
  displayFields: string[];
  sectionWindow?: SectionWindow;
}

interface Section {
  key: string;
  node: React.ReactNode;
}

const INPUT_TYPE_ZH: Record<string, string> = {
  word: '单词',
  phrase: '短语',
  sentence: '句子',
};

const LANGUAGE_ZH: Record<string, string> = {
  en: '英语', ja: '日语', zh: '中文', ko: '韩语',
  de: '德语', fr: '法语', es: '西班牙语', it: '意大利语',
  pt: '葡萄牙语', ru: '俄语', ar: '阿拉伯语', hi: '印地语',
  vi: '越南语', th: '泰语', nl: '荷兰语', pl: '波兰语',
  tr: '土耳其语', sv: '瑞典语', el: '希腊语', la: '拉丁语',
  he: '希伯来语', id: '印尼语', uk: '乌克兰语', cs: '捷克语',
  da: '丹麦语', fi: '芬兰语', no: '挪威语', ro: '罗马尼亚语',
  hu: '匈牙利语',
};

function inputTypeLabel(t: string): string {
  return INPUT_TYPE_ZH[t] ?? t;
}

function languageLabel(l: string): string {
  if (!l) return '';
  return LANGUAGE_ZH[l.toLowerCase()] ?? l;
}

function buildSections(f: ResultFields, show: (k: string) => boolean): Section[] {
  const out: Section[] = [];

  if (show('senses') && f.senses && f.senses.length > 0) {
    out.push({
      key: 'senses',
      node: (
        <FieldSection title="释义">
          {f.senses.map((s, i) => (
            <Box key={i}>
              {s.pos && (
                <>
                  <Text color="magenta">{s.pos}</Text>
                  <Text> </Text>
                </>
              )}
              <Text>{s.definitionZh}</Text>
            </Box>
          ))}
        </FieldSection>
      ),
    });
  }
  if (show('translationZh') && f.translationZh) {
    out.push({
      key: 'translationZh',
      node: <FieldSection title="翻译"><Text bold>{f.translationZh}</Text></FieldSection>,
    });
  }
  if (show('examples') && f.examples && f.examples.length > 0) {
    out.push({
      key: 'examples',
      node: (
        <FieldSection title="例句">
          {f.examples.map((ex, i) => (
            <Box key={i} flexDirection="column">
              <Box>
                <Text color="cyan" dimColor>• </Text>
                <Text>{ex.text}</Text>
              </Box>
              <Box marginLeft={2}>
                <Text color="green" dimColor>{ex.zh}</Text>
              </Box>
            </Box>
          ))}
        </FieldSection>
      ),
    });
  }
  if (show('synonyms') && f.synonyms && f.synonyms.length > 0) {
    out.push({
      key: 'synonyms',
      node: (
        <FieldSection title="同义词">
          <Text color="green">{f.synonyms.join('、')}</Text>
        </FieldSection>
      ),
    });
  }
  if (show('antonyms') && f.antonyms && f.antonyms.length > 0) {
    out.push({
      key: 'antonyms',
      node: (
        <FieldSection title="反义词">
          <Text color="red">{f.antonyms.join('、')}</Text>
        </FieldSection>
      ),
    });
  }
  if (show('collocations') && f.collocations && f.collocations.length > 0) {
    out.push({
      key: 'collocations',
      node: <FieldSection title="常见搭配"><Text>{f.collocations.join('、')}</Text></FieldSection>,
    });
  }
  if (show('etymology') && f.etymology) {
    out.push({ key: 'etymology', node: <FieldSection title="词源"><Text>{f.etymology}</Text></FieldSection> });
  }
  if (show('grammar') && f.grammar) {
    out.push({ key: 'grammar', node: <FieldSection title="语法"><Text>{f.grammar}</Text></FieldSection> });
  }
  if (show('cultural') && f.cultural) {
    out.push({ key: 'cultural', node: <FieldSection title="文化/语境"><Text>{f.cultural}</Text></FieldSection> });
  }
  if (show('mnemonic') && f.mnemonic) {
    out.push({ key: 'mnemonic', node: <FieldSection title="助记"><Text>{f.mnemonic}</Text></FieldSection> });
  }
  if (show('difficulty') && f.difficulty) {
    out.push({
      key: 'difficulty',
      node: (
        <FieldSection title="难度">
          <Text color="yellow" bold>{f.difficulty}</Text>
        </FieldSection>
      ),
    });
  }

  return out;
}

function PronunciationLine({ p }: { p: NonNullable<ResultFields['pronunciation']> }): React.ReactElement | null {
  const parts: string[] = [];
  if (p.kana) parts.push(p.kana);
  if (p.romaji) parts.push(p.romaji);
  if (p.pinyin) parts.push(p.pinyin);
  if (p.ipa) parts.push(p.ipa);
  if (parts.length === 0) return null;
  return (
    <Box>
      {parts.map((t, i) => (
        <React.Fragment key={i}>
          {i > 0 && <Text color="gray" dimColor>  ·  </Text>}
          <Text color="yellow">{t}</Text>
        </React.Fragment>
      ))}
    </Box>
  );
}

export function ResultCard({ result, displayFields, sectionWindow }: ResultCardProps): React.ReactElement {
  const f = result.fields;
  const show = (key: string): boolean => displayFields.includes(key);

  const allSections = buildSections(f, show);
  const total = allSections.length;
  const max = sectionWindow ? Math.max(1, sectionWindow.max) : total;
  const offset = sectionWindow
    ? Math.max(0, Math.min(sectionWindow.offset, Math.max(0, total - max)))
    : 0;
  const visible = sectionWindow ? allSections.slice(offset, offset + max) : allSections;
  const hiddenAbove = sectionWindow ? offset : 0;
  const hiddenBelow = sectionWindow ? Math.max(0, total - offset - visible.length) : 0;

  const lang = languageLabel(result.detectedLanguage);
  const tag = `${inputTypeLabel(result.inputType)}${lang ? ` · ${lang}` : ''}`;

  return (
    <Box flexDirection="column">
      <Box flexDirection="column">
        <Text bold>{result.input}</Text>
        {show('pronunciation') && f.pronunciation && (
          <PronunciationLine p={f.pronunciation} />
        )}
      </Box>

      {hiddenAbove > 0 && (
        <Box marginTop={1}>
          <Text color="gray" dimColor>↑ 上面还有 {hiddenAbove} 段（k/↑ 上滚 · g 顶部）</Text>
        </Box>
      )}

      {visible.map((s) => <React.Fragment key={s.key}>{s.node}</React.Fragment>)}

      {hiddenBelow > 0 && (
        <Box marginTop={1}>
          <Text color="gray" dimColor>↓ 下面还有 {hiddenBelow} 段（j/↓ 下滚 · G 底部）</Text>
        </Box>
      )}

      <Box marginTop={1}>
        <Text color="gray" dimColor>
          [{tag} · {result.meta.cached ? 'cached' : 'fresh'} · {result.meta.provider}/{result.meta.model}{sectionWindow && total > 0 ? ` · ${offset + 1}-${offset + visible.length}/${total}` : ''}]
        </Text>
      </Box>
    </Box>
  );
}
