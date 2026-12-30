export interface PltSearchButtonProps {
  /** 输入框绑定值 */
  modelValue?: string;
  /** 输入框占位符 */
  placeholder?: string;
  /** 是否直接显示搜索输入框 */
  showInput?: boolean;
  /** 是否显示输入框内的搜索按钮 */
  showButton?: boolean;
  /** 输入框宽度 */
  width?: number | string;
  /** 是否启用实时搜索 */
  realTime?: boolean;
  /** 是否禁用搜索触发按钮 */
  disabled?: boolean;
  /** 输入框为空时是否显示搜索图标 */
  isShowSearchIcon?: boolean;
  /** 清空后是否触发搜索 */
  isClearToSearch?: boolean;
  /** 是否使用背景色输入框 */
  needBackground?: boolean;
  /** 失焦时是否去除首尾空格 */
  isTrimBlank?: boolean;
}

export interface PltSearchButtonEmits {
  /** 触发搜索 */
  (event: 'search', value: string): void;
  /** 清空输入框 */
  (event: 'clear'): void;
  /** 输入内容改变 */
  (event: 'input', value: string): void;
  /** 更新绑定值 */
  (event: 'update:modelValue', value: string): void;
  /** 输入框失焦并关闭 */
  (event: 'inputBlur'): void;
  /** 展开搜索输入框并获得焦点 */
  (event: 'focused'): void;
}
