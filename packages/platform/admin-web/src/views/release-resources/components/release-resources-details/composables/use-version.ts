import type { GameResourceVersionVo } from '@admin-web/apis/release-resources/index.type';
import type { PltGridProps } from '@io-platform/core-ui/src/types/plt-grid/plt-grid';

import { formatResourceVersionStatus } from '@admin-web/views/release-resources/composables/common';
import { ref } from 'vue';

export const useVersion = () => {
  const pltGridRef = ref();
  const pltGridOption = ref<PltGridProps<GameResourceVersionVo>>({
    columns: [
      {
        field: 'versionNo',
        title: '版本号',
      },
      {
        field: 'releaseNote',
        title: '更新说明',
      },
      {
        field: 'updateTime',
        title: '更新时间',
      },
      {
        field: 'versionStatus',
        title: '状态',
        formatter: ({ cellValue }) => {
          return formatResourceVersionStatus(cellValue).name;
        },
      },
      {
        field: 'operation',
        title: '操作',
        slots: {
          default: 'operation',
        },
      },
    ],
    data: [],
  });
  return { pltGridRef, pltGridOption };
};
