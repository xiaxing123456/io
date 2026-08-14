<template>
  <div ref="authMenuTreeRef" class="auth-menu-tree">
    <div class="plt-action-bar">
      <plt-search-button v-model="searchVal" @search="handleSearch"></plt-search-button>
    </div>
    <plt-tree
      ref="treeRef"
      v-bind="treeOptions"
      height="100%"
      @current-change="handleCurrentChange"
    ></plt-tree>
  </div>
</template>
<script lang="ts" setup>
import { authMenuTree } from '@admin-web/components/auth-menu-tree/auth-menu-tree';
import { onMounted } from 'vue';

const {
  authMenuTreeRef,
  treeRef,
  treeOptions,
  selectNode,
  handleCurrentChange,
  initTree,
  searchVal,
  handleSearch,
} = authMenuTree();

onMounted(() => {
  initTree();
});

defineExpose({
  treeRef,
  selectNode,
});
</script>

<style lang="scss" scoped>
.auth-menu-tree {
  height: 100%;
  min-width: 200px;
  overflow: hidden;
}
</style>
