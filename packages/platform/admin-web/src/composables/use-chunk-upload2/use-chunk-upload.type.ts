/** 上传任务状态 */
export enum ChunkUploadStatus {
  /** 等待上传 */
  Pending = 'pending',
  /** 计算文件 hash */
  Hashing = 'hashing',
  /** 上传文件分片 */
  Uploading = 'uploading',
  /** 完成上传 */
  Completing = 'completing',
  /** 绑定文件 */
  Binding = 'binding',
  /** 上传成功 */
  Success = 'success',
  /** 上传失败 */
  Error = 'error',
  /** 取消上传 */
  Cancelled = 'cancelled',
}

/** 上传任务结果 */
export interface ChunkUploadResult {
  resourceId: number;
}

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
  /** 分片上传会话 ID */
  sessionId: string;
  /** 分片大小 */
  chunkSize: number;
  /** 分片总数 */
  totalParts: number;
}
