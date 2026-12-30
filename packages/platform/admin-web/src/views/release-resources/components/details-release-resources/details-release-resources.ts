import type { DetailsReleaseResourcesProps } from '@admin-web/views/release-resources/components/details-release-resources/details-release-resources.type';

import { ref } from 'vue';
export const detailsReleaseResources = ({ props }: { props: DetailsReleaseResourcesProps }) => {
  const activeName = ref('versions');
  return { activeName };
};
