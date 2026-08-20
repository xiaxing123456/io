import type {
  BindFileResourceRequest,
  FileUploadCheckResponseVo,
  FileUploadProgressResponse,
} from '@admin-web/apis/file-upload/index.type';

import {
  bindResourceToEntry,
  cancelFileUpload,
  checkFileUpload,
  completeFileUpload,
  getUploadProgress,
  uploadFile,
  uploadFileChunk,
} from '@admin-web/apis/file-upload';
import { t } from '@admin-web/i18n';
import { computed, onBeforeUnmount, ref, shallowRef, unref, type MaybeRef } from 'vue';

const MAX_CONCURRENCY = 4;
const MAX_RETRY_COUNT = 5;
const RETRY_DELAY_MS = 1000;
const HASH_CHUNK_SIZE = 8 * 1024 * 1024;

/** 文件上传目标 */
export interface ChunkUploadTarget {
  /** 新建文件所在文件夹 */
  folderId: number;
  /** 绑定请求的文件名 */
  fileName?: string;
  /** 新建文件或新版本 */
  uploadMode?: 'NEW_ENTRY' | 'NEW_VERSION';
  /** 更新版本时的逻辑文件 ID */
  fileEntryId?: number;
  /** 文件版本说明 */
  description?: string;
}

/** 上传任务状态 */
export type ChunkUploadStatus =
  | 'pending'
  | 'hashing'
  | 'uploading'
  | 'completing'
  | 'binding'
  | 'success'
  | 'error'
  | 'cancelled';

/** 上传任务结果 */
export interface ChunkUploadResult {
  resourceId: number;
  entryId: number;
}

/** 分片上传任务 */
export interface ChunkUploadTask {
  id: number;
  file: FileItem;
  status: ChunkUploadStatus;
  progress: number;
  uploadedParts: number;
  totalParts: number;
  errorMessage: string;
  result?: ChunkUploadResult;
}

interface UploadSession {
  sessionId: string;
  chunkSize: number;
  totalParts: number;
}

interface StartUploadOptions {
  /** 默认绑定目标 */
  target?: MaybeRef<ChunkUploadTarget | undefined>;
  /** 任务状态变化回调 */
  onProgress?: (task: ChunkUploadTask) => void;
}

const toErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return t('file_upload.upload_failed');
};

const createAbortError = () => new DOMException('Upload cancelled', 'AbortError');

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

const calculateSha256 = async (file: File, signal: AbortSignal): Promise<string> => {
  if (typeof Worker === 'undefined') {
    if (signal.aborted) throw createAbortError();
    const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    return Array.from(new Uint8Array(digest))
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  return new Promise<string>((resolve, reject) => {
    const worker = new Worker(new URL('./sha256.worker.ts', import.meta.url), {
      type: 'module',
    });
    let settled = false;
    let handleAbort: () => void;
    const cleanup = () => {
      worker.terminate();
      signal.removeEventListener('abort', handleAbort);
    };
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };
    handleAbort = () => finish(() => reject(createAbortError()));

    worker.onmessage = (
      event: MessageEvent<{ type: 'result' | 'error'; hash?: string; message?: string }>
    ) => {
      if (event.data.type === 'result' && event.data.hash) {
        finish(() => resolve(event.data.hash || ''));
      } else {
        const message = event.data.message || t('file_upload.hash_failed');
        finish(() => reject(new Error(message)));
      }
    };
    worker.onerror = event => {
      finish(() => reject(new Error(event.message || t('file_upload.hash_failed'))));
    };
    signal.addEventListener('abort', handleAbort, { once: true });

    const sendChunk = async (offset: number): Promise<void> => {
      if (signal.aborted) throw createAbortError();
      if (offset >= file.size) {
        worker.postMessage({ type: 'finish' });
        return;
      }
      const buffer = await file.slice(offset, offset + HASH_CHUNK_SIZE).arrayBuffer();
      const chunkLength = buffer.byteLength;
      worker.postMessage({ type: 'chunk', buffer }, [buffer]);
      await sendChunk(offset + chunkLength);
    };
    void sendChunk(0).catch(error => finish(() => reject(error)));
  });
};

