import type { VxeGridEvents, VxeGridProps, VxeTableMethods } from 'vxe-table';

import { computed, ref, useAttrs, useSlots } from 'vue';

type GridCellClick = VxeGridEvents.CellClick;
type GridCellClickParams = Parameters<GridCellClick>[0];
type GridCheckboxChange = VxeGridEvents.CheckboxChange;
type GridCheckboxChangeParams = Parameters<GridCheckboxChange>[0];
type GridAttrs = VxeGridProps &
  Record<string, unknown> & {
    onCellClick?: GridCellClick | GridCellClick[];
    onCheckboxChange?: GridCheckboxChange | GridCheckboxChange[];
  };

export const pltGrid = (props: { multipleChoice: boolean }) => {
  const attrs = useAttrs() as GridAttrs;
  const slots = useSlots();

  const pltGridRef = ref<VxeTableMethods>();
  const selectionAnchor = ref<unknown>();
  const slotNames = computed(() => Object.keys(slots));

  const getAttrs = computed(() => {
    const { onCellClick: _onCellClick, onCheckboxChange: _onCheckboxChange, ...gridAttrs } = attrs;
    const columns = [...(attrs.columns || [])];

    if (props.multipleChoice && !columns.some(column => column.type === 'checkbox')) {
      columns.unshift({ type: 'checkbox', title: '', width: 60, align: 'center' });
    }

    const options: VxeGridProps & Record<string, unknown> = {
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

  const getCheckboxCheckMethod = () => attrs.checkboxConfig?.checkMethod;

  const canSelectRow = (params: GridCellClickParams, row = params.row) => {
    const checkMethod = getCheckboxCheckMethod();
    return !checkMethod || checkMethod({ $table: params.$table, row });
  };

  const selectOnlyRow = async (params: GridCellClickParams) => {
    if (!canSelectRow(params)) return;

    await params.$table.clearCheckboxRow();
    await params.$table.setCheckboxRow(params.row, true);
    selectionAnchor.value = params.row;
  };

  const toggleRow = async (params: GridCellClickParams) => {
    if (!canSelectRow(params)) return;

    const checked = params.$table.isCheckedByCheckboxRow(params.row);
    await params.$table.setCheckboxRow(params.row, !checked);
    selectionAnchor.value = params.row;
  };

  const callCheckboxChangeListeners = (params: GridCheckboxChangeParams) => {
    const listeners = attrs.onCheckboxChange;
    if (!listeners) return;

    const listenerList = Array.isArray(listeners) ? listeners : [listeners];
    listenerList.forEach(listener => listener(params));
  };

  const onCheckboxChange: GridCheckboxChange = params => {
    const event = params.$event as MouseEvent;
    if (!event.shiftKey) {
      selectionAnchor.value = params.row;
    }
    callCheckboxChangeListeners(params);
  };

  const selectRowRange = async (params: GridCellClickParams) => {
    const visibleData = params.$table.getTableData().visibleData;
    const anchorIndex = visibleData.indexOf(selectionAnchor.value);
    const currentIndex = visibleData.indexOf(params.row);

    if (anchorIndex < 0 || currentIndex < 0) {
      await selectOnlyRow(params);
      return;
    }

    const startIndex = Math.min(anchorIndex, currentIndex);
    const endIndex = Math.max(anchorIndex, currentIndex);
    const rows = visibleData
      .slice(startIndex, endIndex + 1)
      .filter(row => canSelectRow(params, row));

    await params.$table.clearCheckboxRow();
    if (rows.length) {
      await params.$table.setCheckboxRow(rows, true);
    }
  };

  const handleMultipleChoice = async (params: GridCellClickParams) => {
    const event = params.$event as MouseEvent;

    if (event.shiftKey) {
      await selectRowRange(params);
      return;
    }

    if (params.triggerCheckbox || params.column.type === 'checkbox') {
      return;
    }

    if (event.ctrlKey || event.metaKey) {
      await toggleRow(params);
      return;
    }

    await selectOnlyRow(params);
  };

  const callCellClickListeners = (params: GridCellClickParams) => {
    const listeners = attrs.onCellClick;
    if (!listeners) return;

    const listenerList = Array.isArray(listeners) ? listeners : [listeners];
    listenerList.forEach(listener => listener(params));
  };

  const onCellClick: GridCellClick = async params => {
    try {
      if (props.multipleChoice) {
        await handleMultipleChoice(params);
      }
    } finally {
      callCellClickListeners(params);
    }
  };

  return {
    pltGridRef,
    getAttrs,
    slotNames,
    onCellClick,
    onCheckboxChange,
  };
};
