import type { VxeTreeProps } from 'vxe-pc-ui';

import { computed, ref, useAttrs, useSlots } from 'vue';

export const pltTree = () => {
  const attrs = useAttrs();
  const slots = useSlots();
  const pltTreeRef = ref();

  const treeOptions = computed<VxeTreeProps>(() => ({
    ...attrs,
    nodeConfig: {
      isHover: true,
      isCurrent: true,
      ...(attrs.nodeConfig as VxeTreeProps['nodeConfig']),
    },
    checkboxConfig: {
      trigger: 'node',
      ...(attrs.checkboxConfig as VxeTreeProps['checkboxConfig']),
    },
  }));

  /**
   * 是否有图标插槽
   */
  const hasIconSlot = computed(() => Boolean(slots.icon));
  /**
   * 是否有空数据插槽
   */
  const hasEmptySlot = computed(() => {
    return Boolean(slots.empty);
  });
  /**
   * 透传的插槽名称
   */
  const passthroughSlotNames = computed(() =>
    Object.keys(slots).filter(slotName => slotName !== 'icon')
  );

  return {
    pltTreeRef,
    treeOptions,
    hasIconSlot,
    hasEmptySlot,
    passthroughSlotNames,
  };
};
