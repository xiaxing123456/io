import { computed, ref } from 'vue';

export const fileManagement = () => {
  /** 主页面布局 */
  const layoutMainList = ref([
    { key: 'tree', slot: 'tree', width: 280, minWidth: 80, maxWidth: 300 },
    { key: 'content', slot: 'content' },
  ]);

  const treeRef = ref();
  const folderNode = computed(() => treeRef.value?.selectNode || null);

  return {
    layoutMainList,
    treeRef,
    folderNode,
  };
};
