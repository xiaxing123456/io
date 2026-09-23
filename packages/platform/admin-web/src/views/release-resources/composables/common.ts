import {
  GameResourceStatus,
  GameResourceVersionStatus,
} from '@admin-web/apis/release-resources/index.type';
type ResourceTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

type ResourceStatusResult = {
  name: string;
  type: ResourceTagType;
};

export const categoryOptions = [
  {
    value: 'Game',
    label: '游戏源码',
  },
];

/** 格式化类别 */
export const formatCategory = (categoryCode: string) => {
  const category = categoryOptions.find(item => item.value === categoryCode);
  return category ? category.label : '';
};

/** 格式化资源状态 */
export const formatResourceStatus = (status: GameResourceStatus): ResourceStatusResult => {
  switch (status) {
    case GameResourceStatus.DRAFT:
      return { name: '未上架', type: 'danger' };
    case GameResourceStatus.ONLINE:
      return { name: '已上架', type: 'success' };
    case GameResourceStatus.OFFLINE:
      return { name: '已下架', type: 'info' };
    default:
      return { name: '未上架', type: 'danger' };
  }
};

/** 格式化资源版本状态 */
export const formatResourceVersionStatus = (
  status: GameResourceVersionStatus
): ResourceStatusResult => {
  switch (status) {
    case GameResourceVersionStatus.DRAFT:
      return { name: '待提交审核', type: 'info' };
    case GameResourceVersionStatus.PENDING_REVIEW:
      return { name: '等待审批', type: 'primary' };
    case GameResourceVersionStatus.APPROVED:
      return { name: '审批通过', type: 'success' };
    case GameResourceVersionStatus.REJECTED:
      return { name: '审批不通过', type: 'danger' };
    case GameResourceVersionStatus.PUBLISHED:
      return { name: '已发布', type: 'success' };
    case GameResourceVersionStatus.OFFLINE:
      return { name: '版本下线', type: 'info' };
    default:
      return { name: '待提交审核', type: 'info' };
  }
};

export const fileFormatting = (file: File) => {
  return {
    name: file.name,
    uid: 0,
    size: file.size,
    raw: file,
  };
};
