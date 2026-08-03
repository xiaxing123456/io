<template>
  <div class="plt-container">
    <div class="plt-action-bar">
      <plt-action-button-area :actionButtonList="actionButtonList"></plt-action-button-area>
    </div>
    <div ref="gridWrapRef" class="plt-grid-wrap">
      <plt-grid ref="pltGridRef" v-bind="pltGridOption"></plt-grid>
    </div>
    <plt-pagination
      v-model:current-page="pagination.page"
      v-model:page-size="pagination.pageSize"
      :page-sizes="pagination.pageSizes"
      layout="total, sizes, prev, pager, next, jumper"
      :total="pagination.total"
      @page-change="handlePageChange"
    ></plt-pagination>
  </div>

  <user-dialog
    v-if="userDialogInfo.show"
    v-model="userDialogInfo.show"
    :type="userDialogInfo.type"
  ></user-dialog>
</template>
<script lang="ts" setup>
import UserDialog from '@admin-web/views/company-user/components/user-dialog.vue';

import { companyUser } from '@admin-web/views/company-user/company-user';

const {
  gridWrapRef,
  pltGridRef,
  pltGridOption,
  pagination,
  handlePageChange,
  userDialogInfo,
  actionButtonList,
} = companyUser();
</script>

<style lang="scss" scoped></style>
