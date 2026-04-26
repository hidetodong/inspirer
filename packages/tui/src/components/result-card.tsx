import React from 'react';
import { Box, Text } from 'ink';
import type { LookupResult } from '@inspirer/core';
import { FieldSection } from './field-section.js';

export interface ResultCardProps {
  result: LookupResult;
  displayFields: string[];
}

export function ResultCard({ result, displayFields }: ResultCardProps): React.ReactElement {
  const f = result.fields;
  const show = (key: string): boolean => displayFields.includes(key);

  return (
    <Box flexDirection="column" borderStyle="round" paddingX={1}>
      <Box>
        <Text bold>{result.input}</Text>
        {show('pronunciation') && f.pronunciation?.ipa && (
          <Text>  {f.pronunciation.ipa}</Text>
        )}
        <Text color="gray">   [{result.inputType} · {result.detectedLanguage}]</Text>
      </Box>

      {show('senses') && f.senses.length > 0 && (
        <FieldSection title="释义">
          {f.senses.map((s, i) => (
            <Text key={i}>{s.pos ? `${s.pos} ` : ''}{s.definitionZh}</Text>
          ))}
        </FieldSection>
      )}

      {show('translationZh') && f.translationZh && (
        <FieldSection title="翻译">
          <Text>{f.translationZh}</Text>
        </FieldSection>
      )}

      {show('examples') && f.examples && f.examples.length > 0 && (
        <FieldSection title="例句">
          {f.examples.map((ex, i) => (
            <Box key={i} flexDirection="column">
              <Text>• {ex.text}</Text>
              <Text color="gray">  {ex.zh}</Text>
            </Box>
          ))}
        </FieldSection>
      )}

      {show('synonyms') && f.synonyms && f.synonyms.length > 0 && (
        <FieldSection title="同义词"><Text>{f.synonyms.join('、')}</Text></FieldSection>
      )}
      {show('antonyms') && f.antonyms && f.antonyms.length > 0 && (
        <FieldSection title="反义词"><Text>{f.antonyms.join('、')}</Text></FieldSection>
      )}
      {show('collocations') && f.collocations && f.collocations.length > 0 && (
        <FieldSection title="常见搭配"><Text>{f.collocations.join('、')}</Text></FieldSection>
      )}
      {show('etymology') && f.etymology && (
        <FieldSection title="词源"><Text>{f.etymology}</Text></FieldSection>
      )}
      {show('grammar') && f.grammar && (
        <FieldSection title="语法"><Text>{f.grammar}</Text></FieldSection>
      )}
      {show('cultural') && f.cultural && (
        <FieldSection title="文化/语境"><Text>{f.cultural}</Text></FieldSection>
      )}
      {show('mnemonic') && f.mnemonic && (
        <FieldSection title="助记"><Text>{f.mnemonic}</Text></FieldSection>
      )}
      {show('difficulty') && f.difficulty && (
        <FieldSection title="难度"><Text>{f.difficulty}</Text></FieldSection>
      )}

      <Box marginTop={1}>
        <Text color="gray" dimColor>
          [{result.meta.cached ? 'cached' : 'fresh'} · {result.meta.provider}/{result.meta.model}]
        </Text>
      </Box>
    </Box>
  );
}
