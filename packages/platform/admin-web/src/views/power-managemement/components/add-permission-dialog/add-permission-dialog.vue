<template>
  <plt-dialog
    :model-value="modelValue"
    :title="$t('admin-web.power_management.add_permission_dialog.title')"
    width="60%"
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div ref="dialogRef" class="plt-dialog-container">
      <div class="plt-dialog-container_left">
        <el-tabs
          class="tabs-cover permission-tabs"
          v-model="activeName"
          @tab-change="handleTabChange"
        >
          <el-tab-pane
            :label="$t('admin-web.power_management.add_permission_dialog.role_tab')"
            name="role"
          >
            <div class="tab-panel">
              <plt-tree
                ref="roleTreeRef"
                v-bind="roleTreeOptions"
                height="100%"
                @checkbox-change="handleRoleCheckboxChange"
              ></plt-tree>
            </div>
          </el-tab-pane>
          <el-tab-pane
            :label="$t('admin-web.power_management.add_permission_dialog.user_tab')"
            name="user"
          >
            <div class="tab-panel">
              <div class="plt-main">
                <plt-grid
                  ref="pltGridRef"
                  v-bind="pltGridOptions"
                  @select-row="handleUserSelectChange"
                ></plt-grid>
              </div>
              <plt-pagination
                v-model:current-page="pagination.page"
                v-model:page-size="pagination.pageSize"
                :page-sizes="pagination.pageSizes"
                :total="pagination.total"
                @page-change="handlePageChange"
              ></plt-pagination>
            </div>
          </el-tab-pane>
          <el-tab-pane
            :label="$t('admin-web.power_management.add_permission_dialog.permission_tab')"
            name="permission"
          >
            <div class="tab-panel">
              <permission-tree
                :menu-code="menuCode"
                v-model:menu-permissions="menuPermissions"
              ></permission-tree>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
      <div class="plt-dialog-container_right">
        <div class="plt-dialog-container_header">
          <span>{{ $t('admin-web.power_management.add_permission_dialog.selected') }}</span>
          <el-button class="text-button" @click="clearAllSelected">
            <plt-icon icon="icon-plt-delete" color="#fc0606"></plt-icon>
            {{ $t('admin-web.company_role.add_user_dialog.clear_all') }}
          </el-button>
        </div>
        <div class="plt-dialog-container_content">
          <div class="selected-group">
            <div class="selected-group_title">
              {{ $t('admin-web.power_management.add_permission_dialog.selected_roles') }}
            </div>
            <div v-if="selectRoleNodes.length" class="selected-group_list">
              <div v-for="role in selectRoleNodes" :key="role.id" class="selected-item">
                {{ role.roleName }}
              </div>
            </div>
            <div v-else class="selected-empty">
              {{ $t('admin-web.power_management.add_permission_dialog.empty_roles') }}
            </div>
          </div>
          <div class="selected-group">
            <div class="selected-group_title">
              {{ $t('admin-web.power_management.add_permission_dialog.selected_users') }}
            </div>
            <div v-if="selectedUsers.length" class="selected-group_list">
              <div v-for="user in selectedUsers" :key="user.id" class="selected-item">
                {{ user.accountName }}
              </div>
            </div>
            <div v-else class="selected-empty">
              {{ $t('admin-web.power_management.add_permission_dialog.empty_users') }}
            </div>
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button @click="handleClose">{{ $t('admin-web.global.cancel_btn') }}</el-button>
      <el-button type="primary" :loading="loading" @click="confirm">
        {{ $t('admin-web.global.confirm_btn') }}
      </el-button>
    </template>
  </plt-dialog>
</template>
<script lang="ts" setup>
import PermissionTree from '@admin-web/components/permission-tree/permission-tree.vue';
import type {
  AddPermissionDialogEmits,
  AddPermissionDialogProps,
} from '@admin-web/views/power-managemement/components/add-permission-dialog/add-permission-dialog.type';

import { addPermissionDialog } from '@admin-web/views/power-managemement/components/add-permission-dialog/add-permission-dialog';

const props = withDefaults(defineProps<AddPermissionDialogProps>(), {
  modelValue: false,
});

const emits = defineEmits<AddPermissionDialogEmits>();

const {
  dialogRef,
  activeName,
  roleTreeRef,
  selectRoleNodes,
  roleTreeOptions,
  handleRoleCheckboxChange,
  pltGridRef,
  selectedUsers,
  pltGridOptions,
  pagination,
  handleUserSelectChange,
  handlePageChange,
  menuPermissions,
  loading,
  initDialog,
  handleTabChange,
  clearAllSelected,
  handleClose,
  confirm,
} = addPermissionDialog({
  props,
  emits,
});

const showDialog = async () => {
  await initDialog();
};
</script>

<style lang="scss" scoped>
.plt-dialog-container {
  display: flex;
  flex-direction: row;
  gap: var(--plt-margin-l);

  &_left,
  &_right {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }

  &_left {
    flex: 2;
    border-right: 1px solid var(--plt-color-border);
    padding-right: var(--plt-padding-l);
  }

  &_right {
    flex: 1;
    padding-left: var(--plt-padding-l);
  }

  &_header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    padding: var(--plt-padding-s) 0;
  }

  &_content {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--plt-margin-l);
    min-height: 0;
    overflow: auto;
  }
}

.permission-tabs {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;

  :deep(.el-tabs__content) {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  :deep(.el-tab-pane) {
    height: 100%;
  }
}

.tab-panel {
  display: flex;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
}

.selected-group {
  min-height: 0;

  &_title {
    padding: var(--plt-padding-s) 0;
    color: var(--plt-color-text-primary);
    font-weight: 600;
  }

  &_list {
    display: flex;
    flex-direction: column;
    gap: var(--plt-margin-xs);
  }
}

.selected-item,
.selected-empty {
  padding: var(--plt-padding-xs) var(--plt-padding-s);
  word-break: break-all;
}

.selected-item {
  background-color: var(--plt-color-fill-light);
}

.selected-empty {
  color: var(--plt-color-text-secondary);
}
</style>
