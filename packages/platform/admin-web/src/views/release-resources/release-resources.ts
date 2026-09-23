import type { GameResourceSubmissionVo } from '@admin-web/apis/release-resources/index.type';
import type { PltGridProps } from '@io-platform/core-ui/src/types/plt-grid/plt-grid';
import type { VxePagerDefines } from 'vxe-pc-ui';

import { getGameResourceByUserId } from '@admin-web/apis/release-resources';
import { useApi } from '@admin-web/composables/use-api';
import {
  formatCategory,
  formatResourceStatus,
} from '@admin-web/views/release-resources/composables/common';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { computed, onMounted, reactive, ref } from 'vue';

export const releaseResources = () => {
  const pageMainRef = ref();
  const pltGridRef = ref();
  const selectedList = ref<GameResourceSubmissionVo[]>([]);
  const pltGridOption = ref<PltGridProps<GameResourceSubmissionVo>>({
    showOverflow: false,
    columns: [
      {
        field: 'iconSha256',
        title: '图标',
        width: 210,
        slots: {
          default: 'icon',
        },
      },
      {
        field: 'name',
        title: '名称',
      },
      {
        field: 'categoryCode',
        title: '分类',
        formatter: ({ cellValue }) => {
          return formatCategory(cellValue);
        },
      },
      {
        field: 'latestVersionNo',
        title: '最新版本号',
      },
      {
        field: 'sellingPrice',
        title: '售价',
        formatter: ({ cellValue }) => {
          if (cellValue === 0) return '免费';
          return `${cellValue}￥`;
        },
      },
      {
        field: 'resourceStatus',
        title: '状态',
        formatter: ({ cellValue }) => {
          return formatResourceStatus(cellValue).name;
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
        // andList: [
        //   {
        //     key: 'latestVersionStatus',
        //     operator: 'in',
        //     value: ['DRAFT', 'REJECTED'],
        //   },
        // ],
      };
      const { data } = await getGameResourceByUserId(params);
      pagination.total = data.total;
      pltGridOption.value.data = data.records;
    } catch (e) {
      logger.error(e);
    }
  }, pageMainRef).fetchResource;

  const handleSelectChange = ({ rows }: { rows: GameResourceSubmissionVo[] }) => {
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

  const releaseNewResourcesInfo = ref({
    show: false,
    data: null,
  });

  const releaseResourcesDetailsInfo = ref({
    show: false,
    resourceCode: '',
  });

  const triggerNewReleaseResources = () => {
    releaseResourcesDetailsInfo.value.show = false;

    releaseNewResourcesInfo.value.show = true;
    releaseNewResourcesInfo.value.data = null;
  };

  const handleCloseNewResourcesPage = () => {
    releaseNewResourcesInfo.value.show = false;
    releaseNewResourcesInfo.value.data = null;
  };

  const triggerReleaseResourcesDetails = (resourceCode: string) => {
    releaseNewResourcesInfo.value.show = false;

    releaseResourcesDetailsInfo.value.show = true;
    releaseResourcesDetailsInfo.value.resourceCode = resourceCode;
  };

  const actionButtonList = computed(() => [
    {
      label: '发布新资源',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-add',
      iconColor: '#246de6',
      operator: triggerNewReleaseResources,
    },
    {
      label: '资源详情',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-pen',
      iconColor: '#ff9946',
      disabled: !selectedList.value.length,
      operator: () => {
        triggerReleaseResourcesDetails(selectedList.value[0].resourceCode);
      },
    },
  ]);

  return {
    pageMainRef,
    pltGridRef,
    pltGridOption,
    pagination,
    handleSelectChange,
    handlePageChange,

    releaseNewResourcesInfo,
    releaseResourcesDetailsInfo,
    actionButtonList,
    handleCloseNewResourcesPage,
    triggerReleaseResourcesDetails,
  };
};
