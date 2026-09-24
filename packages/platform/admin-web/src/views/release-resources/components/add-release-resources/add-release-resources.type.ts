import type {
  ResourcePlatform,
  UpdateResourceDraftDto,
} from '@admin-web/apis/release-resources/index.type';
import type { DialogTypeEnum } from '@admin-web/enums/global.enum';

export interface AddReleaseResourcesQuery {
  type?: DialogTypeEnum;
  resourceId?: string;
  resourceCode?: string;
  versionId?: string;
}

export interface AddReleaseResourcesOptions {
  type: DialogTypeEnum;
  resourceId?: number;
  versionId?: number;
  initialData?: UpdateResourceDraftDto;
  emits: AddReleaseResourcesEmits;
}

export interface AddReleaseResourcesEmits {
  (event: 'callback', isRefresh: boolean): void;
}

export interface ResourceFormData {
  name: string;
  categoryCode: string;
  iconSha256: string;
  screenshotSha256s: string[];
  sellingPrice: number;
  videoPreviewUrl: string;
  description: string;
  versionNo: string;
  supportedPlatforms: ResourcePlatform[];
  releaseNote: string;
  resourcePackSha256: string;
}

export interface ResourceFormUploadParams {
  iconSha256: string;
  screenshotSha256s: string[];
  resourcePackSha256: string;
}
