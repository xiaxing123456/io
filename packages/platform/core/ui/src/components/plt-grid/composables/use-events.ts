import type { VxeGridDefines, VxeGridEvents } from 'vxe-table';

import { ref } from 'vue';

import type { PltGridAttrs, PltGridEmit } from '../../../types';

type GridRow = unknown;
type GridCellClickParams = VxeGridDefines.CellClickEventParams<GridRow>;
type GridCheckboxChangeParams = VxeGridDefines.CheckboxChangeEventParams<GridRow>;
type GridCheckboxAllParams = VxeGridDefines.CheckboxAllEventParams<GridRow>;
type GridSelectionParams = GridCellClickParams | GridCheckboxChangeParams | GridCheckboxAllParams;

type UseEventsProps = {
  multipleChoice: boolean;
};

export const useEvents = (props: UseEventsProps, attrs: PltGridAttrs, emit: PltGridEmit) => {
  /** 记录最近一次选择的行，作为 Shift 范围选择的起点 */
  const selectionAnchor = ref<GridRow>();

  const canSelectRow = (params: GridCellClickParams, row = params.row) => {
    const checkMethod = attrs.checkboxConfig?.checkMethod;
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

  /** 手动接管事件后仍需调用通过 attrs 传入的原始监听器 */
  const callListeners = <T>(
    listeners: ((params: T) => void) | ((params: T) => void)[] | undefined,
    params: T
  ) => {
    if (!listeners) return;

    const listenerList = Array.isArray(listeners) ? listeners : [listeners];
    listenerList.forEach(listener => listener(params));
  };

  const emitSelectRow = (params: GridSelectionParams, rows: GridRow[]) => {
    emit('select-row', {
      ...params,
      rows,
    });
  };

  const emitCheckboxSelection = (params: GridCheckboxChangeParams | GridCheckboxAllParams) => {
    emitSelectRow(params, params.$table.getCheckboxRecords());
  };

  const onCheckboxChange: VxeGridEvents.CheckboxChange<GridRow> = params => {
    const event = params.$event;
    if (!(event instanceof MouseEvent) || !event.shiftKey) {
      selectionAnchor.value = params.row;
    }
    callListeners(attrs.onCheckboxChange, params);
    emitCheckboxSelection(params);
  };

  const onCheckboxAll: VxeGridEvents.CheckboxAll<GridRow> = params => {
    callListeners(attrs.onCheckboxAll, params);
    emitCheckboxSelection(params);
  };

  const selectRowRange = async (params: GridCellClickParams) => {
    const visibleData = params.$table.getTableData().visibleData;
    const anchorIndex = visibleData.indexOf(selectionAnchor.value);
    const currentIndex = visibleData.indexOf(params.row);

    // 首次使用 Shift 时没有有效锚点，按普通单行选择处理。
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
    const event = params.$event;

    if (event instanceof MouseEvent && event.shiftKey) {
      return selectRowRange(params);
    }

    // 复选框自身会触发 checkbox-change，避免在 cell-click 中重复选择和派发事件。
    if (params.triggerCheckbox || params.column.type === 'checkbox') {
      return false;
    }

    if (event instanceof MouseEvent && (event.ctrlKey || event.metaKey)) {
      return toggleRow(params);
    }

    return selectOnlyRow(params);
  };

  const onCellClick: VxeGridEvents.CellClick<GridRow> = async params => {
    try {
      if (!props.multipleChoice) {
        // 单选模式依赖当前行高亮，不写入复选状态，只返回当前点击行。
        emitSelectRow(params, [params.row]);
      } else if (await handleMultipleChoice(params)) {
        emitSelectRow(params, params.$table.getCheckboxRecords());
      }
    } finally {
      callListeners(attrs.onCellClick, params);
    }
  };

  const onCellDblclick: VxeGridEvents.CellDblclick<GridRow> = params => {
    if (params.column.params?.dbCell !== false) {
      emit('cell-dblclick', params);
    }
  };

  return {
    onCellClick,
    onCellDblclick,
    onCheckboxChange,
    onCheckboxAll,
  };
};
