export enum ResourcePlatform {
  HTML5 = 'HTML5',
}

export enum GameResourceStatus {
  /** 未上架 */
  DRAFT = 'DRAFT',
  /** 已上架 */
  ONLINE = 'ONLINE',
  /** 已下架 */
  OFFLINE = 'OFFLINE',
}

export enum GameResourceVersionStatus {
  /** 草稿 */
  DRAFT = 'DRAFT',
  /** 等待审批 */
  PENDING_REVIEW = 'PENDING_REVIEW',
  /** 审批通过 */
  APPROVED = 'APPROVED',
  /** 审批不通过 */
  REJECTED = 'REJECTED',
  /** 已发布 */
  PUBLISHED = 'PUBLISHED',
  /** 下线 */
  OFFLINE = 'OFFLINE',
}

/** 创建游戏资源草稿请求 */
export interface CreateResourceDraftDto {
  /** 资源名称 */
  name: string;
  /** 资源分类 */
  categoryCode: string;

  /** icon 文件 */
  iconSha256: string;
  /** 截图文件 */
  screenshotSha256s: string[];
  /** 售价 */
  sellingPrice: number;
  /** 预览视频 */
  videoPreviewUrl: string;
  /** 资源描述 */
  description: string;

  /** 版本号 */
  versionNo: string;
  /** 支持平台 */
  supportedPlatforms: ResourcePlatform[];
  /** 版本说明 */
  releaseNote: string;
  /** 资源包 */
  resourcePackSha256: string;
}

/** 更新游戏资源草稿请求 */
export interface UpdateResourceDraftDto {
  /** 资源名称 */
  name: string;
  /** 资源分类 */
  categoryCode: string;

  /** icon 文件 */
  iconSha256: string;
  /** 截图文件 */
  screenshotSha256s: string[];
  /** 售价 */
  sellingPrice: number;
  /** 预览视频 */
  videoPreviewUrl: string;
  /** 资源描述 */
  description: string;

  /** 版本号 */
  versionNo: string;
  /** 支持平台 */
  supportedPlatforms: ResourcePlatform[];
  /** 版本说明 */
  releaseNote: string;
  /** 资源包 */
  resourcePackSha256: string;
}

export interface CreateResourceVersionDto {
  /** icon 文件 */
  iconSha256: string;
  /** 截图文件 */
  screenshotSha256s: string[];
  /** 售价 */
  sellingPrice: number;
  /** 预览视频 */
  videoPreviewUrl: string;
  /** 资源描述 */
  description: string;

  /** 版本号 */
  versionNo: string;
  /** 支持平台 */
  supportedPlatforms: ResourcePlatform[];
  /** 版本说明 */
  releaseNote: string;
  /** 资源包 */
  resourcePackSha256: string;
}

/** 更新游戏资源草稿请求 */
export interface SubmitResourceReviewDto {
  /** 提交说明不能超过500个字符 */
  submitComment: string;
}

/**
 * 用户投稿游戏资源列表项
 */
export interface GameResourceSubmissionVo extends GeneralEntity {
  /** 资源编码 */
  resourceCode: string;
  /** 资源名称 */
  name: string;
  /** 分类编码 */
  categoryCode: string;
  /** 图标SHA-256 */
  iconSha256: string;
  /** 销售价格 */
  sellingPrice: number;
  /** 资源状态 */
  resourceStatus: GameResourceStatus;
  /** 最新版本ID */
  latestVersionId: number;
  /** 最新版本号 */
  latestVersionNo: string;
  /** 最新版本状态 */
  latestVersionStatus: GameResourceVersionStatus;
  /** 最新版本资源包SHA-256 */
  latestResourcePackSha256: string;
  /** 最新版本提交时间 */
  latestSubmittedAt: string;
}

/**
 * 用户投稿游戏资源列表项
 */
export interface GameResourceVo extends GeneralEntity {
  /** 资源编码 */
  resourceCode: string;
  /** 资源名称 */
  name: string;
  /** 分类编码 */
  categoryCode: string;
  /** 图标SHA-256 */
  iconSha256: string;
  /** 截图SHA-256列表，按展示顺序保存 */
  screenshotSha256s: string[];
  /** 预览视频地址 */
  videoPreviewUrl: string;
  /** 销售价格 */
  sellingPrice: number;
  /** 资源描述 */
  description: string;
  /** 资源状态 */
  resourceStatus: GameResourceStatus;
  /** 最新版本ID */
  latestVersionId: number;
  /** 已发布版本ID */
  publishedVersionId: number | null;

  versions: GameResourceVersionVo[];
}

/**
 * 游戏资源版本列表项
 */
export interface GameResourceVersionVo extends GeneralEntity {
  /** 资源id */
  resourceId: number;
  /** 版本号，例如1.0.0 */
  versionNo: string;
  /** 版本更新说明 */
  releaseNote: string;
  /** 资源包文件SHA-256，本期只保存不处理上传 */
  resourcePackSha256: string;
  /** 支持平台列表 */
  supportedPlatforms: ResourcePlatform[];
  /** 版本状态 */
  versionStatus: GameResourceVersionStatus;
  /** 最近一次提交人 */
  submittedBy: number;
  /** 最近一次提交时间 */
  submittedAt: string;
  /** 审核通过时间 */
  approvedAt: string;
  /** 上架时间 */
  publishedAt: string;
}
