export interface ParsedReplyMessage {
  replySender?: string;
  replySnippet?: string;
  body: string;
}

const REPLY_PREFIX_RE = /^\[\[reply:([^\]]+)\|([^\]]*)\]\]\n([\s\S]*)$/;

export function formatReplyPayload(
  senderName: string,
  originalSnippet: string,
  body: string,
): string {
  const safeSender = senderName.replace(/[\[\]|]/g, '').trim() || 'Peer';
  const cleanSnippet = originalSnippet
    .replace(/\s+/g, ' ')
    .replace(/[\[\]|]/g, '')
    .trim()
    .slice(0, 90);
  return `[[reply:${safeSender}|${cleanSnippet || 'Attachment'}]]\n${body}`;
}

export function parseReplyPayload(content: string): ParsedReplyMessage {
  if (!content) return { body: '' };
  const match = content.match(REPLY_PREFIX_RE);
  if (!match) {
    return { body: content };
  }
  return {
    replySender: match[1],
    replySnippet: match[2],
    body: match[3],
  };
}

export function isAudioAttachment(fileType?: string | null, fileName?: string | null): boolean {
  if (fileType === 'AUDIO') return true;
  if (!fileName) return false;
  return /\.(webm|ogg|mp3|wav|m4a)$/i.test(fileName);
}

export function isProtectedChatAssetUrl(rawUrl?: string | null): boolean {
  const clean = (rawUrl || '').trim();
  if (!clean) return false;
  return /(?:^|https?:\/\/[^/]+)(\/api)?\/chat\/files\/[^?#]+(?:\?[^#]*)?$/i.test(clean);
}

/**
 * Normalizes chat upload URLs so protected `/api/chat/files/<name>` assets always
 * route through the same-origin Next.js `/api` rewrite (carrying the HttpOnly
 * auth cookie across Vercel <-> Render) regardless of stored backend host.
 */
export function resolveChatAssetUrl(
  fileUrl?: string | null,
  apiBaseUrl?: string,
): string {
  const raw = fileUrl?.trim();
  if (!raw) return '';
  if (/^(blob:|data:)/i.test(raw)) return raw;

  const protectedMatch = raw.match(/(?:^|https?:\/\/[^/]+)(\/api)?(\/chat\/files\/[^?#]+(?:\?[^#]*)?)/i);
  if (protectedMatch) {
    return `/api${protectedMatch[2]}`;
  }

  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }

  const base = (apiBaseUrl || '').replace(/\/+$/, '');
  const cleanPath = raw.replace(/^\/+/, '');
  return base ? `${base}/${cleanPath}` : `/${cleanPath}`;
}

/**
 * Converts a resolved asset URL (such as `/api/chat/files/foo.jpg`) into a path
 * safe for `axiosInstance.get(...)`, whose `baseURL` already ends with `/api`.
 * Prevents accidental `/api/api/chat/files/...` 404 requests.
 */
export function toAxiosAssetPath(resolvedUrl: string): string {
  const clean = resolvedUrl.trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  if (/^\/api(?=\/|$)/i.test(clean)) {
    const stripped = clean.replace(/^\/api/i, '');
    return stripped.startsWith('/') ? stripped : `/${stripped}`;
  }
  return clean;
}
