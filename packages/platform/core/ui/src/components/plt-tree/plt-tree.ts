import type {
  PltTreeMenuClickEventParams,
  PltTreeMenuConfig,
  PltTreeNodeMenuEventParams,
  PltTreeProps,
} from '../../types';
import type { VxeTreeInstance, VxeTreeProps } from 'vxe-pc-ui';

import { VxeUI } from 'vxe-pc-ui';
import { computed, ref, useAttrs, useSlots } from 'vue';

export const pltTree = () => {
  const attrs = useAttrs();
  const slots = useSlots();
  const pltTreeRef = ref<VxeTreeInstance<Record<string, unknown>>>();

  const treeOptions = computed<PltTreeProps>(() => ({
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

  const getMenuConfig = () => {
    const menuConfig = attrs.menuConfig as PltTreeMenuConfig | undefined;
    if (!menuConfig) return null;

    const globalMenuConfig = VxeUI.getConfig().tree.menuConfig;
    return {
      ...globalMenuConfig,
      ...menuConfig,
    } as PltTreeMenuConfig;
  };

  const isNodeTarget = (event: MouseEvent) => {
    const target = event.target;
    return target instanceof Element && Boolean(target.closest('.vxe-tree--node-wrapper'));
  };

  const handleContextmenu = (event: MouseEvent) => {
    if (isNodeTarget(event)) return;

    const tree = pltTreeRef.value;
    if (!tree) return;

    const menuConfig = getMenuConfig();
    const contextMenu = VxeUI.contextMenu;
    if (menuConfig && contextMenu && menuConfig.enabled !== false) {
      const { options, visibleMethod } = menuConfig;
      const canOpenMenu =
        options.length > 0 && (!visibleMethod || visibleMethod({ $tree: tree, options, node: null }));

      if (canOpenMenu) {
        contextMenu.openByEvent(event, {
          options,
          events: {
            optionClick: ({ option, $event }) => {
              const params: PltTreeMenuClickEventParams<Record<string, unknown>> = {
                menu: option,
                option,
                node: null,
                $event: event,
                $tree: tree,
              };
              tree.dispatchEvent('menu-click', params, $event ?? event);
            },
          },
        });
      }
    }

    const nodeMenuParams: PltTreeNodeMenuEventParams<Record<string, unknown>> = {
      node: null,
      $event: event,
      $tree: tree,
    };
    tree.dispatchEvent('node-menu', nodeMenuParams, event);
  };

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
    Object.keys(slots).filter(slotName => slotName !== 'icon' && slotName !== 'empty')
  );

  return {
    pltTreeRef,
    treeOptions,
    handleContextmenu,
    hasIconSlot,
    hasEmptySlot,
    passthroughSlotNames,
  };
};
