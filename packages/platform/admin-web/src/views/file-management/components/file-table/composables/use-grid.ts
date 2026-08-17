import type { FileEntryVo } from '@admin-web/apis/file-management/index.type';
import type { PltGridProps } from '@io-platform/core-ui/src';

import { ref } from 'vue';

export const useGrid = () => {
  const pltGridRef = ref();
  const selectedList = ref<FileEntryVo[]>([]);
  const pltGridOption = ref<PltGridProps>({
    border: true,
    stripe: true,
    columns: [
      {
        field: 'fileName',
        title: '文件名称',
      },
      {
        field: 'nickname',
        title: '文件版本标签',
      },
    ],
    data: [],
  });

  return {
    pltGridRef,
    selectedList,
    pltGridOption,
  };
};
