import {
  GameResourceVersionStatus,
  type GameResourceSubmissionVo,
} from '@admin-web/apis/release-resources/index.type';
import type { PltGridProps } from '@io-platform/core-ui/src/types/plt-grid/plt-grid';
import type { VxePagerDefines } from 'vxe-pc-ui';

import { fileArchiveFina } from '@admin-web/apis/file';
import { ArchiveStatusEnum } from '@admin-web/apis/file/index.type';
import {
  getGameResourceByUserId,
  publishResources,
  submitReview,
} from '@admin-web/apis/release-resources';
import { useApi } from '@admin-web/composables/use-api';
import { ModuleTypeEnum, useNewWindow } from '@admin-web/composables/use-new-window';
import { DialogTypeEnum, PageEventEnum } from '@admin-web/enums/global.enum';
import {
  formatCategory,
  formatResourceStatus,
  formatResourceVersionStatus,
} from '@admin-web/views/release-resources/composables/common';
import { PltActionButtonEnum, PltMobileContainerPaneConfig } from '@io-platform/core-ui/src';
import { ElMessage } from 'element-plus';
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';

export const releaseResources = () => {
  const { openNewWindow } = useNewWindow();
  /** 主页面布局 */
  const layoutOption = computed(() => {
    const data: PltMobileContainerPaneConfig[] = [{ key: 'content', slot: 'content' }];
    if (selectedList.value.length === 1) {
      data.push({
        key: 'details',
        slot: 'details',
        width: 500,
        attrs: { snapSize: 10 },
        data: {
          resourceId: selectedList.value[0].id,
          resourceCode: selectedList.value[0].resourceCode,
        },
      });
    }
    return {
      dblClickSplitter: true,
      data,
    };
  });

  const pageMainRef = ref();
  const pltGridRef = ref();
  const selectedList = ref<GameResourceSubmissionVo[]>([]);
  const pltGridOption = ref<PltGridProps<GameResourceSubmissionVo>>({
    showOverflow: false,
    multipleChoice: false,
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
        field: 'latestVersionStatus',
        title: '审核状态',
        formatter: ({ cellValue }) => {
          return formatResourceVersionStatus(cellValue).name;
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
    selectedList.value = [];
    try {
      const params = {
        start: pagination.page - 1,
        limit: pagination.pageSize,
      };
      const { data } = await getGameResourceByUserId(params);
      pagination.total = data.total;
      pltGridOption.value.data = data.records;

      await nextTick();
      pltGridRef.value.$plt.clearCurrentRow();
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

  const handleChecklistRefreshMessage = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    if (event.data?.type !== PageEventEnum.Refresh) return;
    ElMessage.success('操作成功');
    initPage();
  };

  onMounted(() => {
    window.addEventListener('message', handleChecklistRefreshMessage);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('message', handleChecklistRefreshMessage);
  });

  onMounted(async () => {
    await initPage();
  });

  /** 新增 */
  const triggerNewReleaseResources = () => {
    openNewWindow('/add-release-resources', 'add-release-resources', {
      model: ModuleTypeEnum.Max,
      routeTo: {
        query: {
          type: DialogTypeEnum.Add,
        },
      },
    });
  };
  /** 编辑 */
  const triggerReleaseResourcesDetails = () => {
    const { id, resourceCode, latestVersionId } = selectedList.value[0];
    openNewWindow('/add-release-resources', `${resourceCode}`, {
      model: ModuleTypeEnum.Max,
      routeTo: {
        query: {
          type: DialogTypeEnum.Edit,
          resourceId: id,
          resourceCode: resourceCode,
          versionId: latestVersionId,
        },
      },
    });
  };

  /** 发布新版本 */
  const triggerReleaseNewVersion = () => {
    const { id, resourceCode } = selectedList.value[0];
    openNewWindow('/add-release-resources', `${resourceCode}`, {
      model: ModuleTypeEnum.Max,
      routeTo: {
        query: {
          type: DialogTypeEnum.Add,
          resourceId: id,
          resourceCode: resourceCode,
        },
      },
    });
  };

  /** 提交审核 */
  const triggerSubmitReview = useApi(async () => {
    const { id, latestVersionId } = selectedList.value[0];
    try {
      await submitReview(id, latestVersionId, { submitComment: '' });
      await initPage();
      ElMessage.success('操作成功');
    } catch (e) {
      logger.error(e);
    }
  }, pageMainRef).fetchResource;

  /** 上架 */
  const triggerOnline = useApi(async () => {
    const { id, latestVersionId } = selectedList.value[0];
    try {
      await publishResources(id, latestVersionId);
      await initPage();
      ElMessage.success('操作成功');
    } catch (e) {
      logger.error(e);
    }
  }, pageMainRef).fetchResource;

  /** 游戏体验 */
  const triggerGameExperience = useApi(async () => {
    const { latestResourcePackSha256 } = selectedList.value[0];
    try {
      // 1. 查看资源是否转换完成
      const { data } = await fileArchiveFina(latestResourcePackSha256);
      if (data.archiveStatus !== ArchiveStatusEnum.Ready) {
        ElMessage.error('资源未转换完成');
      }

      // 2. 打开新窗口
      openNewWindow('/release-resources-play', `${latestResourcePackSha256}`, {
        isNewTab: true,
        model: ModuleTypeEnum.Max,
        routeTo: {
          query: {
            activeObjectPrefix: data.activeObjectPrefix,
            sourceRootPath: data.sourceRootPath,
          },
        },
      });
    } catch (e) {
      logger.error(e);
    }
  }, pageMainRef).fetchResource;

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
      label: '打开详情',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-pen',
      iconColor: '#ff9946',
      disabled: selectedList.value.length !== 1,
      operator: triggerReleaseResourcesDetails,
    },
    {
      label: '发布新版本',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-add',
      iconColor: '#246de6',
      disabled:
        selectedList.value.length !== 1 ||
        selectedList.value[0]?.latestVersionStatus !== GameResourceVersionStatus.PUBLISHED,
      operator: triggerReleaseNewVersion,
    },
    {
      label: '提交审核',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-shenpi',
      iconColor: '#ff7c51',
      disabled:
        selectedList.value.length !== 1 ||
        selectedList.value[0]?.latestVersionStatus !== GameResourceVersionStatus.DRAFT,
      operator: triggerSubmitReview,
    },
    {
      label: '上线',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-fabu_Light',
      iconColor: '#2fc6f4',
      disabled:
        selectedList.value.length !== 1 ||
        selectedList.value[0]?.latestVersionStatus !== GameResourceVersionStatus.APPROVED,
      operator: triggerOnline,
    },
    {
      label: '游戏体验',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-airudiantubiaohuizhi-zhuanqu_youxi',
      iconColor: '#2fc6f4',
      disabled: selectedList.value.length !== 1,
      operator: triggerGameExperience,
    },
  ]);

  return {
    layoutOption,
    pageMainRef,
    pltGridRef,
    pltGridOption,
    pagination,
    handleSelectChange,
    handlePageChange,
    actionButtonList,
  };
};
