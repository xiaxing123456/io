<template>
  <div class="plt-container">
    <div class="plt-header"></div>
    <div class="plt-main">
      <plt-grid ref="pltGridRef" v-bind="pltGridOption"> </plt-grid>
    </div>
  </div>
</template>
<script lang="ts" setup>
import type { GameResourceVersionVo } from '@admin-web/apis/release-resources/index.type';
import type { DetailsReleaseResourcesProps } from '@admin-web/views/release-resources/components/details-release-resources/details-release-resources.type';
import type { PltGridProps } from '@io-platform/core-ui/src';

import { getGameResourceVersionList } from '@admin-web/apis/release-resources';
import { onMounted, ref } from 'vue';

const props = withDefaults(defineProps<DetailsReleaseResourcesProps>(), {});

const pltGridOption = ref<PltGridProps<GameResourceVersionVo>>({
  multipleChoice: false,
  columns: [
    {
      field: 'versionNo',
      title: '版本号',
    },
    {
      field: 'releaseNote',
      title: '版本更新说明',
    },
    {
      field: 'supportedPlatforms',
      title: '支持平台',
      formatter: ({ cellValue }) => {
        return cellValue.join(',');
      },
    },
  ],
  data: [],
});

const initComponent = async () => {
  try {
    const { data } = await getGameResourceVersionList(props.resourceId);
    pltGridOption.value.data = data;
  } catch (e) {
    logger.error(e);
  }
};

onMounted(async () => {
  await initComponent();
});
</script>

<style lang="scss" scoped></style>
