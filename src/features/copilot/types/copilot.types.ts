import React from 'react';

export interface AgentStep {
  agentName: string;
  action: string;
  status: 'pending' | 'running' | 'completed';
  resultSnippet?: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  agentSteps?: AgentStep[];
  citations?: string[];
  suggestedFollowUps?: string[];
  actedAnimation?: {
    id: string;
    name: string;
    icon: string;
  };
}

export interface BookmarkedCopilotItem {
  id: string;
  question: string;
  answer: string;
  savedAt: string;
  actedLabel?: string;
}

export interface ExampleStarter {
  title: string;
  description?: string;
  icon: React.ElementType;
  category: string;
}
