<template>
  <plt-dialog
    :model-value="modelValue"
    title="新建角色"
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div ref="dialogRef" class="role-dialog-box">
      <el-tabs v-model="activeName">
        <el-tab-pane label="角色信息" name="info">
          <el-form ref="formRef" label-position="top" :model="formData" :rules="rules">
            <el-form-item label="角色名称" prop="roleName">
              <el-input v-model="formData.roleName" maxlength="100"></el-input>
            </el-form-item>
            <el-form-item label="角色编码" prop="roleCode">
              <el-input
                v-model="formData.roleCode"
                :disabled="type === DialogTypeEnum.Edit"
                maxlength="100"
              ></el-input>
            </el-form-item>
            <el-form-item label="角色描述">
              <el-input v-model="formData.description" type="textarea" maxlength="500"></el-input>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane label="权限" name="permission">
          <div class="permission-box" v-if="initDialogComplete">
            <div class="permission-box_left">
              <div class="permission-box_header">权限菜单模块</div>
              <div class="permission-box_main">
                <auth-menu-tree ref="authMenuTreeRef"></auth-menu-tree>
              </div>
            </div>
            <div class="permission-box_right">
              <div class="permission-box_header">权限</div>
              <div ref="permissionTreeBoxRef" class="permission-box_main">
                <plt-tree
                  ref="permissionTreeRef"
                  v-bind="permissionTreeOptions"
                  height="100%"
                  @checkbox-change="handlePermissionCheckboxChange"
                ></plt-tree>
              </div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :loading="confirmBtnDisabled" @click="confirm">确定</el-button>
    </template>
  </plt-dialog>
</template>
<script lang="ts" setup>
import AuthMenuTree from '@admin-web/components/auth-menu-tree/auth-menu-tree.vue';

import type {
  RoleDialogEmit,
  RoleDialogProps,
} from '@admin-web/views/company-role/components/role-dialog/role-dialog.type';

import { DialogTypeEnum } from '@admin-web/enums/global.enum';
import { roleDialog } from '@admin-web/views/company-role/components/role-dialog/role-dialog';

const props = withDefaults(defineProps<RoleDialogProps>(), {
  modelValue: false,
});

const emits = defineEmits<RoleDialogEmit>();

const {
  dialogRef,
  initDialogComplete,
  activeName,
  formRef,
  formData,
  rules,
  authMenuTreeRef,
  permissionTreeBoxRef,
  permissionTreeRef,
  permissionTreeOptions,
  initDialog,
  handlePermissionCheckboxChange,
  handleClose,
  confirmBtnDisabled,
  confirm,
} = roleDialog(props, emits);

const showDialog = () => {
  initDialog();
};
</script>

<style lang="scss" scoped>
.role-dialog-box {
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  .permission-box {
    display: grid;
    grid-template-columns: 220px 1fr;
    height: 100%;
    min-height: 0;

    &_left {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;

      .permission-box_header {
        border-right: 0;
      }
      .permission-box_main {
        border-right: 0;
      }
    }
    &_right {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
    }
    &_header {
      flex-shrink: 0;
      padding: var(--plt-basic-padding-common);
      background-color: var(--plt-basic-color-primary-light-9);
      border: 1px solid var(--plt-basic-color-primary);
    }
    &_main {
      flex: 1;
      min-height: 0;
      overflow: hidden;
      overflow-x: auto;
      border: 1px solid var(--plt-basic-color-primary);
      border-top: 0;
    }
  }
}
</style>
