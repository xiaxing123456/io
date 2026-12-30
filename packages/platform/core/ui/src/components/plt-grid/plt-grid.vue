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
    <template #empty="slotProps">
      <slot v-if="hasEmptySlot" name="empty" v-bind="slotProps || {}"></slot>
      <plt-empty :width="200" :height="150"></plt-empty>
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
});
const emit = defineEmits<PltGridEmit>();

const {
  pltGridRef,
  getAttrs,
  slotNames,
  hasEmptySlot,
  onCellClick,
  onCellDblclick,
  onCheckboxChange,
  onCheckboxAll,
} = pltGrid(props, emit);

defineExpose({
  $plt: pltGridRef,
});
</script>

<style lang="scss" scoped>
.plt-grid {
  user-select: none;
}
</style>

<style lang="scss">
@use './plt-grid.scss';
</style>
