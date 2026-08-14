export enum FileFolderType {
  /** 系统文件夹 */
  SYSTEM = 'SYSTEM',
  /** 自定义文件夹 */
  CUSTOM = 'CUSTOM',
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

export interface CreateFileFolderDto {
  /** 文件夹父ID */
  parentId: number;
  /** 文件夹名称 */
  folderName: string;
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
