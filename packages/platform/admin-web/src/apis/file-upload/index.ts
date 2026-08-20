import type {
  BindFileResourceRequest,
  FileEntryResponse,
  FileResourceResponse,
  FileUploadCheckRequest,
  FileUploadCheckResponseVo,
  FileUploadCompleteRequest,
  FileUploadPartResponse,
  FileUploadProgressResponse,
} from '@admin-web/apis/file-upload/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqDelete, reqGet, reqPost } from '@admin-web/utils/request';

const fileServerUrl = envMicrServices.fileServer;
const managerServerUrl = envMicrServices.managerServer;

/** 检查文件是否可以秒传或恢复上传 */
export const checkFileUpload = (params: FileUploadCheckRequest): Vo<FileUploadCheckResponseVo> => {
  return reqPost(`${fileServerUrl}/file-resources/upload/check`, params);
};

/** 直接上传一个小文件 */
export const uploadFile = (file: File): Vo<FileResourceResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  return reqPost(`${fileServerUrl}/file-resources/upload`, formData, {});
};

/** 上传一个文件分片 */
export const uploadFileChunk = (
  sessionId: string,
  partNumber: number,
  partSize: number,
  file: Blob
): Vo<FileUploadPartResponse> => {
  const formData = new FormData();
  formData.append('partNumber', String(partNumber));
  formData.append('partSize', String(partSize));
  formData.append('file', file);
  return reqPost(
    `${fileServerUrl}/file-resources/upload/${encodeURIComponent(sessionId)}/chunks`,
    formData,
    {}
  );
};

/** 查询文件上传进度 */
export const getUploadProgress = (sessionId: string): Vo<FileUploadProgressResponse> => {
  return reqGet(`${fileServerUrl}/file-resources/upload/${encodeURIComponent(sessionId)}/progress`);
};

/** 完成文件分片上传 */
export const completeFileUpload = (sessionId: string): Vo<FileResourceResponse> => {
  const params: FileUploadCompleteRequest = { parts: [] };
  return reqPost(
    `${fileServerUrl}/file-resources/upload/${encodeURIComponent(sessionId)}/complete`,
    params
  );
};

/** 取消文件上传 */
export const cancelFileUpload = (sessionId: string): Vo => {
  return reqDelete(`${fileServerUrl}/file-resources/upload/${encodeURIComponent(sessionId)}`);
};

/** 将物理资源绑定为逻辑文件 */
export const bindResourceToEntry = async (
  params: BindFileResourceRequest
): Vo<FileEntryResponse> => {
  return {
    success: true,
    data: {
      id: 1,
      folderId: 1,
      fileName: '1',
      currentVersionId: 1,
      fileResourceId: 1,
    },
    message: '',
  };
  // return reqPost(`${managerServerUrl}/file-manager/entries/from-resource`, params);
};
