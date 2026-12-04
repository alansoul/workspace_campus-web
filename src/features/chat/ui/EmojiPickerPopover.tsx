'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Coffee,
  Compass,
  Flag,
  GraduationCap,
  Hash,
  Heart,
  ImagePlus,
  Loader2,
  PawPrint,
  Plus,
  Search,
  Smile,
  Sparkles,
  Sticker,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { circleApi } from '../services/circle.api';
import type {
  BuiltinStickerItem,
  CircleGifItem,
  CustomStickerItem,
} from '../types/chat.types';

interface EmojiEntry {
  char: string;
  keywords: string;
  category: Exclude<EmojiCategoryId, 'recent'>;
}

type EmojiCategoryId =
  | 'recent'
  | 'smileys'
  | 'gestures'
  | 'animals'
  | 'food'
  | 'activities'
  | 'travel'
  | 'campus'
  | 'symbols'
  | 'flags';

type MediaTab = 'emoji' | 'gif' | 'sticker';

const RECENT_STORAGE_KEY = 'northstar_circle_recent_emojis';
const DEFAULT_RECENT = ['😀', '❤️', '👍', '🔥', '🙌', '🎉', '😂', '🚀'];

const FALLBACK_GIFS: CircleGifItem[] = [
  {
    id: 'gif-gg-launch',
    title: 'Rocket Launch Ship It',
    url: 'https://media.giphy.com/media/l0HlHFRbmaZtBRhXG/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/l0HlHFRbmaZtBRhXG/200w.gif',
    width: 480,
    height: 270,
    tags: ['launch', 'ship', 'rocket', 'deploy'],
  },
  {
    id: 'gif-celebrate',
    title: 'Celebration Confetti',
    url: 'https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/26u4cqiYI30juCOGY/200w.gif',
    width: 480,
    height: 360,
    tags: ['celebrate', 'party', 'congrats', 'yay'],
  },
  {
    id: 'gif-coding',
    title: 'Fast Coding Hackathon',
    url: 'https://media.giphy.com/media/LmNwrBhejkK9EFP504/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/LmNwrBhejkK9EFP504/200w.gif',
    width: 480,
    height: 270,
    tags: ['code', 'coding', 'study', 'hack'],
  },
  {
    id: 'gif-thumbs-up',
    title: 'Thumbs Up Approved',
    url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/111ebonMs90YLu/200w.gif',
    width: 480,
    height: 360,
    tags: ['yes', 'ok', 'thumbs', 'good'],
  },
  {
    id: 'gif-mind-blown',
    title: 'Mind Blown Genius',
    url: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/200w.gif',
    width: 480,
    height: 360,
    tags: ['wow', 'mind', 'blown', 'smart'],
  },
  {
    id: 'gif-laugh-lol',
    title: 'Laughing Hard LOL',
    url: 'https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif',
    previewUrl: 'https://media.giphy.com/media/10JhviFuU2gWD6/200w.gif',
    width: 480,
    height: 270,
    tags: ['lol', 'laugh', 'funny', 'haha'],
  },
];

const FALLBACK_STICKERS: BuiltinStickerItem[] = [
  { id: 'stk-noted', packId: 'northstar-vibes', packName: 'Northstar Vibes', label: 'NOTED', emoji: '📝', bgColor: '#E7FCEB', accentColor: '#008069' },
  { id: 'stk-ship-it', packId: 'northstar-vibes', packName: 'Northstar Vibes', label: 'SHIP IT!', emoji: '🚀', bgColor: '#EEF2FF', accentColor: '#4F46E5' },
  { id: 'stk-cool-cool', packId: 'northstar-vibes', packName: 'Northstar Vibes', label: 'COOL COOL', emoji: '😎', bgColor: '#ECFEFF', accentColor: '#0891B2' },
  { id: 'stk-on-my-way', packId: 'northstar-vibes', packName: 'Northstar Vibes', label: 'ON MY WAY', emoji: '🏃', bgColor: '#FFF7ED', accentColor: '#EA580C' },
  { id: 'stk-big-brain', packId: 'study-squad', packName: 'Study Squad', label: 'BIG BRAIN', emoji: '🧠', bgColor: '#FDF4FF', accentColor: '#A21CAF' },
  { id: 'stk-lab-ready', packId: 'study-squad', packName: 'Study Squad', label: 'LAB READY', emoji: '🔬', bgColor: '#ECFDF5', accentColor: '#059669' },
  { id: 'stk-coffee-first', packId: 'study-squad', packName: 'Study Squad', label: 'CHAI BREAK', emoji: '☕', bgColor: '#FEF3C7', accentColor: '#B45309' },
  { id: 'stk-gg-well-played', packId: 'study-squad', packName: 'Study Squad', label: 'GG TEAM!', emoji: '🏆', bgColor: '#FEF9C3', accentColor: '#CA8A04' },
];

