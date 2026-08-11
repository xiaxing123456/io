<template>
  <vxe-grid
    ref="pltGridRef"
    class="plt-grid"
    v-bind="getAttrs"
    @cell-click="onCellClick"
    @cell-dblclick="onCellDblclick"
    @checkbox-change="onCheckboxChange"
    @checkbox-all="onCheckboxAll"
  >
    <template v-for="slotName in slotNames" :key="slotName" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps || {}"></slot>
    </template>
  </vxe-grid>
</template>
<script lang="ts" setup>
import type { PltGridEmit } from '../../types';
import { pltGrid } from './plt-grid';

defineOptions({
  name: 'PltGrid',
  inheritAttrs: false,
});

const props = defineProps({
  // 多选
  multipleChoice: {
    type: Boolean,
    default: true,
  },
  // 斑马纹
  stripe: {
    type: Boolean,
    default: true,
  },
  // 边框
  border: {
    type: Boolean,
    default: true,
  },
});
const emit = defineEmits<PltGridEmit>();

const {
  pltGridRef,
  getAttrs,
  slotNames,
  onCellClick,
  onCellDblclick,
  onCheckboxChange,
  onCheckboxAll,
} = pltGrid(props, emit);

defineExpose({
  pltGridRef,
});
</script>

<style lang="scss" scoped>
.plt-grid {
  user-select: none;
}
</style>

<style lang="scss">
@import './plt-grid.scss';
</style>
