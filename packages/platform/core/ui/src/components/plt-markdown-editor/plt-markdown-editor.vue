<!-- eslint-disable vue/no-v-html -->
<template>
  <div
    class="plt-markdown-editor"
    :class="{ 'is-disabled': isDisabled, 'is-readonly': props.readonly }"
    :style="{ height: editorHeight, width: editorWidth }"
  >
    <div v-if="!isDisabled && !props.readonly" class="plt-markdown-editor__toolbar">
      <plt-tooltip
        v-for="item in toolbarItems"
        :key="item.key"
        :content="item.label"
        placement="top"
        :always-show="true"
      >
        <el-button
          class="plt-markdown-editor__toolbar-button"
          text
          :aria-label="item.label"
          @click="executeToolbarAction(item)"
        >
          <plt-icon :icon="item.icon" :size="16" />
        </el-button>
      </plt-tooltip>
    </div>

    <div class="plt-markdown-editor__body">
      <plt-mobile-container class="plt-markdown-editor__panes" :data="paneData" orientation="row">
        <template #editor>
          <section class="plt-markdown-editor__pane plt-markdown-editor__pane--editor">
            <div class="plt-markdown-editor__pane-title">{{ t('editor') }}</div>
            <textarea
              ref="editorRef"
              class="plt-markdown-editor__textarea"
              :value="modelValue"
              :placeholder="props.placeholder || t('placeholder')"
              :disabled="isDisabled"
              :readonly="props.readonly"
              :aria-label="t('editor')"
              @input="handleInput"
              @focus="handleFocus"
              @blur="handleBlur"
            />
          </section>
        </template>
        <template #preview>
          <section class="plt-markdown-editor__pane plt-markdown-editor__pane--preview">
            <div class="plt-markdown-editor__pane-title">{{ t('preview') }}</div>
            <div
              v-if="renderedHtml"
              class="plt-markdown-editor__preview-content"
              v-html="renderedHtml"
            />
            <div v-else class="plt-markdown-editor__empty">{{ t('empty') }}</div>
          </section>
        </template>
      </plt-mobile-container>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type {
  PltMarkdownEditorEmits,
  PltMarkdownEditorProps,
} from '../../types/plt-markdown-editor/plt-markdown-editor';

import { computed, ref, toRef } from 'vue';
import { translatePlatform } from '../../locale';
import PltIcon from '../plt-icon/plt-icon.vue';
import PltMobileContainer from '../plt-mobile-container/plt-mobile-container';
import PltTooltip from '../plt-tooltip/plt-tooltip.vue';
import { useMarkdownPreview } from './composables/use-markdown-preview';
import { useMarkdownSelection } from './composables/use-markdown-selection';
import { useMarkdownToolbar } from './composables/use-markdown-toolbar';

/** Markdown 编辑器：左侧编辑原文，右侧展示实时预览。 */
defineOptions({
  name: 'PltMarkdownEditor',
});

const props = withDefaults(defineProps<PltMarkdownEditorProps>(), {
  modelValue: '',
  placeholder: '',
  disabled: false,
  readonly: false,
  height: 520,
  width: '100%',
  toolbar: undefined,
});
const emits = defineEmits<PltMarkdownEditorEmits>();

const editorRef = ref<HTMLTextAreaElement>();
const modelValue = computed(() => props.modelValue || '');
const isDisabled = computed(() => props.disabled);
const editorHeight = computed(() =>
  typeof props.height === 'number' ? `${props.height}px` : props.height
);
const editorWidth = computed(() =>
  typeof props.width === 'number' ? `${props.width}px` : props.width
);
const paneData = [
  { key: 'editor', slot: 'editor', width: '50%', minWidth: 240 },
  { key: 'preview', slot: 'preview', width: '50%', minWidth: 240 },
];
const toolbar = toRef(props, 'toolbar');

const t = (key: string) => translatePlatform(`markdownEditor.${key}`);
const { renderedHtml } = useMarkdownPreview(modelValue);
const { applyAction } = useMarkdownSelection(editorRef, value => {
  emits('update:modelValue', value);
  emits('change', value);
});
const { toolbarItems, executeToolbarAction: executeAction } = useMarkdownToolbar(
  toolbar,
  applyAction,
  t
);

