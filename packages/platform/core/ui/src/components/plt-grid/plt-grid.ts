import type { VxeGridProps, VxeTableMethods } from 'vxe-table';

import { computed, ref, useAttrs, useSlots } from 'vue';

import type { PltGridAttrs, PltGridEmit, PltGridProps } from '../../types';
import { useEvents } from './composables/use-events';

export const pltGrid = (
  props: Required<Pick<PltGridProps<unknown>, 'multipleChoice'>>,
  emit: PltGridEmit
) => {
  const attrs: PltGridAttrs = useAttrs();
  const slots = useSlots();

  const pltGridRef = ref<VxeTableMethods>();
  const slotNames = computed(() => Object.keys(slots).filter(slotName => slotName !== 'empty'));
  const events = useEvents(props, attrs, emit);

  const defaultConfig: VxeGridProps = {
    showOverflow: true, // 默认溢出隐藏
    height: '100%',
    border: 'full',
    stripe: true,
  };

  /**
   * 是否有空数据插槽
   */
  const hasEmptySlot = computed(() => {
    return Boolean(slots.empty);
  });

  const getAttrs = computed(() => {
    // 这些事件由 useEvents 统一接管，移除后再通过模板绑定，避免同一监听器触发两次。
    const {
      onCellClick: _onCellClick,
      onCheckboxChange: _onCheckboxChange,
      onCheckboxAll: _onCheckboxAll,
      ...gridAttrs
    } = attrs;
    const columns = [...(attrs.columns || [])];

    if (props.multipleChoice && !columns.some(column => column.type === 'checkbox')) {
      columns.unshift({ type: 'checkbox', title: '', width: 60, align: 'center' });
    }

    const options: VxeGridProps = {
      ...defaultConfig,
      ...gridAttrs,
      columns,
      rowConfig: {
        isCurrent: true,
        isHover: true,
        ...attrs.rowConfig,
      },
      columnConfig: {
        resizable: true,
        ...attrs.columnConfig,
      },
    };

    if (props.multipleChoice) {
      options.checkboxConfig = {
        highlight: true,
        ...attrs.checkboxConfig,
        trigger: 'default',
        isShiftKey: false,
      };
    }

    return options;
  });

  return {
    pltGridRef,
    getAttrs,
    slotNames,
    hasEmptySlot,
    ...events,
  };
};
