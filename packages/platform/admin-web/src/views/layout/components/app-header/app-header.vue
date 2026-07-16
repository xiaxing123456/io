<template>
  <div class="app-header">
    <div class="app-header-container">
      <div class="app-header-container-left"></div>
      <div class="app-header-container-middle"></div>
      <div class="app-header-container-right">
        <user-avatar-button></user-avatar-button>
      </div>
    </div>
    <app-header-tabs></app-header-tabs>
  </div>
</template>
<script lang="ts" setup>
import AppHeaderTabs from '@admin-web/views/layout/components/app-header/components/app-header-tabs/app-header-tabs.vue';
import UserAvatarButton from '@admin-web/views/layout/components/app-header/components/user-avatar-button/user-avatar-button.vue';
</script>

<style lang="scss" scoped>
.app-header {
  width: 100%;
  color: var(--plt-color-text-primary);
  background-color: var(--plt-color-bg-container);
  border-bottom: 1px solid var(--plt-color-border-light);

  .app-header-container {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    height: 50px;
    padding: 0 var(--plt-basic-padding-l);
    &-left {
    }
    &-middle {
      flex: 1;
    }
    &-right {
    }
  }
}
</style>
