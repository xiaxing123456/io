<template>
  <vxe-tree
    ref="pltTreeRef"
    class="plt-tree"
    v-bind="treeOptions"
    @contextmenu="handleContextmenu"
  >
    <template v-for="slotName in passthroughSlotNames" :key="slotName" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps || {}"></slot>
    </template>
    <template #icon="slotProps">
      <slot v-if="hasIconSlot" name="icon" v-bind="slotProps || {}"></slot>
      <plt-icon v-else-if="slotProps.isExpand" icon="icon-plt-uivv_Light" size="12"></plt-icon>
      <plt-icon v-else icon="icon-plt-uirig_Light" size="12"></plt-icon>
    </template>
    <template #empty="slotProps">
      <slot v-if="hasEmptySlot" name="empty" v-bind="slotProps || {}"></slot>
      <plt-empty :width="200" :height="150"></plt-empty>
    </template>
  </vxe-tree>
</template>

<script lang="ts" setup>
import { pltTree } from './plt-tree';

defineOptions({
  name: 'PltTree',
  inheritAttrs: false,
});

const {
  pltTreeRef,
  treeOptions,
  handleContextmenu,
  hasIconSlot,
  hasEmptySlot,
  passthroughSlotNames,
} = pltTree();

defineExpose({
  pltTreeRef,
});
</script>

<style lang="scss" scoped>
.plt-tree {
  height: 100%;
  overflow: auto;
  :deep(.vxe-tree--node-item) {
    cursor: pointer;
    align-items: center;
    .vxe-tree--node-item-switcher {
      margin: 0 var(--plt-margin-xs);
    }
  }
}
</style>
