<template>
  <div ref="pageRef" class="plt-container">
    <plt-mobile-container :data="layoutMainList" orientation="row">
      <template ref="treeRef" #tree>
        <div class="plt-container_left">
          <div class="plt-container_header">
            <plt-action-button-area :actionButtonList="treeActionButtonList">
            </plt-action-button-area>
          </div>
          <div class="plt-container_content">
            <plt-tree
              ref="treeRef"
              v-bind="treeOptions"
              @current-change="handleCurrentChange"
            ></plt-tree>
          </div>
        </div>
      </template>
      <template #content>
        <div class="plt-container_left">
          <div class="plt-container_header">
            <plt-action-button-area :actionButtonList="gridActionButtonList">
            </plt-action-button-area>
          </div>
          <div ref="gridWrapRef" class="plt-container_content">
            <plt-grid
              ref="pltGridRef"
              v-bind="pltGridOption"
              @select-row="handleSelectChange"
            ></plt-grid>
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
      </template>
    </plt-mobile-container>
  </div>

  <!-- 角色弹窗 -->
  <role-dialog
    v-if="roleDialogInfo.show"
    v-model="roleDialogInfo.show"
    :type="roleDialogInfo.type"
    :res="roleDialogInfo.data"
    @callback="callbackRoleDialog"
  ></role-dialog>

  <!-- 角色添加用户弹窗 -->
  <role-add-user-dialog
    v-if="roleAddUserDialogInfo.show"
    v-model="roleAddUserDialogInfo.show"
    :roleId="roleAddUserDialogInfo.roleId"
    @callback="callbackAddUserDialog"
  ></role-add-user-dialog>
</template>
<script lang="ts" setup>
import RoleAddUserDialog from '@admin-web/views/company-role/components/role-add-user-dialog/role-add-user-dialog.vue';
import RoleDialog from '@admin-web/views/company-role/components/role-dialog/role-dialog.vue';

import { companyRole } from '@admin-web/views/company-role/company-role';

const {
  pageRef,
  treeRef,
  layoutMainList,
  selectNode,
  treeOptions,
  handleCurrentChange,

  treeActionButtonList,
  roleDialogInfo,
  callbackRoleDialog,

  gridWrapRef,
  pltGridRef,
  pltGridOption,
  pagination,
  handleSelectChange,
  handlePageChange,

  gridActionButtonList,
  roleAddUserDialogInfo,
  callbackAddUserDialog,
} = companyRole();
</script>

<style lang="scss" scoped>
.plt-container {
  &_left {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  &_header {
    padding: var(--plt-basic-padding-common) 0;
  }
  &_content {
    flex: 1;
    overflow: hidden;
  }
}
</style>
