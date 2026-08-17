export enum FileFolderType {
  /** 系统文件夹 */
  SYSTEM = 'SYSTEM',
  /** 自定义文件夹 */
  CUSTOM = 'CUSTOM',
}

export enum FolderDropType {
  /** 放到目标节点前面 */
  BEFORE,
  /** 放到目标节点后面 */
  AFTER,
  /** 放到目标节点内部 */
  INNER,
}

/** 文件夹节点 */
export interface FileFolderNodeVo {
  /** 文件夹ID */
  id: number;
  /** 文件夹父ID */
  parentId: number;
  /** 文件夹编码 */
  folderCode: string;
  /** 文件夹名称 */
  folderName: string;
  /** 文件夹类型 */
  folderType: FileFolderType;
  /** 是否系统文件夹 */
  system: boolean;
  /** 是否可重命名 */
  canRename: boolean;
  /** 排序值 */
  sortValue: number;
}

/** 文件管理器文件 */
export interface FileEntryVo {
  /** 文件 ID */
  id: number;
  /** 文件夹ID */
  folderId: number;
  /** 文件名称 */
  fileName: string;
}

/** 检查文件夹名称参数 */
export interface CheckFileFolderNameDto {
  /** 文件夹父ID */
  parentId: number;
  /** 文件夹名称 */
  folderName: string;
  /** 文件夹ID */
  folderId?: number;
}

/** 新建文件夹参数 */
export interface CreateFileFolderDto {
  /** 文件夹父ID */
  parentId: number;
  /** 文件夹名称 */
  folderName: string;
}

/** 重命名文件夹 */
export interface RenameFileFolderDto {
  /** 文件夹ID */
  folderId: number;
  /** 文件夹名称 */
  folderName: string;
}

/** 拖拽文件夹参数 */
export interface DragFileFolderDto {
  /** 文件夹ID */
  folderId: number;
  /** 文件夹ID */
  targetFolderId: number;
  /** 拖拽类型 */
  dropType: FolderDropType;
}

export interface UpdateFileFolderDto {
  /** 文件夹ID */
  folderId: number;
  /** 文件夹名称 */
  folderName: string;
  /** 目标父文件夹ID */
  targetParentId: number;
}

export interface MoveFileFolderDto {}

export interface SortFileFolderDto {}
