import type {
  GameResourceReviewStatus,
  GameResourceReviewVo,
} from '@admin-web/apis/release-resources-reviews/index.type';

import { ResourcePlatform } from '@admin-web/apis/release-resources/index.type';

export enum PageEvent {
  Refresh = 'RELEASE_RESOURCES_REVIEWS_REFRESH_MESSAGE',
}

export interface TreeNode {
  id: number;
  name: string;
  key: GameResourceReviewStatus;
}

export interface GameResourceReviewSnapshotVo extends GameResourceReviewVo {
  params: {
    name: string;
    categoryCode: string;
    supportedPlatforms: ResourcePlatform[];
    sellingPrice: number;
    iconSha256: string;
    screenshotSha256s: string[];
    videoPreviewUrl: string;
    description: string;

    versionNo: string;
    releaseNote: string;
    resourcePackSha256: string;
  };
}
