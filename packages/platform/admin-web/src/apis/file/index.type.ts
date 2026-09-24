export enum ArchiveStatusEnum {
  /** 准备就绪 */
  Ready = 'READY',
}

/** 文件预览会话请求 */
export interface FilePreviewSessionRequestDto {
  /** 文件路径前缀 */
  activeObjectPrefix?: string;
  /** 文件跟路径 */
  sourceRootPath?: string;
  /** 入口路径 */
  entryPath: string;
}

/** 文件预览会话 */
export interface FilePreviewSessionVo {
  /** 预览会话令牌 */
  token: string;
  /** 预览路径 */
  previewPath: string;
  /** 过期时间 */
  expiresAt: number;
}

/** 文件归档信息 */
export interface FileArchiveVo extends GeneralEntity {
  /** 源文件资源SHA-256 */
  sha256: string;
  /** 归档状态 */
  archiveStatus: ArchiveStatusEnum;
  /** 归档基础namespace，32位小写十六进制 */
  storageNamespace: string;
  /** 当前成功发布的对象前缀，内部使用 */
  activeObjectPrefix: string;
  /** 展示时剥离的ZIP公共根目录 */
  sourceRootPath: string;
  /** 文件数量 */
  fileCount: number;
  /** 虚拟目录数量 */
  directoryCount: number;
  /** 解压后总大小 */
  expandedSize: number;
  /** 开始处理时间 */
  processingStartedAt: string;
  /** 归档完成时间 */
  readyTime: string;
}
