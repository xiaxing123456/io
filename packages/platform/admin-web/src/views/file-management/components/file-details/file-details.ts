import { computed, ref } from 'vue';

export const fileDetails = () => {
  const activeName = ref('fileVersion');
  const tabList = computed(() => [
    {
      label: '文本版本',
      name: 'fileVersion',
    },
    {
      label: '文件日志',
      name: 'fileLog',
    },
  ]);
  return {
    activeName,
    tabList,
  };
};
