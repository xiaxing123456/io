import type {
  AddFileEntryDto,
  CheckFileFolderNameDto,
  CreateFileFolderDto,
  DeleteFileEntryDto,
  DragFileFolderDto,
  FileEntryVo,
  FileFolderNodeVo,
  RenameFileFolderDto,
  UpdateFileFolderDto,
} from '@admin-web/apis/file-management/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet, reqPost } from '@admin-web/utils/request';

const baseUrl = envMicrServices.managerServer;

/** 获取文件夹列表 */
export const getFileFolderList = (): Vo<FileFolderNodeVo[]> => {
  return reqGet(`${baseUrl}/file-manager/folders/getFileFolderList`);
};

/** 校验文件夹名称重复 */
export const checkFileFolderName = (params: CheckFileFolderNameDto): Vo<boolean> => {
  return reqPost(`${baseUrl}/file-manager/folders/checkFileFolderName`, params);
};

/** 创建文件夹 */
export const createFileFolder = (params: CreateFileFolderDto): Vo<FileFolderNodeVo> => {
  return reqPost(`${baseUrl}/file-manager/folders/createFileFolder`, params);
};

/** 重命名文件夹 */
export const renameFileFolder = (params: RenameFileFolderDto): Vo<boolean> => {
  return reqPost(`${baseUrl}/file-manager/folders/renameFileFolder`, params);
};

/** 拖拽文件夹 */
export const dragFileFolder = (params: DragFileFolderDto): Vo<boolean> => {
  return reqPost(`${baseUrl}/file-manager/folders/dragFileFolder`, params);
};

/** 更新文件夹 */
export const updateFileFolder = (params: UpdateFileFolderDto): Vo => {
  return reqGet(`${baseUrl}/file-manager/folders/updateFileFolder`, params);
};

/** 删除文件夹 */
export const deleteFileFolder = (folderId: number): Vo => {
  return reqGet(`${baseUrl}/file-manager/folders/deleteFileFolder?folderId=${folderId}`);
};

// ======================== 文件实体 ========================

/** 查询文件实体列表 */
export const queryFileEntryList = (params: {
  folderId: number;
  param: QueryRequest;
}): Vo<PageResult<FileEntryVo[]>> => {
  return reqPost(
    `${baseUrl}/file-manager/entries/query?folderId=${params.folderId}`,
    params.param,
    {
      pltConfig: { cancelPrevious: true },
    }
  );
};

/** 添加文件实体 */
export const addFileEntry = (params: AddFileEntryDto): Vo<FileEntryVo> => {
  return reqPost(`${baseUrl}/file-manager/entries/addFileEntry`, params);
};

/** 删除文件实体 */
export const deleteFileEntry = (params: DeleteFileEntryDto): Vo<FileEntryVo> => {
  return reqPost(`${baseUrl}/file-manager/entries/deleteFileEntry`, params);
};
