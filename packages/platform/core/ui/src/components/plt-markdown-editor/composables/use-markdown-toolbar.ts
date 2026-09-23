import type { MarkdownSelectionAction } from './use-markdown-selection';

import { computed, type ComputedRef, type Ref } from 'vue';
import { PltMarkdownEditorToolbarEnum } from '../../../enums/plt-markdown-editor/plt-markdown-editor.enum';

export type MarkdownToolbarAction =
  | MarkdownSelectionAction
  | { mode: 'image-link' | 'image-upload' };

export interface MarkdownToolbarItem {
  key: PltMarkdownEditorToolbarEnum;
  icon: string;
  label: string;
  action: MarkdownToolbarAction;
}

export interface MarkdownToolbarGroup {
  key: MarkdownToolbarGroupKey;
  icon: string;
  label: string;
  items: MarkdownToolbarItem[];
}

export type MarkdownToolbarGroupKey = 'heading' | 'list' | 'code' | 'image';

export type MarkdownToolbarEntry = MarkdownToolbarItem | MarkdownToolbarGroup;

export interface MarkdownToolbarReturn {
  toolbarItems: ComputedRef<MarkdownToolbarEntry[]>;
  executeToolbarAction: (item: MarkdownToolbarItem) => void;
}

type Translate = (key: string) => string;

type MarkdownToolbarItemDefinition = Omit<MarkdownToolbarItem, 'label'> & {
  labelKey: string;
  placeholderKey?: string;
};

type MarkdownToolbarDefinition =
  | (MarkdownToolbarItemDefinition & { type: 'item' })
  | {
      type: 'group';
      key: MarkdownToolbarGroupKey;
      icon: string;
      labelKey: string;
      items: MarkdownToolbarItemDefinition[];
    };

const toolbarDefinitions: MarkdownToolbarDefinition[] = [
  {
    type: 'group',
    key: 'heading',
    icon: 'Document',
    labelKey: 'heading',
    items: [
      {
        key: PltMarkdownEditorToolbarEnum.Heading1,
        icon: 'Document',
        action: { mode: 'line-prefix', prefix: '# ' },
        labelKey: 'heading1',
        placeholderKey: 'heading',
      },
      {
        key: PltMarkdownEditorToolbarEnum.Heading2,
        icon: 'Document',
        action: { mode: 'line-prefix', prefix: '## ' },
        labelKey: 'heading2',
        placeholderKey: 'heading',
      },
      {
        key: PltMarkdownEditorToolbarEnum.Heading3,
        icon: 'Document',
        action: { mode: 'line-prefix', prefix: '### ' },
        labelKey: 'heading3',
        placeholderKey: 'heading',
      },
    ],
  },
  {
    type: 'item',
    key: PltMarkdownEditorToolbarEnum.Bold,
    icon: 'EditPen',
    action: { mode: 'wrap', prefix: '**', suffix: '**' },
    labelKey: 'bold',
    placeholderKey: 'bold',
  },
  {
    type: 'item',
    key: PltMarkdownEditorToolbarEnum.Italic,
    icon: 'EditPen',
    action: { mode: 'wrap', prefix: '*', suffix: '*' },
    labelKey: 'italic',
    placeholderKey: 'italic',
  },
  {
    type: 'item',
    key: PltMarkdownEditorToolbarEnum.Strike,
    icon: 'Tickets',
    action: { mode: 'wrap', prefix: '~~', suffix: '~~' },
    labelKey: 'strike',
    placeholderKey: 'strike',
  },
  {
    type: 'item',
    key: PltMarkdownEditorToolbarEnum.Blockquote,
    icon: 'ChatLineSquare',
    action: { mode: 'line-prefix', prefix: '> ' },
    labelKey: 'blockquote',
    placeholderKey: 'blockquote',
  },
  {
    type: 'group',
    key: 'list',
    icon: 'List',
    labelKey: 'list',
    items: [
      {
        key: PltMarkdownEditorToolbarEnum.UnorderedList,
        icon: 'List',
        action: { mode: 'line-prefix', prefix: '- ' },
        labelKey: 'unorderedList',
        placeholderKey: 'listItem',
      },
      {
        key: PltMarkdownEditorToolbarEnum.OrderedList,
        icon: 'List',
        action: { mode: 'line-prefix', prefix: '1. ' },
        labelKey: 'orderedList',
        placeholderKey: 'listItem',
      },
    ],
  },
  {
    type: 'group',
    key: 'code',
    icon: 'SetUp',
    labelKey: 'code',
    items: [
      {
        key: PltMarkdownEditorToolbarEnum.InlineCode,
        icon: 'SetUp',
        action: { mode: 'wrap', prefix: '`', suffix: '`' },
        labelKey: 'inlineCode',
        placeholderKey: 'code',
      },
      {
        key: PltMarkdownEditorToolbarEnum.CodeBlock,
        icon: 'DocumentCopy',
        action: { mode: 'insert', prefix: '```\n', suffix: '\n```' },
        labelKey: 'codeBlock',
        placeholderKey: 'code',
      },
    ],
  },
  {
    type: 'item',
    key: PltMarkdownEditorToolbarEnum.Link,
    icon: 'Link',
    action: {
      mode: 'wrap',
      prefix: '[',
      suffix: '](https://example.com)',
    },
    labelKey: 'link',
    placeholderKey: 'link',
  },
  {
    type: 'group',
    key: 'image',
    icon: 'Picture',
    labelKey: 'image',
    items: [
      {
        key: PltMarkdownEditorToolbarEnum.ImageLink,
        icon: 'Picture',
        action: { mode: 'image-link' },
        labelKey: 'imageLink',
      },
      {
        key: PltMarkdownEditorToolbarEnum.ImageUpload,
        icon: 'Upload',
        action: { mode: 'image-upload' },
        labelKey: 'imageUpload',
      },
    ],
  },
  {
    type: 'item',
    key: PltMarkdownEditorToolbarEnum.HorizontalRule,
    icon: 'Minus',
    action: { mode: 'insert', prefix: '\n---\n' },
    labelKey: 'horizontalRule',
  },
];

