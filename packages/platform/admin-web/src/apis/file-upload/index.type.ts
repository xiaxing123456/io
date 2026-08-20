/** 文件上传检查请求 */
export interface FileUploadCheckRequest {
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

/** 文件上传检查响应类型 */
export enum FileUploadCheckResultType {
  /** 不需要上传，直接绑定 (急速妙传) */
  INSTANT = 'INSTANT',
  /** 小文件直接上传 */
  DIRECT_UPLOAD = 'DIRECT_UPLOAD',
  /** 需要分片上传 */
  UPLOAD_REQUIRED = 'UPLOAD_REQUIRED',
}

/** 文件上传检查响应 */
export interface FileUploadCheckResponseVo {
  /** 检查结果类型 */
  resultType: FileUploadCheckResultType;
  /** 资源id */
  resourceId: number | null;
  sessionId?: string;
  status: string;
  originalName: string;
  contentType: string;
  fileSize: number;
  sha256: string;
  chunkSize?: number;
  totalParts?: number;
  uploadedParts: number[];
  expiresAt?: string;
}

/** 文件分片上传响应 */
export interface FileUploadPartResponse {
  sessionId: string;
  partNumber: number;
  partStatus: string;
  partSize: number;
  etag?: string;
}

/** 文件上传进度响应 */
export interface FileUploadProgressResponse {
  /** 上传会话 ID */
  sessionId: string;
  status: string;
  fileSize: number;
  chunkSize: number;
  totalParts: number;
  uploadedSize: number;
  progress: number;
  uploadedParts: number[];
  missingParts: number[];
  parts: FileUploadPartResponse[];
  resourceId: number | null;
  expiresAt?: string;
}

/** 文件上传完成请求 */
export interface FileUploadCompleteRequest {
  parts: never[];
}

/** 已完成的物理文件资源 */
export interface FileResourceResponse {
  id: number;
  originalName: string;
  contentType: string;
  fileSize: number;
  checksumAlgorithm: string;
  checksum: string;
  uploaderId: number;
  resourceStatus: string;
  createTime: string;
}

/** Manager 文件上传模式 */
export type FileUploadMode = 'NEW_ENTRY' | 'NEW_VERSION';

/** 将物理资源绑定到逻辑文件 */
export interface BindFileResourceRequest {
  fileResourceId: number;
  uploadMode: FileUploadMode;
  folderId?: number;
  fileEntryId?: number;
  fileName: string;
  description?: string;
  bindRequestId: string;
}

/** 文件绑定结果 */
export interface FileEntryResponse {
  id: number;
  folderId: number;
  fileName: string;
  currentVersionId: number;
  fileResourceId: number;
}

/** 分片上传进度回调 */
export type FileChunkProgressHandler = (progress: number) => void;
