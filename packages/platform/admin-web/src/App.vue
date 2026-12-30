<template>
  <vxe-layout-container class="app-root" :size="appAccess.componentsSize">
    <router-view></router-view>
  </vxe-layout-container>
</template>
<script setup lang="ts">
import { appAccessStore } from '@admin-web/stores/modules/app-access';

const appAccess = appAccessStore();
</script>

<style lang="scss" scoped>
.app-root {
  width: 100%;
  height: 100%;
  color: var(--plt-color-text-primary);
  background-color: var(--plt-color-bg-page);
}
</style>
