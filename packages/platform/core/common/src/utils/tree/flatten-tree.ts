/**
 * 一维平铺树节点过滤配置。
 */
export interface FilterNodeOptions {
    /** 节点 id 的字段名。 */
    idKey?: string;
    /** 父节点 id 的字段名。 */
    parentIdKey?: string;
}

/**
 * 从一维平铺树中移除指定节点及其所有子节点。
 *
 * @param tree 一维平铺树数组
 * @param ids 需要移除的节点 id
 * @param options 节点 id 和父节点 id 的字段配置
 * @returns 过滤后的新数组，不会修改源数组
 */
export const filterFlattenNode = <T extends object>(
    tree: readonly T[],
    ids: readonly unknown[],
    { idKey = 'id', parentIdKey = 'parentId' }: FilterNodeOptions = {}
): T[] => {
    if (!tree.length || !ids.length) return [...tree];

    const childrenByParentId = new Map<unknown, unknown[]>();

    tree.forEach(node => {
        const nodeId = Reflect.get(node, idKey);
        const parentId = Reflect.get(node, parentIdKey);
        const children = childrenByParentId.get(parentId);

        if (children) {
            children.push(nodeId);
        } else {
            childrenByParentId.set(parentId, [nodeId]);
        }
    });

    const filteredIds = new Set(ids);
    const pendingParentIds = [...filteredIds];

    while (pendingParentIds.length) {
        const parentId = pendingParentIds.pop();
        const childIds = childrenByParentId.get(parentId);

        childIds?.forEach(childId => {
            if (filteredIds.has(childId)) return;

            filteredIds.add(childId);
            pendingParentIds.push(childId);
        });
    }

    return tree.filter(node => !filteredIds.has(Reflect.get(node, idKey)));
};
