import type {
  VxeContextMenuDefines,
  VxeContextMenuPropTypes,
  VxeTreeConstructor,
  VxeTreeDefines,
  VxeTreePropTypes,
  VxeTreeProps,
} from 'vxe-pc-ui';

export interface PltTreeMenuConfig<T = Record<string, unknown>>
  extends Omit<VxeTreePropTypes.MenuConfig<T>, 'visibleMethod'> {
  visibleMethod?(params: {
    $tree: VxeTreeConstructor<T>;
    options: VxeContextMenuPropTypes.Options;
    node: T | null;
  }): boolean;
}

/** plt-tree 属性，保持与 vxe-tree 一致。 */
export type PltTreeProps<T = Record<string, unknown>> = Omit<VxeTreeProps<T>, 'menuConfig'> & {
  menuConfig?: PltTreeMenuConfig<T>;
};

/** plt-tree 右键菜单事件参数，支持在空白区域触发时没有节点。 */
export type PltTreeMenuClickEventParams<T = Record<string, unknown>> = Omit<
  VxeTreeDefines.MenuClickEventParams<T>,
  'node'
> & {
  node: T | null;
};

export type PltTreeNodeMenuEventParams<T = Record<string, unknown>> = Omit<
  VxeTreeDefines.NodeMenuEventParams<T>,
  'node'
> & {
  node: T | null;
};

export type PltTreeMenuOption =
  | VxeContextMenuDefines.MenuFirstOption
  | VxeContextMenuDefines.MenuChildOption;
