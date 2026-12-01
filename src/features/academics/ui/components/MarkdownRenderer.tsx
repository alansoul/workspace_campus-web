'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
}

function CodeBlock({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const language = match ? match[1] : '';
  const codeString = String(children).replace(/\n$/, '');

  const handleCopy = async () => {
    await navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative my-3.5 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-700/70 bg-[#0F172A] shadow-sm font-mono text-[12px]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#1E293B] border-b border-slate-700/60 text-slate-300">
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-lg hover:bg-slate-700/70 text-slate-200 hover:text-white transition cursor-pointer"
        >
          {copied ? '✓ Copied!' : '📋 Copy code'}
        </button>
      </div>
      <div className="p-4 overflow-x-auto text-slate-100 leading-relaxed font-mono">
        <code>{children}</code>
      </div>
    </div>
  );
}

interface CodeComponentProps extends React.HTMLAttributes<HTMLElement> {
  inline?: boolean;
  node?: unknown;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none text-slate-800 dark:text-slate-100 leading-relaxed wrap-break-word">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ inline, className, children, ...props }: CodeComponentProps) {
            if (!inline && (className || String(children).includes('\n'))) {
              return <CodeBlock className={className}>{children}</CodeBlock>;
            }
            return (
              <code
                className="px-1.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-500/20 text-purple-800 dark:text-purple-200 font-mono text-[12px] font-semibold border border-purple-200/70 dark:border-purple-500/30"
                {...props}
              >
                {children}
              </code>
            );
          },
          h1({ children }) {
            return (
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white mt-4 mb-2.5 first:mt-0 pb-1.5 border-b border-slate-200/70 dark:border-slate-800">
                {children}
              </h1>
            );
          },
          h2({ children }) {
            return (
              <h2 className="text-[15.5px] font-bold tracking-tight text-slate-900 dark:text-white mt-4 mb-2 first:mt-0">
                {children}
              </h2>
            );
          },
          h3({ children }) {
            return (
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-3 mb-1.5 first:mt-0">
                {children}
              </h3>
            );
          },
          p({ children }) {
            return (
              <p className="mb-3 last:mb-0 text-[14px] leading-[1.68] text-slate-700 dark:text-slate-200">
                {children}
              </p>
            );
          },
          ul({ children }) {
            return (
              <ul className="list-disc pl-5 mb-3 space-y-1.5 text-[14px] text-slate-700 dark:text-slate-200">
                {children}
              </ul>
            );
          },
          ol({ children }) {
            return (
              <ol className="list-decimal pl-5 mb-3 space-y-1.5 text-[14px] text-slate-700 dark:text-slate-200">
                {children}
              </ol>
            );
          },
          li({ children }) {
            return <li className="leading-relaxed">{children}</li>;
          },
          strong({ children }) {
            return <strong className="font-bold text-slate-950 dark:text-white">{children}</strong>;
          },
          em({ children }) {
            return <em className="italic text-slate-800 dark:text-slate-100">{children}</em>;
          },
          hr() {
            return <hr className="my-4 border-slate-200/80 dark:border-slate-800" />;
          },
          a({ href, children }) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-purple-600 dark:text-purple-400 underline decoration-purple-400/50 underline-offset-2 hover:text-purple-700 dark:hover:text-purple-300"
              >
                {children}
              </a>
            );
          },
          table({ children }) {
            return (
              <div className="overflow-x-auto my-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 shadow-2xs">
                <table className="w-full text-left border-collapse text-[13px]">{children}</table>
              </div>
            );
          },
          thead({ children }) {
            return (
              <thead className="bg-slate-50/90 dark:bg-slate-800/75 border-b border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 font-semibold">
                {children}
              </thead>
            );
          },
          tbody({ children }) {
            return <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">{children}</tbody>;
          },
          tr({ children }) {
            return (
              <tr className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                {children}
              </tr>
            );
          },
          th({ children }) {
            return (
              <th className="px-3.5 py-2.5 text-xs font-bold tracking-wide text-slate-700 dark:text-slate-200">
                {children}
              </th>
            );
          },
          td({ children }) {
            return (
              <td className="px-3.5 py-2.5 text-slate-700 dark:text-slate-300 align-top">
                {children}
              </td>
            );
          },
          blockquote({ children }) {
            return (
              <blockquote className="border-l-3 border-purple-500 bg-purple-50/40 dark:bg-purple-500/10 rounded-r-xl px-3.5 py-2.5 my-3 text-slate-700 dark:text-slate-200 italic">
                {children}
              </blockquote>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
