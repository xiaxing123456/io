import type {
  GameResourceVersionVo,
  GameResourceVo,
} from '@admin-web/apis/release-resources/index.type';
import type { Ref } from 'vue';

import {
  GameResourceStatus,
  GameResourceVersionStatus,
} from '@admin-web/apis/release-resources/index.type';
import {
  formatResourceStatus,
  formatResourceVersionStatus,
} from '@admin-web/views/release-resources/composables/common';
import { useMarkdownPreview } from '@io-platform/core-ui/src/components/plt-markdown-editor/composables/use-markdown-preview';
import { computed, ref } from 'vue';

export const useDetails = ({
  props,
  pageRef,
}: {
  props: { resourceCode: string };
  pageRef: Ref<HTMLElement>;
}) => {
  const gameResourceDetail = ref<GameResourceVo>({
    id: 0,
    resourceCode: '',
    name: '',
    categoryCode: '',
    iconSha256: '',
    screenshotSha256s: [],
    videoPreviewUrl: '',
    sellingPrice: 0,
    description: '',
    resourceStatus: GameResourceStatus.DRAFT,
    latestVersionId: 0,
    publishedVersionId: null,
    createTime: '',
    updateTime: '',
    versions: [],
  });
  const markdown = ref('');
  const { renderedHtml } = useMarkdownPreview(markdown);

  const latestVersion = ref<GameResourceVersionVo>({
    id: 0,
    resourceId: 0,
    versionNo: '',
    releaseNote: '',
    resourcePackSha256: '',
    supportedPlatforms: [],
    versionStatus: GameResourceVersionStatus.DRAFT,
    submittedBy: 0,
    submittedAt: '',
    approvedAt: '',
    publishedAt: '',
    createTime: '',
    updateTime: '',
  });
  const versionStatus = computed(() => {
    return formatResourceVersionStatus(latestVersion.value.versionStatus);
  });
  const resourceStatus = computed(() => {
    return formatResourceStatus(gameResourceDetail.value.resourceStatus);
  });
  return {
    gameResourceDetail,
    markdown,
    renderedHtml,
    latestVersion,
    versionStatus,
    resourceStatus,
  };
};
