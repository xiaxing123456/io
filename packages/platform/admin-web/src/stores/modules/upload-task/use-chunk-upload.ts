import type { FileUploadProgressResponseVo } from '@admin-web/apis/file-upload/index.type';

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
import { shallowRef } from 'vue';
import type {
  ChunkUploadCompleteHandler,
  ChunkUploadResult,
  ChunkUploadTask,
  UploadSession,
} from './index.type';
import { ChunkUploadStatus } from './index.type';

/** 单个文件的最大分片并发数 */
const MAX_CONCURRENCY = 4;
/** 同时上传的最大文件数 */
const MAX_ACTIVE_UPLOADS = 3;
/** 块大小 */
const HASH_CHUNK_SIZE = 8 * 1024 * 1024;
/** 重试次数 */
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

const isReadyProgress = (
  progress: FileUploadProgressResponseVo
): progress is FileUploadProgressResponseVo & { resourceId: number } =>
  progress.status === 'READY' && progress.resourceId !== null;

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
  const tasks = shallowRef<ChunkUploadTask[]>([]);
  /** 上传任务密钥 */
  const transferKeys = new Map<string, string>();
  /** 上传文件会话 ID */
  const sessionIds = new Map<string, string>();
  const controllers = new Map<string, AbortController>();
  const queuedTasks: string[] = [];
  const taskPromises = new Map<
    string,
    {
      resolve: (result: ChunkUploadResult) => void;
      reject: (error: unknown) => void;
    }
  >();
  let activeUploadCount = 0;

  /** 更新任务信息 */
  const updateTask = (id: string, patch: Partial<ChunkUploadTask>) => {
    tasks.value = tasks.value.map(task => (task.id === id ? { ...task, ...patch } : task));
  };

  /** 删除上传任务 */
  const removeTask = (id: string) => {
    tasks.value = tasks.value.filter(task => task.id !== id);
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
    let uploadedCount = tasks.value.find(item => item.id === task.id)!.uploadedParts;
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
      updateTask(task.id, { status: ChunkUploadStatus.Uploading, progress: 99 });
      try {
        const resource = await completeFileUpload(session.sessionId);
        return {
          resourceId: resource.data.id,
          sha256: resource.data.sha256,
          originalName: resource.data.originalName,
          fileSize: resource.data.fileSize,
        };
      } catch (error) {
        const progressResult = await getUploadProgress(session.sessionId);
        const progress = progressResult.data;
        if (isReadyProgress(progress))
          return {
            resourceId: progress.resourceId,
            sha256: progress.sha256,
            originalName: progress.originalName,
            fileSize: progress.fileSize,
          };
        if (progress.status === 'FAILED') throw error;
        await recoverAndUpload(task, session, progress.uploadedParts, signal);
      }
    }
  };

  /** 运行任务 */
  const runTask = async (id: string): Promise<ChunkUploadResult> => {
    const task = tasks.value.find(item => item.id === id)!;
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
      // 3. 检查文件是否已经存储在后台
      if (checked.resultType === FileUploadCheckResultType.INSTANT && checked.resourceId !== null) {
        updateTask(id, { status: ChunkUploadStatus.Success, progress: 100 });
        return {
          resourceId: checked.resourceId,
          sha256: checked.sha256,
          originalName: checked.originalName,
          fileSize: checked.fileSize,
        };
      }

      // 4. 小文件直接上传
      if (checked.resultType === FileUploadCheckResultType.DIRECT_UPLOAD) {
        updateTask(task.id, { status: ChunkUploadStatus.Uploading, progress: 0 });
        const uploaded = await uploadFile(task.file.raw);
        updateTask(task.id, { progress: 100 });
        updateTask(task.id, { status: ChunkUploadStatus.Success, progress: 100 });
        sessionIds.delete(id);
        transferKeys.delete(id);
        return {
          resourceId: uploaded.data.id,
          sha256: uploaded.data.sha256,
          originalName: uploaded.data.originalName,
          fileSize: uploaded.data.fileSize,
        };
      }

      // 5. 创建上传会话
      const session: UploadSession = {
        sessionId: checked.sessionId!,
        chunkSize: checked.chunkSize!,
        totalParts: checked.totalParts!,
      };
      sessionIds.set(id, session.sessionId);
      // 6. 恢复并上传
      await recoverAndUpload(task, session, checked.uploadedParts, controller.signal);

      // 7. 完成上传
      const resource = await completeWithRecovery(task, session, controller.signal);
      updateTask(id, { status: ChunkUploadStatus.Success, progress: 100 });
      sessionIds.delete(id);
      transferKeys.delete(id);
      return resource;
    } catch (e: any) {
      if (controller.signal.aborted) {
        updateTask(id, { status: ChunkUploadStatus.Cancelled, errorMessage: '' });
      } else {
        updateTask(id, { status: ChunkUploadStatus.Error, errorMessage: toErrorMessage(e?.data) });
      }
      throw e;
    } finally {
      controllers.delete(id);
    }
  };

  /** 调度等待中的上传任务 */
  const processQueue = () => {
    while (activeUploadCount < MAX_ACTIVE_UPLOADS && queuedTasks.length > 0) {
      const id = queuedTasks.shift();
      if (!id) continue;
      const task = tasks.value.find(item => item.id === id);
      const promise = taskPromises.get(id);
      if (!task || !promise || task.status === ChunkUploadStatus.Cancelled) {
        taskPromises.delete(id);
        continue;
      }

      activeUploadCount += 1;
      void (async () => {
        try {
          const result = await runTask(id);
          promise.resolve(result);
        } catch (error) {
          promise.reject(error);
        } finally {
          activeUploadCount -= 1;
          taskPromises.delete(id);
          processQueue();
        }
      })();
    }
  };

  /** 将任务加入上传队列 */
  const enqueueTask = (id: string): Promise<ChunkUploadResult> => {
    queuedTasks.push(id);
    const promise = new Promise<ChunkUploadResult>((resolve, reject) => {
      taskPromises.set(id, { resolve, reject });
    });
    processQueue();
    return promise;
  };

  /** 开始上传一个文件 */
  const startUpload = async (
    file: FileItem,
    onComplete?: ChunkUploadCompleteHandler
  ): Promise<ChunkUploadResult> => {
    const task: ChunkUploadTask = {
      id: generateUUID(),
      file,
      status: ChunkUploadStatus.Pending,
      progress: 0,
      uploadedParts: 0,
      totalParts: 0,
      errorMessage: '',
    };
    tasks.value = [...tasks.value, task];
    const result = await enqueueTask(task.id);
    console.log('上传完成', result);
    onComplete?.(result);
    return result;
  };

  /** 取消上传任务 */
  const cancelUpload = async (id: string) => {
    const task = tasks.value.find(item => item.id === id);
    if (
      !task ||
      [ChunkUploadStatus.Success, ChunkUploadStatus.Error, ChunkUploadStatus.Cancelled].includes(
        task.status
      )
    ) {
      return;
    }

    const isQueued = task.status === ChunkUploadStatus.Pending;
    if (isQueued) {
      const promise = taskPromises.get(id);
      taskPromises.delete(id);
      removeTask(id);
      promise?.reject(new DOMException('上传取消', '中止错误'));
      processQueue();
      return;
    }

    const sessionId = sessionIds.get(id);
    controllers.get(id)?.abort();
    if (sessionId) {
      try {
        await cancelFileUpload(sessionId);
      } catch (error) {
        logger.error(error);
      }
    }
    removeTask(id);
  };

  /** 重试失败任务，复用原 transferKey 实现断点恢复 */
  const retryUpload = (id: string) => {
    const task = tasks.value.find(item => item.id === id);
    if (!task) return;
    updateTask(id, { status: ChunkUploadStatus.Pending, progress: 0, errorMessage: '' });
    return enqueueTask(task.id);
  };

  /** 清除指定状态的上传任务 */
  const clearTasksByStatus = (status: ChunkUploadStatus) => {
    tasks.value = tasks.value.filter(task => task.status !== status);
  };

  /** 清除页面刷新前未完成的上传任务 */
  const clearUnfinishedTasks = () => {
    const unfinishedStatuses = [
      ChunkUploadStatus.Pending,
      ChunkUploadStatus.Hashing,
      ChunkUploadStatus.Uploading,
    ];
    tasks.value = tasks.value.filter(task => !unfinishedStatuses.includes(task.status));
  };

  return {
    tasks,
    startUpload,
    cancelUpload,
    retryUpload,
    removeTask,
    clearTasksByStatus,
    clearUnfinishedTasks,
  };
};
