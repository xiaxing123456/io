<template>
  <plt-dialog
    :model-value="modelValue"
    :title="$t('admin-web.company_role.add_user_dialog.title')"
    :before-hide-method="handleClose"
    width="60%"
    @show="showDialog"
  >
    <div ref="dialogRef" class="plt-dialog-container">
      <div class="plt-dialog-container_left">
        <div class="plt-grid-wrap">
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
          :total="pagination.total"
          @page-change="handlePageChange"
        ></plt-pagination>
      </div>
      <div class="plt-dialog-container_right">
        <div class="plt-dialog-container_header">
          <!-- 已选用户 -->
          <span>{{ $t('admin-web.company_role.add_user_dialog.selected_users') }}</span>
          <el-button class="text-button" @click="clearSelectedUsers">
            <plt-icon icon="icon-plt-delete" color="#fc0606"></plt-icon>
            {{ $t('admin-web.company_role.add_user_dialog.clear_all') }}
          </el-button>
        </div>
        <div class="plt-dialog-container_content">
          <plt-tree v-bind="selectedUserTreeOption"></plt-tree>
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
import type { SysUserInfo } from '@admin-web/apis/users/index.type';
import type { PltGridProps } from '@io-platform/core-ui/src/types/plt-grid/plt-grid';
import type { PltTreeProps } from '@io-platform/core-ui/src/types/plt-tree/plt-tree';
import type { VxePagerDefines } from 'vxe-pc-ui';

import { addRoleUser, getRoleNotUserList } from '@admin-web/apis/company-role';
import { useApi } from '@admin-web/composables/use-api';
import { Orders } from '@admin-web/enums/global.enum';
import { t } from '@admin-web/i18n';
import { userStatusFormat } from '@admin-web/utils/method/formatter';
import { reactive, ref, shallowRef } from 'vue';

interface SelectableUser extends SysUserInfo {
  selected: boolean;
}

type RoleAddUserDialogEmits = {
  (event: 'update:modelValue', value: boolean): void;
  (event: 'callback'): void;
};

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    roleId: number;
  }>(),
  {
    modelValue: false,
  }
);
const emits = defineEmits<RoleAddUserDialogEmits>();

const dialogRef = ref<HTMLElement>(document.createElement('div'));
const pltGridRef = ref();
const availableUsers = shallowRef<SelectableUser[]>([]);
const selectedUsers = shallowRef<SelectableUser[]>([]);
const selectedUserMap = new Map<number, SelectableUser>();
const pltGridOption = ref<PltGridProps<SelectableUser>>({
  border: true,
  rowConfig: {
    keyField: 'id',
  },
  checkboxConfig: {
    checkField: 'selected',
    highlight: true,
  },
  columns: [
    {
      field: 'accountName',
      title: t('global.field_account_name'),
    },
    {
      field: 'nickname',
      title: t('global.field_nickname'),
    },
    {
      field: 'email',
      title: t('global.field_email'),
    },
    {
      field: 'phone',
      title: t('global.field_phone'),
    },
    {
      field: 'status',
      title: t('global.field_status'),
      formatter: ({ cellValue }) => {
        return userStatusFormat(cellValue);
      },
    },
  ],
  data: [],
});
const selectedUserTreeOption = ref<PltTreeProps<SelectableUser>>({
  titleField: 'accountName',
  keyField: 'id',
  data: [],
});
const pagination = reactive({
  page: 1,
  total: 0,
  pageSize: 100,
  pageSizes: [100, 200, 500],
});

const syncSelectedUsers = () => {
  selectedUsers.value = Array.from(selectedUserMap.values()).map(user => ({ ...user }));
  selectedUserTreeOption.value.data = selectedUsers.value;
};

const initDialog = async () => {
  try {
    if (!props.roleId) return;
    const params = {
      start: pagination.page - 1,
      limit: pagination.pageSize,
      orders: [
        {
          name: 'id',
          order: Orders.Desc,
        },
      ],
    };
    const { data } = await getRoleNotUserList(props.roleId, params);
    availableUsers.value = data.records.map(user => ({
      ...user,
      selected: selectedUserMap.has(user.id),
    }));
    pltGridOption.value.data = availableUsers.value;
    pagination.total = data.total;
  } catch (error) {
    logger.error(error);
  }
};

const handleSelectChange = ({ rows }: { rows: SelectableUser[] }) => {
  const selectedIds = new Set(rows.map(user => user.id));
  availableUsers.value.forEach(user => {
    user.selected = selectedIds.has(user.id);
    if (user.selected) {
      selectedUserMap.set(user.id, { ...user });
    } else {
      selectedUserMap.delete(user.id);
    }
  });
  syncSelectedUsers();
};

const clearSelectedUsers = () => {
  selectedUserMap.clear();
  availableUsers.value = availableUsers.value.map(user => ({ ...user, selected: false }));
  pltGridOption.value.data = availableUsers.value;
  syncSelectedUsers();
};

/** 分页 */
const handlePageChange = async ({
  currentPage,
  pageSize,
}: VxePagerDefines.PageChangeEventParams) => {
  pagination.page = currentPage;
  pagination.pageSize = pageSize;
  await initDialog();
};

const showDialog = () => {
  selectedUserMap.clear();
  selectedUsers.value = [];
  selectedUserTreeOption.value.data = [];
  pagination.page = 1;
  initDialog();
};

/** 关闭弹窗 */
const handleClose = () => {
  emits('update:modelValue', false);
};

const { loading, fetchResource: confirm } = useApi(async () => {
  try {
    if (!props.roleId || selectedUsers.value.length === 0) return;
    await addRoleUser({
      roleId: props.roleId,
      userIds: selectedUsers.value.map(user => user.id),
    });
    emits('callback');
    handleClose();
  } catch (error) {
    logger.error(error);
  }
}, dialogRef);
</script>

<style lang="scss" scoped>
.plt-dialog-container {
  display: flex;
  flex-direction: column;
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
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
}
</style>
