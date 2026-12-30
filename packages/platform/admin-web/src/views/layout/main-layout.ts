import { appAccessStore } from '@admin-web/stores/modules/app-access';
import { userAccessStore } from '@admin-web/stores/modules/user-access';
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

export const mainLayout = () => {
  const route = useRoute();
  const appAccess = appAccessStore();
  const userAccess = userAccessStore();

  /** 主页面布局 */
  const layoutMainList = ref([
    { key: 'nav', slot: 'nav', width: 260, minWidth: 80, maxWidth: 400 },
    { key: 'main', slot: 'main' },
  ]);

  /** 是否可访问 */
  const isAccessible = computed(() => userAccess.menuPermissionStatus.accessible);
  /** 刷新时临时排除的页面名称 */
  const refreshingViewName = ref('');
  /** 页签对应的页面缓存名称 */
  const cachedViewNames = computed(() =>
    userAccess.userTabs.map(item => item.name).filter(name => name !== refreshingViewName.value)
  );
  /** 页面刷新版本，避免刷新当前页时改变其他页签的缓存 key */
  const viewRenderKeys = ref<Record<string, number>>({});
  /** 页面渲染 key */
  const pageRenderKey = computed(() => {
    const viewName = typeof route.name === 'string' ? route.name : '';
    return `${route.fullPath}:${viewRenderKeys.value[viewName] ?? 0}`;
  });

  watch(
    () => appAccess.pageKey,
    async pageKey => {
      if (typeof route.name !== 'string') return;
      refreshingViewName.value = route.name;
      viewRenderKeys.value = { ...viewRenderKeys.value, [route.name]: pageKey };
      await nextTick();
      refreshingViewName.value = '';
    }
  );

  return { layoutMainList, isAccessible, cachedViewNames, pageRenderKey };
};
