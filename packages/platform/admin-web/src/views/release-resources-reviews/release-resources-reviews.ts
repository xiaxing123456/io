import type { GameResourceReviewVo } from '@admin-web/apis/release-resources-reviews/index.type';
import type { TreeNode } from '@admin-web/views/release-resources-reviews/release-resources-reviews.type';
import type { PltGridProps, PltTreeProps } from '@io-platform/core-ui/src';

import { getGameResourceReviewList } from '@admin-web/apis/release-resources-reviews';
import { GameResourceReviewStatus } from '@admin-web/apis/release-resources-reviews/index.type';
import { ModuleTypeEnum, useNewWindow } from '@admin-web/composables/use-new-window';
import { Orders } from '@admin-web/enums/global.enum';
import { PageEvent } from '@admin-web/views/release-resources-reviews/release-resources-reviews.type';
import { formatCategory } from '@admin-web/views/release-resources/composables/common';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { ElMessage } from 'element-plus';
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { VxePagerDefines } from 'vxe-pc-ui';

export const releaseResourcesReviews = () => {
  const { openNewWindow } = useNewWindow();
  const layoutMainList = ref([
    { key: 'tree', slot: 'tree', width: 280, minWidth: 80, maxWidth: 300 },
    { key: 'content', slot: 'content' },
  ]);

  const treeRef = ref();
  const selectNode = ref<TreeNode | null>(null);
  const treeOptions = ref<PltTreeProps<TreeNode>>({
    titleField: 'name',
    keyField: 'id',
    parentField: 'parentId',
    data: [
      {
        id: 1,
        name: '校审审核中',
        key: GameResourceReviewStatus.PENDING,
      },
      {
        id: 2,
        name: '审核通过',
        key: GameResourceReviewStatus.APPROVED,
      },
      {
        id: 3,
        name: '审核失败',
        key: GameResourceReviewStatus.REJECTED,
      },
    ],
  });

  const pageMainRef = ref();
  const pltGridRef = ref();
  const selectRows = ref<GameResourceReviewVo[]>([]);
  const pltGridOption = ref<PltGridProps<GameResourceReviewVo>>({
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
        field: 'sellingPrice',
        title: '售价',
        formatter: ({ cellValue }) => {
          if (cellValue === 0) return '免费';
          return `${cellValue}￥`;
        },
      },
      {
        field: 'reviewRound',
        title: '审核轮次',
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

  const initGrid = async () => {
    try {
      const params = {
        start: pagination.page - 1,
        limit: pagination.pageSize,
        andList: [{ key: 'reviewStatus', operator: 'eq', value: selectNode.value!.key }],
        orders: [
          {
            name: 'updateTime',
            order: Orders.Desc,
          },
        ],
      };
      const { data } = await getGameResourceReviewList(params);
      pltGridOption.value.data = data.records.map(item => {
        const obj = JSON.parse(item.reviewSnapshot);
        return {
          ...item,
          name: obj.name,
          categoryCode: obj.categoryCode,
          iconSha256: obj.iconSha256,
          sellingPrice: obj.sellingPrice,
        };
      });
      pagination.total = data.total;
    } catch (e) {
      logger.error(e);
    }
  };
  const initPage = async () => {
    // 1. 初始选择中校审审核中树节点
    if (treeOptions.value.data) {
      selectNode.value = treeOptions.value.data[0];
      await nextTick();
      await treeRef.value?.pltTreeRef?.setCurrentNode(selectNode.value);
    }
    // 2. 初始化表格数据
    await initGrid();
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
  /** 选中节点 */
  const handleCurrentChange = async ({ node }: { node: TreeNode }) => {
    selectNode.value = node;
    await initGrid();
  };

  /** 触发资源审批 */
  const handleSelectRowChange = ({ rows }: { rows: GameResourceReviewVo[] }) => {
    selectRows.value = rows;
  };

  const triggerResourcesReviews = () => {
    openNewWindow('/resources-reviews-preview', `${selectRows.value[0].id}`, {
      model: ModuleTypeEnum.Max,
      routeTo: {
        query: {
          advanceId: selectRows.value[0].id,
        },
      },
    });
  };
  const actionButtonList = computed(() => [
    {
      label: '资源审批',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-shenpi',
      iconColor: '#246de6',
      operator: triggerResourcesReviews,
    },
  ]);

  const handleChecklistRefreshMessage = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    if (event.data?.type !== PageEvent.Refresh) return;
    ElMessage.success('操作成功');
    initPage();
  };

  onMounted(() => {
    window.addEventListener('message', handleChecklistRefreshMessage);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('message', handleChecklistRefreshMessage);
  });

  return {
    layoutMainList,

    treeRef,
    selectNode,
    treeOptions,
    handleCurrentChange,

    pageMainRef,
    pltGridRef,
    pltGridOption,
    pagination,
    handlePageChange,
    handleSelectRowChange,
    initPage,

    actionButtonList,
  };
};
