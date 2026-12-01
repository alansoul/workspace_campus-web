import { axiosInstance } from '@/lib/api';
import {
  AgentStep,
  CopilotAttachment,
  CopilotCitationItem,
  CopilotModelCatalogItem,
  ExampleStarter,
} from '../types/copilot.types';

export interface CopilotQueryOptions {
  citations?: boolean;
  model?: string;
  provider?: 'system' | 'gemini' | 'groq' | 'openai' | 'local' | 'huggingface';
  userApiKey?: string;
  writingStyle?: string;
  personality?: string;
  persona?: string;
  attachedContext?: string;
  attachments?: CopilotAttachment[];
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface CopilotResponse {
  content: string;
  agentSteps: AgentStep[];
  citations: string[];
  citationDetails?: CopilotCitationItem[];
  suggestedFollowUps: string[];
  activeModel?: string;
  clarityApplied?: string;
  quotaExceeded?: boolean;
  quotaRemaining?: number;
}

export const COPILOT_MODEL_CATALOG: CopilotModelCatalogItem[] = [
  {
    id: 'auto',
    label: 'Northstar Auto Cascade',
    provider: 'system',
    badge: 'Smart Route',
    supportsVision: true,
    description: 'Routes cleanly across server Gemini, Groq & HF engines with 20 free daily runs.',
  },
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    provider: 'gemini',
    badge: 'Vision + Docs',
    supportsVision: true,
    description: 'Fast multimodal reasoning for images, PDFs, video frames, and code.',
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    provider: 'gemini',
    badge: 'Deep Reasoning',
    supportsVision: true,
    description: 'Flagship analytical accuracy for complex architecture, proofs, and synthesis.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    provider: 'gemini',
    badge: 'Low Latency',
    supportsVision: true,
    description: 'Lightweight multimodal campus engine tuned for instant responses.',
  },
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    provider: 'gemini',
    badge: 'Balanced',
    supportsVision: true,
    description: 'Fast structured assistant for university coursework and technical Q&A.',
  },
  {
    id: 'gemini-2.0-flash',
    label: 'Gemini 2.0 Flash',
    provider: 'gemini',
    badge: 'Stable',
    supportsVision: true,
    description: 'Dependable multimodal engine for everyday study & problem solving.',
  },
  {
    id: 'llama-3.3-70b-versatile',
    label: 'Llama 3.3 70B Versatile',
    provider: 'groq',
    badge: 'Groq LPU',
    supportsVision: false,
    description: 'High-accuracy open model running on ultra-fast Groq hardware.',
  },
  {
    id: 'llama-3.1-8b-instant',
    label: 'Llama 3.1 8B Instant',
    provider: 'groq',
    badge: 'Instant',
    supportsVision: false,
    description: 'Sub-second generation for crisp bullet takeaways and flashcards.',
  },
  {
    id: 'deepseek-r1-distill-llama-70b',
    label: 'DeepSeek R1 Distill 70B',
    provider: 'groq',
    badge: 'Reasoning',
    supportsVision: false,
    description: 'Structured step-by-step math, debugging & STEM analysis on Groq.',
  },
  {
    id: 'Qwen/Qwen2.5-7B-Instruct',
    label: 'Qwen 2.5 7B Instruct',
    provider: 'huggingface',
    badge: 'Open Weights',
    supportsVision: false,
    description: 'Pre-configured Hugging Face serverless router model.',
  },
  {
    id: 'meta-llama/Llama-3.2-3B-Instruct',
    label: 'Llama 3.2 3B Instruct',
    provider: 'huggingface',
    badge: 'Lightweight',
    supportsVision: false,
    description: 'Compact serverless model for fast factual answers.',
  },
  {
    id: 'gpt-4o-mini',
    label: 'GPT-4o Mini',
    provider: 'openai',
    badge: 'Vision + Text',
    supportsVision: true,
    description: 'Compact multimodal OpenAI engine with vision & crisp Markdown.',
  },
  {
    id: 'gpt-4o',
    label: 'GPT-4o',
    provider: 'openai',
    badge: 'Flagship',
    supportsVision: true,
    description: 'Flagship OpenAI omni model for synthesis, diagrams, and code.',
  },
  {
    id: 'llama3.2',
    label: 'Ollama Local (Llama 3.2)',
    provider: 'local',
    badge: 'Offline 100%',
    supportsVision: false,
    description: 'Private on-device inference via localhost:11434 Ollama runtime.',
  },
];

