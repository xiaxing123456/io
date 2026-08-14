import type {
  SubjectMenuPermissionVo,
  UpdateSubjectMenuPermissionDto,
} from '@admin-web/apis/power-managemement/index.type';
import type { UserMenuVo } from '@admin-web/apis/sys-menu/index.type';
import type { PltColumn, PltGridProps } from '@io-platform/core-ui/src/types/plt-grid/plt-grid';
import type { Ref } from 'vue';

import {
  getPermissionListByMenuCode,
  updateMenuPermission,
} from '@admin-web/apis/power-managemement';
import { useApi } from '@admin-web/composables/use-api';
import { userAccessStore } from '@admin-web/stores/modules/user-access';
import { hasAllPermissions } from '@io-platform/core-common';
import { debounce } from 'lodash';
import { ref, watch } from 'vue';

export const useGrid = ({ selectNode }: { selectNode: Ref<UserMenuVo | undefined> }) => {
  const userAccess = userAccessStore();

  const powerContainerRef = ref();
  const pltGridRef = ref();
  const selectedList = ref<SubjectMenuPermissionVo[]>([]);
  const pltGridOption = ref<PltGridProps<SubjectMenuPermissionVo>>({
    border: true,
    columns: [],
    data: [],
  });

  const initTable = debounce(
    useApi(
      async (menuCode: string) => {
        try {
          const { data } = await getPermissionListByMenuCode(menuCode);

          const columns: PltColumn[] = data.permissionList.map(item => ({
            field: item.permissionCode,
            title: item.permissionName,
            slots: {
              default: 'checkbox',
              header: 'header-checkbox',
            },
            params: item,
          }));
          columns.unshift({
            field: 'subjectName',
            title: '用户/角色',
          });
          pltGridOption.value.columns = columns;
          pltGridOption.value.data = data.subjectPermissionList;
        } catch (e) {
          logger.error(e);
        }
      },
      powerContainerRef,
      { showLoading: true, debounce: false }
    ).fetchResource,
    100
  );

  const handleSelectChange = ({ rows }: { rows: SubjectMenuPermissionVo[] }) => {
    selectedList.value = rows;
  };

  watch(
    () => selectNode.value,
    () => {
      if (selectNode?.value && selectNode?.value.menuCode) {
        initTable(selectNode?.value.menuCode);
      }
    },
    { deep: true }
  );

  /** 是否勾选 */
  const isColumnTick = (row: SubjectMenuPermissionVo, column: AnyObj) => {
    return hasAllPermissions(row.permissionMask, column.params.permissionValue);
  };

  /** 判断全部列是否勾选 */
  const isAllColumnTick = (column: AnyObj) => {
    if (pltGridOption.value.data.length === 0) return false;
    return pltGridOption.value.data.every(v => isColumnTick(v, column));
  };

  /** 判断全部列有部分勾选 */
  const isSomeColumnTick = (column: AnyObj) => {
    if (pltGridOption.value.data.length === 0) return false;
    return pltGridOption.value.data.some(v => isColumnTick(v, column));
  };

  /** 获取受权限层级影响的权限掩码 */
  const getAffectedPermissionMask = (val: boolean, column: AnyObj) => {
    const currentPermission = column.params;

    return pltGridOption.value.columns.reduce((permissionMask, item: AnyObj) => {
      const permission = item.params;
      if (!permission) return permissionMask;

      const isCurrentPermission = permission.id === currentPermission.id;
      const isAffectedPermission = val
        ? permission.permissionLevel < currentPermission.permissionLevel
        : permission.permissionLevel > currentPermission.permissionLevel;

      return isCurrentPermission || isAffectedPermission
        ? permissionMask | permission.permissionValue
        : permissionMask;
    }, 0);
  };

  /** 计算权限层级联动后的权限掩码 */
  const getPermissionMask = (val: boolean, row: SubjectMenuPermissionVo, column: AnyObj) => {
    const affectedPermissionMask = getAffectedPermissionMask(val, column);
    return val
      ? row.permissionMask | affectedPermissionMask
      : row.permissionMask & ~affectedPermissionMask;
  };

  /** 更新菜单权限 */
  const updatePermission = async (params: UpdateSubjectMenuPermissionDto[]) => {
    try {
      // 更新权限
      await updateMenuPermission(params);
    } catch (e) {
      logger.error(e);
      throw e;
    }
  };

  /** 勾选变更 */
  const handleChange = async (val: boolean, row: SubjectMenuPermissionVo, column: AnyObj) => {
    const originalPermissionMask = row.permissionMask;
    const permissionMask = getPermissionMask(val, row, column);
    if (permissionMask === originalPermissionMask) return;

    row.permissionMask = permissionMask;
    try {
      await updatePermission([{ id: row.id, permissionValue: permissionMask }]);
    } catch {
      row.permissionMask = originalPermissionMask;
    }
  };

  /** 列勾选变更 */
  const handleColumnChange = async (val: boolean, column: AnyObj) => {
    const changedRows = pltGridOption.value.data.reduce<
      { row: SubjectMenuPermissionVo; originalPermissionMask: number }[]
    >((result, row) => {
      const originalPermissionMask = row.permissionMask;
      const permissionMask = getPermissionMask(val, row, column);
      if (permissionMask === originalPermissionMask) return result;

      row.permissionMask = permissionMask;
      result.push({ row, originalPermissionMask });
      return result;
    }, []);
    if (changedRows.length === 0) return;

    try {
      await updatePermission(
        changedRows.map(({ row }) => ({
          id: row.id,
          permissionValue: row.permissionMask,
        }))
      );
    } catch {
      changedRows.forEach(({ row, originalPermissionMask }) => {
        row.permissionMask = originalPermissionMask;
      });
    }
  };

  return {
    powerContainerRef,
    pltGridRef,
    selectedList,
    pltGridOption,
    initTable,
    handleSelectChange,

    isColumnTick,
    isAllColumnTick,
    isSomeColumnTick,
    handleChange,
    handleColumnChange,
  };
};
