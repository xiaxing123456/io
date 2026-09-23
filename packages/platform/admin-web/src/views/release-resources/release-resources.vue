<template>
  <div
    class="plt-container"
    v-if="!releaseNewResourcesInfo.show && !releaseResourcesDetailsInfo.show"
  >
    <div class="plt-header">
      <plt-action-button-area :actionButtonList="actionButtonList"></plt-action-button-area>
    </div>
    <div ref="pageMainRef" class="plt-main">
      <plt-grid ref="pltGridRef" v-bind="pltGridOption" @select-row="handleSelectChange">
        <template #icon="{ row, column }">
          <img class="icon-img" :src="generateImageFileUrl(row[column.field])" />
        </template>
      </plt-grid>
    </div>
    <plt-pagination
      v-model:current-page="pagination.page"
      v-model:page-size="pagination.pageSize"
      :page-sizes="pagination.pageSizes"
      :total="pagination.total"
      @page-change="handlePageChange"
    ></plt-pagination>
  </div>
  <!-- 新建发布资源 -->
  <new-release-resources
    v-if="releaseNewResourcesInfo.show"
    @callback="handleCloseNewResourcesPage"
    @check="triggerReleaseResourcesDetails"
  ></new-release-resources>

  <!-- 资源详情 页面 -->
  <release-resources-details
    v-if="releaseResourcesDetailsInfo.show"
    :resourceCode="releaseResourcesDetailsInfo.resourceCode"
  ></release-resources-details>
</template>
<script lang="ts" setup>
import NewReleaseResources from '@admin-web/views/release-resources/components/new-release-resources/new-release-resources.vue';
import ReleaseResourcesDetails from '@admin-web/views/release-resources/components/release-resources-details/release-resources-details.vue';

import { generateImageFileUrl } from '@admin-web/apis/file';
import { releaseResources } from '@admin-web/views/release-resources/release-resources';
const {
  pageMainRef,
  pltGridRef,
  pltGridOption,
  pagination,
  handleSelectChange,
  handlePageChange,

  releaseNewResourcesInfo,
  releaseResourcesDetailsInfo,
  actionButtonList,
  handleCloseNewResourcesPage,
  triggerReleaseResourcesDetails,
} = releaseResources();
</script>

<style lang="scss" scoped>
.icon-img {
  width: 160px;
}
</style>
