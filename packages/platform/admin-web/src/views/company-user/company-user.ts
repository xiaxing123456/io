import type { SysUserInfo } from '@admin-web/apis/users/index.type';
import type { PltGridProps } from '@io-platform/core-ui/src/types/plt-grid/plt-grid';
import type { VxePagerDefines } from 'vxe-pc-ui';

import { deleteSysUser, getCompanyUserList } from '@admin-web/apis/company-user';
import { useApi } from '@admin-web/composables/use-api';
import { useAuth } from '@admin-web/composables/use-auth';
import { DialogTypeEnum, Orders } from '@admin-web/enums/global.enum';
import { userStatusFormat } from '@admin-web/utils/method/formatter';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { ElMessageBox } from 'element-plus';
import { computed, onMounted, reactive, ref } from 'vue';
export const companyUser = () => {
  const { validateAuth } = useAuth();

  const gridWrapRef = ref();
  const pltGridRef = ref();
  const selectedList = ref<SysUserInfo[]>([]);
  const pltGridOption = ref<PltGridProps>({
    border: true,
    columns: [
      {
        field: 'accountName',
        title: '账户',
      },
      {
        field: 'nickname',
        title: '姓名',
        slots: {
          default: 'nickname',
        },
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
    pageSize: 100,
    pageSizes: [100, 200, 500],
  });

  const initPage = useApi(async () => {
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
      const { data } = await getCompanyUserList(params);
      pagination.total = data.total;
      pltGridOption.value.data = data.records;
    } catch (e) {
      logger.error(e);
    }
  }, gridWrapRef).fetchResource;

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
    await initPage();
  };

  onMounted(async () => {
    await initPage();
  });

  const userDialogInfo = ref({
    show: false,
    type: DialogTypeEnum.Add,
    data: null as SysUserInfo | null,
  });

  /** 触发用户对话框 */
  const triggerUserDialog = (type: DialogTypeEnum) => {
    userDialogInfo.value.show = true;
    userDialogInfo.value.type = type;
    userDialogInfo.value.data = type === DialogTypeEnum.Edit ? selectedList.value[0] : null;
  };

  /** 用户对话框回调 */
  const callbackUserDialog = () => {
    initPage();
  };

  /** 触发删除用户 */
  const TriggerDeleteUser = async () => {
    await ElMessageBox.confirm('确定删除选中行吗？', '', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    try {
      const ids = selectedList.value.map(item => item.id);
      await deleteSysUser({ ids });
      await initPage();
    } catch (e) {
      logger.error(e);
    }
  };

  /** 操作按钮 */
  const actionButtonList = computed(() => [
    {
      label: '新建',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-add',
      iconColor: '#246de6',
      operator: () => triggerUserDialog(DialogTypeEnum.Add),
      isHide: !validateAuth(2),
    },
    {
      label: '编辑',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-pen',
      iconColor: '#ff9946',
      operator: () => triggerUserDialog(DialogTypeEnum.Edit),
      isHide: !validateAuth(2),
      disabled: selectedList.value.length !== 1,
    },
    {
      label: '删除',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-delete',
      iconColor: '#fc0606',
      operator: TriggerDeleteUser,
      isHide: !validateAuth(4),
      disabled: !selectedList.value.length,
    },
  ]);

  return {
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
  };
};
