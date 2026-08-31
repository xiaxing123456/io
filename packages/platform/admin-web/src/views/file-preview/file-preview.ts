import { useFilePreview } from '@admin-web/views/file-preview/composables/use-file-preview';
import { usePreviewFullscreen } from '@admin-web/views/file-preview/composables/use-preview-fullscreen';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

export const filePreview = () => {
  const route = useRoute();
  const router = useRouter();
  const previewContainerRef = ref<HTMLElement>();
  const fileEntryId = Number(route.query.fileEntryId);
  const fileName = computed(() => String(route.query.fileName || ''));

  const preview = useFilePreview(fileEntryId);
  const { fullscreen, toggleFullscreen } = usePreviewFullscreen(previewContainerRef);

  const goBack = () => router.back();

  onMounted(() => {
    if (Number.isInteger(fileEntryId) && fileEntryId > 0) {
      void preview.prepare();
    }
  });

  return {
    ...preview,
    previewContainerRef,
    fileName,
    fullscreen,
    toggleFullscreen,
    goBack,
  };
};
