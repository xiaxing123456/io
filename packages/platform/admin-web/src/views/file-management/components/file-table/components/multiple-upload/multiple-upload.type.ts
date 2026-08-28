import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';

/** 批量上传组件属性 */
export interface MultipleUploadProps {
  /** 显示弹窗 */
  modelValue: boolean;
  /** 当前目标文件夹 */
  folder: FileFolderNodeVo;
}

/** 批量上传组件事件 */
export interface MultipleUploadEmits {
  (event: 'update:modelValue', value: boolean): void;
  (event: 'callback'): void;
}

export interface FileInfo {
  /** 文件id */
  id: string;
  /** 文件名 */
  fileName: string;
  /** 文件类型 */
  fileType: string;
  /** 文件大小 */
  fileSize: string;
  /** 文件字节 */
  length: number;
  /** 文件 */
  file: File;
}
