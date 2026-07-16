import type {
  MenuTreeOptions,
  TabBarListOptions,
} from '@admin-vue/stores/modules/admin-access/index.type';

export const useHelper = () => {
  /** 格式化菜单 url */
  const formatUrl = (node: MenuTreeOptions): MenuTreeOptions => {
    const { url } = node;
    const urlParams: Record<string, string> = {
      menuCode: node.menuCode,
      navigationType: `${node.navigationType}`,
    };
    const urlParamsString = new URLSearchParams(urlParams).toString();
    node.fullUrl = url ? `${url}?${urlParamsString}` : '';
    return node;
  };

  /**
   * 获取第一个可用的菜单
   * @param menus
   */
  const findFirstAvailableMenu = (menus: MenuTreeOptions[]): MenuTreeOptions | undefined => {
    for (const menu of menus) {
      if (menu.url) return menu;

      const child = findFirstAvailableMenu(menu.children || []);
      if (child) return child;
    }
  };

  /** 获取菜单 */
  const findMenuByUrl = (menus: MenuTreeOptions[], url?: string): MenuTreeOptions | undefined => {
    if (!url) return;

    for (const menu of menus) {
      if (menu.url === url) return menu;

      const child = findMenuByUrl(menu.children || [], url);
      if (child) return child;
    }
  };

  /**
   * 判断菜单是否存在
   * @param menus
   * @param url
   */
  const hasMenuByUrl = (menus: MenuTreeOptions[], url?: string): boolean => {
    if (!url) return true;

    return menus.some(menu => {
      if (menu.url === url) return true;
      return hasMenuByUrl(menu.children || [], url);
    });
  };

  /** 创建固定标签 */
  const createTabByMenu = (menu: MenuTreeOptions): TabBarListOptions => ({
    title: menu.menuName,
    path: menu.url,
    fullPath: menu.fullUrl,
    menuCode: menu.menuCode,
    navigationType: menu.navigationType,
    icon: menu.menuSvgId,
    affix: true,
    closable: false,
  });

  return {
    formatUrl,
    findFirstAvailableMenu,
    findMenuByUrl,
    createTabByMenu,
    hasMenuByUrl,
  };
};
