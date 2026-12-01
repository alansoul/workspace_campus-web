import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AppLauncher } from '../../src/components/layout/AppLauncher';
import { CopilotPromptBox } from '../../src/features/copilot/ui/components/CopilotPromptBox';
import { AiConfigModal } from '../../src/features/copilot/ui/components/AiConfigModal';

vi.mock('next/navigation', () => ({
  usePathname: () => '/copilot',
}));

describe('Atlas Copilot Web Enhancements', () => {
  it('renders 9-box AppLauncher with Atlas AI branding', () => {
    render(<AppLauncher userRole="STUDENT" />);
    const trigger = screen.getByRole('button', { name: /Workspace App Switcher/i });
    fireEvent.click(trigger);

    expect(screen.getByText('Atlas AI')).toBeInTheDocument();
    expect(screen.queryByText('Mochi AI')).not.toBeInTheDocument();
  });

  it('eliminates dual-cursor overlay in CopilotPromptBox and exposes Voice/Talk/Upload controls', () => {
    const onAddFiles = vi.fn();
    const { container } = render(
      <CopilotPromptBox
        inputPrompt=""
        setInputPrompt={() => {}}
        typedPlaceholder="Ask Atlas anything..."
        onSubmit={() => {}}
        isLoading={false}
        writingStyle="balanced"
        setWritingStyle={() => {}}
        includeCitations={true}
        setIncludeCitations={() => {}}
        attachedContext=""
        onClearContext={() => {}}
        onOpenAttachPopover={() => {}}
        attachments={[]}
        onAddFiles={onAddFiles}
        onRemoveAttachment={() => {}}
        onToggleVoiceMic={() => {}}
        onToggleTalkMode={() => {}}
      />,
    );

    // Zero secondary fake blinking cursor element
    expect(container.querySelector('.animate-cursor')).toBeNull();
    expect(screen.getByPlaceholderText('Ask Atlas anything...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Dictate prompt by voice/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Talk/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cite Sources/i })).toBeInTheDocument();
  });

  it('displays specific selectable AI models inside AiConfigModal', () => {
    render(
      <AiConfigModal
        isOpen={true}
        onClose={() => {}}
        selectedModel="gemini"
        selectedModelId="gemini-2.5-flash"
        currentKey=""
        onSave={() => {}}
      />,
    );

    expect(screen.getByText('Gemini 2.5 Flash')).toBeInTheDocument();
    expect(screen.getByText('Gemini 2.5 Pro')).toBeInTheDocument();
    expect(screen.getByText('1. Select Engine Provider')).toBeInTheDocument();
    expect(screen.getByText(/2\. Choose Specific Model/i)).toBeInTheDocument();
  });
});
