'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  FolderSync,
  GitBranch,
  HardDrive,
  Mail,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unplug,
} from 'lucide-react';
import { toast } from 'sonner';
import type { McpConnector } from '../../types/academics.types';
import { useAcademicsWorkspace } from '../../hooks/useAcademicsWorkspace';

export function McpPluginsView() {
  const {
    connectors,
    toggleConnector,
    handleFullInboxSync,
    runDriveSyncNow,
    openAiDrawerWithPrompt,
  } = useAcademicsWorkspace();

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedConnector, setSelectedConnector] = useState<McpConnector | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleConnectors = connectors.filter(
    (c) => categoryFilter === 'All' || c.category === categoryFilter,
  );

  const renderIcon = (id: string) => {
    if (id === 'gmail') return <Mail className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
    if (id === 'gdrive') {
      return <HardDrive className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
    }
    if (id === 'github') return <GitBranch className="w-5 h-5 text-slate-800 dark:text-white" />;
    return <PlugZap className="w-5 h-5 text-emerald-600" />;
  };

  const handleSyncAction = async (id: string) => {
    setBusyId(id);
    try {
      if (id === 'gmail') {
        const res = await handleFullInboxSync();
        if (res?.success) {
          toast.success(
            `30-day Gmail sync complete (${res.scanned ?? 0} messages checked).`,
          );
        } else {
          toast.error('Connect your institutional Gmail first.');
        }
      } else if (id === 'gdrive') {
        await runDriveSyncNow();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-emerald-200/80 dark:border-emerald-500/25 bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-[#0C211E] dark:via-[#0F1626] dark:to-[#111C2E] p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified Institutional MCP Connectors
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Academic Sync &amp; Developer MCPs
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Two official Google Workspace academic pipelines (<strong>Gmail Campus Sync</strong> &amp;{' '}
            <strong>Google Drive Academic Sync</strong> — strictly locked to your verified university email domain) plus{' '}
            <strong>GitHub Education</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-[#131C31] border border-emerald-200 dark:border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Domain Lock Enforced
          </span>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['All', 'Communication', 'Productivity', 'Development'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-4 py-1.5 text-xs font-semibold rounded-full transition cursor-pointer shrink-0 ${
              categoryFilter === cat
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white dark:bg-[#0F1626] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Strict 3 Real Connectors Grid (2 Google Institutional + 1 GitHub) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {visibleConnectors.map((conn) => (
          <div
            key={conn.id}
            className="bg-white dark:bg-[#0F1626] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-700 flex items-center justify-center">
                  {renderIcon(conn.id)}
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    conn.isConnected
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {conn.isConnected ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" /> Connected
                    </>
                  ) : (
                    'Not Connected'
                  )}
                </span>
              </div>

              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  {conn.name}
                </h3>
                <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {conn.developer}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  {conn.description}
                </p>
              </div>

              {conn.connectedAccount ? (
                <div className="px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 font-medium truncate">
                  Verified: {conn.connectedAccount}
                </div>
              ) : conn.expectedDomains && conn.expectedDomains.length > 0 && conn.id !== 'github' ? (
                <div className="px-3 py-2 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                  Requires university domain: @{conn.expectedDomains.join(', @')}
                </div>
              ) : null}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedConnector(conn)}
                className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 cursor-pointer"
              >
                Inspect Details ↗
              </button>

              <div className="flex items-center gap-2">
                {conn.isConnected && (conn.id === 'gmail' || conn.id === 'gdrive') && (
                  <button
                    type="button"
                    disabled={busyId === conn.id}
                    onClick={() => handleSyncAction(conn.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {conn.id === 'gmail' ? (
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${busyId === conn.id ? 'animate-spin' : ''}`}
                      />
                    ) : (
                      <FolderSync className="w-3.5 h-3.5" />
                    )}
                    Sync Now
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => toggleConnector(conn.id)}
                  className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    conn.isConnected
                      ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-100'
                      : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90'
                  }`}
                >
                  {conn.isConnected ? (
                    <>
                      <Unplug className="w-3.5 h-3.5" /> Disconnect
                    </>
                  ) : (
                    '+ Connect'
                  )}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Connector Details Modal */}
      {selectedConnector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0F1626] rounded-3xl w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-slate-50 dark:bg-[#131C31] flex items-center justify-center">
                  {renderIcon(selectedConnector.id)}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    {selectedConnector.name}
                  </h3>
                  <p className="text-xs text-slate-500">{selectedConnector.developer}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedConnector(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Capabilities
              </p>
              <ul className="space-y-1.5">
                {selectedConnector.capabilities.map((cap, idx) => (
                  <li key={idx} className="text-xs text-slate-600 dark:text-slate-300 flex gap-2">
                    <span className="text-emerald-500 font-bold">✓</span> {cap}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Quick Atlas AI Prompts
              </p>
              <div className="flex flex-col gap-1.5">
                {selectedConnector.samplePrompts.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      openAiDrawerWithPrompt(p);
                      setSelectedConnector(null);
                    }}
                    className="text-left text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131C31] hover:bg-emerald-50 dark:hover:bg-emerald-500/15 text-slate-700 dark:text-slate-200 flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
