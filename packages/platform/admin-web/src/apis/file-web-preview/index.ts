import type {
  CreateWebPreviewSessionDto,
  FileWebPackageResponseVo,
  FileWebPreviewSessionResponseVo,
} from '@admin-web/apis/file-web-preview/index.type';
import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet, reqPost } from '@admin-web/utils/request';

const managerServerUrl = envMicrServices.managerServer;

/** 创建或复用网页包解析任务 */
export const prepareFileWebPackage = (fileEntryId: number): Vo<FileWebPackageResponseVo> => {
  return reqPost(`${managerServerUrl}/file-manager/entries/${fileEntryId}/web-preview/prepare`, {});
};

/** 查询网页包状态 */
export const getFileWebPackageStatus = (fileEntryId: number): Vo<FileWebPackageResponseVo> => {
  return reqGet(`${managerServerUrl}/file-manager/entries/${fileEntryId}/web-preview`);
};

/** 创建短时预览会话 */
export const createFileWebPreviewSession = (
  fileEntryId: number,
  params: CreateWebPreviewSessionDto
): Vo<FileWebPreviewSessionResponseVo> => {
  return reqPost(
    `${managerServerUrl}/file-manager/entries/${fileEntryId}/web-preview/session`,
    params
  );
};
