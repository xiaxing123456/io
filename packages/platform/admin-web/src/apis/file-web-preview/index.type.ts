/** 网页包解析状态 */
export enum FileWebPackageStatus {
  /** 待处理 */
  Queued = 'QUEUED',
  /** 处理中 */
  Processing = 'PROCESSING',
  /** 处理完成 */
  Ready = 'READY',
  /** 处理失败 */
  Failed = 'FAILED',
  /** 删除中 */
  Deleting = 'DELETING',
}

/** 网页包状态 */
export interface FileWebPackageResponseVo {
  /** 网页包 ID */
  packageId: number;
  /** 原始物理文件资源 ID */
  sourceResourceId: number;
  /** 解析状态 */
  status: FileWebPackageStatus;
  /** 默认入口 */
  entryPath: string | null;
  /** 全部 HTML 入口 */
  htmlEntries: string[];
  /** 文件数量 */
  fileCount: number;
  /** 解压后总大小 */
  expandedSize: number;
  /** 失败原因 */
  errorMessage: string | null;
}

/** 创建预览会话请求 */
export interface CreateWebPreviewSessionDto {
  /** 选定入口；不传时使用默认入口 */
  entryPath?: string;
}

/** 预览会话 */
export interface FileWebPreviewSessionResponseVo {
  /** 原始短时 token，仅返回一次 */
  token: string;
  /** 入口路径 */
  entryPath: string;
  /** 过期时间 */
  expiresAt: string;
}
