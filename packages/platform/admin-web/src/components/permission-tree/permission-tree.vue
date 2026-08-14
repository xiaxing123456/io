<template>
  <div ref="permissionTreeContainerRef" class="permission-tree">
    <plt-tree
      ref="permissionTreeRef"
      v-bind="permissionTreeOptions"
      height="100%"
      @checkbox-change="handlePermissionCheckboxChange"
    ></plt-tree>
  </div>
</template>
<script lang="ts" setup>
import { permissionTree } from '@admin-web/components/permission-tree/permission-tree';
import type {
  PermissionTreeEmit,
  PermissionTreeProps,
} from '@admin-web/components/permission-tree/permission-tree.type';

const props = defineProps<PermissionTreeProps>();
const emits = defineEmits<PermissionTreeEmit>();

const {
  permissionTreeContainerRef,
  permissionTreeRef,
  permissionTreeOptions,
  handlePermissionCheckboxChange,
} = permissionTree(props, emits);
</script>

<style lang="scss" scoped>
.permission-tree {
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
</style>
