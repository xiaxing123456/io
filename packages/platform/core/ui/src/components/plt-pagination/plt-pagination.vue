<template>
  <vxe-pager
    v-bind="pagerAttrs"
    @update:page-size="handleUpdatePageSize"
    @page-change="handlePageChange"
  >
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps || {}"></slot>
    </template>
  </vxe-pager>
</template>

<script lang="ts" setup>
import type { VxePagerEvents } from 'vxe-pc-ui';
import type {
  PltPaginationEmits,
  PltPaginationOwnProps,
} from '../../types/plt-pagination/plt-pagination';

import { computed, useAttrs, useSlots, watch } from 'vue';

defineOptions({
  name: 'PltPagination',
  inheritAttrs: false,
});

const props = withDefaults(defineProps<PltPaginationOwnProps>(), {
  pageSize: 100,
  currentPage: 1,
  resetPageNum: 1,
  enableChangeResetPage: true,
  transfer: false,
  pageSizes: () => [50, 100, 200, 500],
  layouts: () => ['PrevPage', 'Jump', 'PageCount', 'NextPage', 'Sizes', 'Total'],
});

const emits = defineEmits<PltPaginationEmits>();
const attrs = useAttrs();
const slots = useSlots();
let localPageSize = props.pageSize;

const pagerAttrs = computed(() => {
  const {
    resetPageNum: _resetPageNum,
    enableChangeResetPage: _enableChangeResetPage,
    ...pagerProps
  } = props;
  console.log('pagerAttrs', pagerProps, props, attrs);
  return {
    ...attrs,
    ...pagerProps,
  };
});

const slotNames = computed(() => Object.keys(slots));

const handleUpdatePageSize = (pageSize: number) => {
  emits('update:pageSize', pageSize);
};

const handlePageChange: VxePagerEvents.PageChange = params => {
  let { currentPage } = params;

  if (params.type === 'size' && props.enableChangeResetPage && localPageSize !== params.pageSize) {
    currentPage = props.resetPageNum ?? 1;
    localPageSize = params.pageSize;
  }

  emits('update:currentPage', currentPage);
  emits('page-change', {
    ...params,
    currentPage,
  });
};

watch(
  () => props.pageSize,
  pageSize => {
    localPageSize = pageSize;
  },
  {
    immediate: true,
  }
);
</script>
<style scoped lang="scss">
.vxe-pager {
  background-color: transparent;
}
</style>
