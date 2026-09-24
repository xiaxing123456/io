<!-- eslint-disable vue/no-v-html -->
<template>
  <div
    class="plt-markdown-editor"
    :class="{ 'is-disabled': isDisabled, 'is-readonly': props.readonly }"
    :style="{ height: editorHeight, width: editorWidth }"
  >
    <div v-if="!isDisabled && !props.readonly" class="plt-markdown-editor__toolbar">
      <template v-for="item in visibleToolbarItems" :key="item.key">
        <plt-tooltip
          v-if="!isToolbarGroup(item)"
          :content="item.label"
          placement="top"
          :always-show="true"
        >
          <el-button
            class="plt-markdown-editor__toolbar-button"
            text
            :loading="isToolbarItemUploading(item)"
            :disabled="isToolbarItemUploading(item)"
            :aria-label="item.label"
            @click="executeToolbarAction(item)"
          >
            <plt-icon :icon="item.icon" :size="16" />
          </el-button>
        </plt-tooltip>

        <plt-cascader-menu
          v-else
          class="plt-markdown-editor__toolbar-group"
          :options="getToolbarGroupOptions(item)"
          :disabled="isToolbarGroupUploading(item)"
          popper-class="plt-markdown-editor__toolbar-menu"
          @change="option => handleToolbarGroupChange(item, option)"
        >
          <plt-tooltip :content="item.label" placement="top" :always-show="true">
            <el-button
              class="plt-markdown-editor__toolbar-button plt-markdown-editor__toolbar-group-button"
              text
              :loading="isToolbarGroupUploading(item)"
              :disabled="isToolbarGroupUploading(item)"
              :aria-label="item.label"
            >
              <plt-icon :icon="item.icon" :size="16" />
              <plt-icon icon="ArrowDown" :size="12" />
            </el-button>
          </plt-tooltip>
        </plt-cascader-menu>
      </template>
    </div>

    <input
      ref="imageInputRef"
      class="plt-markdown-editor__image-input"
      type="file"
      :accept="imageAccept"
      @change="handleImageSelected"
    />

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

    <plt-dialog
      v-model="imageLinkDialogVisible"
      class-name="plt-markdown-editor__image-dialog"
      :title="t('imageLinkDialog.title')"
      width="480px"
      height="auto"
      :resize="false"
      :show-zoom="false"
    >
      <div class="plt-markdown-editor__image-form">
        <el-form label-position="top">
          <el-form-item :label="t('imageLinkDialog.description')">
            <el-input
              v-model="imageForm.alt"
              :placeholder="t('imageLinkDialog.descriptionPlaceholder')"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>
          <el-form-item :label="t('imageLinkDialog.url')">
            <el-input
              v-model="imageForm.url"
              :placeholder="t('imageLinkDialog.urlPlaceholder')"
              clearable
            />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <div class="plt-markdown-editor__image-dialog-footer">
          <el-button @click="closeImageLinkDialog">{{ commonT('cancel') }}</el-button>
          <el-button type="primary" @click="confirmImageLink">{{ commonT('confirm') }}</el-button>
        </div>
      </template>
    </plt-dialog>
  </div>
</template>

<script lang="ts" setup>
import type { CascaderMenuOption } from '../../types/plt-cascader-menu/plt-cascader-menu';
import type {
  PltMarkdownEditorEmits,
  PltMarkdownEditorProps,
} from '../../types/plt-markdown-editor/plt-markdown-editor';
import type {
  MarkdownToolbarEntry,
  MarkdownToolbarGroup,
  MarkdownToolbarItem,
} from './composables/use-markdown-toolbar';

import { computed, ref, toRef } from 'vue';
import { translatePlatform } from '../../locale';
import PltCascaderMenu from '../plt-cascader-menu/plt-cascader-menu.vue';
import PltDialog from '../plt-dialog/plt-dialog.vue';
import PltIcon from '../plt-icon/plt-icon.vue';
import PltMobileContainer from '../plt-mobile-container/plt-mobile-container.vue';
import PltTooltip from '../plt-tooltip/plt-tooltip.vue';
import { useMarkdownImage } from './composables/use-markdown-image';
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
const uploadImage = toRef(props, 'uploadImage');
const imageAccept = 'image/png,image/jpeg,image/webp,image/gif';

const t = (key: string) => translatePlatform(`markdownEditor.${key}`);
const commonT = (key: string) => translatePlatform(`common.${key}`);
const updateValue = (value: string) => {
  emits('update:modelValue', value);
  emits('change', value);
};
const { renderedHtml } = useMarkdownPreview(modelValue);
const { applyAction } = useMarkdownSelection(editorRef, updateValue);
const {
  imageForm,
  imageInputRef,
  imageLinkDialogVisible,
  imageUploading,
  openImageLinkDialog,
  closeImageLinkDialog,
  confirmImageLink,
  triggerImageUpload,
  handleImageSelected,
} = useMarkdownImage({
  editorRef,
  uploadImage,
  updateValue,
  emitUploadImage: file => emits('upload-image', file),
  translate: t,
});
const { toolbarItems, executeToolbarAction: executeAction } = useMarkdownToolbar(
  toolbar,
  applyAction,
  t
);

const isToolbarGroup = (item: MarkdownToolbarEntry): item is MarkdownToolbarGroup =>
  'items' in item;

const isToolbarItemVisible = (item: MarkdownToolbarItem) =>
  item.action.mode !== 'image-upload' || Boolean(props.uploadImage);

const getVisibleToolbarItems = (items: MarkdownToolbarEntry[]): MarkdownToolbarEntry[] =>
  items.reduce<MarkdownToolbarEntry[]>((visibleItems, item) => {
    if (!isToolbarGroup(item)) {
      if (isToolbarItemVisible(item)) visibleItems.push(item);
      return visibleItems;
    }

    const groupItems = item.items.filter(isToolbarItemVisible);
    if (groupItems.length === 1) {
      visibleItems.push(groupItems[0]);
    } else if (groupItems.length > 1) {
      visibleItems.push({ ...item, items: groupItems });
    }
    return visibleItems;
  }, []);

const visibleToolbarItems = computed<MarkdownToolbarEntry[]>(() =>
  getVisibleToolbarItems(toolbarItems.value)
);

const getToolbarGroupOptions = (group: MarkdownToolbarGroup): CascaderMenuOption[] =>
  group.items.map(item => ({
    label: item.label,
    value: item.key,
    icon: item.icon,
  }));

const isToolbarItemUploading = (item: MarkdownToolbarItem) =>
  item.action.mode === 'image-upload' && imageUploading.value;

const isToolbarGroupUploading = (group: MarkdownToolbarGroup) =>
  group.items.some(isToolbarItemUploading);

const executeToolbarAction = (item: MarkdownToolbarItem) => {
  if (item.action.mode === 'image-link') {
    openImageLinkDialog();
    return;
  }
  if (item.action.mode === 'image-upload') {
    triggerImageUpload();
    return;
  }
  executeAction(item);
};

const handleToolbarGroupChange = (group: MarkdownToolbarGroup, option: CascaderMenuOption) => {
  const item = group.items.find(groupItem => groupItem.key === option.value);
  if (item) executeToolbarAction(item);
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

  &__toolbar-group-button {
    width: auto;
    gap: var(--plt-margin-xs);
    padding: 0 var(--plt-padding-xs);
  }

  &__toolbar-group-button :deep(.font-svg) {
    margin-right: 0;
  }

  &__image-input {
    display: none;
  }

  &__image-form {
    padding: var(--plt-padding-l);
  }

  &__image-dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: var(--plt-margin-s);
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
