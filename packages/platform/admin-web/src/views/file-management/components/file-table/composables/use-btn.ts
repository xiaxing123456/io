import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { computed } from 'vue';

export const useBtn = () => {
  const actionButtonList = computed(() => [
    {
      label: '上传',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-icon-upload',
      iconColor: '#29ce74',
    },
    {
      label: '删除',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-delete',
      iconColor: '#fc0606',
    },
  ]);

  return { actionButtonList };
};
