<template>
  <div class="app-main">
    <plt-mobile-container :data="layoutMainList" orientation="row">
      <template #nav>
        <app-nav></app-nav>
      </template>
      <template #main>
        <div class="app-main-content">
          <app-header></app-header>
          <div class="app-body">
            <router-view v-slot="{ Component }">
              <keep-alive :include="cachedViewNames">
                <component v-show="isAccessible" :is="Component" :key="pageRenderKey"></component>
              </keep-alive>
              <unauthorized v-show="!isAccessible"></unauthorized>
            </router-view>
          </div>
        </div>
      </template>
    </plt-mobile-container>
  </div>
</template>
<script lang="ts" setup>
import Unauthorized from '@admin-web/components/unauthorized/unauthorized.vue';
import AppHeader from '@admin-web/views/layout/components/app-header/app-header.vue';
import AppNav from '@admin-web/views/layout/components/app-nav/app-nav.vue';

import { mainLayout } from '@admin-web/views/layout/main-layout';

const { layoutMainList, isAccessible, cachedViewNames, pageRenderKey } = mainLayout();
</script>

<style lang="scss" scoped>
.app-main {
  height: 100%;
  width: 100%;
  overflow: hidden;
  color: var(--plt-color-text-primary);
  background-color: var(--plt-color-bg-container);

  .app-main-content {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  .app-body {
    flex: 1;
    width: 100%;
    min-height: 0;
    padding: var(--plt-padding-s);
    background-color: var(--plt-color-bg-page);
  }
}
</style>
