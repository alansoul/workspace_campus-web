'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  GraduationCap,
  Heart,
  Search,
  Smile,
  Sparkles,
  ThumbsUp,
  X,
} from 'lucide-react';

interface EmojiEntry {
  char: string;
  keywords: string;
  category: Exclude<EmojiCategoryId, 'recent'>;
}

type EmojiCategoryId =
  | 'recent'
  | 'smileys'
  | 'gestures'
  | 'hearts'
  | 'campus'
  | 'symbols';

const RECENT_STORAGE_KEY = 'northstar_circle_recent_emojis';
const DEFAULT_RECENT = ['😀', '❤️', '👍', '🔥', '🙌', '🎉', '😂', '🚀'];

const EMOJI_CATALOG: EmojiEntry[] = [
  // Smileys & Expressions
  { char: '😀', keywords: 'grinning happy smile', category: 'smileys' },
  { char: '😃', keywords: 'smiley happy joy', category: 'smileys' },
  { char: '😄', keywords: 'smile glad laugh', category: 'smileys' },
  { char: '😁', keywords: 'beaming grin teeth', category: 'smileys' },
  { char: '😅', keywords: 'sweat nervous relief', category: 'smileys' },
  { char: '😂', keywords: 'joy tears laugh lol', category: 'smileys' },
  { char: '🤣', keywords: 'rofl floor laugh', category: 'smileys' },
  { char: '😊', keywords: 'blush warm smile', category: 'smileys' },
  { char: '😇', keywords: 'innocent angel halo', category: 'smileys' },
  { char: '🙂', keywords: 'slightly smiling ok', category: 'smileys' },
  { char: '😉', keywords: 'wink playful', category: 'smileys' },
  { char: '😍', keywords: 'heart eyes love adore', category: 'smileys' },
  { char: '🤩', keywords: 'star struck amazed wow', category: 'smileys' },
  { char: '😘', keywords: 'kiss blowing heart', category: 'smileys' },
  { char: '😋', keywords: 'yum tasty delicious', category: 'smileys' },
  { char: '😎', keywords: 'cool sunglasses chill', category: 'smileys' },
  { char: '🤓', keywords: 'nerd glasses study geek', category: 'smileys' },
  { char: '🧐', keywords: 'monocle inspect curious', category: 'smileys' },
  { char: '🤔', keywords: 'thinking hmm ponder', category: 'smileys' },
  { char: '🥳', keywords: 'party celebrate birthday', category: 'smileys' },
  { char: '🤯', keywords: 'mind blown shocked', category: 'smileys' },
  { char: '😴', keywords: 'sleep tired zzz', category: 'smileys' },
  { char: '😢', keywords: 'cry sad tear', category: 'smileys' },
  { char: '😭', keywords: 'sob crying loud', category: 'smileys' },
  { char: '😤', keywords: 'triumph huff determined', category: 'smileys' },
  { char: '🫠', keywords: 'melting oops', category: 'smileys' },
  { char: '🤝', keywords: 'handshake deal agree', category: 'smileys' },
  { char: '🫶', keywords: 'heart hands love', category: 'smileys' },

  // Gestures
  { char: '👍', keywords: 'thumbs up yes approve good', category: 'gestures' },
  { char: '👎', keywords: 'thumbs down no', category: 'gestures' },
  { char: '👏', keywords: 'clap applause bravo', category: 'gestures' },
  { char: '🙌', keywords: 'raising hands celebrate hooray', category: 'gestures' },
  { char: '🙏', keywords: 'pray thanks please namaste', category: 'gestures' },
  { char: '👋', keywords: 'wave hello hi bye', category: 'gestures' },
  { char: '✌️', keywords: 'peace victory two', category: 'gestures' },
  { char: '🤞', keywords: 'crossed fingers luck', category: 'gestures' },
  { char: '👌', keywords: 'ok perfect chef', category: 'gestures' },
  { char: '🤙', keywords: 'call shaka hang loose', category: 'gestures' },
  { char: '💪', keywords: 'muscle strong flex', category: 'gestures' },
  { char: '🫡', keywords: 'salute respect yes sir', category: 'gestures' },
  { char: '✍️', keywords: 'writing notes pen', category: 'gestures' },
  { char: '👀', keywords: 'eyes looking watching', category: 'gestures' },

  // Hearts & Celebration
  { char: '❤️', keywords: 'red heart love', category: 'hearts' },
  { char: '💚', keywords: 'green heart emerald', category: 'hearts' },
  { char: '🧡', keywords: 'orange heart warm', category: 'hearts' },
  { char: '💛', keywords: 'yellow heart gold', category: 'hearts' },
  { char: '💜', keywords: 'purple heart', category: 'hearts' },
  { char: '🤍', keywords: 'white heart pure', category: 'hearts' },
  { char: '💖', keywords: 'sparkling heart', category: 'hearts' },
  { char: '🔥', keywords: 'fire hot lit trending', category: 'hearts' },
  { char: '✨', keywords: 'sparkles magic shine', category: 'hearts' },
  { char: '🎉', keywords: 'party popper confetti celebrate', category: 'hearts' },
  { char: '🎊', keywords: 'confetti ball', category: 'hearts' },
  { char: '🏆', keywords: 'trophy winner award champion', category: 'hearts' },
  { char: '🥇', keywords: 'gold medal first place', category: 'hearts' },
  { char: '🌟', keywords: 'star bright', category: 'hearts' },

  // Campus, Tech & Work
  { char: '📚', keywords: 'books study library', category: 'campus' },
  { char: '🎓', keywords: 'graduation cap university degree', category: 'campus' },
  { char: '💻', keywords: 'laptop computer code dev', category: 'campus' },
  { char: '⌨️', keywords: 'keyboard typing', category: 'campus' },
  { char: '🧠', keywords: 'brain smart idea', category: 'campus' },
  { char: '💡', keywords: 'bulb idea light', category: 'campus' },
  { char: '🚀', keywords: 'rocket launch ship deploy', category: 'campus' },
  { char: '📝', keywords: 'memo note assignment', category: 'campus' },
  { char: '📅', keywords: 'calendar schedule date exam', category: 'campus' },
  { char: '🔬', keywords: 'microscope lab science', category: 'campus' },
  { char: '📊', keywords: 'chart analytics metrics', category: 'campus' },
  { char: '☕', keywords: 'coffee break cafe', category: 'campus' },
  { char: '🎧', keywords: 'headphones music focus', category: 'campus' },
  { char: '🎤', keywords: 'mic audio talk voice', category: 'campus' },
  { char: '📹', keywords: 'video camera call', category: 'campus' },
  { char: '📌', keywords: 'pin important', category: 'campus' },
  { char: '📎', keywords: 'paperclip attach', category: 'campus' },
  { char: '🗂️', keywords: 'folder files organize', category: 'campus' },

  // Symbols & Status
  { char: '✅', keywords: 'check done complete approved', category: 'symbols' },
  { char: '☑️', keywords: 'checkbox tick', category: 'symbols' },
  { char: '⚡', keywords: 'lightning fast zap energy', category: 'symbols' },
  { char: '💯', keywords: '100 hundred perfect score', category: 'symbols' },
  { char: '🎯', keywords: 'target bullseye goal', category: 'symbols' },
  { char: '🔔', keywords: 'bell alert notification', category: 'symbols' },
  { char: '💬', keywords: 'speech bubble chat comment', category: 'symbols' },
  { char: '🔒', keywords: 'lock private secure', category: 'symbols' },
  { char: '🌍', keywords: 'globe earth world remote', category: 'symbols' },
  { char: '⏱️', keywords: 'timer stopwatch fast', category: 'symbols' },
  { char: '❓', keywords: 'question help', category: 'symbols' },
  { char: '❗', keywords: 'exclamation alert', category: 'symbols' },
];

