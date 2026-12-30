import type {
  FileArchiveVo,
  FilePreviewSessionRequestDto,
  FilePreviewSessionVo,
} from '@admin-web/apis/file/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet, reqPost } from '@admin-web/utils/request';

const baseUrl = `${envMicrServices.fileServer}`;

/**
 *	生成获取图片文件的Url链接（一般用于image标签）
 * @param sha256 图片文件id
 * @returns
 */
export const generateImageFileUrl = (id: string): string => {
  return `/api/${baseUrl}/file-preview/anonymous/${id}`;
};

/** 创建短时预览会话 */
export const createPreviewSession = (
  params: FilePreviewSessionRequestDto
): Vo<FilePreviewSessionVo> => {
  return reqPost(`${baseUrl}/file-preview/preview-sessions`, params);
};

/** 查看文件归档状态 */
export const fileArchiveFina = (sha256: string): Vo<FileArchiveVo> => {
  return reqGet(`${baseUrl}/file-archives/status/${sha256}`);
};
