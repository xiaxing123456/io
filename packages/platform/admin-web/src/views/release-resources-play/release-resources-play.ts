import type { ReleaseResourcesPlayQuery } from '@admin-web/views/release-resources-play/release-resources-play.type';

import { createPreviewSession } from '@admin-web/apis/file';
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

export const releaseResourcesPlay = () => {
  const route = useRoute();
  const queryParams = route.query as ReleaseResourcesPlayQuery;
  const previewUrl = ref('');
  const previewError = ref(false);

  const initPage = async () => {
    try {
      const { activeObjectPrefix, sourceRootPath } = queryParams;
      console.log(activeObjectPrefix, sourceRootPath);
      const { data: data2 } = await createPreviewSession({
        activeObjectPrefix: activeObjectPrefix,
        sourceRootPath: sourceRootPath,
        entryPath: 'index.html',
      });
      previewUrl.value = `/api${data2.previewPath}`;
    } catch (e) {
      previewError.value = true;
      logger.error(e);
    }
  };

  onMounted(async () => {
    await initPage();
  });

  return { previewError, previewUrl };
};
