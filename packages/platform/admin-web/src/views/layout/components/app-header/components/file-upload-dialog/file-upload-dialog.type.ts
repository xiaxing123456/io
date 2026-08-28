import type { ChunkUploadTask } from '@admin-web/stores/modules/upload-task/index.type';

export enum FileUploadTabsName {
  /** 正在上传 */
  Uploading = 'Uploading',
  /** 已完成 */
  Completed = 'Completed',
  /** 上传失败 */
  Failed = 'Failed',
}

/** 文件上传弹窗属性 */
export interface FileUploadDialogProps {
  modelValue: boolean;
}

/** 文件上传弹窗事件 */
export interface FileUploadDialogEmits {
  (event: 'update:modelValue', value: boolean): void;
}

/** 上传任务展示项 */
export type FileUploadTaskView = ChunkUploadTask;
