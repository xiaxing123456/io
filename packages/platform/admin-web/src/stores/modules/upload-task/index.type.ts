/** 上传任务状态 */
export enum ChunkUploadStatus {
  /** 等待上传 */
  Pending = 'pending',
  /** 计算文件 hash */
  Hashing = 'hashing',
  /** 上传文件分片 */
  Uploading = 'uploading',
  /** 上传成功 */
  Success = 'success',
  /** 上传失败 */
  Error = 'error',
  /** 取消上传 */
  Cancelled = 'cancelled',
}

/** 上传任务结果 */
export interface ChunkUploadResult {
  /** 文件资源 ID */
  resourceId: number;
  /** 文件sha256 */
  sha256: string;
  /** 原始文件名 */
  originalName: string;
  /** 文件大小，单位字节 */
  fileSize: number;
}

/** 文件上传完成回调 */
export type ChunkUploadCompleteHandler = (result: ChunkUploadResult) => void;

/** 分片上传任务 */
export interface ChunkUploadTask {
  /** 任务 ID */
  id: string;
  /** 文件信息 */
  file: FileItem;
  /** 任务状态 */
  status: ChunkUploadStatus;
  /** 上传进度 */
  progress: number;
  /** 已上传的分片数量 */
  uploadedParts: number;
  /** 总分片数量 */
  totalParts: number;
  /** 上传错误信息 */
  errorMessage: string;
  /** 上传结果 */
  result?: ChunkUploadResult;
}

/** 分片上传会话 */
export interface UploadSession {
  /** 上传会话 ID */
  sessionId: string;
  /** 分片大小 */
  chunkSize: number;
  /** 分片总数 */
  totalParts: number;
}

/** 上传任务模块 */
export interface UploadTaskState {
  /** 最大并发数量 */
  maxConcurrency: number;
  /** 计算 hash 时的块大小 */
  hashChunkSize: number;
  /** 最大重试次数 */
  maxRetryCount: number;
  /** 重试等待时间（毫秒） */
  retryDelayMs: number;
  /** 上传任务列表 */
  tasks: ChunkUploadTask[];
}
