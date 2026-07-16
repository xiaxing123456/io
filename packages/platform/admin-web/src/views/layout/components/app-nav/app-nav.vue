<template>
  <aside class="app-nav">
    <div class="nav-box">
      <vxe-menu v-model="selectNav" :options="userStore.navigationMenuTreeList"></vxe-menu>
    </div>
    <div class="nav-foot" @click="changeNavigationType">
      {{ menuModelTitle }}
    </div>
  </aside>
</template>

<script lang="ts" setup>
import { MenuStatus } from '@admin-web/enums/global.enum';
import { userAccessStore } from '@admin-web/stores/modules/user-access';
import { ClearUserTabType } from '@admin-web/stores/modules/user-access/index.type';
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

defineOptions({
  name: 'AppNav',
});

const route = useRoute();
const router = useRouter();
const userStore = userAccessStore();

const selectNav = computed(() => route.name as string);

const menuModelTitle = computed(() =>
  userStore.navigationType === MenuStatus.CompanyManagement ? '公司管理' : '个人中心'
);
const changeNavigationType = async () => {
  // 1. 切换导航类型
  userStore.changeNavigationType();
  // 2. 更新菜单
  await userStore.updateUserMenu();
  // 3. 清空标签
  userStore.clearUserTab(ClearUserTabType.CloseAll);
  // 3. 跳转首页
  router.push('/');
};
</script>

<style lang="scss" scoped>
.app-nav {
  height: 100%;
  display: flex;
  flex-direction: column;
  color: var(--plt-menu-font-color);
  background-color: var(--plt-menu-background-color);

  .nav-box {
    flex: 1;
    overflow: auto;
  }

  .nav-foot {
    padding: 20px;
    border-top: 1px solid var(--plt-color-border-light);
    cursor: pointer;
    transition:
      color 0.2s ease,
      background-color 0.2s ease;

    &:hover {
      color: var(--plt-basic-color-primary);
      background-color: var(--plt-color-hover);
    }
  }
}
</style>
