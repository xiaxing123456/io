export type CascaderMenuValue = string | number;

export interface CascaderMenuOption {
  /** 菜单文本 */
  label: string;
  /** 菜单值 */
  value: CascaderMenuValue;
  /** 可选的额外唯一标识 */
  key?: CascaderMenuValue;
  /** 是否禁用当前节点 */
  disabled?: boolean;
  /** 是否隐藏当前节点 */
  hidden?: boolean;
  /** 是否隐藏当前节点的全部子节点 */
  hiddenChild?: boolean;
  /** 有子节点时是否仍允许点击当前节点 */
  isClick?: boolean;
  /** PltIcon 支持的图标名称 */
  icon?: string;
  /** 图标颜色 */
  color?: string;
  /** 子菜单 */
  children?: CascaderMenuOption[];
  /** 支持业务侧附加字段以及自定义 hiddenField */
  [key: string]: unknown;
}

export interface PltCascaderMenuProps {
  /** 级联菜单选项 */
  options?: CascaderMenuOption[];
  /** 是否禁用 */
  disabled?: boolean;
  /** 菜单是否固定向上展开 */
  isAlongUp?: boolean;
  /** 右侧空间不足时是否允许向左展开 */
  turnLeft?: boolean;
  /** 传给 Teleport 菜单根元素的类名 */
  popperClass?: string;
  /** 隐藏节点使用的字段名 */
  hiddenField?: string;
}

/** 兼容之前已使用的类型名。 */
export type PltCascaderMenu = PltCascaderMenuProps;

export interface PltCascaderMenuEmits {
  (event: 'change', item: CascaderMenuOption): void;
}
