import type { FileEntryVo, FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { PltGridProps } from '@io-platform/core-ui/src';
import type { Ref } from 'vue';
import type { VxePagerDefines } from 'vxe-pc-ui';

import { queryFileEntryList } from '@admin-web/apis/file-management';
import { OperationTargetType } from '@admin-web/apis/file-management/index.type';
import { useApi } from '@admin-web/composables/use-api';
import { debounce } from 'lodash';
import { reactive, ref } from 'vue';
export const useGrid = ({
  emits,
  pltMainRef,
  folderNode,
}: {
  pltMainRef: Ref<HTMLElement>;
  folderNode: Ref<FileFolderNodeVo | undefined>;
  emits: (event: 'select-row', data: { res: FileEntryVo; type: OperationTargetType }) => void;
}) => {
  const pltGridRef = ref();
  const selectedList = ref<FileEntryVo[]>([]);
  const pltGridOption = ref<PltGridProps>({
    columns: [
      {
        field: 'fileName',
        title: '文件名称',
        slots: {
          default: 'fullName',
        },
      },
      {
        field: 'fileSize',
        title: '文件大小',
        slots: {
          default: 'fileSize',
        },
      },
      {
        field: 'currentVersionNo',
        title: '版本号',
      },
    ],
    data: [],
  });
  const pagination = reactive({
    page: 1,
    total: 0,
    pageSize: 100,
    pageSizes: [100, 200, 500],
  });

  /** 初始化表格 */
  const initGrid = debounce(
    useApi(
      async (folderId: number) => {
        try {
          selectedList.value = [];
          pltGridRef.value.$plt.clearCurrentRow();
          const params = {
            folderId,
            param: {
              start: pagination.page - 1,
              limit: pagination.pageSize,
            },
          };
          const { data } = await queryFileEntryList(params);
          pagination.total = data.total;
          pltGridOption.value.data = data.records;
        } catch (e) {
          logger.log(e);
        }
      },
      pltMainRef,
      { showLoading: true, debounce: false }
    ).fetchResource,
    100
  );

  const handleSelectChange = ({ rows, row }: { rows: FileEntryVo[]; row: FileEntryVo }) => {
    selectedList.value = rows;
    emits('select-row', { res: row, type: OperationTargetType.FILE });
  };

  const handlePageChange = ({ currentPage, pageSize }: VxePagerDefines.PageChangeEventParams) => {
    pagination.page = currentPage;
    pagination.pageSize = pageSize;
    initGrid(folderNode.value?.id);
  };

  return {
    pltGridRef,
    selectedList,
    pltGridOption,
    pagination,
    initGrid,
    handleSelectChange,
    handlePageChange,
  };
};