const EMOJI_CATALOG: EmojiEntry[] = [
  // Smileys & Expressions
  { char: '😀', keywords: 'grinning happy smile', category: 'smileys' },
  { char: '😃', keywords: 'smiley happy joy', category: 'smileys' },
  { char: '😄', keywords: 'smile glad laugh', category: 'smileys' },
  { char: '😁', keywords: 'beaming grin teeth', category: 'smileys' },
  { char: '😆', keywords: 'laughing squinting', category: 'smileys' },
  { char: '😅', keywords: 'sweat nervous relief', category: 'smileys' },
  { char: '😂', keywords: 'joy tears laugh lol', category: 'smileys' },
  { char: '🤣', keywords: 'rofl floor laugh', category: 'smileys' },
  { char: '🥹', keywords: 'holding back tears touched', category: 'smileys' },
  { char: '😊', keywords: 'blush warm smile', category: 'smileys' },
  { char: '😇', keywords: 'innocent angel halo', category: 'smileys' },
  { char: '🙂', keywords: 'slightly smiling ok', category: 'smileys' },
  { char: '🙃', keywords: 'upside down silly', category: 'smileys' },
  { char: '😉', keywords: 'wink playful', category: 'smileys' },
  { char: '😌', keywords: 'relieved calm', category: 'smileys' },
  { char: '😍', keywords: 'heart eyes love adore', category: 'smileys' },
  { char: '🥰', keywords: 'smiling hearts affectionate', category: 'smileys' },
  { char: '🤩', keywords: 'star struck amazed wow', category: 'smileys' },
  { char: '😘', keywords: 'kiss blowing heart', category: 'smileys' },
  { char: '😋', keywords: 'yum tasty delicious', category: 'smileys' },
  { char: '😜', keywords: 'wink tongue playful', category: 'smileys' },
  { char: '🤪', keywords: 'zany crazy wild', category: 'smileys' },
  { char: '😎', keywords: 'cool sunglasses chill', category: 'smileys' },
  { char: '🤓', keywords: 'nerd glasses study geek', category: 'smileys' },
  { char: '🧐', keywords: 'monocle inspect curious', category: 'smileys' },
  { char: '🤔', keywords: 'thinking hmm ponder', category: 'smileys' },
  { char: '🫡', keywords: 'salute respect yes sir', category: 'smileys' },
  { char: '🤫', keywords: 'shush quiet secret', category: 'smileys' },
  { char: '🥳', keywords: 'party celebrate birthday', category: 'smileys' },
  { char: '🤯', keywords: 'mind blown shocked', category: 'smileys' },
  { char: '😴', keywords: 'sleep tired zzz', category: 'smileys' },
  { char: '🥱', keywords: 'yawn sleepy late', category: 'smileys' },
  { char: '😢', keywords: 'cry sad tear', category: 'smileys' },
  { char: '😭', keywords: 'sob crying loud', category: 'smileys' },
  { char: '😤', keywords: 'triumph huff determined', category: 'smileys' },
  { char: '😡', keywords: 'angry mad rage', category: 'smileys' },
  { char: '🫠', keywords: 'melting oops heat', category: 'smileys' },
  { char: '🫂', keywords: 'hug embrace support', category: 'smileys' },

  // Gestures & Hearts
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
  { char: '🤝', keywords: 'handshake deal agree', category: 'gestures' },
  { char: '🫶', keywords: 'heart hands love', category: 'gestures' },
  { char: '✍️', keywords: 'writing notes pen', category: 'gestures' },
  { char: '👀', keywords: 'eyes looking watching', category: 'gestures' },
  { char: '❤️', keywords: 'red heart love', category: 'gestures' },
  { char: '💚', keywords: 'green heart emerald', category: 'gestures' },
  { char: '🧡', keywords: 'orange heart warm', category: 'gestures' },
  { char: '💛', keywords: 'yellow heart gold', category: 'gestures' },
  { char: '💜', keywords: 'purple heart', category: 'gestures' },
  { char: '💙', keywords: 'blue heart', category: 'gestures' },
  { char: '🤍', keywords: 'white heart pure', category: 'gestures' },
  { char: '💖', keywords: 'sparkling heart', category: 'gestures' },

  // Animals & Nature
  { char: '🐶', keywords: 'dog puppy cute', category: 'animals' },
  { char: '🐱', keywords: 'cat kitty meow', category: 'animals' },
  { char: '🐼', keywords: 'panda bear', category: 'animals' },
  { char: '🦁', keywords: 'lion roar king', category: 'animals' },
  { char: '🦊', keywords: 'fox clever', category: 'animals' },
  { char: '🦉', keywords: 'owl night study wise', category: 'animals' },
  { char: '🦅', keywords: 'eagle soar', category: 'animals' },
  { char: '🦋', keywords: 'butterfly nature', category: 'animals' },
  { char: '🐝', keywords: 'bee busy', category: 'animals' },
  { char: '🐙', keywords: 'octopus ocean', category: 'animals' },
  { char: '🌻', keywords: 'sunflower bloom sun', category: 'animals' },
  { char: '🌸', keywords: 'cherry blossom flower', category: 'animals' },
  { char: '🌿', keywords: 'leaf herb green', category: 'animals' },
  { char: '🌙', keywords: 'moon night crescent', category: 'animals' },
  { char: '🌈', keywords: 'rainbow sky', category: 'animals' },
  { char: '🌊', keywords: 'wave ocean water', category: 'animals' },

  // Food & Drink
  { char: '☕', keywords: 'coffee chai tea cafe', category: 'food' },
  { char: '🍵', keywords: 'tea green matcha', category: 'food' },
  { char: '🧋', keywords: 'boba bubble tea', category: 'food' },
  { char: '🍕', keywords: 'pizza slice food', category: 'food' },
  { char: '🍔', keywords: 'burger fast food', category: 'food' },
  { char: '🌮', keywords: 'taco mexican', category: 'food' },
  { char: '🍜', keywords: 'noodles ramen soup', category: 'food' },
  { char: '🍛', keywords: 'curry rice indian', category: 'food' },
  { char: '🍩', keywords: 'donut sweet', category: 'food' },
  { char: '🍪', keywords: 'cookie snack', category: 'food' },
  { char: '🍫', keywords: 'chocolate bar', category: 'food' },
  { char: '🎂', keywords: 'cake birthday', category: 'food' },
  { char: '🍰', keywords: 'cake slice dessert', category: 'food' },
  { char: '🍎', keywords: 'apple fruit', category: 'food' },
  { char: '🥭', keywords: 'mango fruit', category: 'food' },

  // Activities & Celebrations
  { char: '🔥', keywords: 'fire hot lit trending', category: 'activities' },
  { char: '✨', keywords: 'sparkles magic shine', category: 'activities' },
  { char: '🎉', keywords: 'party popper confetti celebrate', category: 'activities' },
  { char: '🎊', keywords: 'confetti ball', category: 'activities' },
  { char: '🏆', keywords: 'trophy winner award champion', category: 'activities' },
  { char: '🥇', keywords: 'gold medal first place', category: 'activities' },
  { char: '⚽', keywords: 'football soccer sport', category: 'activities' },
  { char: '🏏', keywords: 'cricket bat ball', category: 'activities' },
  { char: '🏀', keywords: 'basketball sport', category: 'activities' },
  { char: '🏸', keywords: 'badminton shuttle', category: 'activities' },
  { char: '🎮', keywords: 'gaming controller game', category: 'activities' },
  { char: '🎸', keywords: 'guitar music band', category: 'activities' },
  { char: '🎭', keywords: 'drama theater arts', category: 'activities' },
  { char: '📸', keywords: 'camera photo snap', category: 'activities' },

  // Travel & Places
  { char: '🚀', keywords: 'rocket launch ship deploy', category: 'travel' },
  { char: '✈️', keywords: 'airplane travel flight', category: 'travel' },
  { char: '🚂', keywords: 'train railway', category: 'travel' },
  { char: '🚌', keywords: 'bus shuttle campus', category: 'travel' },
  { char: '🚗', keywords: 'car drive', category: 'travel' },
  { char: '🚲', keywords: 'bicycle cycle', category: 'travel' },
  { char: '🏫', keywords: 'school college university', category: 'travel' },
  { char: '🏛️', keywords: 'building campus hall', category: 'travel' },
  { char: '📍', keywords: 'pin location map place', category: 'travel' },
  { char: '🗺️', keywords: 'map directions', category: 'travel' },
  { char: '🏕️', keywords: 'camp trip tent', category: 'travel' },
  { char: '🏖️', keywords: 'beach vacation', category: 'travel' },

  // Campus, Tech & Objects
  { char: '📚', keywords: 'books study library', category: 'campus' },
  { char: '🎓', keywords: 'graduation cap university degree', category: 'campus' },
  { char: '💻', keywords: 'laptop computer code dev', category: 'campus' },
  { char: '⌨️', keywords: 'keyboard typing', category: 'campus' },
  { char: '🖥️', keywords: 'desktop monitor screen', category: 'campus' },
  { char: '📱', keywords: 'phone mobile smartphone', category: 'campus' },
  { char: '🧠', keywords: 'brain smart idea', category: 'campus' },
  { char: '💡', keywords: 'bulb idea light', category: 'campus' },
  { char: '📝', keywords: 'memo note assignment', category: 'campus' },
  { char: '📅', keywords: 'calendar schedule date exam', category: 'campus' },
  { char: '🔬', keywords: 'microscope lab science', category: 'campus' },
  { char: '📊', keywords: 'chart analytics metrics poll', category: 'campus' },
  { char: '🎧', keywords: 'headphones music focus', category: 'campus' },
  { char: '🎤', keywords: 'mic audio talk voice', category: 'campus' },
  { char: '📹', keywords: 'video camera call', category: 'campus' },
  { char: '📌', keywords: 'pin important', category: 'campus' },
  { char: '📎', keywords: 'paperclip attach', category: 'campus' },
  { char: '🗂️', keywords: 'folder files organize', category: 'campus' },
  { char: '💰', keywords: 'money payment rupee', category: 'campus' },
  { char: '💳', keywords: 'card pay escrow', category: 'campus' },

  // Symbols & Status
  { char: '✅', keywords: 'check done complete approved', category: 'symbols' },
  { char: '☑️', keywords: 'checkbox tick', category: 'symbols' },
  { char: '❌', keywords: 'cross cancel wrong', category: 'symbols' },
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
  { char: '➕', keywords: 'plus add', category: 'symbols' },
  { char: '♾️', keywords: 'infinity forever', category: 'symbols' },

  // Flags
  { char: '🇮🇳', keywords: 'india flag bharat in', category: 'flags' },
  { char: '🇺🇸', keywords: 'usa united states flag', category: 'flags' },
  { char: '🇬🇧', keywords: 'uk britain flag', category: 'flags' },
  { char: '🇨🇦', keywords: 'canada flag', category: 'flags' },
  { char: '🇯🇵', keywords: 'japan flag', category: 'flags' },
  { char: '🇩🇪', keywords: 'germany flag', category: 'flags' },
  { char: '🇫🇷', keywords: 'france flag', category: 'flags' },
  { char: '🇸🇬', keywords: 'singapore flag', category: 'flags' },
  { char: '🇦🇺', keywords: 'australia flag', category: 'flags' },
  { char: '🏁', keywords: 'checkered finish flag', category: 'flags' },
  { char: '🚩', keywords: 'red flag warning', category: 'flags' },
];

