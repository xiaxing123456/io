import { t } from '@admin-web/i18n';

/** 用户状态格式化 */
export const userStatusFormat = (status: number) => {
  // 正常/禁用
  return status === 1 ? t('formatter.user_status_normal') : t('formatter.user_status_disabled');
};
