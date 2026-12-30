import { nextTick, type Ref } from 'vue';

export interface MarkdownSelectionAction {
  mode: 'wrap' | 'line-prefix' | 'insert';
  prefix?: string;
  suffix?: string;
  placeholder?: string;
}

export interface MarkdownSelectionReturn {
  applyAction: (action: MarkdownSelectionAction) => void;
}

/**
 * 管理 textarea 的选区编辑，并在响应式更新后恢复光标位置。
 * Markdown 工具栏只改变原文，不直接操作预览 DOM。
 */
export const useMarkdownSelection = (
  editorRef: Ref<HTMLTextAreaElement | undefined>,
  updateValue: (value: string) => void
): MarkdownSelectionReturn => {
  const restoreSelection = (start: number, end: number) => {
    nextTick(() => {
      const editor = editorRef.value;
      if (!editor) return;
      editor.focus();
      editor.setSelectionRange(start, end);
    });
  };

  const applyWrap = (
    value: string,
    start: number,
    end: number,
    action: MarkdownSelectionAction
  ) => {
    const selectedText = value.slice(start, end);
    const content = selectedText || action.placeholder || '';
    const prefix = action.prefix || '';
    const suffix = action.suffix || '';
    const replacement = `${prefix}${content}${suffix}`;
    const nextValue = `${value.slice(0, start)}${replacement}${value.slice(end)}`;
    updateValue(nextValue);
    restoreSelection(start + prefix.length, start + prefix.length + content.length);
  };

  const applyLinePrefix = (
    value: string,
    start: number,
    end: number,
    prefix: string,
    placeholder: string
  ) => {
    const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const nextLineBreak = value.indexOf('\n', end);
    const lineEnd = nextLineBreak === -1 ? value.length : nextLineBreak;
    const selectedLines = value.slice(lineStart, lineEnd) || placeholder;
    const lines = selectedLines.split('\n');
    const hasPrefix = lines.every(line => line.startsWith(prefix));
    const replacement = lines
      .map(line => (hasPrefix ? line.slice(prefix.length) : `${prefix}${line}`))
      .join('\n');
    const nextValue = `${value.slice(0, lineStart)}${replacement}${value.slice(lineEnd)}`;
    updateValue(nextValue);
    restoreSelection(lineStart, lineStart + replacement.length);
  };

  const applyInsert = (
    value: string,
    start: number,
    end: number,
    prefix: string,
    suffix: string,
    placeholder: string
  ) => {
    const content = value.slice(start, end) || placeholder;
    const replacement = `${prefix}${content}${suffix}`;
    updateValue(`${value.slice(0, start)}${replacement}${value.slice(end)}`);
    restoreSelection(start + prefix.length, start + prefix.length + content.length);
  };

  const applyAction = (action: MarkdownSelectionAction) => {
    const editor = editorRef.value;
    if (!editor) return;

    const { selectionStart, selectionEnd, value } = editor;
    if (action.mode === 'wrap') {
      applyWrap(value, selectionStart, selectionEnd, action);
      return;
    }
    if (action.mode === 'line-prefix') {
      applyLinePrefix(
        value,
        selectionStart,
        selectionEnd,
        action.prefix || '',
        action.placeholder || ''
      );
      return;
    }
    applyInsert(
      value,
      selectionStart,
      selectionEnd,
      action.prefix || '',
      action.suffix || '',
      action.placeholder || ''
    );
  };

  return { applyAction };
};
