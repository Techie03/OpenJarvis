export const GROQ_MODELS = [
  { id: 'llama-3.3-70b-versatile',   label: 'Llama 3.3 70B',       ctx: 128000, speed: 'Fast'      },
  { id: 'llama3-groq-70b-8192-tool-use-preview', label: 'Llama 3 70B Tools', ctx: 8192, speed: 'Fast' },
  { id: 'llama-3.1-8b-instant',      label: 'Llama 3.1 8B',        ctx: 128000, speed: 'Ultra'     },
  { id: 'mixtral-8x7b-32768',        label: 'Mixtral 8x7B',        ctx: 32768,  speed: 'Fast'      },
  { id: 'gemma2-9b-it',              label: 'Gemma 2 9B',          ctx: 8192,   speed: 'Ultra'     },
  { id: 'llama-3.2-90b-vision-preview', label: 'Llama 3.2 90B Vision', ctx: 128000, speed: 'Fast' },
  { id: 'deepseek-r1-distill-llama-70b', label: 'DeepSeek R1 70B',  ctx: 64000,  speed: 'Moderate' },
  { id: 'qwen-qwq-32b',              label: 'Qwen QwQ 32B',        ctx: 32768,  speed: 'Moderate'  },
];

export const GROQ_TOOLS_MODELS = [
  'llama-3.3-70b-versatile',
  'llama3-groq-70b-8192-tool-use-preview',
  'mixtral-8x7b-32768',
];

export function modelSupportsTools(modelId: string) {
  return GROQ_TOOLS_MODELS.includes(modelId);
}

export const GROQ_PRICING: Record<string, { input: number; output: number }> = {
  'llama-3.3-70b-versatile':    { input: 0.59,  output: 0.79  },
  'llama3-groq-70b-8192-tool-use-preview': { input: 0.89, output: 0.89 },
  'llama-3.1-8b-instant':       { input: 0.05,  output: 0.08  },
  'mixtral-8x7b-32768':         { input: 0.24,  output: 0.24  },
  'gemma2-9b-it':               { input: 0.20,  output: 0.20  },
  'deepseek-r1-distill-llama-70b': { input: 0.75, output: 0.99 },
  'qwen-qwq-32b':               { input: 0.29,  output: 0.39  },
};

export function estimateCost(model: string, promptTokens: number, completionTokens: number) {
  const p = GROQ_PRICING[model];
  if (!p) return 0;
  return (promptTokens / 1_000_000) * p.input + (completionTokens / 1_000_000) * p.output;
}
