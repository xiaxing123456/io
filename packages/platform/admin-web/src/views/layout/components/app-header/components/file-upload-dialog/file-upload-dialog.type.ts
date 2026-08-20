import type { ChunkUploadTask } from '@admin-web/composables/use-chunk-upload/use-chunk-upload';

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
