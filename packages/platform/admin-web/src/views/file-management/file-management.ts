import { computed, ref } from 'vue';

export const fileManagement = () => {
  /** 主页面布局 */
  const layoutOption = ref({
    dblClickSplitter: true,
    orientation: 'row',
    data: [
      { key: 'tree', slot: 'tree', width: 280, collapsible: true },
      { key: 'content', slot: 'content' },
      { key: 'details', slot: 'details', width: 400 },
    ],
    expandBorder: [{ num: 1, leftBtn: false, rightBtn: false }],
  });

  const treeRef = ref();
  const folderNode = computed(() => treeRef.value?.selectNode || null);

  return {
    layoutOption,
    treeRef,
    folderNode,
  };
};
