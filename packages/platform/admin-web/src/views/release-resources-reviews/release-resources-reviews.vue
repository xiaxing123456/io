<template>
  <div class="plt-container">
    <plt-mobile-container :data="layoutMainList" orientation="row" @show="initPage">
      <template #tree>
        <div class="plt-container">
          <div class="plt-main">
            <plt-tree
              ref="treeRef"
              v-bind="treeOptions"
              @current-change="handleCurrentChange"
            ></plt-tree>
          </div>
        </div>
      </template>
      <template #content>
        <div class="plt-container">
          <div class="plt-header">
            <plt-action-button-area :actionButtonList="actionButtonList"></plt-action-button-area>
          </div>
          <div ref="pageMainRef" class="plt-main">
            <plt-grid ref="pltGridRef" v-bind="pltGridOption" @select-row="handleSelectRowChange">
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
    </plt-mobile-container>
  </div>
</template>
<script lang="ts" setup>
import { generateImageFileUrl } from '@admin-web/apis/file';
import { releaseResourcesReviews } from '@admin-web/views/release-resources-reviews/release-resources-reviews';

const {
  layoutMainList,

  treeRef,
  selectNode,
  treeOptions,
  handleCurrentChange,

  pageMainRef,
  pltGridRef,
  pltGridOption,
  pagination,
  handlePageChange,
  handleSelectRowChange,
  initPage,

  actionButtonList,
} = releaseResourcesReviews();
</script>

<style lang="scss" scoped>
.icon-img {
  width: 160px;
}
</style>
