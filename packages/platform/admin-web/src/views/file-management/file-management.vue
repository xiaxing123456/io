<template>
  <div class="plt-container">
    <plt-mobile-container :data="layoutMainList" orientation="row">
      <template ref="treeRef" #tree>
        <folder-tree></folder-tree>
      </template>
      <template #content>
        <file-table></file-table>
      </template>
    </plt-mobile-container>
  </div>
</template>
<script lang="ts" setup>
import FileTable from '@admin-web/views/file-management/components/file-table/file-table.vue';
import FolderTree from '@admin-web/views/file-management/components/folder-tree/folder-tree.vue';

import { fileManagement } from '@admin-web/views/file-management/file-management';

const { layoutMainList } = fileManagement();
</script>

<style lang="scss" scoped></style>
