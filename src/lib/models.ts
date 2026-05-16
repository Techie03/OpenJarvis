export const NVIDIA_MODELS = [
  { id: 'meta/llama-3.1-70b-instruct',   label: 'Llama 3.1 70B (NVIDIA)',       ctx: 128000, speed: 'Fast'      },
  { id: 'meta/llama-3.1-8b-instruct',    label: 'Llama 3.1 8B (NVIDIA)',        ctx: 128000, speed: 'Ultra'     },
  { id: 'meta/llama-3.3-70b-instruct',   label: 'Llama 3.3 70B (NVIDIA)',       ctx: 128000, speed: 'Fast'      },
  { id: 'nvidia/llama-3.1-nemotron-70b-instruct', label: 'Nemotron 70B', ctx: 128000, speed: 'Fast' },
  { id: 'deepseek-ai/deepseek-r1',       label: 'DeepSeek R1 (NVIDIA)',         ctx: 128000,  speed: 'Moderate' },
];

export const NVIDIA_TOOLS_MODELS = [
  'meta/llama-3.1-70b-instruct',
  'meta/llama-3.3-70b-instruct',
  'nvidia/llama-3.1-nemotron-70b-instruct',
];

export function modelSupportsTools(modelId: string) {
  return NVIDIA_TOOLS_MODELS.includes(modelId);
}

export function estimateCost(model: string, promptTokens: number, completionTokens: number) {
  return 0; // Nvidia NIM pricing varies
}