const executeToolbarAction = (item: (typeof toolbarItems.value)[number]) => {
  executeAction(item);
};

const handleInput = (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLTextAreaElement)) return;
  emits('update:modelValue', target.value);
  emits('change', target.value);
};

const handleFocus = (event: FocusEvent) => emits('focus', event);
const handleBlur = (event: FocusEvent) => emits('blur', event);
</script>

<style lang="scss" scoped>
.plt-markdown-editor {
  display: flex;
  min-height: 240px;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--plt-color-border);
  border-radius: var(--plt-radius-s);
  background: var(--plt-color-bg-container);
  color: var(--plt-color-text-primary);

  &__toolbar {
    display: flex;
    min-height: 40px;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--plt-margin-xs);
    padding: 0 var(--plt-padding-s);
    border-bottom: 1px solid var(--plt-color-border);
    background: var(--plt-color-fill-light);
  }

  &__toolbar-button {
    width: 30px;
    height: 30px;
    margin: 0;
    padding: 0;
    color: var(--plt-color-text-regular);
    font-size: var(--plt-font-size-ms);
  }

  &__body,
  &__panes {
    min-height: 0;
    flex: 1;
  }

  &__pane {
    display: flex;
    height: 100%;
    min-width: 0;
    flex-direction: column;
    background: var(--plt-color-bg-container);
  }

  &__pane-title {
    flex: none;
    padding: var(--plt-padding-s) var(--plt-padding-m);
    border-bottom: 1px solid var(--plt-color-border-light);
    color: var(--plt-color-text-secondary);
    font-size: var(--plt-font-size-xs);
    font-weight: var(--plt-font-weight-medium);
  }

  &__textarea,
  &__preview-content {
    width: 100%;
    min-height: 0;
    flex: 1;
    padding: var(--plt-padding-m);
    overflow: auto;
    box-sizing: border-box;
  }

  &__textarea {
    resize: none;
    border: 0;
    outline: 0;
    background: var(--plt-color-bg-textarea);
    color: var(--plt-color-text-primary);
    font-family: ui-monospace, SFMono-Regular, Consolas, 'Liberation Mono', monospace;
    font-size: var(--plt-font-size-xs);
    line-height: 1.6;
  }

  &__textarea:focus {
    box-shadow: inset 0 0 0 1px var(--plt-color-primary);
  }

  &__empty {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    padding: var(--plt-padding-l);
    color: var(--plt-color-text-placeholder);
  }

  &__preview-content {
    color: var(--plt-color-text-regular);
    line-height: 1.6;
    overflow-wrap: anywhere;
  }

  &__preview-content :deep(:first-child) {
    margin-top: 0;
  }

  &__preview-content :deep(:last-child) {
    margin-bottom: 0;
  }

  &__preview-content :deep(pre) {
    padding: var(--plt-padding-m);
    overflow: auto;
    border-radius: var(--plt-radius-s);
    background: var(--plt-color-fill);
  }

  &__preview-content :deep(code) {
    padding: 2px 4px;
    border-radius: var(--plt-radius-xs);
    background: var(--plt-color-fill);
    font-family: ui-monospace, SFMono-Regular, Consolas, 'Liberation Mono', monospace;
  }

  &__preview-content :deep(pre code) {
    padding: 0;
    background: transparent;
  }

  &__preview-content :deep(blockquote) {
    margin-left: 0;
    padding-left: var(--plt-padding-m);
    border-left: 3px solid var(--plt-color-primary);
    color: var(--plt-color-text-secondary);
  }

  &__preview-content :deep(img) {
    max-width: 100%;
  }

  &__preview-content :deep(table) {
    width: 100%;
    border-collapse: collapse;
  }

  &__preview-content :deep(th),
  &__preview-content :deep(td) {
    padding: var(--plt-padding-s);
    border: 1px solid var(--plt-color-border);
    text-align: left;
  }

  &.is-disabled {
    opacity: 0.65;
  }
}
</style>
