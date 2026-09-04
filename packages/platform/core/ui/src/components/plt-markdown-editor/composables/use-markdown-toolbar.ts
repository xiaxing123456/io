import type { MarkdownSelectionAction } from './use-markdown-selection';

import { computed, type ComputedRef, type Ref } from 'vue';
import { PltMarkdownEditorToolbarEnum } from '../../../enums/plt-markdown-editor/plt-markdown-editor.enum';

export interface MarkdownToolbarItem {
  key: PltMarkdownEditorToolbarEnum;
  icon: string;
  label: string;
  action: MarkdownSelectionAction;
}

export interface MarkdownToolbarReturn {
  toolbarItems: ComputedRef<MarkdownToolbarItem[]>;
  executeToolbarAction: (item: MarkdownToolbarItem) => void;
}

type Translate = (key: string) => string;

type MarkdownToolbarDefinition = Omit<MarkdownToolbarItem, 'label'> & {
  placeholderKey?: string;
};

const toolbarDefinitions: Record<PltMarkdownEditorToolbarEnum, MarkdownToolbarDefinition> = {
  [PltMarkdownEditorToolbarEnum.Heading1]: {
    key: PltMarkdownEditorToolbarEnum.Heading1,
    icon: 'Document',
    action: { mode: 'line-prefix', prefix: '# ' },
    placeholderKey: 'heading',
  },
  [PltMarkdownEditorToolbarEnum.Heading2]: {
    key: PltMarkdownEditorToolbarEnum.Heading2,
    icon: 'Document',
    action: { mode: 'line-prefix', prefix: '## ' },
    placeholderKey: 'heading',
  },
  [PltMarkdownEditorToolbarEnum.Heading3]: {
    key: PltMarkdownEditorToolbarEnum.Heading3,
    icon: 'Document',
    action: { mode: 'line-prefix', prefix: '### ' },
    placeholderKey: 'heading',
  },
  [PltMarkdownEditorToolbarEnum.Bold]: {
    key: PltMarkdownEditorToolbarEnum.Bold,
    icon: 'EditPen',
    action: { mode: 'wrap', prefix: '**', suffix: '**' },
    placeholderKey: 'bold',
  },
  [PltMarkdownEditorToolbarEnum.Italic]: {
    key: PltMarkdownEditorToolbarEnum.Italic,
    icon: 'EditPen',
    action: { mode: 'wrap', prefix: '*', suffix: '*' },
    placeholderKey: 'italic',
  },
  [PltMarkdownEditorToolbarEnum.Strike]: {
    key: PltMarkdownEditorToolbarEnum.Strike,
    icon: 'Tickets',
    action: { mode: 'wrap', prefix: '~~', suffix: '~~' },
    placeholderKey: 'strike',
  },
  [PltMarkdownEditorToolbarEnum.Blockquote]: {
    key: PltMarkdownEditorToolbarEnum.Blockquote,
    icon: 'ChatLineSquare',
    action: { mode: 'line-prefix', prefix: '> ' },
    placeholderKey: 'blockquote',
  },
  [PltMarkdownEditorToolbarEnum.UnorderedList]: {
    key: PltMarkdownEditorToolbarEnum.UnorderedList,
    icon: 'List',
    action: { mode: 'line-prefix', prefix: '- ' },
    placeholderKey: 'listItem',
  },
  [PltMarkdownEditorToolbarEnum.OrderedList]: {
    key: PltMarkdownEditorToolbarEnum.OrderedList,
    icon: 'List',
    action: { mode: 'line-prefix', prefix: '1. ' },
    placeholderKey: 'listItem',
  },
  [PltMarkdownEditorToolbarEnum.InlineCode]: {
    key: PltMarkdownEditorToolbarEnum.InlineCode,
    icon: 'SetUp',
    action: { mode: 'wrap', prefix: '`', suffix: '`' },
    placeholderKey: 'code',
  },
  [PltMarkdownEditorToolbarEnum.CodeBlock]: {
    key: PltMarkdownEditorToolbarEnum.CodeBlock,
    icon: 'DocumentCopy',
    action: { mode: 'insert', prefix: '```\n', suffix: '\n```' },
    placeholderKey: 'code',
  },
  [PltMarkdownEditorToolbarEnum.Link]: {
    key: PltMarkdownEditorToolbarEnum.Link,
    icon: 'Link',
    action: {
      mode: 'wrap',
      prefix: '[',
      suffix: '](https://example.com)',
    },
    placeholderKey: 'link',
  },
  [PltMarkdownEditorToolbarEnum.HorizontalRule]: {
    key: PltMarkdownEditorToolbarEnum.HorizontalRule,
    icon: 'Minus',
    action: { mode: 'insert', prefix: '\n---\n' },
  },
};

const labelKeys: Record<PltMarkdownEditorToolbarEnum, string> = {
  [PltMarkdownEditorToolbarEnum.Heading1]: 'heading1',
  [PltMarkdownEditorToolbarEnum.Heading2]: 'heading2',
  [PltMarkdownEditorToolbarEnum.Heading3]: 'heading3',
  [PltMarkdownEditorToolbarEnum.Bold]: 'bold',
  [PltMarkdownEditorToolbarEnum.Italic]: 'italic',
  [PltMarkdownEditorToolbarEnum.Strike]: 'strike',
  [PltMarkdownEditorToolbarEnum.Blockquote]: 'blockquote',
  [PltMarkdownEditorToolbarEnum.UnorderedList]: 'unorderedList',
  [PltMarkdownEditorToolbarEnum.OrderedList]: 'orderedList',
  [PltMarkdownEditorToolbarEnum.InlineCode]: 'inlineCode',
  [PltMarkdownEditorToolbarEnum.CodeBlock]: 'codeBlock',
  [PltMarkdownEditorToolbarEnum.Link]: 'link',
  [PltMarkdownEditorToolbarEnum.HorizontalRule]: 'horizontalRule',
};

const defaultToolbar = Object.values(toolbarDefinitions).map(item => item.key);

export const useMarkdownToolbar = (
  toolbar: Ref<PltMarkdownEditorToolbarEnum[] | undefined>,
  applyAction: (action: MarkdownSelectionAction) => void,
  translate: Translate
): MarkdownToolbarReturn => {
  const toolbarItems = computed(() => {
    const selectedToolbar = toolbar.value || defaultToolbar;
    return selectedToolbar.flatMap(key => {
      const definition = toolbarDefinitions[key];
      if (!definition) return [];

      const { placeholderKey, ...toolbarItem } = definition;
      const action = placeholderKey
        ? {
            ...toolbarItem.action,
            placeholder: translate(`insert.${placeholderKey}`),
          }
        : toolbarItem.action;

      return [
        {
          ...toolbarItem,
          action,
          label: translate(`toolbar.${labelKeys[key]}`),
        },
      ];
    });
  });

  const executeToolbarAction = (item: MarkdownToolbarItem) => {
    applyAction(item.action);
  };

  return { toolbarItems, executeToolbarAction };
};
