<template>
  <div class="plt-container">
    <plt-mobile-container v-bind="layoutOption">
      <template #content>
        <div class="plt-container">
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
      </template>
      <template #details="{ data }">
        <details-release-resources
          :key="data.resourceId"
          :resourceId="data.resourceId"
          :resourceCode="data.resourceCode"
        ></details-release-resources>
      </template>
    </plt-mobile-container>
  </div>
</template>
<script lang="ts" setup>
import DetailsReleaseResources from '@admin-web/views/release-resources/components/details-release-resources/details-release-resources.vue';

import { generateImageFileUrl } from '@admin-web/apis/file';
import { releaseResources } from '@admin-web/views/release-resources/release-resources';

const {
  layoutOption,
  pageMainRef,
  pltGridRef,
  pltGridOption,
  pagination,
  handleSelectChange,
  handlePageChange,

  actionButtonList,
} = releaseResources();
</script>

<style lang="scss" scoped>
.icon-img {
  width: 160px;
}
</style>
