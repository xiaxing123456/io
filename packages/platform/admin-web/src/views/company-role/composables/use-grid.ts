import type { SysUserInfo } from '@admin-web/apis/users/index.type';
import type { PltGridProps } from '@io-platform/core-ui/src';
import type { Ref } from 'vue';
import type { VxePagerDefines } from 'vxe-pc-ui';

import { deleteRoleUser, getRoleUserList } from '@admin-web/apis/company-role';
import { SysRoleEntity } from '@admin-web/apis/company-role/index.type';
import { useApi } from '@admin-web/composables/use-api';
import { useAuth } from '@admin-web/composables/use-auth';
import { Orders } from '@admin-web/enums/global.enum';
import { userStatusFormat } from '@admin-web/utils/method/formatter';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { ElMessageBox } from 'element-plus';
import { debounce } from 'lodash';
import { computed, reactive, ref, watch } from 'vue';

export const useGrid = ({ selectNode }: { selectNode: Ref<SysRoleEntity | null> }) => {
  const { validateAuth } = useAuth();
  const gridWrapRef = ref();
  const pltGridRef = ref();
  const selectedList = ref<SysUserInfo[]>([]);
  const pltGridOption = ref<PltGridProps<SysUserInfo>>({
    border: true,
    stripe: true,
    multipleChoice: false,
    columns: [
      {
        field: 'accountName',
        title: '账户',
      },
      {
        field: 'nickname',
        title: '姓名',
      },
      {
        field: 'email',
        title: '邮箱',
      },
      {
        field: 'phone',
        title: '电话',
      },
      {
        field: 'status',
        title: '状态',
        formatter: ({ cellValue }) => {
          return userStatusFormat(cellValue);
        },
      },
    ],
    data: [],
  });
  const pagination = reactive({
    page: 1,
    total: 0,
    pageSize: 50,
    pageSizes: [50, 100, 200, 500],
  });

  const initGrid = debounce(
    useApi(async () => {
      if (!selectNode.value) return;
      try {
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
        const { data } = await getRoleUserList(selectNode.value.id, params);
        pagination.total = data.total;
        pltGridOption.value.data = data.records;
        selectedList.value = [];
      } catch (e) {
        logger.error(e);
      }
    }, gridWrapRef).fetchResource,
    100
  );

  const handleSelectChange = ({ rows }: { rows: SysUserInfo[] }) => {
    selectedList.value = rows;
  };

  /** 分页 */
  const handlePageChange = async ({
    currentPage,
    pageSize,
  }: VxePagerDefines.PageChangeEventParams) => {
    pagination.page = currentPage;
    pagination.pageSize = pageSize;
    await initGrid();
  };

  watch(
    () => selectNode.value,
    () => {
      if (selectNode.value) {
        initGrid();
      }
    }
  );

  const roleAddUserDialogInfo = ref({
    show: false,
    roleId: -1,
  });

  /** 触发添加用户弹窗 */
  const triggerAddUserDialog = () => {
    roleAddUserDialogInfo.value.show = true;
    roleAddUserDialogInfo.value.roleId = selectNode.value?.id || -1;
  };

  /** 用户弹窗回调 */
  const callbackAddUserDialog = async () => {
    await initGrid();
  };

  /** 触发删除用户 */
  const TriggerDeleteUser = async () => {
    await ElMessageBox.confirm('确定删除用户吗？', '', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    try {
      if (!selectedList.value || !selectNode.value) return;
      const id = selectedList.value.map(item => item.id);
      await deleteRoleUser({ roleId: selectNode.value.id, userIds: id });
      await initGrid();
    } catch (e) {
      logger.error(e);
    }
  };

  const gridActionButtonList = computed(() => [
    {
      label: '添加用户',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-tianjiayonghu_Light',
      iconColor: '#29ce74',
      operator: triggerAddUserDialog,
      isHide: !validateAuth(2),
    },
    {
      label: '移除用户',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-yichuyonghu_Light',
      iconColor: '#fc0606',
      operator: TriggerDeleteUser,
      isHide: !validateAuth(4),
      disabled: selectedList.value.length === 0,
    },
  ]);
  return {
    gridWrapRef,
    pltGridRef,
    pltGridOption,
    pagination,
    initGrid,
    handleSelectChange,
    handlePageChange,

    gridActionButtonList,
    roleAddUserDialogInfo,
    callbackAddUserDialog,
  };
};
