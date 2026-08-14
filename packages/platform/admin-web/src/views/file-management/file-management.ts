import { ref } from 'vue';

export const fileManagement = () => {
  /** 主页面布局 */
  const layoutMainList = ref([
    { key: 'tree', slot: 'tree', width: 280, minWidth: 80, maxWidth: 300 },
    { key: 'content', slot: 'content' },
  ]);

  return {
    layoutMainList,
  };
};
