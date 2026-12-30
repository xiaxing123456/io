import type { PltGridProps } from '@io-platform/core-ui/src/types/plt-grid/plt-grid';
import type { VxePagerDefines } from 'vxe-pc-ui';

import { getNoPermissionUserList } from '@admin-web/apis/power-managemement';
import { Orders } from '@admin-web/enums/global.enum';
import { t } from '@admin-web/i18n';
import { userStatusFormat } from '@admin-web/utils/method/formatter';
import type {
  AddPermissionDialogProps,
  SelectablePermissionUser,
} from '@admin-web/views/power-managemement/components/add-permission-dialog/add-permission-dialog.type';
import { reactive, ref, shallowRef } from 'vue';

export const useUserGrid = ({ props }: { props: AddPermissionDialogProps }) => {
  const pltGridRef = ref();
  const availableUsers = shallowRef<SelectablePermissionUser[]>([]);
  const selectedUsers = shallowRef<SelectablePermissionUser[]>([]);
  const selectedUserMap = new Map<number, SelectablePermissionUser>();
  const pltGridOptions = ref<PltGridProps<SelectablePermissionUser>>({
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
        formatter: ({ cellValue }) => userStatusFormat(cellValue),
      },
    ],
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
  };

  const initUserGrid = async () => {
    if (!props.menuCode) return;

    try {
      const params: QueryRequest = {
        start: pagination.page - 1,
        limit: pagination.pageSize,
        orders: [
          {
            name: 'id',
            order: Orders.Desc,
          },
        ],
      };
      const { data } = await getNoPermissionUserList(props.menuCode, params);
      availableUsers.value = data.records.map(user => ({
        ...user,
        selected: selectedUserMap.has(user.id),
      }));
      pltGridOptions.value.data = availableUsers.value;
      pagination.total = data.total;
    } catch (error) {
      logger.error(error);
    }
  };

  const handleUserSelectChange = ({ rows }: { rows: SelectablePermissionUser[] }) => {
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

  /** 分页 */
  const handlePageChange = async ({
    currentPage,
    pageSize,
  }: VxePagerDefines.PageChangeEventParams) => {
    pagination.page = currentPage;
    pagination.pageSize = pageSize;
    await initUserGrid();
  };

  const clearSelectedUsers = () => {
    selectedUserMap.clear();
    availableUsers.value = availableUsers.value.map(user => ({ ...user, selected: false }));
    pltGridOptions.value.data = availableUsers.value;
    syncSelectedUsers();
  };

  const resetUserGrid = () => {
    clearSelectedUsers();
    pagination.page = 1;
    pagination.total = 0;
  };

  return {
    pltGridRef,
    selectedUsers,
    pltGridOptions,
    pagination,
    initUserGrid,
    handleUserSelectChange,
    handlePageChange,
    clearSelectedUsers,
    resetUserGrid,
  };
};
