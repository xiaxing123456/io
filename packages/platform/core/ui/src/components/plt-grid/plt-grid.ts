import type { VxeGridEvents, VxeGridProps, VxeTableMethods } from 'vxe-table';

import { computed, ref, useAttrs, useSlots } from 'vue';

type GridCellClick = VxeGridEvents.CellClick;
type GridCellClickParams = Parameters<GridCellClick>[0];
type GridCheckboxChange = VxeGridEvents.CheckboxChange;
type GridCheckboxChangeParams = Parameters<GridCheckboxChange>[0];
type GridCheckboxAll = VxeGridEvents.CheckboxAll;
type GridCheckboxAllParams = Parameters<GridCheckboxAll>[0];
type GridCellDblclick = VxeGridEvents.CellDblclick;
type GridCellDblclickParams = Parameters<GridCellDblclick>[0];
type GridSelectionParams = GridCellClickParams | GridCheckboxChangeParams | GridCheckboxAllParams;
type GridAttrs = VxeGridProps &
  Record<string, unknown> & {
    onCellClick?: GridCellClick | GridCellClick[];
    onCheckboxChange?: GridCheckboxChange | GridCheckboxChange[];
    onCheckboxAll?: GridCheckboxAll | GridCheckboxAll[];
  };
type PltGridEmit = {
  (event: 'select-row', params: GridSelectionParams & { rows: unknown[] }): void;
  (event: 'cell-dblclick', params: GridCellDblclickParams): void;
};

export const pltGrid = (props: { multipleChoice: boolean }, emit: PltGridEmit) => {
  const attrs = useAttrs() as GridAttrs;
  const slots = useSlots();

  const pltGridRef = ref<VxeTableMethods>();
  const selectionAnchor = ref<unknown>();
  const slotNames = computed(() => Object.keys(slots));

  const getAttrs = computed(() => {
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
    if (!canSelectRow(params)) return false;

    await params.$table.clearCheckboxRow();
    await params.$table.setCheckboxRow(params.row, true);
    selectionAnchor.value = params.row;
    return true;
  };

  const toggleRow = async (params: GridCellClickParams) => {
    if (!canSelectRow(params)) return false;

    const checked = params.$table.isCheckedByCheckboxRow(params.row);
    await params.$table.setCheckboxRow(params.row, !checked);
    selectionAnchor.value = params.row;
    return true;
  };

  const callListeners = <T>(
    listeners: ((params: T) => void) | ((params: T) => void)[] | undefined,
    params: T
  ) => {
    if (!listeners) return;

    const listenerList = Array.isArray(listeners) ? listeners : [listeners];
    listenerList.forEach(listener => listener(params));
  };

  const emitSelectRow = (
    params: GridSelectionParams,
    rows = params.$table.getCheckboxRecords()
  ) => {
    emit('select-row', {
      ...params,
      rows,
    });
  };

  const onCheckboxChange: GridCheckboxChange = params => {
    const event = params.$event as MouseEvent;
    if (!event.shiftKey) {
      selectionAnchor.value = params.row;
    }
    callListeners(attrs.onCheckboxChange, params);
    emitSelectRow(params);
  };

  const onCheckboxAll: GridCheckboxAll = params => {
    callListeners(attrs.onCheckboxAll, params);
    emitSelectRow(params);
  };

  const selectRowRange = async (params: GridCellClickParams) => {
    const visibleData = params.$table.getTableData().visibleData;
    const anchorIndex = visibleData.indexOf(selectionAnchor.value);
    const currentIndex = visibleData.indexOf(params.row);

    if (anchorIndex < 0 || currentIndex < 0) {
      return selectOnlyRow(params);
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
    return true;
  };

  const handleMultipleChoice = async (params: GridCellClickParams) => {
    const event = params.$event as MouseEvent;

    if (event.shiftKey) {
      return selectRowRange(params);
    }

    if (params.triggerCheckbox || params.column.type === 'checkbox') {
      return false;
    }

    if (event.ctrlKey || event.metaKey) {
      return toggleRow(params);
    }

    return selectOnlyRow(params);
  };

  const onCellClick: GridCellClick = async params => {
    try {
      if (props.multipleChoice && (await handleMultipleChoice(params))) {
        emitSelectRow(params);
      }
    } finally {
      callListeners(attrs.onCellClick, params);
    }
  };

  const onCellDblclick: GridCellDblclick = params => {
    if (params.column.params?.dbCell !== false) {
      emit('cell-dblclick', params);
    }
  };

  return {
    pltGridRef,
    getAttrs,
    slotNames,
    onCellClick,
    onCellDblclick,
    onCheckboxChange,
    onCheckboxAll,
  };
};
