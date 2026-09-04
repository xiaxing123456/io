import type { MarkedOptions, Tokens } from 'marked';

import { computed, type ComputedRef, type Ref } from 'vue';
import { marked, Renderer } from 'marked';

export interface MarkdownPreviewReturn {
  renderedHtml: ComputedRef<string>;
}

const SAFE_PROTOCOL_PATTERN = /^(?:https?:|mailto:|tel:|ftp:)/i;
const UNSAFE_PROTOCOL_PATTERN = /^(?:javascript:|data:|vbscript:)/i;

const isSafeUrl = (value: string, allowDataImage = false) => {
  const url = value.trim();
  if (!url) return false;

  let protocolCandidate = url;
  for (let index = 0; index < 5; index += 1) {
    try {
      const decoded = decodeURIComponent(protocolCandidate);
      if (decoded === protocolCandidate) break;
      protocolCandidate = decoded;
    } catch {
      // Malformed percent escapes are treated as the original URL and checked below.
      break;
    }
  }
  protocolCandidate = protocolCandidate.replace(/[\x00-\x20\x7f]/g, '');

  if (allowDataImage && /^data:image\/(?:gif|jpeg|png|webp);base64,/i.test(protocolCandidate)) {
    return true;
  }
  if (UNSAFE_PROTOCOL_PATTERN.test(protocolCandidate)) return false;
  if (SAFE_PROTOCOL_PATTERN.test(protocolCandidate)) return true;
  return !/^[a-z][a-z\d+.-]*:/i.test(protocolCandidate);
};

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    character =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ||
      character
  );

class SafeRenderer extends Renderer {
  html({ text }: Tokens.HTML | Tokens.Tag) {
    return escapeHtml(text);
  }

  link({ href, title, tokens }: Tokens.Link) {
    const linkText = this.parser.parseInline(tokens);
    if (!isSafeUrl(href)) return linkText;

    const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
    return `<a href="${escapeHtml(href)}"${titleAttribute} target="_blank" rel="noopener noreferrer">${linkText}</a>`;
  }

  image({ href, title, text }: Tokens.Image) {
    if (!isSafeUrl(href, true)) return escapeHtml(text);

    const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
    return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${titleAttribute} />`;
  }
}

const safeRendererOptions: MarkedOptions = {
  gfm: true,
  breaks: true,
  renderer: new SafeRenderer(),
};

/**
 * 将 Markdown 转成预览 HTML。
 * 原始 HTML 被转义，链接和图片使用协议白名单，避免预览内容执行脚本。
 */
export const useMarkdownPreview = (markdown: Ref<string>): MarkdownPreviewReturn => {
  const renderedHtml = computed(() => {
    const result = marked.parse(markdown.value, safeRendererOptions);
    return typeof result === 'string' ? result : '';
  });

  return { renderedHtml };
};
