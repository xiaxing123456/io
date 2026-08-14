<template>
  <div ref="pageRef" class="plt-container">
    <plt-mobile-container :data="layoutMainList" orientation="row">
      <template #tree>
        <auth-menu-tree ref="authMenuTreeRef"></auth-menu-tree>
      </template>
      <template #content>
        <div ref="powerContainerRef" class="plt-container power-container">
          <div class="plt-action-bar">
            <plt-action-button-area :actionButtonList="actionButtonList"> </plt-action-button-area>
          </div>
          <div class="plt-grid-wrap">
            <plt-grid ref="pltGridRef" v-bind="pltGridOption" @select-row="handleSelectChange">
              <template #header-checkbox="{ column }">
                <el-checkbox
                  :model-value="isAllColumnTick(column)"
                  :indeterminate="isSomeColumnTick(column) && !isAllColumnTick(column)"
                  @change="handleColumnChange(Boolean($event), column)"
                ></el-checkbox>
                {{ column.title }}
              </template>
              <template #checkbox="{ row, column }">
                <el-checkbox
                  :model-value="isColumnTick(row, column)"
                  @change="handleChange(Boolean($event), row, column)"
                ></el-checkbox>
              </template>
            </plt-grid>
          </div>
        </div>
      </template>
    </plt-mobile-container>
  </div>

  <add-permission-dialog
    v-if="addPermissionDialogInfo.show"
    v-model="addPermissionDialogInfo.show"
    :menu-code="addPermissionDialogInfo.menuCode"
    @callback="callbackAddPermissionDialog"
  ></add-permission-dialog>
</template>
<script lang="ts" setup>
import AuthMenuTree from '@admin-web/components/auth-menu-tree/auth-menu-tree.vue';
import AddPermissionDialog from '@admin-web/views/power-managemement/components/add-permission-dialog/add-permission-dialog.vue';

import { powerManagemement } from '@admin-web/views/power-managemement/power-managemement';

defineOptions({
  name: 'power-management',
});

const {
  pageRef,
  authMenuTreeRef,
  layoutMainList,

  powerContainerRef,
  pltGridRef,
  pltGridOption,
  initTable,
  handleSelectChange,
  isColumnTick,
  isAllColumnTick,
  isSomeColumnTick,
  handleChange,
  handleColumnChange,

  actionButtonList,
  addPermissionDialogInfo,
  callbackAddPermissionDialog,
} = powerManagemement();
</script>

<style lang="scss" scoped>
.power-container {
  padding: 0 var(--plt-padding-s);
}
</style>
