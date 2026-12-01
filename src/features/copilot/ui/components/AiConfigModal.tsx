'use client';

import React, { useState } from 'react';
import {
  Check,
  Cpu,
  Eye,
  KeyRound,
  Server,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useMochiConfig } from '../../hooks/useMochiConfig';
import { COPILOT_MODEL_CATALOG } from '../../services/copilot.service';
import {
  CopilotModelCatalogItem,
  CopilotProviderId,
} from '../../types/copilot.types';
import { MochiCustomizationPanel } from './MochiCustomizationPanel';

interface AiConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedModel: CopilotProviderId;
  selectedModelId: string;
  modelCatalog?: CopilotModelCatalogItem[];
  currentKey: string;
  onSave: (provider: CopilotProviderId, key: string, modelId?: string) => void;
}

const PROVIDERS: Array<{
  id: CopilotProviderId;
  title: string;
  badge: string;
  badgeColor: string;
  desc: string;
  keyLabel?: string;
  keyPlaceholder?: string;
}> = [
  {
    id: 'system',
    title: 'Northstar Cloud',
    badge: 'Auto Cascade',
    badgeColor: 'text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-500/20',
    desc: 'Campus cluster cascade across Gemini, Groq & Hugging Face (20 free/day).',
  },
  {
    id: 'gemini',
    title: 'Google Gemini',
    badge: 'Multimodal',
    badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-500/20',
    desc: 'Supports Vision, Video frames, PDFs, Audio & deep reasoning via your AIza key.',
    keyLabel: 'Google AI Studio Key (optional if server key set)',
    keyPlaceholder: 'AIzaSy...',
  },
  {
    id: 'groq',
    title: 'Groq Cloud',
    badge: 'Ultra Fast',
    badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-500/20',
    desc: 'Sub-second Llama 3.3 70B & DeepSeek-R1 LPU inference.',
    keyLabel: 'Groq API Key',
    keyPlaceholder: 'gsk_...',
  },
  {
    id: 'huggingface',
    title: 'Hugging Face',
    badge: 'Open Weights',
    badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-500/20',
    desc: 'Qwen 2.5 & Llama 3.2 serverless inference with optional HF token.',
    keyLabel: 'Hugging Face Access Token (Optional)',
    keyPlaceholder: 'hf_...',
  },
  {
    id: 'openai',
    title: 'OpenAI GPT',
    badge: 'Omni BYOK',
    badgeColor: 'text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-500/20',
    desc: 'GPT-4o & GPT-4o Mini vision + structured markdown via your OpenAI key.',
    keyLabel: 'OpenAI API Key',
    keyPlaceholder: 'sk-...',
  },
  {
    id: 'local',
    title: 'Local AI (Ollama)',
    badge: 'Offline 100%',
    badgeColor: 'text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-700',
    desc: '100% private on-device inference via localhost:11434 Ollama runtime.',
  },
];

