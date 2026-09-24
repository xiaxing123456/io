import type { ReleaseResourcesPlayQuery } from '@admin-web/views/release-resources-play/release-resources-play.type';

import { createPreviewSession } from '@admin-web/apis/file';
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

export const releaseResourcesPlay = () => {
  const route = useRoute();
  const queryParams = computed<ReleaseResourcesPlayQuery>(() => route.query);
  const previewContainerRef = ref<HTMLElement>();
  const sha256 = computed(() => {
    return route.query.sha256 as string;
  });

  const previewUrl = ref('');

  const initPage = async () => {
    try {
      const { activeObjectPrefix, sourceRootPath } = queryParams.value;
      console.log(activeObjectPrefix, sourceRootPath);
      const { data: data2 } = await createPreviewSession({
        activeObjectPrefix: activeObjectPrefix,
        sourceRootPath: sourceRootPath,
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
