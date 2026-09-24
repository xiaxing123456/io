import type { FileEntryVo, FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { PltMobileContainerPaneConfig } from '@io-platform/core-ui/src';

import { OperationTargetType } from '@admin-web/apis/file-management/index.type';
import { computed, ref } from 'vue';

export const fileManagement = () => {
  const selectNode = ref<{
    data: FileFolderNodeVo | FileEntryVo | null;
    type: OperationTargetType;
  }>();
  /** 主页面布局 */
  const layoutOption = computed(() => {
    const data: PltMobileContainerPaneConfig[] = [
      { key: 'tree', slot: 'tree', width: 280 },
      { key: 'content', slot: 'content' },
    ];
    if (selectNode.value) {
      data.push({ key: 'details', slot: 'details', width: 400, attrs: { snapSize: 10 } });
    }
    return {
      dblClickSplitter: true,
      data,
    };
  });

  const treeRef = ref();
  const folderNode = computed(() => treeRef.value?.selectNode || null);

  const handleClickNode = ({
    res,
    type,
  }: {
    res: FileFolderNodeVo | FileEntryVo;
    type: OperationTargetType;
  }) => {
    console.log('handleClickNode', res, type);
    selectNode.value = { data: res, type };
  };

  return {
    layoutOption,
    treeRef,
    folderNode,
    handleClickNode,
  };
};
