import type { VxeGridDefines, VxeGridEvents, VxeGridProps, VxeTableDefines } from 'vxe-table';

type PltGridSelectionParams =
  | VxeGridDefines.CellClickEventParams<unknown>
  | VxeGridDefines.CheckboxChangeEventParams<unknown>
  | VxeGridDefines.CheckboxAllEventParams<unknown>;

/** Vue 透传给 VXE Grid 的属性及事件监听器 */
export type PltGridAttrs = VxeGridProps<unknown> &
  Record<string, unknown> & {
    onCellClick?: VxeGridEvents.CellClick<unknown> | VxeGridEvents.CellClick<unknown>[];
    onCheckboxChange?:
      | VxeGridEvents.CheckboxChange<unknown>
      | VxeGridEvents.CheckboxChange<unknown>[];
    onCheckboxAll?: VxeGridEvents.CheckboxAll<unknown> | VxeGridEvents.CheckboxAll<unknown>[];
  };

/** 表格组件属性，保留 VXE 配置并覆盖 columns 类型 */
export type PltGridProps<T = AnyObj> = Omit<VxeGridProps<T>, 'columns'> & {
  /** 是否多选。默认 true；true 显示复选列，false 使用当前行高亮进行单选 */
  multipleChoice?: boolean;
  /** 斑马纹。默认为true */
  stripe?: boolean;
  /** 边框。 默认为true */
  border?: boolean;
  /** 表格列 */
  columns: PltColumn[];
  data: T[];
};

export type PltGridEmit = {
  /** 多选时返回复选记录，单选时返回当前点击行 */
  (event: 'select-row', params: PltGridSelectionParams & { rows: unknown[] }): void;
  (event: 'cell-dblclick', params: VxeGridDefines.CellDblclickEventParams<unknown>): void;
};

export interface PltColumn extends VxeTableDefines.ColumnOptions {
  /** 是否自适应宽度- 应用最后一列是否自动扑满 */
  noSelfAdaption?: boolean;
  children?: PltColumn[];
}
