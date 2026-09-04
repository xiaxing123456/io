<template>
  <div class="plt-container" v-if="!releaseNewResourcesInfo.show">
    <div class="plt-header">
      <plt-action-button-area :actionButtonList="actionButtonList"></plt-action-button-area>
    </div>
    <div class="plt-main"></div>
  </div>
  <!-- 发布新资源 -->
  <release-new-resources v-if="releaseNewResourcesInfo.show"></release-new-resources>
</template>
<script lang="ts" setup>
import ReleaseNewResources from '@admin-web/views/release-resources/components/release-new-resources/release-new-resources.vue';
import { releaseResources } from '@admin-web/views/release-resources/release-resources';

const { releaseNewResourcesInfo, actionButtonList } = releaseResources();
</script>

<style lang="scss" scoped></style>
