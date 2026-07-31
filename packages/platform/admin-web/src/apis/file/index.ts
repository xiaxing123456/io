import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet } from '@admin-web/utils/request';

const baseUrl = envMicrServices.fileServer;

/** 获取文件资源内容 */
export const fileResourcesContent = (id: number): Promise<{ data: any }> => {
  return reqGet(`${baseUrl}/file-resources/${id}/content`);
};

/**
 *	生成获取图片文件的Url链接（一般用于image标签）
 * @param id 图片文件id
 * @returns
 */
export const generateImageFileUrl = (id: string | number) => {
  return `/api/${baseUrl}/file-resources/${id}/content`;
};
