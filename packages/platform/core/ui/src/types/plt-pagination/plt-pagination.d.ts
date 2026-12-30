import type { VxePagerDefines, VxePagerProps, VxePagerPropTypes } from 'vxe-pc-ui';

/** plt-pagination 自有属性 */
export interface PltPaginationOwnProps {
  /** 每页大小 默认100 */
  pageSize?: VxePagerPropTypes.PageSize;
  /** 当前页 默认1 */
  currentPage?: VxePagerPropTypes.CurrentPage;
  /** 更改分页大小后重置的页码 默认1 */
  resetPageNum?: number | null;
  /** 是否在更改分页大小后重置当前页 默认true */
  enableChangeResetPage?: boolean;
  /** 下拉面板是否挂载到 body 默认false */
  transfer?: VxePagerPropTypes.Transfer;
  /** 每页大小选项列表 默认[100, 200, 500, 1000] */
  pageSizes?: VxePagerPropTypes.PageSizes;
  /** 分页布局 默认不显示向前/向后跳页按钮 */
  layouts?: VxePagerPropTypes.Layouts;
}

/** 分页组件属性 */
export type PltPaginationProps = Omit<VxePagerProps, keyof PltPaginationOwnProps> &
  PltPaginationOwnProps;

export interface PltPaginationEmits {
  /** 当前页改变 */
  (e: 'update:currentPage', currentPage: number): void;
  /** 每页大小改变 */
  (e: 'update:pageSize', pageSize: number): void;
  /** 分页发生改变 */
  (e: 'page-change', params: VxePagerDefines.PageChangeEventParams): void;
}
