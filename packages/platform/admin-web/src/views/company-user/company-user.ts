import type { PltGridProps } from '@io-platform/core-ui/src/types/plt-grid/plt-grid';
import type { VxePagerDefines } from 'vxe-pc-ui';

import { getCompanyUserList } from '@admin-web/apis/company-user';
import { useApi } from '@admin-web/composables/use-api';
import { DialogTypeEnum, Orders } from '@admin-web/enums/global.enum';
import { userStatusFormat } from '@admin-web/utils/method/formatter';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { computed, onMounted, reactive, ref } from 'vue';
export const companyUser = () => {
  const gridWrapRef = ref();
  const pltGridRef = ref();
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
        field: 'role',
        title: '角色',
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
  });

  const triggerUserAddDialog = () => {
    userDialogInfo.value.show = true;
    userDialogInfo.value.type = DialogTypeEnum.Add;
  };

  /** 操作按钮 */
  const actionButtonList = computed(() => [
    {
      label: '新建',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-add',
      iconColor: '#246de6',
      operator: triggerUserAddDialog,
    },
  ]);

  return {
    gridWrapRef,
    pltGridRef,
    pltGridOption,
    pagination,
    handlePageChange,
    userDialogInfo,
    actionButtonList,
  };
};
