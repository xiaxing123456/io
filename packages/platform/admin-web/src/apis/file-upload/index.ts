import type {
  FileResourceResponseVo,
  FileUploadCheckRequestDto,
  FileUploadCheckResponseVo,
  FileUploadCompleteRequest,
  FileUploadPartResponseVo,
  FileUploadProgressResponseVo,
} from '@admin-web/apis/file-upload/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqDelete, reqGet, reqPost } from '@admin-web/utils/request';

const fileServerUrl = envMicrServices.fileServer;

/** 检查文件是否可以秒传或恢复上传 */
export const checkFileUpload = (
  params: FileUploadCheckRequestDto
): Vo<FileUploadCheckResponseVo> => {
  return reqPost(`${fileServerUrl}/file-resources/upload/check`, params, {
    pltConfig: {
      hideToast: true,
    },
  });
};

/** 直接上传一个小文件 */
export const uploadFile = (file: File): Vo<FileResourceResponseVo> => {
  const formData = new FormData();
  formData.append('file', file);
  return reqPost(`${fileServerUrl}/file-resources/upload`, formData, {
    pltConfig: {
      hideToast: true,
    },
  });
};

/** 上传一个文件分片 */
export const uploadFileChunk = (
  sessionId: string,
  partNumber: number,
  partSize: number,
  file: Blob
): Vo<FileUploadPartResponseVo> => {
  const formData = new FormData();
  formData.append('partNumber', String(partNumber));
  formData.append('partSize', String(partSize));
  formData.append('file', file);
  return reqPost(
    `${fileServerUrl}/file-resources/upload/${encodeURIComponent(sessionId)}/chunks`,
    formData,
    {
      pltConfig: {
        hideToast: true,
      },
    }
  );
};

/** 查询文件上传进度 */
export const getUploadProgress = (sessionId: string): Vo<FileUploadProgressResponseVo> => {
  return reqGet(`${fileServerUrl}/file-resources/upload/${encodeURIComponent(sessionId)}/progress`);
};

/** 完成文件分片上传 */
export const completeFileUpload = (sessionId: string): Vo<FileResourceResponseVo> => {
  const params: FileUploadCompleteRequest = { parts: [] };
  return reqPost(
    `${fileServerUrl}/file-resources/upload/${encodeURIComponent(sessionId)}/complete`,
    params,
    {
      pltConfig: {
        hideToast: true,
      },
    }
  );
};

/** 取消文件上传 */
export const cancelFileUpload = (sessionId: string): Vo => {
  return reqDelete(`${fileServerUrl}/file-resources/upload/${encodeURIComponent(sessionId)}`);
};