const CATEGORIES: Array<{
  id: EmojiCategoryId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'recent', label: 'Recent', icon: Clock },
  { id: 'smileys', label: 'Smileys', icon: Smile },
  { id: 'gestures', label: 'Gestures', icon: Heart },
  { id: 'animals', label: 'Animals', icon: PawPrint },
  { id: 'food', label: 'Food', icon: Coffee },
  { id: 'activities', label: 'Activities', icon: Trophy },
  { id: 'travel', label: 'Travel', icon: Compass },
  { id: 'campus', label: 'Campus', icon: GraduationCap },
  { id: 'symbols', label: 'Symbols', icon: Hash },
  { id: 'flags', label: 'Flags', icon: Flag },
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

export interface StickerPickPayload {
  id: string;
  label: string;
  emoji?: string | null;
  imageUrl?: string | null;
  bgColor?: string;
  accentColor?: string;
  packName: string;
}

interface EmojiPickerPopoverProps {
  onSelect: (emoji: string) => void;
  onSelectGif?: (gif: CircleGifItem) => void;
  onSelectSticker?: (sticker: StickerPickPayload) => void;
  onOpenCreateSticker?: () => void;
  onClose: () => void;
  align?: 'left' | 'right';
  title?: string;
  showRichTabs?: boolean;
  initialTab?: MediaTab;
}

