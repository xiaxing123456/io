import type { VxeGridProps, VxeTableDefines } from 'vxe-table';

/** 表格组件属性，保留 VXE 配置并覆盖 columns 类型 */
export type PltGridProps<T = AnyObj> = Omit<VxeGridProps<T>, 'columns'> & {
  /** 是否多选。默认 true；true 显示复选列，false 使用当前行高亮进行单选 */
  multipleChoice?: boolean;
  /** 表格列 */
  columns: PltColumn[];
  data: T[];
};

export interface PltColumn extends VxeTableDefines.ColumnOptions {
  /** 是否自适应宽度- 应用最后一列是否自动扑满 */
  noSelfAdaption?: boolean;
  children?: PltColumn[];
}
