import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { PltTreeProps } from '@io-platform/core-ui/src';

import { getFileFolderList } from '@admin-web/apis/file-management';
import { nextTick, ref } from 'vue';

export const useTree = () => {
  const treeRef = ref();
  const selectNode = ref<FileFolderNodeVo | null>(null);
  const treeOptions = ref<PltTreeProps<FileFolderNodeVo>>({
    titleField: 'folderName',
    keyField: 'id',
    parentField: 'parentId',
    transform: true,
    drag: true,
    dragConfig: {
      isPeerDrag: true,
    },
    data: [],
  });

  const initTree = async () => {
    try {
      const { data } = await getFileFolderList();
      treeOptions.value.data = data;
      selectNode.value = treeOptions.value.data[0];
      await nextTick();
      await treeRef.value?.pltTreeRef?.setCurrentNode(selectNode.value);
    } catch (error) {
      logger.error(error);
    }
  };

  /** 选中节点 */
  const handleCurrentChange = ({ node }: { node: FileFolderNodeVo }) => {
    selectNode.value = node;
  };

  return { treeRef, treeOptions, initTree, handleCurrentChange };
};
