import {
  cancelFileUpload,
  checkFileUpload,
  completeFileUpload,
  getUploadProgress,
  uploadFile,
  uploadFileChunk,
} from '@admin-web/apis/file-upload';
import { FileUploadCheckResultType } from '@admin-web/apis/file-upload/index.type';
import { generateUUID } from '@io-platform/core-common';
import CryptoJS from 'crypto-js';
import { onBeforeUnmount, ref } from 'vue';
import {
  ChunkUploadResult,
  ChunkUploadStatus,
  ChunkUploadTask,
  UploadSession,
} from './use-chunk-upload.type';

/** 最大并发数 */
const MAX_CONCURRENCY = 4;
/** 块大小 */
const HASH_CHUNK_SIZE = 8 * 1024 * 1024;
/** 重试间隔时间 */
const MAX_RETRY_COUNT = 3;
/** 等待 */
const RETRY_DELAY_MS = 1000;

const createAbortError = () => new DOMException('上传取消', '中止错误');

const wait = (milliseconds: number, signal: AbortSignal): Promise<void> =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(createAbortError());
      return;
    }
    let timer = 0;
    const handleAbort = () => {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', handleAbort);
      reject(createAbortError());
    };
    timer = window.setTimeout(() => {
      signal.removeEventListener('abort', handleAbort);
      resolve();
    }, milliseconds);
    signal.addEventListener('abort', handleAbort, { once: true });
  });

const toErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return '文件上传失败';
};

/** 创建密钥 */
const createTransferKey = (sha256: string, fileSize: number, fileName: string) => {
  let nameHash = 2166136261;
  for (const character of fileName) {
    nameHash ^= character.codePointAt(0) || 0;
    nameHash = Math.imul(nameHash, 16777619);
  }
  return `${sha256}:${fileSize}:${(nameHash >>> 0).toString(16)}`;
};

/** 计算文件 SHA256 */
const calculateSha256 = async (file: File, signal: AbortSignal): Promise<string> => {
  const hasher = CryptoJS.algo.SHA256.create();

  for (let offset = 0; offset < file.size; offset += HASH_CHUNK_SIZE) {
    if (signal.aborted) {
      throw createAbortError();
    }

    const chunk = file.slice(offset, offset + HASH_CHUNK_SIZE);
    const buffer = await chunk.arrayBuffer();

    if (signal.aborted) {
      throw createAbortError();
    }

    hasher.update(CryptoJS.lib.WordArray.create(buffer));
  }

  return hasher.finalize().toString(CryptoJS.enc.Hex);
};

