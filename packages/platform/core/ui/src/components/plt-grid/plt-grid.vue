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
import { pltGrid } from './plt-grid';
defineOptions({
  name: 'PltGrid',
  inheritAttrs: false,
});

const props = defineProps({
  multipleChoice: {
    type: Boolean,
    default: true,
  },
});
const emit = defineEmits(['select-row', 'cell-dblclick']);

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
