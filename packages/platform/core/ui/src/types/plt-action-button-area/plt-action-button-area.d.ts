import type { ButtonProps } from 'element-plus';
import type { CascaderMenuOption, CascaderMenuValue } from '../plt-cascader-menu/plt-cascader-menu';

/** 操作按钮区域支持的按钮类型。 */
export type PltActionButtonType = 'button' | 'cascader' | 'hover-checkbox-menu';

/** 悬浮勾选菜单中的单个选项。 */
export interface PltActionButtonCheckboxOption {
  label: string;
  value: string;
  disabled?: boolean;
}

/** 按钮操作回调，可接收级联菜单项或勾选值。 */
export type PltActionButtonHandler = (
  payload?: CascaderMenuOption | string[]
) => unknown | Promise<unknown>;

/** 操作按钮配置。未显式声明的字段会作为 Element Plus 按钮属性透传。 */
export interface PltActionButtonItem {
  label?: string;
  value?: CascaderMenuValue;
  buttonType?: PltActionButtonType;
  targetId?: string;
  elementId?: string;
  type?: ButtonProps['type'];
  disabled?: boolean;
  hidden?: boolean;
  isHide?: boolean;
  clearTextButtonClass?: boolean;
  hiddenIcon?: boolean;
  icon?: string;
  iconColor?: string;
  beforeSvg?: string;
  beforeIcon?: string;
  beforeIconColor?: string;
  afterIcon?: string;
  afterIconColor?: string;
  isAlongUp?: boolean;
  turnLeft?: boolean;
  children?: CascaderMenuOption[];
  hoverCheckboxOptions?: PltActionButtonCheckboxOption[];
  hoverCheckboxSelectedValues?: string[];
  hoverCheckboxOptionsDisabled?: boolean;
  operator?: PltActionButtonHandler;
  click?: PltActionButtonHandler;
  [key: string]: unknown;
}

export interface PltActionButtonAreaProps {
  /** 操作按钮配置列表。 */
  actionButtonList?: PltActionButtonItem[];
  /** 参与内部状态键生成，多个区域复用相同按钮配置时用于隔离状态。 */
  expandButtonKey?: string;
  /** 悬浮勾选菜单确认按钮文案。 */
  confirmText?: string;
}
