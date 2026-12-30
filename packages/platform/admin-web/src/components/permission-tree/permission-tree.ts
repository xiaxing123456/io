import type { RoleMenuPermission } from '@admin-web/apis/company-role/index.type';
import type {
  MenuPermissionConfigNode,
  PermissionTreeCheckboxChangeParams,
  PermissionTreeEmit,
  PermissionTreeProps,
} from '@admin-web/components/permission-tree/permission-tree.type';
import type { PltTreeProps } from '@io-platform/core-ui/src';

import { getPermissionConfigByMenuCode } from '@admin-web/apis/power-managemement';
import { useApi } from '@admin-web/composables/use-api';
import { t } from '@admin-web/i18n';
import { hasAllPermissions } from '@io-platform/core-common';
import { debounce } from 'lodash';
import { nextTick, ref, shallowRef, watch } from 'vue';

const ALL_PERMISSION_NODE_ID = -1;
const ALL_PERMISSION_CODE = '$all';

export const permissionTree = (props: PermissionTreeProps, emits: PermissionTreeEmit) => {
  const permissionTreeContainerRef = ref<HTMLElement>(document.body);
  const permissionTreeRef = ref();
  const permissionTreeOptions = shallowRef<PltTreeProps<MenuPermissionConfigNode>>({
    titleField: 'permissionName',
    keyField: 'id',
    parentField: 'parentId',
    showCheckbox: true,
    data: [],
    expandAll: true,
  });
  /** 当前菜单权限树菜单编码 */
  let currentMenuCode = '';
  /** 权限树配置缓存 menuCode -> 配置 */
  const permissionConfigCache = new Map<string, MenuPermissionConfigNode[]>();
  /** 菜单权限映射 menuCode -> permissionValue */
  const menuPermissionMap = new Map<string, number>();

  /** 同步外部菜单权限数据 */
  const syncMenuPermissionMap = (menuPermissions: RoleMenuPermission[]) => {
    menuPermissionMap.clear();
    menuPermissions.forEach(item => {
      menuPermissionMap.set(item.menuCode, item.permissionMask);
    });
  };

  /** 获取权限树配置 */
  const getPermissionTree = async (menuCode: string): Promise<MenuPermissionConfigNode[]> => {
    const cachedPermissionTree = permissionConfigCache.get(menuCode);
    if (cachedPermissionTree) return cachedPermissionTree;

    try {
      const { data } = await getPermissionConfigByMenuCode(menuCode);
      const permissionList = data.map<MenuPermissionConfigNode>(item => ({
        ...item,
        parentId: ALL_PERMISSION_NODE_ID,
        children: [],
      }));
      const rootNode: MenuPermissionConfigNode = {
        id: ALL_PERMISSION_NODE_ID,
        parentId: null,
        permissionName: t('company_role.permission_all'), // 全部
        permissionCode: ALL_PERMISSION_CODE,
        permissionValue: 0,
        permissionLevel: 0,
        isVisiblePermission: 1,
        children: permissionList,
      };
      permissionConfigCache.set(menuCode, [rootNode]);
      return [rootNode];
    } catch (error) {
      logger.error(error);
      return [];
    }
  };

  /** 回显权限树勾选状态 */
  const setPermissionTreeCheckedKeys = async (
    menuCode: string,
    permissionTree: MenuPermissionConfigNode[]
  ) => {
    const treeInstance = permissionTreeRef.value?.pltTreeRef;
    if (!treeInstance) return;

    await treeInstance.clearCheckboxNode();

    const permissionMask = menuPermissionMap.get(menuCode) ?? 0;
    const checkedNodeKeys = (permissionTree[0]?.children ?? [])
      .filter(item => hasAllPermissions(permissionMask, item.permissionValue))
      .map(item => item.id);

    if (checkedNodeKeys.length > 0) await treeInstance.setCheckboxByNodeId(checkedNodeKeys, true);
  };

  /** 加载权限树 */
  const loadPermissionTree = debounce(
    useApi(
      async (menuCode: string) => {
        currentMenuCode = menuCode;
        const permissionTree = await getPermissionTree(menuCode);
        if (menuCode !== currentMenuCode) return;

        permissionTreeOptions.value.data = permissionTree;
        await nextTick();

        const treeInstance = permissionTreeRef.value?.pltTreeRef;
        if (!treeInstance) return;

        treeInstance.reloadData(permissionTree);
        await setPermissionTreeCheckedKeys(menuCode, permissionTree);
      },
      permissionTreeContainerRef,
      {
        showLoading: true,
        debounce: false,
      }
    ).fetchResource,
    100
  );

  /** 获取层级联动后的权限掩码 */
  const getAffectedPermissionMask = (
    checked: boolean,
    currentPermission: MenuPermissionConfigNode,
    permissionList: MenuPermissionConfigNode[]
  ) => {
    return permissionList.reduce((permissionMask, permission) => {
      const isCurrentPermission = permission.id === currentPermission.id;
      const isAffectedPermission = checked
        ? permission.permissionLevel < currentPermission.permissionLevel
        : permission.permissionLevel > currentPermission.permissionLevel;

      return isCurrentPermission || isAffectedPermission
        ? permissionMask | permission.permissionValue
        : permissionMask;
    }, 0);
  };

  /** 计算权限层级联动后的权限掩码 */
  const getPermissionMask = (
    checked: boolean,
    currentPermission: MenuPermissionConfigNode,
    permissionList: MenuPermissionConfigNode[]
  ) => {
    // 1. 判断是否是“全部”节点
    if (currentPermission.id === ALL_PERMISSION_NODE_ID) {
      return checked
        ? permissionList.reduce(
            (permissionMask, permission) => permissionMask | permission.permissionValue,
            0
          )
        : 0;
    }

    // 2. 获取当前权限层级
    const currentPermissionMask = menuPermissionMap.get(currentMenuCode) ?? 0;
    const affectedPermissionMask = getAffectedPermissionMask(
      checked,
      currentPermission,
      permissionList
    );
    return checked
      ? currentPermissionMask | affectedPermissionMask
      : currentPermissionMask & ~affectedPermissionMask;
  };

  /** 权限树勾选变更 */
  const handlePermissionCheckboxChange = async (params: PermissionTreeCheckboxChangeParams) => {
    const permissionTree = permissionConfigCache.get(currentMenuCode);
    if (!permissionTree) return;

    const { node, checked } = params;
    const permissionMask = getPermissionMask(checked, node, permissionTree[0]?.children ?? []);
    menuPermissionMap.set(currentMenuCode, permissionMask);
    await setPermissionTreeCheckedKeys(currentMenuCode, permissionTree);
    emits(
      'update:menuPermissions',
      Array.from(menuPermissionMap, ([menuCode, permissionMask]) => ({
        menuCode,
        permissionMask,
      }))
    );
  };

  watch(
    () => props.menuPermissions,
    menuPermissions => {
      syncMenuPermissionMap(menuPermissions);
      const permissionTree = permissionConfigCache.get(currentMenuCode);
      if (permissionTree) setPermissionTreeCheckedKeys(currentMenuCode, permissionTree);
    },
    { deep: true, immediate: true }
  );

  watch(
    () => props.menuCode,
    menuCode => {
      if (menuCode) loadPermissionTree(menuCode);
    },
    { immediate: true }
  );

  return {
    permissionTreeContainerRef,
    permissionTreeRef,
    permissionTreeOptions,
    handlePermissionCheckboxChange,
  };
};
