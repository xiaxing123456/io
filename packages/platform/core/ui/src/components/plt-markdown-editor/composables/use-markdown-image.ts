import type {
  PltMarkdownEditorImageUploadResult,
  PltMarkdownEditorImageUploader,
} from '../../../types/plt-markdown-editor/plt-markdown-editor';

import { ElMessage } from 'element-plus';
import { nextTick, reactive, ref, type Ref } from 'vue';

export interface MarkdownImageForm {
  /** 图片替代文本。 */
  alt: string;
  /** 图片地址。 */
  url: string;
}

export interface UseMarkdownImageOptions {
  editorRef: Ref<HTMLTextAreaElement | undefined>;
  uploadImage: Ref<PltMarkdownEditorImageUploader | undefined>;
  updateValue: (value: string) => void;
  emitUploadImage: (file: File) => void;
  translate: (key: string) => string;
}

export interface UseMarkdownImageReturn {
  imageForm: MarkdownImageForm;
  imageInputRef: Ref<HTMLInputElement | undefined>;
  imageLinkDialogVisible: Ref<boolean>;
  imageUploading: Ref<boolean>;
  openImageLinkDialog: () => void;
  closeImageLinkDialog: () => void;
  confirmImageLink: () => void;
  triggerImageUpload: () => void;
  handleImageSelected: (event: Event) => Promise<void>;
}

interface MarkdownSelectionRange {
  start: number;
  end: number;
}

const imageMimeTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const unsafeProtocolPattern = /^(?:javascript:|data:|vbscript:)/i;
const protocolPattern = /^[a-z][a-z\d+.-]*:/i;
const dataImagePattern = /^data:image\/(?:gif|jpeg|png|webp);base64,/i;

const isSafeImageUrl = (value: string) => {
  let candidate = value.trim();
  if (!candidate) return false;

  for (let index = 0; index < 5; index += 1) {
    try {
      const decoded = decodeURIComponent(candidate);
      if (decoded === candidate) break;
      candidate = decoded;
    } catch {
      break;
    }
  }

  candidate = candidate.replace(/[\x00-\x20\x7f]/g, '');
  if (unsafeProtocolPattern.test(candidate)) return false;
  if (dataImagePattern.test(candidate)) return true;
  if (/^(?:https?|ftp):/i.test(candidate)) return true;
  return !protocolPattern.test(candidate);
};

const createImageMarkdown = (alt: string, url: string) => {
  const safeAlt = alt.replaceAll('\\', '\\\\').replaceAll(']', '\\]');
  const safeUrl = url.replaceAll('\\', '\\\\').replaceAll(')', '\\)');
  return `![${safeAlt}](${safeUrl})`;
};

export const useMarkdownImage = ({
  editorRef,
  uploadImage,
  updateValue,
  emitUploadImage,
  translate,
}: UseMarkdownImageOptions): UseMarkdownImageReturn => {
  const imageForm = reactive<MarkdownImageForm>({ alt: '', url: '' });
  const imageInputRef = ref<HTMLInputElement>();
  const imageLinkDialogVisible = ref(false);
  const imageUploading = ref(false);
  const selectedRange = ref<MarkdownSelectionRange>();

  const saveSelection = () => {
    const editor = editorRef.value;
    if (!editor) return undefined;

    selectedRange.value = {
      start: editor.selectionStart,
      end: editor.selectionEnd,
    };
    return selectedRange.value;
  };

  const restoreSelection = (position: number) => {
    nextTick(() => {
      const editor = editorRef.value;
      if (!editor) return;
      editor.focus();
      editor.setSelectionRange(position, position);
    });
  };

  const insertMarkdown = (markdown: string) => {
    const editor = editorRef.value;
    if (!editor) return false;

    const value = editor.value;
    const range = selectedRange.value;
    const start = Math.min(Math.max(range?.start ?? editor.selectionStart, 0), value.length);
    const end = Math.min(Math.max(range?.end ?? editor.selectionEnd, start), value.length);
    const nextValue = `${value.slice(0, start)}${markdown}${value.slice(end)}`;
    updateValue(nextValue);
    selectedRange.value = undefined;
    restoreSelection(start + markdown.length);
    return true;
  };

  const openImageLinkDialog = () => {
    const range = saveSelection();
    const editor = editorRef.value;
    if (!range || !editor) return;

    imageForm.alt = editor.value.slice(range.start, range.end).replace(/\s+/g, ' ').trim();
    imageForm.url = '';
    imageLinkDialogVisible.value = true;
  };

  const closeImageLinkDialog = () => {
    imageLinkDialogVisible.value = false;
  };

  const confirmImageLink = () => {
    const alt = imageForm.alt.trim();
    const url = imageForm.url.trim();
    if (!alt) {
      ElMessage.warning(translate('imageLinkDialog.descriptionRequired'));
      return;
    }
    if (!url) {
      ElMessage.warning(translate('imageLinkDialog.urlRequired'));
      return;
    }
    if (!isSafeImageUrl(url)) {
      ElMessage.warning(translate('imageLinkDialog.urlInvalid'));
      return;
    }

    if (insertMarkdown(createImageMarkdown(alt, url))) {
      closeImageLinkDialog();
    }
  };

  const triggerImageUpload = () => {
    if (imageUploading.value) return;
    saveSelection();
    imageInputRef.value?.click();
  };

  const handleImageSelected = async (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;

    const file = target.files?.[0];
    target.value = '';
    if (!file) return;

    if (!imageMimeTypes.includes(file.type)) {
      ElMessage.warning(translate('imageUpload.typeUnsupported'));
      return;
    }

    emitUploadImage(file);
    const uploader = uploadImage.value;
    if (!uploader) return;

    imageUploading.value = true;
    try {
      const result: PltMarkdownEditorImageUploadResult = await uploader(file);
      const url = result.url.trim();
      if (!url) {
        ElMessage.error(translate('imageUpload.urlMissing'));
        return;
      }
      if (!isSafeImageUrl(url)) {
        ElMessage.error(translate('imageLinkDialog.urlInvalid'));
        return;
      }

      const alt = result.alt?.trim() || file.name;
      insertMarkdown(createImageMarkdown(alt, url));
    } catch {
      ElMessage.error(translate('imageUpload.failed'));
    } finally {
      imageUploading.value = false;
    }
  };

  return {
    imageForm,
    imageInputRef,
    imageLinkDialogVisible,
    imageUploading,
    openImageLinkDialog,
    closeImageLinkDialog,
    confirmImageLink,
    triggerImageUpload,
    handleImageSelected,
  };
};