export function EmojiPickerPopover({
  onSelect,
  onSelectGif,
  onSelectSticker,
  onOpenCreateSticker,
  onClose,
  align = 'right',
  title = 'Emoji',
  showRichTabs = false,
  initialTab = 'emoji',
}: EmojiPickerPopoverProps) {
  const [activeTab, setActiveTab] = useState<MediaTab>(initialTab);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<EmojiCategoryId>('smileys');
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() => readRecentEmojis());

  const [gifs, setGifs] = useState<CircleGifItem[]>(FALLBACK_GIFS);
  const [gifsLoading, setGifsLoading] = useState(false);

  const [builtinStickers, setBuiltinStickers] = useState<BuiltinStickerItem[]>(FALLBACK_STICKERS);
  const [customStickers, setCustomStickers] = useState<CustomStickerItem[]>([]);
  const [stickersLoading, setStickersLoading] = useState(false);
  const [stickerPackFilter, setStickerPackFilter] = useState<string>('all');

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

  useEffect(() => {
    if (!showRichTabs || activeTab !== 'gif') return;
    if (typeof circleApi.searchGifs !== 'function') return;
    let active = true;
    const timer = window.setTimeout(() => {
      setGifsLoading(true);
      circleApi
        .searchGifs(search.trim(), 16)
        .then((res) => {
          if (active && Array.isArray(res?.items) && res.items.length > 0) {
            setGifs(res.items);
          }
        })
        .catch(() => undefined)
        .finally(() => {
          if (active) setGifsLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [showRichTabs, activeTab, search]);

  useEffect(() => {
    if (!showRichTabs || activeTab !== 'sticker') return;
    if (typeof circleApi.listStickers !== 'function') return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      setStickersLoading(true);
      circleApi
        .listStickers()
        .then((res) => {
          if (!active) return;
          const packs = (res?.builtinPacks || []).flatMap((p) => p.stickers || []);
          if (packs.length > 0) setBuiltinStickers(packs);
          setCustomStickers(res?.customStickers || []);
        })
        .catch(() => undefined)
        .finally(() => {
          if (active) setStickersLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [showRichTabs, activeTab]);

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

  const displayedGifs = useMemo(() => {
    if (!query) return gifs;
    const matched = gifs.filter(
      (g) =>
        g.title.toLowerCase().includes(query) ||
        g.tags.some((t) => t.toLowerCase().includes(query)),
    );
    return matched.length > 0 ? matched : gifs;
  }, [gifs, query]);

  const handlePick = (emoji: string) => {
    setRecentEmojis(recordRecentEmoji(emoji));
    onSelect(emoji);
  };

  const handleDeleteCustomSticker = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomStickers((prev) => prev.filter((s) => s.id !== id));
    if (typeof circleApi.deleteSticker === 'function') {
      await circleApi.deleteSticker(id).catch(() => undefined);
    }
  };

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-label="Emoji picker"
      className={`w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[#DFDBD2] bg-white text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF] sm:w-96 ${
        align === 'left' ? 'origin-bottom-left' : 'origin-bottom-right'
      }`}
    >
      {/* Top Switcher & Search */}
      <div className="border-b border-[#EFECE6] bg-[#FAF8F5] px-3 py-2.5 dark:border-[#2A3942] dark:bg-[#111B21]">
        <div className="mb-2 flex items-center justify-between gap-2">
          {showRichTabs ? (
            <div
              role="tablist"
              aria-label="Expression media modes"
              className="flex items-center gap-1 rounded-full bg-[#EFECE6] p-0.5 dark:bg-[#202C33]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'emoji'}
                onClick={() => setActiveTab('emoji')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  activeTab === 'emoji'
                    ? 'bg-white text-[#008069] shadow-2xs dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                    : 'text-[#54656F] dark:text-[#8696A0]'
                }`}
              >
                <Smile className="h-3.5 w-3.5" />
                <span>Emoji</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'gif'}
                onClick={() => setActiveTab('gif')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  activeTab === 'gif'
                    ? 'bg-white text-[#008069] shadow-2xs dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                    : 'text-[#54656F] dark:text-[#8696A0]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>GIF</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sticker'}
                onClick={() => setActiveTab('sticker')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  activeTab === 'sticker'
                    ? 'bg-white text-[#008069] shadow-2xs dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                    : 'text-[#54656F] dark:text-[#8696A0]'
                }`}
              >
                <Sticker className="h-3.5 w-3.5" />
                <span>Stickers</span>
              </button>
            </div>
          ) : (
            <span className="text-xs font-semibold text-[#111B21] dark:text-[#E9EDEF]">
              {title}
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close emoji picker"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[#54656F] transition hover:bg-black/5 hover:text-[#111B21] dark:text-[#8696A0] dark:hover:bg-white/10"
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
            placeholder={
              activeTab === 'gif'
                ? 'Search GIFs (launch, code, party...)'
                : activeTab === 'sticker'
                  ? 'Search stickers...'
                  : 'Search emoji...'
            }
            aria-label="Search emoji"
            autoFocus
            className="w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-[#667781] dark:text-[#E9EDEF]"
          />
        </label>
      </div>

      {/* EMOJI TAB */}
      {activeTab === 'emoji' && (
        <>
          {!query && (
            <div
              role="tablist"
              aria-label="Emoji categories"
              className="chat-scrollbar flex items-center justify-between gap-0.5 overflow-x-auto border-b border-[#EFECE6] bg-[#FAF8F5] px-1.5 py-1 dark:border-[#2A3942] dark:bg-[#111B21]"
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
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                      active
                        ? 'bg-[#E7FCEB] text-[#008069] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                        : 'text-[#54656F] hover:bg-black/5 dark:text-[#8696A0] dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          )}

          <div className="chat-scrollbar max-h-60 overflow-y-auto overflow-x-hidden p-2.5">
            {displayedEmojis.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#667781] dark:text-[#8696A0]">
                No matching emojis found.
              </p>
            ) : (
              <div className="grid grid-cols-8 gap-1">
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
        </>
      )}

      {/* GIF TAB */}
      {activeTab === 'gif' && (
        <div className="chat-scrollbar max-h-68 space-y-2.5 overflow-y-auto overflow-x-hidden p-2.5">
          <div className="chat-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {['launch', 'party', 'code', 'yes', 'wow', 'lol'].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSearch(tag)}
                className="shrink-0 rounded-full border border-[#DFDBD2] bg-[#FAF8F5] px-2.5 py-0.5 text-[10.5px] font-semibold capitalize text-[#54656F] hover:border-[#008069] hover:text-[#008069] dark:border-[#2A3942] dark:bg-[#111B21] dark:text-[#AEBAC1]"
              >
                {tag}
              </button>
            ))}
          </div>

          {gifsLoading ? (
            <div className="flex items-center justify-center py-10 text-xs text-[#667781]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading GIFs…
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {displayedGifs.map((gif) => (
                <button
                  key={gif.id}
                  type="button"
                  onClick={() => {
                    onSelectGif?.(gif);
                    onClose();
                  }}
                  className="group relative overflow-hidden rounded-xl border border-[#E7E3DC] bg-slate-100 text-left dark:border-[#2A3942] dark:bg-[#111B21]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={gif.previewUrl}
                    alt={gif.title}
                    loading="lazy"
                    className="h-24 w-full object-cover transition duration-200 group-hover:scale-105"
                  />
                  <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                    GIF
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STICKERS TAB */}
      {activeTab === 'sticker' && (
        <div className="chat-scrollbar max-h-68 space-y-3 overflow-y-auto overflow-x-hidden p-2.5">
          <div className="chat-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {onOpenCreateSticker && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCreateSticker();
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#008069] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#017561]"
              >
                <Plus className="h-3 w-3" />
                <span>Create sticker</span>
              </button>
            )}
            {[
              { id: 'all', label: 'All' },
              { id: 'custom', label: `My Stickers (${customStickers.length})` },
              { id: 'northstar-vibes', label: 'Northstar Vibes' },
              { id: 'study-squad', label: 'Study Squad' },
            ].map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={() => setStickerPackFilter(pack.id)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition ${
                  stickerPackFilter === pack.id
                    ? 'bg-[#E7FCEB] text-[#008069] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                    : 'bg-[#F0F2F5] text-[#54656F] dark:bg-[#111B21] dark:text-[#AEBAC1]'
                }`}
              >
                {pack.label}
              </button>
            ))}
          </div>

          {stickersLoading ? (
            <div className="flex items-center justify-center py-8 text-xs text-[#667781]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading stickers…
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {onOpenCreateSticker && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCreateSticker();
                  }}
                  className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#008069]/60 bg-[#ECF9F1]/70 p-2 text-center text-[#008069] transition hover:bg-[#D9FDD3] dark:border-[#00A884]/50 dark:bg-[#005C4B]/20 dark:text-[#D9FDD3]"
                >
                  <ImagePlus className="h-5 w-5" />
                  <span className="text-[10.5px] font-bold leading-tight">
                    Create sticker
                  </span>
                </button>
              )}

              {(stickerPackFilter === 'all' || stickerPackFilter === 'custom') &&
                customStickers
                  .filter(
                    (s) =>
                      !query || s.label.toLowerCase().includes(query),
                  )
                  .map((stk) => (
                    <div
                      key={stk.id}
                      onClick={() => {
                        onSelectSticker?.({
                          id: stk.id,
                          label: stk.label,
                          emoji: stk.emoji,
                          imageUrl: stk.imageUrl,
                          packName: stk.packName,
                        });
                        onClose();
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectSticker?.({
                            id: stk.id,
                            label: stk.label,
                            emoji: stk.emoji,
                            imageUrl: stk.imageUrl,
                            packName: stk.packName,
                          });
                          onClose();
                        }
                      }}
                      className="group relative flex h-24 cursor-pointer flex-col items-center justify-center rounded-2xl border border-[#E7E3DC] bg-white p-1.5 transition hover:scale-105 dark:border-[#2A3942] dark:bg-[#111B21]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={stk.imageUrl}
                        alt={stk.label}
                        className="h-16 w-16 object-contain"
                      />
                      <span className="mt-0.5 max-w-full truncate text-[9.5px] font-bold text-[#3B4A54] dark:text-[#D1D7DB]">
                        {stk.label}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete sticker ${stk.label}`}
                        onClick={(e) => void handleDeleteCustomSticker(stk.id, e)}
                        className="absolute top-1 right-1 hidden rounded-full bg-white/90 p-1 text-rose-500 shadow-xs group-hover:block dark:bg-[#202C33]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

              {stickerPackFilter !== 'custom' &&
                builtinStickers
                  .filter(
                    (s) =>
                      (stickerPackFilter === 'all' || s.packId === stickerPackFilter) &&
                      (!query || s.label.toLowerCase().includes(query)),
                  )
                  .map((stk) => (
                    <button
                      key={stk.id}
                      type="button"
                      onClick={() => {
                        onSelectSticker?.({
                          id: stk.id,
                          label: stk.label,
                          emoji: stk.emoji,
                          bgColor: stk.bgColor,
                          accentColor: stk.accentColor,
                          packName: stk.packName,
                        });
                        onClose();
                      }}
                      style={{
                        backgroundColor: stk.bgColor,
                        borderColor: `${stk.accentColor}40`,
                      }}
                      className="flex h-24 flex-col items-center justify-center gap-1 rounded-2xl border p-2 transition hover:scale-105 active:scale-95"
                    >
                      <span className="text-3xl leading-none">{stk.emoji}</span>
                      <span
                        style={{ color: stk.accentColor }}
                        className="max-w-full truncate rounded-full bg-white/85 px-2 py-0.5 text-[9.5px] font-extrabold tracking-wide"
                      >
                        {stk.label}
                      </span>
                    </button>
                  ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
