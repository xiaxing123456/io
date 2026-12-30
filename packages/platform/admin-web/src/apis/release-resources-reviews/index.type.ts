export enum GameResourceReviewStatus {
  /** 校审审核中 */
  PENDING = 'PENDING',
  /** 审核通过 */
  APPROVED = 'APPROVED',
  /** 审核失败 */
  REJECTED = 'REJECTED',
}

/** 审核资源请求 */
export interface ReviewResourceDto {
  /** 审核结果 */
  result: GameResourceReviewStatus;
  /** 审核意见 */
  comment: string;
}

/** 资源审核记录 */
export interface GameResourceReviewVo {
  /** 资源审核记录 */
  id: number;
  /** 资源审核记录 */
  reviewCode: string;
  /** 资源主表ID */
  resourceId: number;
  /** 资源版本ID */
  resourceVersionId: number;
  /** 审核轮次，从1开始 */
  reviewRound: number;
  /** 审核状态 */
  reviewStatus: GameResourceReviewStatus;
  /** 提交审核用户ID */
  submitterId: number;
  /** 提交审核时间 */
  submittedAt: string;
  /** 审核人ID */
  reviewerId: number;
  /** 审核完成时间 */
  reviewedAt: string;
  /** 审核意见/驳回原因 */
  reviewComment: string;
  /** 审核快照 */
  reviewSnapshot: string;
}
