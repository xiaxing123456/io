import { createPreviewSession, fileArchiveFina } from '@admin-web/apis/file';
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

export const filePreview = () => {
  const route = useRoute();
  const previewContainerRef = ref<HTMLElement>();
  const sha256 = computed(() => {
    return route.query.sha256 as string;
  });

  const previewUrl = ref('');

  const initPage = async () => {
    try {
      const { data } = await fileArchiveFina(sha256.value);

      const { data: data2 } = await createPreviewSession({
        activeObjectPrefix: data.activeObjectPrefix,
        sourceRootPath: data.sourceRootPath,
        entryPath: 'index.html',
      });
      previewUrl.value = `/api${data2.previewPath}`;
    } catch (e) {
      logger.error(e);
    }
  };
  onMounted(async () => {
    await initPage();
  });

  return { previewUrl };
};
