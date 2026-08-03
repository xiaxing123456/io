import { userAccessStore } from '@admin-web/stores/modules/user-access';
import { computed, onMounted, ref } from 'vue';

export const mainLayout = () => {
  const userAccess = userAccessStore();

  /** 主页面布局 */
  const layoutMainList = ref([
    { key: 'nav', slot: 'nav', width: 260, minWidth: 80, maxWidth: 400 },
    { key: 'main', slot: 'main' },
  ]);

  /** 是否可访问 */
  const isAccessible = computed(() => userAccess.menuPermissionStatus.accessible);
  onMounted(() => {});
  return { layoutMainList, isAccessible };
};
