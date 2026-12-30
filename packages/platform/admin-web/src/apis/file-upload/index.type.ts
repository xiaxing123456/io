/** 文件上传检查响应类型 */
export enum FileUploadCheckResultType {
  /** 不需要上传，直接绑定 (急速妙传) */
  INSTANT = 'INSTANT',
  /** 小文件直接上传 */
  DIRECT_UPLOAD = 'DIRECT_UPLOAD',
  /** 需要分片上传 */
  UPLOAD_REQUIRED = 'UPLOAD_REQUIRED',
}

/** 文件上传会话状态 */
export enum FileUploadStatus {
  /** 初始化状态 */
  INIT = 'INIT',
  /** 上传中状态 */
  UPLOADING = 'UPLOADING',
  /** 合并中状态 */
  COMPLETING = 'COMPLETING',
  /** 已完成状态 */
  READY = 'READY',
  /** 中止状态 */
  ABORTING = 'ABORTING',
  /** 已中止状态 */
  ABORTED = 'ABORTED',
  /** 已过期状态 */
  EXPIRED = 'EXPIRED',
  /** 已失败状态 */
  FAILED = 'FAILED',
  /** 重启状态 */
  RESTARTING = 'RESTARTING',
}

/** 文件上传检查请求 */
export interface FileUploadCheckRequestDto {
  /** 原始文件名 */
  originalName: string;
  /** MIME 类型 */
  contentType: string;
  /** 文件大小，单位字节 */
  fileSize: number;
  /** 文件 SHA-256 */
  sha256: string;
  /** 上传任务幂等键 */
  transferKey: string;
}

/** 文件上传检查响应 */
export interface FileUploadCheckResponseVo {
  /** 检查结果类型 */
  resultType: FileUploadCheckResultType;
  /** 文件上传会话ID */
  sessionId: string | null;
  /** 文件资源ID */
  resourceId: number | null;
  /** 文件上传状态 */
  status: FileUploadStatus;
  /** 原始文件名 */
  originalName: string;
  /** MIME 类型 */
  contentType: string;
  /** 文件大小，单位字节 */
  fileSize: number;
  /** 文件SHA256 */
  sha256: string;
  /** 分片大小，单位字节 */
  chunkSize?: number;
  /** 分片数量 */
  totalParts?: number;
  /** 已上传分片序号列表 */
  uploadedParts: number[];
  /** 过期时间 */
  expiresAt?: string;
}

/** 已完成的物理文件资源 */
export interface FileResourceResponseVo {
  /** 文件资源ID */
  id: number;
  /** 文件sha256指纹 */
  sha256: string;
  /** 原始文件名 */
  originalName: string;
  /** MIME 类型 */
  contentType: string;
  /** 文件大小，单位字节 */
  fileSize: number;
  /** 上传用户 ID */
  uploaderId: number;
  /** 创建时间 */
  createTime: string;
}

/** 文件分片上传响应 */
export interface FileUploadPartResponseVo {
  /** 上传会话ID */
  sessionId: string;
  /** 分片序号 */
  partNumber: number;
  /** 分片状态 */
  partStatus: string;
  /** 分片大小 */
  partSize: number;
  /** 分片ETag */
  etag?: string;
}

/** 文件上传进度响应 */
export interface FileUploadProgressResponseVo {
  /** 上传会话 ID */
  sessionId: string;
  /** 文件上传状态 */
  status: FileUploadStatus;
  /** 文件大小，单位字节 */
  fileSize: number;
  /** 分片大小，单位字节 */
  chunkSize: number;
  /** 分片数量 */
  totalParts: number;
  /** 已上传分片序号列表 */
  uploadedSize: number;
  /** 上传进度 */
  progress: number;
  /** 已上传分片数量 */
  uploadedParts: number[];
  /** 缺失分片序号列表 */
  missingParts: number[];
  /** 已上传分片列表 */
  parts: FileUploadPartResponseVo[];
  /** 文件资源ID */
  resourceId: number | null;
  /** sha256指纹 */
  sha256: string;
  /** 原始文件名 */
  originalName: string;
  /** 过期时间 */
  expiresAt?: string;
}

/** 文件上传完成请求 */
export interface FileUploadCompleteRequest {
  parts: never[];
}
