'use client';

import React, { useState, useEffect } from 'react';
import { McpConnector } from '../../types/academics.types';
import { Icons } from '../AcademicsIcons';
import { academicsService } from '../../services/academics.service';

interface McpPluginsViewProps {
  connectors: McpConnector[];
  onToggleConnector: (id: string) => void;
  onOpenAiDrawerWithPrompt: (prompt: string) => void;
}

export function McpPluginsView({
  connectors,
  onToggleConnector,
  onOpenAiDrawerWithPrompt,
}: McpPluginsViewProps) {
  const [selectedConnector, setSelectedConnector] = useState<McpConnector | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Safe external redirect state (satisfies react-hooks/immutability)
  const [oauthRedirectUrl, setOauthRedirectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (oauthRedirectUrl) {
      window.location.assign(oauthRedirectUrl);
    }
  }, [oauthRedirectUrl]);

  const connectedList = connectors.filter((c) => c.isConnected);
  const filteredList = connectors.filter(
    (c) => filterCategory === 'All' || c.category === filterCategory,
  );

  // Handles real Google OAuth redirect or mock toggle
  const handleConnect = async (connectorId: string, isCurrentlyConnected: boolean) => {
    setErrorMessage('');

    // If already connected, disconnect it
    if (isCurrentlyConnected) {
      onToggleConnector(connectorId);
      return;
    }

    // Real OAuth flow for Gmail
    if (connectorId === 'gmail') {
      setConnectingId('gmail');
      try {
        const res = await academicsService.getGmailConnectUrl();
        if (res?.url) {
          // Triggers navigation via useEffect to satisfy React Compiler
          setOauthRedirectUrl(res.url);
          return;
        }
        setErrorMessage('Failed to obtain Google OAuth URL. Ensure campus-api is running.');
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Backend connection error';
        setErrorMessage(`OAuth Redirect Error: ${msg}. Check GOOGLE_GMAIL_CLIENT_ID in campus-api/.env.`);
      } finally {
        setConnectingId(null);
      }
      return;
    }

    // Toggle other connectors
    onToggleConnector(connectorId);
  };

  return (
    <div className="space-y-8">
      {/* Error Alert Banner */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <span>⚠️ {errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            className="text-rose-500 hover:text-rose-800 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0F1626]/95 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">
            Model Context Protocol
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
            MCP Servers &amp; Plugins
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Connect institutional tools and AI agents to work across your university data.
          </p>
        </div>
      </div>

      {/* Connected Active Dock (Notion AI style) */}
      <div className="bg-gradient-to-br from-slate-900 via-[#121933] to-indigo-950 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl shadow-slate-900/15 border border-slate-800">
        <div className="relative z-10 max-w-xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
            <Icons.Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Active Campus Intelligence Context</span>
          </div>
          <h3 className="text-2xl font-bold tracking-tight">
            Ask Atlas AI across all connected tools
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your agents currently monitor {connectedList.length} sources to auto-populate notices, assignments, and schedule updates.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {connectedList.map((c) => (
              <span
                key={c.id}
                onClick={() => setSelectedConnector(c)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-medium cursor-pointer transition"
              >
                <span>{c.icon}</span>
                <span>{c.name}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              </span>
            ))}
          </div>
        </div>
        <div className="absolute right-6 -bottom-10 opacity-10 text-9xl select-none pointer-events-none">
          ✦
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Communication', 'Productivity', 'Development', 'Academic LMS'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              filterCategory === cat
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-[#0F1626] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid of Connectors (ChatGPT style) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredList.map((item) => (
          <div
            key={item.id}
            className="bg-white/95 dark:bg-[#0F1626]/95 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800/90 shadow-xs hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-500/40 transition flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-[#131C31] border border-slate-100 dark:border-slate-800 flex items-center justify-center text-2xl shadow-xs">
                  {item.icon}
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                    item.isConnected
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.isConnected ? '✓ Connected' : 'Available'}
                </span>
              </div>

              <h4 className="font-bold text-slate-900 dark:text-white text-base">{item.name}</h4>
              <p className="text-[11px] text-slate-400 font-medium">By {item.developer}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">{item.description}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedConnector(item)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Inspect Details ↗
              </button>
              <button
                type="button"
                onClick={() => handleConnect(item.id, item.isConnected)}
                disabled={connectingId === item.id}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                  item.isConnected
                    ? 'bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-300'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                }`}
              >
                {connectingId === item.id
                  ? 'Redirecting...'
                  : item.isConnected
                    ? 'Disconnect'
                    : '+ Connect'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Detailed Inspector Modal */}
      {selectedConnector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0F1626] w-full max-w-xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-[#131C31] border border-slate-100 dark:border-slate-800 flex items-center justify-center text-3xl">
                  {selectedConnector.icon}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg leading-tight">
                    {selectedConnector.name}
                  </h3>
                  <p className="text-xs text-slate-400">By {selectedConnector.developer}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedConnector(null)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedConnector.description}
            </p>

            {/* Capabilities */}
            <div>
              <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                Capabilities
              </h5>
              <div className="flex flex-wrap gap-1.5">
                {selectedConnector.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium"
                  >
                    ✓ {cap}
                  </span>
                ))}
              </div>
            </div>

            {/* Sample AI Prompts */}
            <div>
              <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                Sample AI Prompts (Click to Run)
              </h5>
              <div className="space-y-2">
                {selectedConnector.samplePrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      onOpenAiDrawerWithPrompt(prompt);
                      setSelectedConnector(null);
                    }}
                    className="w-full text-left p-3 rounded-2xl bg-indigo-50/60 dark:bg-indigo-500/15 hover:bg-indigo-50 dark:hover:bg-indigo-500/25 border border-indigo-100/80 dark:border-indigo-500/30 text-xs text-indigo-900 dark:text-indigo-200 font-medium transition cursor-pointer flex items-center justify-between group"
                  >
                    <span>&quot;{prompt}&quot;</span>
                    <span className="text-indigo-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 text-sm">✦</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Connection Toggle Footer */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                {selectedConnector.isConnected
                  ? `Account: ${selectedConnector.connectedAccount || 'Active'}`
                  : 'Ready to authenticate with campus OAuth.'}
              </span>
              <button
                type="button"
                onClick={() => handleConnect(selectedConnector.id, selectedConnector.isConnected)}
                disabled={connectingId === selectedConnector.id}
                className={`px-5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                  selectedConnector.isConnected
                    ? 'bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-300'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                }`}
              >
                {connectingId === selectedConnector.id
                  ? 'Redirecting to Google...'
                  : selectedConnector.isConnected
                    ? 'Disconnect'
                    : 'Connect Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}