export const useChunkUpload = () => {
  /** 上传任务 */
  const tasks = ref<Map<string, ChunkUploadTask>>(new Map());
  /** 上传任务密钥 */
  const transferKeys = new Map<string, string>();
  /** 上传文件会话 ID */
  const sessionIds = new Map<string, string>();
  const controllers = new Map<string, AbortController>();

  /** 更新任务信息 */
  const updateTask = (id: string, patch: Partial<ChunkUploadTask>) => {
    const task = tasks.value.get(id);
    if (!task) return;
    tasks.value.set(id, { ...task, ...patch });
  };

  /** 上传重试部分 */
  const uploadPartWithRetry = async (
    task: ChunkUploadTask,
    session: UploadSession,
    partNumber: number,
    signal: AbortSignal
  ) => {
    const start = (partNumber - 1) * session.chunkSize;
    const blob = task.file.raw.slice(
      start,
      Math.min(start + session.chunkSize, task.file.raw.size)
    );
    let lastError: unknown;
    for (let attempt = 0; attempt < MAX_RETRY_COUNT; attempt += 1) {
      if (signal.aborted) throw createAbortError();
      try {
        await uploadFileChunk(session.sessionId, partNumber, blob.size, blob);
        return;
      } catch (error) {
        lastError = error;
        if (attempt + 1 < MAX_RETRY_COUNT) {
          await wait(Math.min(30000, RETRY_DELAY_MS * 2 ** attempt), signal);
        }
      }
    }
    throw lastError;
  };

  /** 并行上传 */
  const runConcurrent = async (
    task: ChunkUploadTask,
    session: UploadSession,
    partNumbers: number[],
    signal: AbortSignal
  ) => {
    let cursor = 0;
    let uploadedCount = tasks.value.get(task.id)!.uploadedParts;
    const worker = async () => {
      while (cursor < partNumbers.length) {
        if (signal.aborted) return;
        const partNumber = partNumbers[cursor];
        cursor += 1;
        await uploadPartWithRetry(task, session, partNumber, signal);
        uploadedCount += 1;
        updateTask(task.id, {
          uploadedParts: uploadedCount,
          progress: Math.min(99, Math.round((uploadedCount / session.totalParts) * 100)),
        });
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(MAX_CONCURRENCY, partNumbers.length) }, () => worker())
    );
  };

  /** 恢复并上传 */
  const recoverAndUpload = async (
    task: ChunkUploadTask,
    session: UploadSession,
    knownParts: number[],
    signal: AbortSignal
  ) => {
    const known = new Set(knownParts);
    const missing = Array.from({ length: session.totalParts }, (_, index) => index + 1).filter(
      partNumber => !known.has(partNumber)
    );
    updateTask(task.id, {
      status: ChunkUploadStatus.Uploading,
      totalParts: session.totalParts,
      uploadedParts: known.size,
      progress: Math.round((known.size / session.totalParts) * 100),
    });
    await runConcurrent(task, session, missing, signal);
  };

  /** 尝试完成上传 */
  const completeWithRecovery = async (
    task: ChunkUploadTask,
    session: UploadSession,
    signal: AbortSignal
  ) => {
    for (;;) {
      if (signal.aborted) throw createAbortError();
      updateTask(task.id, { status: ChunkUploadStatus.Completing, progress: 99 });
      try {
        const resource = await completeFileUpload(session.sessionId);
        return { id: resource.data.id };
      } catch (error) {
        const progressResult = await getUploadProgress(session.sessionId);
        const progress = progressResult.data;
        if (progress.status === 'READY' && progress.resourceId !== undefined)
          return { id: progress.resourceId };
        if (progress.status === 'FAILED') throw error;
        await recoverAndUpload(task, session, progress.uploadedParts, signal);
      }
    }
  };

  /** 运行任务 */
  const runTask = async (id: string): Promise<ChunkUploadResult> => {
    const task = tasks.value.get(id)!;
    const existingTransferKey = transferKeys.get(id);
    let transferKey = existingTransferKey || '';

    const controller = new AbortController();
    controllers.set(id, controller);
    try {
      // 1. 计算文件 SHA256
      updateTask(id, { status: ChunkUploadStatus.Hashing, errorMessage: '' });
      const sha256 = await calculateSha256(task.file.raw, controller.signal);
      transferKey ||= createTransferKey(sha256, task.file.size, task.file.name);
      transferKeys.set(id, transferKey);

      // 2. 检查文件
      const { data: checked } = await checkFileUpload({
        originalName: task.file.name,
        contentType: task.file.raw.type || 'application/octet-stream',
        fileSize: task.file.size,
        sha256,
        transferKey,
      });
      const { sessionId, chunkSize, totalParts } = checked;
      let resourceId: number;
      // 3. 检查文件是否已经存储在后台
      if (checked.resultType === FileUploadCheckResultType.INSTANT && checked.resourceId !== null) {
        resourceId = checked.resourceId;
        return { resourceId };
      }
      if (checked.resultType === FileUploadCheckResultType.DIRECT_UPLOAD) {
        updateTask(task.id, { status: ChunkUploadStatus.Uploading, progress: 0 });
        const uploaded = await uploadFile(task.file.raw);
        resourceId = uploaded.data.id;
        updateTask(task.id, { progress: 100 });
        updateTask(task.id, { status: ChunkUploadStatus.Success, progress: 100 });
        sessionIds.delete(id);
        transferKeys.delete(id);
        return { resourceId };
      }

      // 4. 创建上传会话
      const session: UploadSession = {
        sessionId: checked.sessionId!,
        chunkSize: checked.chunkSize!,
        totalParts: checked.totalParts!,
      };
      sessionIds.set(id, session.sessionId);
      // 5. 恢复并上传
      await recoverAndUpload(task, session, checked.uploadedParts, controller.signal);

      // 6. 完成上传
      const resource = await completeWithRecovery(task, session, controller.signal);
      resourceId = resource.id!;
      updateTask(id, { status: ChunkUploadStatus.Success, progress: 100 });
      sessionIds.delete(id);
      transferKeys.delete(id);
      return { resourceId };
    } catch (e) {
      if (controller.signal.aborted) {
        updateTask(id, { status: ChunkUploadStatus.Cancelled, errorMessage: '' });
      } else {
        updateTask(id, { status: ChunkUploadStatus.Error, errorMessage: toErrorMessage(e) });
      }
      throw e;
    } finally {
      controllers.delete(id);
    }
  };

  /** 开始上传一个文件 */
  const startUpload = async (file: FileItem): Promise<ChunkUploadResult> => {
    const task = {
      id: generateUUID(),
      file,
      status: ChunkUploadStatus.Pending,
      progress: 0,
      uploadedParts: 0,
      totalParts: 0,
      errorMessage: '',
    };
    tasks.value.set(task.id, task);
    return runTask(task.id);
  };

  /** 取消上传任务 */
  const cancelUpload = async (id: string) => {
    const sessionId = sessionIds.get(id);
    controllers.get(id)?.abort();
    if (sessionId) {
      try {
        await cancelFileUpload(sessionId);
      } catch (error) {
        logger.error(error);
      }
    }
    updateTask(id, { status: ChunkUploadStatus.Cancelled });
  };

  /** 重试失败任务，复用原 transferKey 实现断点恢复 */
  const retryUpload = async (id: string) => {
    const task = tasks.value.get(id);
    if (!task) return;
    updateTask(id, { status: ChunkUploadStatus.Pending, progress: 0, errorMessage: '' });
    return runTask(task.id);
  };

  /** 清除已完成任务 */
  const clearFinishedTasks = () => {
    tasks.value.forEach(task => {
      if ([ChunkUploadStatus.Success, ChunkUploadStatus.Cancelled].includes(task.status)) {
        tasks.value.delete(task.id);
      }
    });
  };

  onBeforeUnmount(() => {
    controllers.forEach(controller => controller.abort());
  });

  return {
    tasks,
    startUpload,
    cancelUpload,
    retryUpload,
    clearFinishedTasks,
  };
};
