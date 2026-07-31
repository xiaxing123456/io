import { useGrid } from '@admin-web/views/power-managemement/composables/use-grid';
import { useTree } from '@admin-web/views/power-managemement/composables/use-tree';
import { nextTick, onMounted, ref } from 'vue';

export const powerManagemement = () => {
  const pageRef = ref();
  const treeRef = ref();
  /** 主页面布局 */
  const layoutMainList = ref([
    { key: 'tree', slot: 'tree', width: 200, minWidth: 80, maxWidth: 400 },
    { key: 'content', slot: 'content' },
  ]);

  const { treeOptions, selectNode, handleCurrentChange, initTree } = useTree();
  const {
    powerContainerRef,
    pltGridRef,
    pltGridOption,
    initTable,
    isColumnTick,
    isAllColumnTick,
    isSomeColumnTick,
    handleChange,
    handleColumnChange,
  } = useGrid({
    selectNode,
  });
  const initPage = async () => {
    await initTree();
    await nextTick();
    await treeRef.value?.pltTreeRef?.setCurrentNode(selectNode.value);
  };

  onMounted(async () => {
    await initPage();
  });

  return {
    pageRef,
    treeRef,
    layoutMainList,

    treeOptions,
    selectNode,
    handleCurrentChange,

    powerContainerRef,
    pltGridRef,
    pltGridOption,
    initTable,
    isColumnTick,
    isAllColumnTick,
    isSomeColumnTick,
    handleChange,
    handleColumnChange,
  };
};
