import { publishResources, submitReview } from '@admin-web/apis/release-resources';
import {
  GameResourceVersionStatus,
  GameResourceVersionVo,
  GameResourceVo,
  UpdateResourceDraftDto,
} from '@admin-web/apis/release-resources/index.type';
import { DialogTypeEnum } from '@admin-web/enums/global.enum';
import { CascaderMenuOption } from '@io-platform/core-ui/src';
import { ElMessage } from 'element-plus';
import { computed, Ref, ref } from 'vue';

export const useBtn = ({
  gameResourceDetail,
  latestVersion,
  initPage,
}: {
  gameResourceDetail: Ref<GameResourceVo>;
  latestVersion: Ref<GameResourceVersionVo>;
  initPage: (...args: any[]) => Promise<any>;
}) => {
  const cascaderMenuOptions = computed(() => {
    return [
      {
        label: '提交审核',
        value: 'submitReview',
        hidden: latestVersion.value.versionStatus !== GameResourceVersionStatus.DRAFT,
      },
      {
        label: '修改当前版本',
        value: 'editCurrentVersion',
        hidden: ![GameResourceVersionStatus.DRAFT, GameResourceVersionStatus.REJECTED].includes(
          latestVersion.value.versionStatus
        ),
      },
      {
        label: '返回',
        value: 'back',
      },
    ];
  });

  const editReleaseResourcesInfo = ref({
    show: false,
    resourceId: -1,
    versionId: -1,
    type: DialogTypeEnum.Edit,
    data: null as unknown as UpdateResourceDraftDto,
  });

  /** 修改当前版本 */
  const handleEditReleaseResourcesInfoChange = () => {
    editReleaseResourcesInfo.value.show = true;
    editReleaseResourcesInfo.value.resourceId = gameResourceDetail.value.id;
    editReleaseResourcesInfo.value.versionId = latestVersion.value.id;
    editReleaseResourcesInfo.value.type = DialogTypeEnum.Edit;
    editReleaseResourcesInfo.value.data = {
      name: gameResourceDetail.value.name,
      categoryCode: gameResourceDetail.value.categoryCode,
      iconSha256: gameResourceDetail.value.iconSha256,
      screenshotSha256s: [...gameResourceDetail.value.screenshotSha256s],
      sellingPrice: gameResourceDetail.value.sellingPrice,
      description: gameResourceDetail.value.description,
      videoPreviewUrl: gameResourceDetail.value.videoPreviewUrl,
      supportedPlatforms: [...latestVersion.value.supportedPlatforms],
      versionNo: latestVersion.value.versionNo,
      releaseNote: latestVersion.value.releaseNote,
      resourcePackSha256: latestVersion.value.resourcePackSha256,
    };
  };
  /** 发布新版本 */
  const handlePublishNewResource = async () => {
    editReleaseResourcesInfo.value.show = true;
    editReleaseResourcesInfo.value.resourceId = gameResourceDetail.value.id;
    editReleaseResourcesInfo.value.type = DialogTypeEnum.Add;
    editReleaseResourcesInfo.value.data = {
      name: gameResourceDetail.value.name,
      categoryCode: gameResourceDetail.value.categoryCode,
      iconSha256: gameResourceDetail.value.iconSha256,
      screenshotSha256s: [...gameResourceDetail.value.screenshotSha256s],
      sellingPrice: gameResourceDetail.value.sellingPrice,
      description: gameResourceDetail.value.description,
      videoPreviewUrl: gameResourceDetail.value.videoPreviewUrl,
      supportedPlatforms: [...latestVersion.value.supportedPlatforms],
      versionNo: latestVersion.value.versionNo,
      releaseNote: latestVersion.value.releaseNote,
      resourcePackSha256: latestVersion.value.resourcePackSha256,
    };
  };
  /** 修改当前版本回调 */
  const handleEditReleaseResourcesInfoClose = async (isRefresh: boolean) => {
    editReleaseResourcesInfo.value.show = false;
    if (isRefresh) {
      await initPage();
    }
  };

  /** 提交审核 */
  const handleSubmitReview = async () => {
    try {
      await submitReview(gameResourceDetail.value.id, latestVersion.value.id, {
        submitComment: '',
      });
      ElMessage.success('操作成功');
      await initPage();
    } catch (error) {
      logger.error(error);
    }
  };

  /** 返回 */
  const handleBack = () => {};

  const handleMenuOperationChange = async (option: CascaderMenuOption) => {
    switch (option.value) {
      case 'editCurrentVersion':
        handleEditReleaseResourcesInfoChange();
        break;
      case 'submitReview':
        await handleSubmitReview();
        break;
      case 'back':
        break;
    }
  };

  /** 发布资源版本 */
  const handlePublishResource = async (resourceId: number, versionId: number) => {
    try {
      await publishResources(resourceId, versionId);
      ElMessage.success('操作成功');
      await initPage();
    } catch (error) {
      logger.error(error);
    }
  };

  return {
    cascaderMenuOptions,
    editReleaseResourcesInfo,
    handleEditReleaseResourcesInfoClose,
    handlePublishNewResource,
    handleMenuOperationChange,
    handlePublishResource,
  };
};
