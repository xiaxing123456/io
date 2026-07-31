<template>
  <vxe-tree ref="pltTreeRef" class="plt-tree" v-bind="treeOptions">
    <template v-for="slotName in passthroughSlotNames" :key="slotName" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps || {}"></slot>
    </template>
    <template #icon="slotProps">
      <slot v-if="hasIconSlot" name="icon" v-bind="slotProps || {}"></slot>
      <plt-icon v-else-if="slotProps.isExpand" icon="icon-plt-uivv_Light" size="12"></plt-icon>
      <plt-icon v-else icon="icon-plt-uirig_Light" size="12"></plt-icon>
    </template>
  </vxe-tree>
</template>

<script lang="ts" setup>
import { pltTree } from './plt-tree';

defineOptions({
  name: 'PltTree',
  inheritAttrs: false,
});

const { pltTreeRef, treeOptions, hasIconSlot, passthroughSlotNames } = pltTree();

defineExpose({
  pltTreeRef,
});
</script>

<style lang="scss" scoped>
.plt-tree {
  --vxe-ui-tree-node-hover-background-color: var(
    --plt-color-hover,
    var(--vxe-ui-base-hover-background-color)
  );
  --vxe-ui-tree-node-hover-current-background-color: var(
    --plt-color-active,
    var(--vxe-ui-base-active-background-color)
  );

  :deep(.vxe-tree--node-item) {
    cursor: pointer;
  }
}
</style>
