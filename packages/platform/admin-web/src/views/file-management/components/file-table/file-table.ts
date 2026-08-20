import { useBtn } from '@admin-web/views/file-management/components/file-table/composables/use-btn';
import { useGrid } from '@admin-web/views/file-management/components/file-table/composables/use-grid';

export const fileTable = () => {
  const { pltGridRef, selectedList, pltGridOption } = useGrid();
  const { actionButtonList, multipleUploadDialogInfo } = useBtn();
  return {
    pltGridRef,
    selectedList,
    pltGridOption,

    actionButtonList,
    multipleUploadDialogInfo,
  };
};
