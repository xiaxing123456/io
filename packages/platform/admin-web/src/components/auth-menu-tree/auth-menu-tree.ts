import type { UserMenuVo } from '@admin-web/apis/sys-menu/index.type';
import type { PltTreeProps } from '@io-platform/core-ui/src';

import { getAuthMenuTree } from '@admin-web/apis/power-managemement';
import { useApi } from '@admin-web/composables/use-api';
import { MenuStatus } from '@admin-web/enums/global.enum';
import { nextTick, ref } from 'vue';

const sysMenuList: UserMenuVo[] = [
  {
    id: 10000,
    parentId: null,
    menuName: '管理模式',
    menuCode: '',
    path: '',
    menuSvgId: '',
    navigationType: MenuStatus.CompanyManagement,
    menuSort: 0,
    permissionMask: 0,
    permissionCodes: [],
    children: [],
  },
  {
    id: 20000,
    parentId: null,
    menuName: '用户模式',
    menuCode: '',
    path: '',
    menuSvgId: '',
    navigationType: MenuStatus.CompanyPerson,
    menuSort: 0,
    permissionMask: 0,
    permissionCodes: [],
    children: [],
  },
];

export const authMenuTree = () => {
  const authMenuTreeRef = ref();
  const treeRef = ref();
  const selectNode = ref<UserMenuVo>();
  const treeOptions = ref<PltTreeProps<UserMenuVo>>({
    titleField: 'menuName',
    keyField: 'id',
    parentField: 'parentId',
    data: [],
    expandAll: true,
    expandNodeKeys: [sysMenuList[0].id],
    nodeConfig: {
      currentMethod({ node }) {
        return !node.children.length;
      },
    },
  });

  /** 选中节点 */
  const handleCurrentChange = ({ node }: { node: UserMenuVo }) => {
    selectNode.value = node;
  };

  /** 初始化树 */
  const initTree = useApi(async () => {
    try {
      const { data } = await getAuthMenuTree();
      const menuList: UserMenuVo[] = sysMenuList.map(item => ({ ...item, children: [] }));

      treeOptions.value.data = data.reduce((acc, item) => {
        const index = item.navigationType === MenuStatus.CompanyManagement ? 0 : 1;
        item.parentId = acc[index].id;
        acc[index].children.push(item);
        return acc;
      }, menuList);
      selectNode.value = menuList[0].children[0] || menuList[0];
      await nextTick();
      await treeRef.value?.pltTreeRef?.setCurrentNode(selectNode.value);
    } catch (e) {
      logger.error(e);
    }
  }, authMenuTreeRef).fetchResource;

  const searchVal = ref('');
  const handleSearch = () => {};
  return {
    authMenuTreeRef,
    treeRef,
    treeOptions,
    selectNode,
    handleCurrentChange,
    initTree,

    searchVal,
    handleSearch,
  };
};
