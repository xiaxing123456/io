<template>
  <div class="plt-container">
    <div class="plt-header">
      <div class="plt-header_title">11111</div>
    </div>
    <div class="plt-main">
      <el-tabs v-model="activeName">
        <el-tab-pane
          v-for="item in tabList"
          :key="item.name"
          :label="item.label"
          :name="item.name"
        ></el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { fileDetails } from '@admin-web/views/file-management/components/file-details/file-details';

const { activeName, tabList } = fileDetails();
</script>

<style lang="scss" scoped></style>
