import { DialogTypeEnum } from '@admin-web/enums/global.enum';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { computed, ref } from 'vue';

export const releaseResources = () => {
  const releaseNewResourcesInfo = ref({
    show: false,
    type: DialogTypeEnum.Add,
    data: null,
  });
  const triggerReleaseNewResources = (type: DialogTypeEnum) => {
    releaseNewResourcesInfo.value.show = true;
    releaseNewResourcesInfo.value.type = type;
    releaseNewResourcesInfo.value.data = null;
  };

  const actionButtonList = computed(() => [
    {
      label: '发布新资源',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-add',
      iconColor: '#246de6',
      operator: () => triggerReleaseNewResources(DialogTypeEnum.Add),
    },
    {
      label: '资源详情',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-pen',
      iconColor: '#ff9946',
      operator: () => triggerReleaseNewResources(DialogTypeEnum.Edit),
    },
  ]);
  return {
    releaseNewResourcesInfo,
    actionButtonList,
  };
};
