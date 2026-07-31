<template>
  <div ref="pageRef" class="plt-container">
    <plt-mobile-container :data="layoutMainList" orientation="row">
      <template #tree>
        <plt-tree
          ref="treeRef"
          v-bind="treeOptions"
          @current-change="handleCurrentChange"
        ></plt-tree>
      </template>
      <template #content>
        <div ref="powerContainerRef" class="plt-container power-container">
          <plt-grid ref="pltGridRef" v-bind="pltGridOption">
            <template #header-checkbox="{ column }">
              <el-checkbox
                :model-value="isAllColumnTick(column)"
                :indeterminate="isSomeColumnTick(column) && !isAllColumnTick(column)"
                @change="handleColumnChange(Boolean($event), column)"
              ></el-checkbox>
              {{ column.title }}
            </template>
            <template #checkbox="{ row, column }">
              <el-checkbox
                :model-value="isColumnTick(row, column)"
                @change="handleChange(Boolean($event), row, column)"
              ></el-checkbox>
            </template>
          </plt-grid>
        </div>
      </template>
    </plt-mobile-container>
  </div>
</template>
<script lang="ts" setup>
import { powerManagemement } from '@admin-web/views/power-managemement/power-managemement';

const {
  pageRef,
  treeRef,
  layoutMainList,

  treeOptions,
  selectNode,
  handleCurrentChange,

  powerContainerRef,
  pltGridRef,
  pltGridOption,
  initTable,
  isColumnTick,
  isAllColumnTick,
  isSomeColumnTick,
  handleChange,
  handleColumnChange,
} = powerManagemement();
</script>

<style lang="scss" scoped>
.power-container {
  padding: var(--plt-basic-padding-common);
}
</style>
