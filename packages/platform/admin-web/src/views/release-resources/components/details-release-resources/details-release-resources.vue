<template>
  <div class="plt-container">
    <el-tabs class="tabs-cover" v-model="activeName">
      <el-tab-pane label="版本" name="versions">
        <version-grid :resourceId="resourceId" :resourceCode="resourceCode"></version-grid>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>
<script lang="ts" setup>
import type { DetailsReleaseResourcesProps } from '@admin-web/views/release-resources/components/details-release-resources/details-release-resources.type';

import VersionGrid from '@admin-web/views/release-resources/components/details-release-resources/components/version-grid/version-grid.vue';
import { detailsReleaseResources } from '@admin-web/views/release-resources/components/details-release-resources/details-release-resources';

const props = withDefaults(defineProps<DetailsReleaseResourcesProps>(), {});
const { activeName } = detailsReleaseResources({ props });
</script>

<style lang="scss" scoped></style>
