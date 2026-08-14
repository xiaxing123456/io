<template>
  <div class="plt-container">
    <div class="plt-action-bar">
      <plt-action-button-area :actionButtonList="actionButtonList"></plt-action-button-area>
    </div>
    <div ref="gridWrapRef" class="plt-grid-wrap">
      <plt-grid
        ref="pltGridRef"
        v-bind="pltGridOption"
        @select-row="handleSelectChange"
        @cell-dblclick="triggerUserDialog(DialogTypeEnum.Edit)"
      >
        <template #nickname="{ row, column }">
          <plt-user-avatar
            v-bind="{ ...row, username: row.nickname, showName: true }"
          ></plt-user-avatar>
          <!-- <span>{{ row.nickname }}</span> -->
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

  <user-dialog
    v-if="userDialogInfo.show"
    v-model="userDialogInfo.show"
    :type="userDialogInfo.type"
    :res="userDialogInfo.data"
    @callback="callbackUserDialog"
  ></user-dialog>
</template>
<script lang="ts" setup>
import UserDialog from '@admin-web/views/company-user/components/user-dialog.vue';

import { DialogTypeEnum } from '@admin-web/enums/global.enum';
import { companyUser } from '@admin-web/views/company-user/company-user';

defineOptions({
  name: 'company-user',
});

const {
  gridWrapRef,
  pltGridRef,
  pltGridOption,
  pagination,
  handleSelectChange,
  handlePageChange,
  userDialogInfo,
  actionButtonList,
  triggerUserDialog,
  callbackUserDialog,
} = companyUser();
</script>

<style lang="scss" scoped></style>
