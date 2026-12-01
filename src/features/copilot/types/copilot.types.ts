export type CopilotAttachmentKind =
  | 'image'
  | 'video'
  | 'document'
  | 'code'
  | 'audio'
  | 'file';

export interface CopilotAttachment {
  id: string;
  name: string;
  mimeType: string;
  kind: CopilotAttachmentKind;
  size: number;
  previewUrl?: string;
  dataUrlOrBase64?: string;
  extractedText?: string;
  durationSec?: number;
  createdAt: string;
  threadTitle?: string;
}

export interface AgentStep {
  agentName: string;
  action: string;
  status: 'pending' | 'running' | 'completed';
  resultSnippet?: string;
}

export interface CopilotCitationItem {
  id: string;
  title: string;
  sourceType: string;
  summary: string;
  route?: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  agentSteps?: AgentStep[];
  citations?: string[];
  citationDetails?: CopilotCitationItem[];
  suggestedFollowUps?: string[];
  attachments?: CopilotAttachment[];
  activeModel?: string;
  clarityApplied?: string;
  isError?: boolean;
}

export interface BookmarkedCopilotItem {
  id: string;
  question: string;
  answer: string;
  savedAt: string;
  citations?: string[];
  actedLabel?: string;
}

export interface CopilotFolder {
  id: string;
  name: string;
  createdAt: string;
}

export interface CopilotSavedThread {
  id: string;
  title: string;
  folderId: string | null;
  pinned: boolean;
  updatedAt: string;
  messages: CopilotMessage[];
}

export interface ScheduledPromptTask {
  id: string;
  title: string;
  prompt: string;
  cadence: 'Daily' | 'Weekdays' | 'Weekly' | 'Exam Prep';
  enabled: boolean;
  lastRunAt?: string;
}

export interface ExampleStarter {
  id?: string;
  text: string;
  category: string;
  domain: string;
  source?: 'telemetry' | 'ai' | 'workspace';
}

export type CopilotProviderId =
  | 'system'
  | 'gemini'
  | 'groq'
  | 'huggingface'
  | 'openai'
  | 'local';

export interface CopilotModelCatalogItem {
  id: string;
  label: string;
  provider: CopilotProviderId;
  badge: string;
  supportsVision: boolean;
  description: string;
}