const CATEGORIES: Array<{
  id: EmojiCategoryId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'recent', label: 'Recent', icon: Clock },
  { id: 'smileys', label: 'Smileys', icon: Smile },
  { id: 'gestures', label: 'Gestures', icon: ThumbsUp },
  { id: 'hearts', label: 'Celebrate', icon: Heart },
  { id: 'campus', label: 'Campus & Tech', icon: GraduationCap },
  { id: 'symbols', label: 'Symbols', icon: Sparkles },
];

function readRecentEmojis(): string[] {
  if (typeof window === 'undefined') return DEFAULT_RECENT;
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return DEFAULT_RECENT;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.filter((item): item is string => typeof item === 'string').slice(0, 16)
      : DEFAULT_RECENT;
  } catch {
    return DEFAULT_RECENT;
  }
}

function recordRecentEmoji(emoji: string): string[] {
  const existing = readRecentEmojis();
  const next = [emoji, ...existing.filter((e) => e !== emoji)].slice(0, 16);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

interface EmojiPickerPopoverProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
  align?: 'left' | 'right';
  title?: string;
}

export function EmojiPickerPopover({
  onSelect,
  onClose,
  align = 'right',
  title = 'Emoji',
}: EmojiPickerPopoverProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<EmojiCategoryId>('smileys');
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() => readRecentEmojis());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [onClose]);

  const query = search.trim().toLowerCase();

  const displayedEmojis = useMemo(() => {
    if (query) {
      return EMOJI_CATALOG.filter(
        (entry) =>
          entry.char.includes(query) ||
          entry.keywords.toLowerCase().includes(query) ||
          entry.category.toLowerCase().includes(query),
      ).map((entry) => entry.char);
    }
    if (category === 'recent') {
      return recentEmojis;
    }
    return EMOJI_CATALOG.filter((entry) => entry.category === category).map(
      (entry) => entry.char,
    );
  }, [category, query, recentEmojis]);

  const handlePick = (emoji: string) => {
    setRecentEmojis(recordRecentEmoji(emoji));
    onSelect(emoji);
  };

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-label="Emoji picker"
      className={`w-72 overflow-hidden rounded-2xl border border-[#DFDBD2] bg-white text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF] sm:w-80 ${
        align === 'left' ? 'origin-bottom-left' : 'origin-bottom-right'
      }`}
    >
      {/* Header + Search */}
      <div className="border-b border-[#EFECE6] bg-[#FAF8F5] px-3 py-2.5 dark:border-[#2A3942] dark:bg-[#111B21]">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#111B21] dark:text-[#E9EDEF]">
            {title}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emoji picker"
            className="flex h-6 w-6 items-center justify-center rounded-lg text-[#54656F] transition hover:bg-black/5 hover:text-[#111B21] dark:text-[#8696A0] dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <label className="flex items-center gap-2 rounded-xl border border-[#E7E3DC] bg-white px-2.5 py-1.5 text-xs focus-within:border-[#008069] dark:border-[#2A3942] dark:bg-[#202C33]">
          <Search className="h-3.5 w-3.5 shrink-0 text-[#667781]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search emoji..."
            aria-label="Search emoji"
            autoFocus
            className="w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-[#667781] dark:text-[#E9EDEF]"
          />
        </label>
      </div>

      {/* Category tabs */}
      {!query && (
        <div
          role="tablist"
          aria-label="Emoji categories"
          className="grid grid-cols-6 border-b border-[#EFECE6] bg-[#FAF8F5] px-1.5 py-1 dark:border-[#2A3942] dark:bg-[#111B21]"
        >
          {CATEGORIES.map((tab) => {
            const Icon = tab.icon;
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={tab.label}
                title={tab.label}
                onClick={() => setCategory(tab.id)}
                className={`flex h-8 items-center justify-center rounded-lg transition ${
                  active
                    ? 'bg-[#E7FCEB] text-[#008069] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                    : 'text-[#54656F] hover:bg-black/5 dark:text-[#8696A0] dark:hover:bg-white/5'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      )}

      {/* Emoji grid */}
      <div className="max-h-56 overflow-y-auto p-2.5">
        {displayedEmojis.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#667781] dark:text-[#8696A0]">
            No matching emojis found.
          </p>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {displayedEmojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handlePick(emoji)}
                aria-label={`Emoji ${emoji}`}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-xl transition hover:scale-110 hover:bg-[#F0F2F5] active:scale-95 dark:hover:bg-[#2A3942]"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
