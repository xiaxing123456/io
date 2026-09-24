import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { PltTreeProps } from '@io-platform/core-ui/src';
import type { VxeTreeEvents, VxeTreeInstance } from 'vxe-pc-ui';

import { dragFileFolder, getFileFolderList } from '@admin-web/apis/file-management';
import { FolderDropType, OperationTargetType } from '@admin-web/apis/file-management/index.type';
import { nextTick, ref } from 'vue';

type FolderTreeExpose = {
  pltTreeRef: VxeTreeInstance<FileFolderNodeVo>;
};

export const useTree = ({
  emits,
}: {
  emits: (event: 'node-click', data: { res: FileFolderNodeVo; type: OperationTargetType }) => void;
}) => {
  const treeRef = ref<FolderTreeExpose>();
  const selectNode = ref<FileFolderNodeVo | null>(null);
  const treeOptions = ref<PltTreeProps<FileFolderNodeVo>>({
    titleField: 'folderName',
    keyField: 'id',
    parentField: 'parentId',
    filterValue: '',
    transform: true,
    drag: true,
    dragConfig: {
      isCrossDrag: true,
      // isPeerDrag: true,
      disabledMethod: ({ node }) => {
        if (node.system) return true;
        return false;
      },
      dragEndMethod: async ({ newNode, oldNode, dragPos }) => {
        try {
          const params = {
            folderId: oldNode.id,
            targetFolderId: newNode.id,
            dropType: dragPos === 'top' ? FolderDropType.BEFORE : FolderDropType.AFTER,
          };
          const { data } = await dragFileFolder(params);
          if (data) return true;
          return false;
        } catch (e) {
          logger.error(e);
          return false;
        }
      },
    },
    data: [],
  });

  const initTree = async () => {
    try {
      const { data } = await getFileFolderList();
      treeOptions.value = {
        ...treeOptions.value,
        data,
      };
      selectNode.value = data[0] ?? null;
      await nextTick();
      await treeRef.value?.pltTreeRef.setCurrentNode(selectNode.value);
    } catch (error) {
      logger.error(error);
    }
  };

  /** 添加文件夹节点 */
  const addFolderNode = async (node: FileFolderNodeVo) => {
    const treeInstance = treeRef.value?.pltTreeRef;
    if (!treeInstance) return;

    if (node.parentId) {
      const parentNode = treeInstance.getNodeById(String(node.parentId));
      if (parentNode) {
        await treeInstance.insertChildAt(node, parentNode, -1);
        await treeInstance.setExpandNode(parentNode, true);
      } else {
        await treeInstance.insertAt(node, -1);
      }
    } else {
      await treeInstance.insertAt(node, -1);
    }

    selectNode.value = node;
    await treeInstance.setCurrentNode(node);
    await treeInstance.scrollToNode(node);
  };

  /** 删除文件夹节点 */
  const removeFolderNode = async (node: FileFolderNodeVo) => {
    const treeInstance = treeRef.value?.pltTreeRef;
    if (!treeInstance) return;

    const currentNodeId = treeInstance.getCurrentNodeId();
    const parentNode = node.parentId
      ? treeInstance.getNodeById(String(node.parentId))
      : (treeInstance.getFullData().find(item => item.id !== node.id) ?? null);
    await treeInstance.remove(node);
    if (currentNodeId !== node.id && currentNodeId !== String(node.id)) return;

    selectNode.value = parentNode;
    await treeInstance.setCurrentNode(selectNode.value);
  };

  /** 选中节点 */
  const handleCurrentChange = ({ node }: { node: FileFolderNodeVo }) => {
    emits('node-click', { res: node, type: OperationTargetType.FOLDER });
    if (selectNode.value?.id === node.id) return;
    selectNode.value = node;
  };

  /** 节点拖拽结束事件 */
  const handleNodeDragend: VxeTreeEvents.NodeDragend<FileFolderNodeVo> = () => {
    return false;
  };

  return {
    treeRef,
    selectNode,
    treeOptions,
    initTree,
    addFolderNode,
    removeFolderNode,
    handleCurrentChange,
    handleNodeDragend,
  };
};
