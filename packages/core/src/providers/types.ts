import type { ZodTypeAny } from 'zod';
import type { InputType } from '../schema/fields.js';

export interface LLMProvider {
  id: string;
  defaultModel: string;
  query(args: {
    input: string;
    inputType: InputType;
    schema: ZodTypeAny;
    model?: string;
  }): Promise<{ data: unknown; modelUsed: string }>;
}
