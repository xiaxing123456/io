import type {
  GameResourceReviewVo,
  ReviewResourceDto,
} from '@admin-web/apis/release-resources-reviews/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqPost } from '@admin-web/utils/request';

const baseUrl = `${envMicrServices.managerServer}/resource-center/reviews`;

/** 获取资源审核项 */
export const getGameResourceReviewItem = (id: string): Vo<GameResourceReviewVo> => {
  return reqPost(`${baseUrl}/${id}`);
};

/** 获取资源审核列表 */
export const getGameResourceReviewList = (
  params: QueryRequest
): Vo<PageResult<GameResourceReviewVo>> => {
  return reqPost(`${baseUrl}`, params);
};

/** 获取资源审核列表 */
export const review = (id: string, params: ReviewResourceDto): Vo<GameResourceReviewVo> => {
  return reqPost(`${baseUrl}/${id}/review`, params);
};
