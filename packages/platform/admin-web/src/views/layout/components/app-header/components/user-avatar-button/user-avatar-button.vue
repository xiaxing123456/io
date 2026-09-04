<template>
  <div class="user-avatar-button">
    <el-dropdown
      trigger="click"
      placement="bottom-end"
      popper-class="user-dropdown-menu"
      :hide-on-click="false"
    >
      <div class="user-avatar-button__trigger">
        <plt-user-avatar v-bind="userInfo"></plt-user-avatar>
      </div>
      <template #dropdown>
        <el-dropdown-menu>
          <!-- 平台用户首选项的自定义内容 -->
          <div class="user">
            <!-- 用户信息 -->
            <div class="user-info" @click="openUserInfoDialog">
              <div class="user-info-avatar">
                <plt-user-avatar v-bind="userInfo" :showName="false" :size="46"></plt-user-avatar>
              </div>
              <div class="user-info-content">
                <div class="user-info-name">
                  <plt-tooltip :content="userInfo.username">
                    <span>{{ userInfo.username }}</span>
                  </plt-tooltip>
                </div>
                <div class="user-info-role"></div>
              </div>
              <plt-icon class="icon-plt-rig_Light"></plt-icon>
            </div>
            <!-- 用户偏好 -->
            <div class="user-preference" @click.stop>
              <div class="user-preference__content">
                <span class="user-preference__title">深色模式</span>
                <span class="user-preference__description">降低暗光环境下的屏幕亮度</span>
              </div>
              <el-switch v-model="isDarkTheme" aria-label="切换深色模式"></el-switch>
            </div>
          </div>
          <!-- 平台 服务工具 -->
          <div class="admin-service-tools">
            <div class="admin-service-tools__item logout" @click="triggerLogout">退出登录</div>
          </div>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>

  <user-info-dialog
    v-if="userInfoDialog.isShow"
    v-model="userInfoDialog.isShow"
    :user-id="userInfo.id"
  ></user-info-dialog>
</template>
<script lang="ts" setup>
import UserInfoDialog from '@admin-web/views/layout/components/app-header/components/user-info-dialog/user-info-dialog.vue';

import { appAccessStore } from '@admin-web/stores/modules/app-access';
import { userAccessStore } from '@admin-web/stores/modules/user-access';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const appAccess = appAccessStore();
const userAccess = userAccessStore();
const userInfo = computed(() => ({
  id: userAccess.userInfo?.id || -1,
  avatar: userAccess.userInfo?.avatar || '',
  username: userAccess.userInfo?.nickname || '',
  showName: true,
}));
const isDarkTheme = computed({
  get: () => appAccess.theme === 'dark',
  set: value => appAccess.setTheme(value ? 'dark' : 'light'),
});

const userInfoDialog = ref({
  isShow: false,
});
/** 打开用户信息弹窗 */
const openUserInfoDialog = () => {
  userInfoDialog.value.isShow = true;
};

const triggerLogout = async () => {
  console.log('logout');
  await userAccess.logoutServer();
  router.push('/login');
};
</script>

<style lang="scss" scoped>
.user-avatar-button {
  &__trigger {
    display: flex;
    align-items: center;
    padding: var(--plt-padding-s) var(--plt-padding-m);
    border-radius: var(--plt-radius-s);
    cursor: pointer;
    transition: background-color 0.2s ease;

    &:hover {
      background-color: var(--plt-color-hover);
    }
  }
}

.user {
  .user-info,
  .user-preference {
    display: flex;
    align-items: center;
    padding: var(--plt-padding-m);
  }

  .user-info {
    justify-content: space-between;
    border-bottom: 1px solid var(--plt-color-border-light);
    cursor: pointer;

    &:hover {
      background-color: var(--plt-color-hover);
    }

    .user-info-avatar {
      margin-right: var(--plt-margin-m);
    }

    .user-info-content {
      flex: 1;
      min-width: 0;
      height: 100%;
    }

    .user-info-name {
      color: var(--plt-color-text-primary);
      font-weight: var(--plt-font-weight-medium);
    }

    .user-info-role,
    .icon-plt-rig_Light {
      color: var(--plt-color-text-secondary);
    }
  }

  .user-preference {
    justify-content: space-between;
    border-bottom: 1px solid var(--plt-color-border-light);
    gap: var(--plt-margin-l);

    &__content {
      display: flex;
      flex: 1;
      min-width: 0;
      flex-direction: column;
      gap: var(--plt-margin-xs);
    }

    &__title {
      color: var(--plt-color-text-primary);
    }

    &__description {
      color: var(--plt-color-text-secondary);
      font-size: var(--plt-font-size-xxs);
    }
  }
}

.admin-service-tools {
  border-bottom: 1px solid var(--plt-color-border-light);
  .admin-service-tools__item {
    height: 42px;
    font-size: var(--plt-font-size-xs);
    display: flex;
    align-items: center;
    padding: var(--plt-padding-m);
    cursor: pointer;
  }
  .admin-service-tools__item:hover {
    color: var(--plt-color-primary);
    background-color: var(--plt-color-hover);
  }
}

:global(.user-dropdown-menu) {
  width: 300px;
  border-color: var(--plt-color-border-light) !important;
  border-radius: var(--plt-radius-m) !important;
  background-color: var(--plt-color-bg-elevated) !important;
  box-shadow: var(--plt-shadow-popup) !important;
}

:global(.user-dropdown-menu .el-dropdown-menu) {
  padding: 0;
  border-radius: var(--plt-radius-m);
  background-color: var(--plt-color-bg-elevated);
}
</style>
