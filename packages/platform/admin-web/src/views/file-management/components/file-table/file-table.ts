import type {
  FileEntryVo,
  FileFolderNodeVo,
  OperationTargetType,
} from '@admin-web/apis/file-management/index.type';
import type { FileTableProps } from '@admin-web/views/file-management/components/file-table/file-table.type';

import { useBtn } from '@admin-web/views/file-management/components/file-table/composables/use-btn';
import { useGrid } from '@admin-web/views/file-management/components/file-table/composables/use-grid';
import { cloneDeep } from 'lodash';
import { ref, watch } from 'vue';

export const fileTable = ({
  props,
  emits,
}: {
  props: FileTableProps;
  emits: (event: 'select-row', data: { res: FileEntryVo; type: OperationTargetType }) => void;
}) => {
  const pltMainRef = ref();
  const folderNode = ref<FileFolderNodeVo>();

  const {
    pltGridRef,
    selectedList,
    pltGridOption,
    pagination,
    initGrid,
    handleSelectChange,
    handlePageChange,
  } = useGrid({ emits, pltMainRef, folderNode });
  const { actionButtonList, multipleUploadDialogInfo, handleMultipleUploadDialogClose } = useBtn({
    props,
    folderNode,
    selectedList,
    initGrid,
  });

  watch(
    () => props.folderNode,
    () => {
      if (props.folderNode && props.folderNode.id && folderNode.value?.id !== props.folderNode.id) {
        folderNode.value = cloneDeep(props.folderNode);
        initGrid(folderNode.value.id);
      }
    },
    {
      deep: true,
      immediate: true,
    }
  );
  return {
    pltMainRef,
    pltGridRef,
    selectedList,
    pltGridOption,
    pagination,
    handleSelectChange,
    handlePageChange,

    actionButtonList,
    multipleUploadDialogInfo,
    handleMultipleUploadDialogClose,
  };
};
