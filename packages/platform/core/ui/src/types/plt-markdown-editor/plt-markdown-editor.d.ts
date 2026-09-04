import type { PltMarkdownEditorToolbarEnum } from '../../enums/plt-markdown-editor/plt-markdown-editor.enum';

export type PltMarkdownEditorHeight = number | string;
export type PltMarkdownEditorWidth = number | string;

export interface PltMarkdownEditorProps {
  /** Markdown 原文。 */
  modelValue?: string;
  /** 编辑区占位提示。 */
  placeholder?: string;
  /** 是否禁用编辑和工具栏。 */
  disabled?: boolean;
  /** 是否只读；只读时保留预览但不允许修改原文。 */
  readonly?: boolean;
  /** 编辑器高度，数字按像素处理。 */
  height?: PltMarkdownEditorHeight;
  /** 编辑器宽度，数字按像素处理。 */
  width?: PltMarkdownEditorWidth;
  /** 工具栏项目；不传时使用全部基础项目。 */
  toolbar?: PltMarkdownEditorToolbarEnum[];
}

export interface PltMarkdownEditorEmits {
  /** 更新 Markdown 原文。 */
  (event: 'update:modelValue', value: string): void;
  /** 编辑区获得焦点。 */
  (event: 'focus', event: FocusEvent): void;
  /** 编辑区失去焦点。 */
  (event: 'blur', event: FocusEvent): void;
  /** Markdown 原文发生变化。 */
  (event: 'change', value: string): void;
}