const createTransferKey = (sha256: string, fileSize: number, fileName: string) => {
  let nameHash = 2166136261;
  for (const character of fileName) {
    nameHash ^= character.codePointAt(0) || 0;
    nameHash = Math.imul(nameHash, 16777619);
  }
  return `${sha256}:${fileSize}:${(nameHash >>> 0).toString(16)}`;
};

const isReadyProgress = (
  progress: FileUploadProgressResponse
): progress is FileUploadProgressResponse & { resourceId: number } =>
  progress.status === 'READY' && progress.resourceId !== undefined;

const isCheckInstant = (
  response: FileUploadCheckResponseVo
): response is FileUploadCheckResponseVo & { resourceId: number } =>
  response.resultType === 'INSTANT' && response.resourceId !== undefined;

export const useChunkUpload = (options: StartUploadOptions = {}) => {
  const tasks = shallowRef<ChunkUploadTask[]>([]);
  const taskTargets = new Map<number, ChunkUploadTarget | undefined>();
  const transferKeys = new Map<number, string>();
  const sessionIds = new Map<number, string>();
  const controllers = new Map<number, AbortController>();
  const taskId = ref(0);
  const activeCount = computed(
    () =>
      tasks.value.filter(task =>
        ['hashing', 'uploading', 'completing', 'binding'].includes(task.status)
      ).length
  );

  const updateTask = (id: number, patch: Partial<ChunkUploadTask>) => {
    tasks.value = tasks.value.map(task => (task.id === id ? { ...task, ...patch } : task));
    const task = tasks.value.find(item => item.id === id);
    if (task) options.onProgress?.(task);
  };

  const getTask = (id: number) => {
    const task = tasks.value.find(item => item.id === id);
    if (!task) throw new Error(t('file_upload.task_not_found'));
    return task;
  };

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

  const runConcurrent = async (
    task: ChunkUploadTask,
    session: UploadSession,
    partNumbers: number[],
    signal: AbortSignal
  ) => {
    let cursor = 0;
    let uploadedCount = getTask(task.id).uploadedParts;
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
      status: 'uploading',
      totalParts: session.totalParts,
      uploadedParts: known.size,
      progress: Math.round((known.size / session.totalParts) * 100),
    });
    await runConcurrent(task, session, missing, signal);
  };

  const completeWithRecovery = async (
    task: ChunkUploadTask,
    session: UploadSession,
    signal: AbortSignal
  ) => {
    for (;;) {
      if (signal.aborted) throw createAbortError();
      updateTask(task.id, { status: 'completing', progress: 99 });
      try {
        const resource = await completeFileUpload(session.sessionId);
        return { id: resource.data.id };
      } catch (error) {
        const progressResult = await getUploadProgress(session.sessionId);
        const progress = progressResult.data;
        if (isReadyProgress(progress)) return { id: progress.resourceId };
        if (progress.status === 'FAILED') throw error;
        await recoverAndUpload(task, session, progress.uploadedParts, signal);
      }
    }
  };

  const bindResource = async (
    file: File,
    resourceId: number,
    transferKey: string,
    target: ChunkUploadTarget
  ) => {
    const params: BindFileResourceRequest = {
      fileResourceId: resourceId,
      uploadMode: target.uploadMode ?? 'NEW_ENTRY',
      folderId: target.folderId,
      fileEntryId: target.fileEntryId,
      fileName: target.fileName ?? file.name,
      description: target.description,
      bindRequestId: transferKey,
    };
    return bindResourceToEntry(params);
  };

  const runTask = async (id: number): Promise<ChunkUploadResult> => {
    const task = getTask(id);
    const target = taskTargets.get(id);
    if (!target) {
      const error = new Error(t('file_upload.target_not_found'));
      updateTask(id, { status: 'error', errorMessage: error.message });
      throw error;
    }
    const existingTransferKey = transferKeys.get(id);
    let transferKey = existingTransferKey || '';
    const controller = new AbortController();
    controllers.set(id, controller);

    try {
      updateTask(id, { status: 'hashing', errorMessage: '' });
      const sha256 = await calculateSha256(task.file.raw, controller.signal);
      transferKey ||= createTransferKey(sha256, task.file.size, task.file.name);
      transferKeys.set(id, transferKey);
      const checkedResult = await checkFileUpload({
        originalName: task.file.name,
        contentType: task.file.raw.type || 'application/octet-stream',
        fileSize: task.file.size,
        sha256,
        transferKey,
      });
      const checked = checkedResult.data;
      let resourceId: number;
      if (isCheckInstant(checked)) {
        resourceId = checked.resourceId;
      } else if (checked.resultType === FileUploadCheckResultType.DIRECT_UPLOAD) {
        updateTask(id, { status: 'uploading', progress: 0 });
        const uploaded = await uploadFile(task.file.raw);
        resourceId = uploaded.data.id;
        updateTask(id, { progress: 100 });
      } else {
        if (!checked.sessionId || !checked.chunkSize || !checked.totalParts) {
          throw new Error(t('file_upload.session_missing'));
        }
        const session: UploadSession = {
          sessionId: checked.sessionId,
          chunkSize: checked.chunkSize,
          totalParts: checked.totalParts,
        };
        sessionIds.set(id, session.sessionId);
        await recoverAndUpload(task, session, checked.uploadedParts, controller.signal);
        const resource = await completeWithRecovery(task, session, controller.signal);
        resourceId = resource.id;
      }
      updateTask(id, { status: 'binding', progress: 100 });
      const entry = await bindResource(task.file.raw, resourceId, transferKey, target);
      const result = { resourceId, entryId: entry.data.id };
      updateTask(id, { status: 'success', progress: 100, result });
      sessionIds.delete(id);
      transferKeys.delete(id);
      taskTargets.delete(id);
      return result;
    } catch (error) {
      if (controller.signal.aborted) {
        updateTask(id, { status: 'cancelled', errorMessage: '' });
      } else {
        updateTask(id, { status: 'error', errorMessage: toErrorMessage(error) });
      }
      throw error;
    } finally {
      controllers.delete(id);
    }
  };

  /** 开始上传一个文件 */
  const startUpload = async (file: FileItem): Promise<ChunkUploadResult> => {
    const id = taskId.value + 1;
    taskId.value = id;
    const task: ChunkUploadTask = {
      id,
      file,
      status: 'pending',
      progress: 0,
      uploadedParts: 0,
      totalParts: 0,
      errorMessage: '',
    };
    tasks.value = [...tasks.value, task];
    taskTargets.set(id, unref(options.target));
    return runTask(id);
  };

  /** 取消上传任务 */
  const cancelUpload = async (id: number) => {
    const sessionId = sessionIds.get(id);
    controllers.get(id)?.abort();
    if (sessionId) {
      try {
        await cancelFileUpload(sessionId);
      } catch (error) {
        logger.error(error);
      }
    }
    updateTask(id, { status: 'cancelled' });
  };

  /** 重试失败任务，复用原 transferKey 实现断点恢复 */
  const retryUpload = async (id: number) => {
    const task = getTask(id);
    updateTask(id, { status: 'pending', progress: 0, errorMessage: '' });
    return runTask(task.id);
  };

  /** 清除已完成任务 */
  const clearFinishedTasks = () => {
    tasks.value = tasks.value.filter(task => !['success', 'cancelled'].includes(task.status));
  };

  onBeforeUnmount(() => {
    controllers.forEach(controller => controller.abort());
  });

  return {
    tasks,
    activeCount,
    startUpload,
    cancelUpload,
    retryUpload,
    clearFinishedTasks,
  };
};
