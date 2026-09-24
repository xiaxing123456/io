import type {
  CreateResourceDraftDto,
  CreateResourceVersionDto,
  GameResourceSubmissionVo,
  GameResourceVersionVo,
  GameResourceVo,
  SubmitResourceReviewDto,
  UpdateResourceDraftDto,
} from '@admin-web/apis/release-resources/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqPost, reqPut } from '@admin-web/utils/request';

const baseUrl = envMicrServices.managerServer;

/** 按用户id获取资源列表 */
export const getGameResourceByUserId = (
  params: QueryRequest
): Vo<PageResult<GameResourceSubmissionVo>> => {
  return reqPost(`${baseUrl}/resource-center/resources`, params);
};

/** 查看资源详情 */
export const getGameResourceDetail = (resourceCode: string): Vo<GameResourceVo> => {
  return reqPost(`${baseUrl}/resource-center/resources/gameResourceDetail/${resourceCode}`);
};

/** 查看资源版本详情 */
export const gameResourceVersionDetail = (id: number): Vo<GameResourceVersionVo> => {
  return reqPost(`${baseUrl}/resource-center/resources/gameResourceVersionDetail/${id}`);
};

/** 获取游戏资源版本列表 */
export const getGameResourceVersionList = (id: string): Vo<GameResourceVersionVo[]> => {
  return reqPost(`${baseUrl}/resource-center/resources/gameResourceVersionList/${id}`);
};

/**  创建资源草稿 */
export const createDraft = (params: CreateResourceDraftDto): Vo<GameResourceVo> => {
  return reqPost(`${baseUrl}/resource-center/resources/drafts`, params);
};

/** 修改资源版本草稿 */
export const updateDraft = (
  resourceId: string,
  versionId: string,
  params: UpdateResourceDraftDto
): Vo<GameResourceVo> => {
  return reqPut(
    `${baseUrl}/resource-center/resources/${resourceId}/versions/${versionId}/update`,
    params
  );
};

/** 提交资源版本审核 */
export const submitReview = (
  resourceId: number,
  versionId: number,
  params: SubmitResourceReviewDto
): Vo<GameResourceVo> => {
  return reqPost(
    `${baseUrl}/resource-center/resources/${resourceId}/versions/${versionId}/submit`,
    params
  );
};

/** 发布资源版本 */
export const publishResources = (resourceId: number, versionId: number): Vo<GameResourceVo> => {
  return reqPost(
    `${baseUrl}/resource-center/resources/${resourceId}/versions/${versionId}/publish`
  );
};

/** 下架资源 */
export const offlineResource = (resourceId: number): Vo<GameResourceVo> => {
  return reqPost(`${baseUrl}/resource-center/resources/${resourceId}/offline`);
};

/** 创建新版本 */
export const createVersion = (
  resourceId: string,
  params: CreateResourceVersionDto
): Vo<GameResourceVo> => {
  return reqPost(`${baseUrl}/resource-center/resources/${resourceId}/createNewVersions`, params);
};