export function AiConfigModal({
  isOpen,
  onClose,
  selectedModel,
  selectedModelId,
  modelCatalog = COPILOT_MODEL_CATALOG,
  currentKey,
  onSave,
}: AiConfigModalProps) {
  const [activeTab, setActiveTab] = useState<'engine' | 'companion'>('engine');
  const [localModel, setLocalModel] = useState<CopilotProviderId>(selectedModel);
  const [localModelId, setLocalModelId] = useState<string>(selectedModelId || 'auto');
  const [localKey, setLocalKey] = useState(currentKey);
  const [customTag, setCustomTag] = useState('');
  const [isTestingOllama, setIsTestingOllama] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<string | null>(null);

  const {
    config: mochiConfig,
    updateConfig: updateMochiConfig,
    applyPreset,
    applyAtlasPreset,
    resetConfig: resetMochiConfig,
  } = useMochiConfig();

  if (!isOpen) return null;

  const providerModels = modelCatalog.filter((m) => m.provider === localModel);

  const handleSelectProvider = (provider: CopilotProviderId) => {
    setLocalModel(provider);
    const matching = modelCatalog.find((m) => m.provider === provider);
    if (matching) {
      setLocalModelId(matching.id);
    }
  };

  const testOllamaConnection = async () => {
    setIsTestingOllama(true);
    setOllamaStatus(null);
    try {
      const res = await fetch('http://localhost:11434/api/tags');
      if (res.ok) {
        const data = await res.json();
        const names = (data.models || []).map((m: { name: string }) => m.name).slice(0, 3);
        setOllamaStatus(
          names.length
            ? `✓ Connected! Installed: ${names.join(', ')}`
            : '✓ Connected to Ollama on localhost:11434!',
        );
      } else {
        setOllamaStatus('✕ Ollama responded with an unexpected status.');
      }
    } catch {
      setOllamaStatus('✕ Not detected on localhost:11434. Start Ollama first.');
    } finally {
      setIsTestingOllama(false);
    }
  };

  const activeProviderMeta = PROVIDERS.find((p) => p.id === localModel);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#0f1628] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-linear-to-r from-slate-50 via-purple-50/40 to-white dark:from-[#121a30] dark:via-[#181632] dark:to-[#0f1628] border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-300 flex items-center justify-center">
              <Cpu className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                AI Model Engine &amp; Atlas Studio
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose your inference provider, exact model, BYOK keys, or 3D Atlas styling
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Configuration"
            className="p-2 rounded-full text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 pb-2 bg-slate-50/70 dark:bg-[#0c1222] border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setActiveTab('engine')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                activeTab === 'engine'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Engines &amp; Models</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('companion')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                activeTab === 'companion'
                  ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-500" />
              <span>Atlas 3D Companion</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {activeTab === 'companion' ? (
            <MochiCustomizationPanel
              config={mochiConfig}
              onUpdate={updateMochiConfig}
              onApplyPreset={applyPreset}
              onApplyAtlasPreset={applyAtlasPreset}
              onReset={resetMochiConfig}
            />
          ) : (
            <>
              {/* Step 1: Select Provider Engine */}
              <div className="space-y-2.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  1. Select Engine Provider
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PROVIDERS.map((p) => {
                    const active = localModel === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectProvider(p.id)}
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                          active
                            ? 'border-purple-500 bg-purple-50/70 dark:bg-purple-500/15 ring-2 ring-purple-500/20'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">
                            {p.title}
                          </span>
                          <span
                            className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${p.badgeColor}`}
                          >
                            {p.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          {p.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Select Exact Model within Engine */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    2. Choose Specific Model ({activeProviderMeta?.title})
                  </label>
                  <span className="text-[10.5px] font-semibold text-purple-600 dark:text-purple-400">
                    Active: {localModelId}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {providerModels.map((model) => {
                    const selected = localModelId === model.id;
                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => setLocalModelId(model.id)}
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                          selected
                            ? 'border-purple-500 bg-purple-50/60 dark:bg-purple-500/15'
                            : 'border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {model.label}
                            </span>
                            <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {model.badge}
                            </span>
                            {model.supportsVision && (
                              <span
                                title="Supports Photo, PDF & Video frame analysis"
                                className="inline-flex items-center gap-0.5 text-[9.5px] font-semibold px-1.5 py-0.5 rounded-md bg-sky-50 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300"
                              >
                                <Eye className="w-2.5 h-2.5" />
                                Vision
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                            {model.description}
                          </p>
                        </div>
                        {selected && (
                          <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Custom model tag override (e.g. Ollama custom pull or new Gemini/HF ID) */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    placeholder={`Optional custom model ID (e.g. ${
                      localModel === 'local'
                        ? 'qwen2.5:14b'
                        : localModel === 'gemini'
                          ? 'gemini-2.5-pro'
                          : 'llama-3.3-70b-versatile'
                    })`}
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 font-mono focus:outline-none focus:border-purple-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customTag.trim()) {
                        setLocalModelId(customTag.trim());
                        setCustomTag('');
                      }
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Use ID
                  </button>
                </div>
              </div>

              {/* Step 3: Local Ollama Probe or BYOK API Key */}
              {localModel === 'local' && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      <Server className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      <span>Ollama Local Connection Check</span>
                    </div>
                    <button
                      type="button"
                      onClick={testOllamaConnection}
                      disabled={isTestingOllama}
                      className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:text-purple-800 cursor-pointer"
                    >
                      {isTestingOllama ? 'Probing...' : 'Test localhost:11434'}
                    </button>
                  </div>
                  {ollamaStatus && (
                    <p
                      className={`text-xs font-medium ${
                        ollamaStatus.startsWith('✓') ? 'text-emerald-600' : 'text-rose-500'
                      }`}
                    >
                      {ollamaStatus}
                    </p>
                  )}
                </div>
              )}

              {activeProviderMeta?.keyLabel && (
                <div className="space-y-2 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                    <span>{activeProviderMeta.keyLabel}</span>
                  </label>
                  <input
                    type="password"
                    value={localKey}
                    onChange={(e) => setLocalKey(e.target.value)}
                    placeholder={activeProviderMeta.keyPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 focus:outline-none font-mono"
                  />
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Stored locally in your browser. Never saved unencrypted on campus DB.</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-[#0c1222] border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            {activeTab === 'companion' ? 'Done' : 'Cancel'}
          </button>
          {activeTab === 'engine' && (
            <button
              type="button"
              onClick={() => onSave(localModel, localKey, localModelId)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-slate-900 dark:bg-purple-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-purple-500 transition shadow-sm cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-purple-300 dark:text-purple-100" />
              Save Engine &amp; Model
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