export const copilotService = {
  async fetchDynamicSuggestions(opts?: {
    focus?: string;
    seed?: string | number;
    mode?: 'telemetry' | 'ai';
  }): Promise<{ suggestions: ExampleStarter[]; source: string }> {
    try {
      const params = new URLSearchParams();
      if (opts?.focus) params.set('focus', opts.focus);
      if (opts?.seed !== undefined) params.set('seed', String(opts.seed));
      if (opts?.mode) params.set('mode', opts.mode);
      const { data } = await axiosInstance.get<{ suggestions: ExampleStarter[]; source: string }>(
        `/copilot/suggestions?${params.toString()}`,
      );
      return data;
    } catch {
      return { suggestions: [], source: 'client-telemetry' };
    }
  },

  async fetchModelCatalog(): Promise<CopilotModelCatalogItem[]> {
    try {
      const { data } = await axiosInstance.get<{ models: CopilotModelCatalogItem[] }>('/copilot/models');
      return data.models?.length ? data.models : COPILOT_MODEL_CATALOG;
    } catch {
      return COPILOT_MODEL_CATALOG;
    }
  },

  async queryCopilot(
    message: string,
    options?: CopilotQueryOptions,
    provider: 'system' | 'gemini' | 'groq' | 'openai' | 'local' | 'huggingface' = 'system',
    userApiKey?: string,
  ): Promise<CopilotResponse> {
    if (provider === 'local') {
      const localModel =
        options?.model && !options.model.startsWith('gemini-') && options.model !== 'auto'
          ? options.model
          : 'llama3.2';
      try {
        const attachmentNotes = (options?.attachments || [])
          .map((a) => `[Attached: ${a.name} (${a.mimeType})]\n${a.extractedText || ''}`)
          .join('\n\n');
        const fullPrompt = [
          options?.attachedContext ? `Academic Context:\n${options.attachedContext}` : '',
          attachmentNotes,
          message,
        ]
          .filter(Boolean)
          .join('\n\n');

        const localRes = await fetch('http://localhost:11434/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: localModel,
            messages: [
              {
                role: 'system',
                content:
                  `You are Atlas AI Copilot (Clarity mode: ${options?.writingStyle || 'balanced'}). Answer in clean GitHub-Flavored Markdown with clear headings, tables where appropriate, and concise accuracy.`,
              },
              ...(options?.history || []).slice(-6),
              { role: 'user', content: fullPrompt },
            ],
            stream: false,
          }),
        });

        if (!localRes.ok) throw new Error('Ollama Offline');
        const data = await localRes.json();
        return {
          content: data.message?.content || 'Local response processed.',
          activeModel: localModel,
          clarityApplied: options?.writingStyle || 'balanced',
          agentSteps: [
            {
              agentName: 'Local Edge Engine',
              action: `Executed privately via Ollama (${localModel})`,
              status: 'completed',
              resultSnippet: '100% Zero Cloud Inference',
            },
          ],
          citations: (options?.attachments || []).map((a) => `Uploaded File: ${a.name}`),
          suggestedFollowUps: [
            'Summarize the key takeaway into 3 bullet points',
            'Generate a revision quiz from this answer',
          ],
          quotaRemaining: 9999,
        };
      } catch {
        return {
          content:
            `⚠️ **Local Ollama Not Detected on \`localhost:11434\`**\n\nTo run Atlas completely offline:\n1. Install [Ollama](https://ollama.com)\n2. Run \`ollama run ${localModel}\`\n\nOr switch back to **Northstar Cloud** / **Google Gemini** in the top Model selector!`,
          agentSteps: [
            {
              agentName: 'Local Edge Check',
              action: 'Probed http://localhost:11434/api/chat',
              status: 'completed',
              resultSnippet: 'No local runtime found',
            },
          ],
          citations: [],
          suggestedFollowUps: [
            'Switch to Northstar Auto Cascade',
            'Configure Google Gemini BYOK',
          ],
          quotaRemaining: 9999,
        };
      }
    }

    const sanitizedAttachments = (options?.attachments || []).map((att) => ({
      name: att.name,
      mimeType: att.mimeType,
      kind: att.kind,
      size: att.size,
      dataUrlOrBase64: att.dataUrlOrBase64,
      extractedText: att.extractedText,
    }));

    const { data } = await axiosInstance.post<CopilotResponse>('/copilot/chat', {
      message,
      history: options?.history,
      options: {
        citations: options?.citations,
        model: options?.model,
        provider,
        userApiKey,
        writingStyle: options?.writingStyle,
        personality: options?.personality,
        persona: options?.persona,
        attachedContext: options?.attachedContext,
        attachments: sanitizedAttachments.length ? sanitizedAttachments : undefined,
      },
    });
    return data;
  },
};
