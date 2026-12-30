/** 菜单状态枚举 */
export enum MenuStatus {
  /** 公司管理模式 */
  CompanyManagement = 1,

  /** 公司用户模式 */
  CompanyPerson = 2,
}

/** 排序枚举 */
export enum Orders {
  /** 降序 */
  Desc = 'desc',
  /** 升序 */
  Asc = 'asc',
}

/**
 * @name 弹窗类型
 * @var Add === 添加弹窗
 * @var Edit === 编辑弹窗
 * @var Copy === 复制弹窗
 */
export enum DialogTypeEnum {
  /** 添加弹窗 */
  Add = 'add',
  /** 编辑弹窗 */
  Edit = 'edit',
  /** 复制弹窗 */
  Copy = 'copy',
}

/**
 * @name 页面事件枚举
 * @var Refresh === 刷新
 */
export enum PageEventEnum {
  Refresh = 'Refresh',
}
