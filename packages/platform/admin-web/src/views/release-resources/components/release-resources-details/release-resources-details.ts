import {
  gameResourceVersionDetail,
  getGameResourceDetail,
} from '@admin-web/apis/release-resources';
import { useApi } from '@admin-web/composables/use-api';
import { onMounted, ref } from 'vue';
import { useBtn } from './composables/use-btn';
import { useDetails } from './composables/use-details';
import { useVersion } from './composables/use-version';

export const releaseResourcesDetails = ({ props }: { props: { resourceCode: string } }) => {
  const pageRef = ref();
  const {
    gameResourceDetail,
    markdown,
    renderedHtml,
    latestVersion,
    versionStatus,
    resourceStatus,
  } = useDetails({
    props,
    pageRef,
  });
  const { pltGridRef, pltGridOption } = useVersion();

  const { loading: pageLoading, fetchResource: initPage } = useApi(async () => {
    try {
      const { data } = await getGameResourceDetail(props.resourceCode);
      const { data: versionData } = await gameResourceVersionDetail(data.latestVersionId);
      gameResourceDetail.value = data;
      markdown.value = data.description;
      latestVersion.value = versionData;
      pltGridOption.value.data = data.versions || [];
    } catch (error) {
      logger.error(error);
    }
  }, pageRef);

  const {
    cascaderMenuOptions,
    editReleaseResourcesInfo,
    handleEditReleaseResourcesInfoClose,
    handlePublishNewResource,
    handleMenuOperationChange,
    handlePublishResource,
  } = useBtn({ gameResourceDetail, latestVersion, initPage });

  onMounted(async () => {
    await initPage();
  });

  return {
    pageRef,
    pageLoading,
    gameResourceDetail,
    renderedHtml,
    latestVersion,
    versionStatus,
    resourceStatus,

    pltGridRef,
    pltGridOption,

    cascaderMenuOptions,
    editReleaseResourcesInfo,
    handleEditReleaseResourcesInfoClose,
    handlePublishNewResource,
    handleMenuOperationChange,
    handlePublishResource,
  };
};
