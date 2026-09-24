import {
  CreateResourceDraftDto,
  GameResourceVo,
} from '@admin-web/apis/release-resources/index.type';

/**
 * 格式化资源信息
 * @param resource
 * @returns
 */
export const formatGameResource = (resource: GameResourceVo): CreateResourceDraftDto => {
  const versionInfo = resource.versions.find(item => item.id === resource.latestVersionId);

  return {
    name: resource.name,
    categoryCode: resource.categoryCode,

    iconSha256: resource.iconSha256,
    screenshotSha256s: resource.screenshotSha256s,
    sellingPrice: resource.sellingPrice,
    videoPreviewUrl: resource.videoPreviewUrl,
    description: resource.description,

    versionNo: versionInfo?.versionNo ?? '',
    supportedPlatforms: versionInfo?.supportedPlatforms ?? [],
    releaseNote: versionInfo?.releaseNote ?? '',
    resourcePackSha256: versionInfo?.resourcePackSha256 ?? '',
  };
};
