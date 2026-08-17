<template>
  <div class="plt-container">
    <div class="plt-header">
      <plt-action-button-area :actionButtonList="actionButtonList"> </plt-action-button-area>
    </div>
    <div class="plt-main">
      <plt-grid ref="pltGridRef" v-bind="pltGridOption"> </plt-grid>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { fileTable } from '@admin-web/views/file-management/components/file-table/file-table';

const {
  pltGridRef,
  selectedList,
  pltGridOption,

  actionButtonList,
} = fileTable();
</script>

<style lang="scss" scoped></style>