const groupDefinitions = toolbarDefinitions.filter(
  (definition): definition is Extract<MarkdownToolbarDefinition, { type: 'group' }> =>
    definition.type === 'group'
);
const leafDefinitions = toolbarDefinitions.flatMap(definition =>
  definition.type === 'group' ? definition.items : [definition]
);
const leafDefinitionMap = new Map(
  leafDefinitions.map(definition => [definition.key, definition] as const)
);
const defaultToolbar = leafDefinitions.map(definition => definition.key);

const createToolbarItem = (definition: MarkdownToolbarItemDefinition, translate: Translate) => {
  const action = definition.placeholderKey
    ? {
        ...definition.action,
        placeholder: translate(`insert.${definition.placeholderKey}`),
      }
    : definition.action;

  return {
    key: definition.key,
    icon: definition.icon,
    action,
    label: translate(`toolbar.${definition.labelKey}`),
  };
};

const isSelectionAction = (action: MarkdownToolbarAction): action is MarkdownSelectionAction =>
  action.mode === 'wrap' || action.mode === 'line-prefix' || action.mode === 'insert';

export const useMarkdownToolbar = (
  toolbar: Ref<PltMarkdownEditorToolbarEnum[] | undefined>,
  applyAction: (action: MarkdownSelectionAction) => void,
  translate: Translate
): MarkdownToolbarReturn => {
  const toolbarItems = computed<MarkdownToolbarEntry[]>(() => {
    const selectedToolbar = toolbar.value ?? defaultToolbar;
    const entries: MarkdownToolbarEntry[] = [];
    const groupedEntries = new Map<MarkdownToolbarGroupKey, MarkdownToolbarGroup>();

    selectedToolbar.forEach(key => {
      const itemDefinition = leafDefinitionMap.get(key);
      if (!itemDefinition) return;

      const item = createToolbarItem(itemDefinition, translate);
      const groupDefinition = groupDefinitions.find(group =>
        group.items.some(groupItem => groupItem.key === key)
      );
      if (!groupDefinition) {
        entries.push(item);
        return;
      }

      const existingGroup = groupedEntries.get(groupDefinition.key);
      if (existingGroup) {
        existingGroup.items.push(item);
        return;
      }

      const group: MarkdownToolbarGroup = {
        key: groupDefinition.key,
        icon: groupDefinition.icon,
        label: translate(`toolbarGroups.${groupDefinition.labelKey}`),
        items: [item],
      };
      groupedEntries.set(group.key, group);
      entries.push(group);
    });

    return entries;
  });

  const executeToolbarAction = (item: MarkdownToolbarItem) => {
    if (!isSelectionAction(item.action)) return;
    applyAction(item.action);
  };

  return { toolbarItems, executeToolbarAction };
};
