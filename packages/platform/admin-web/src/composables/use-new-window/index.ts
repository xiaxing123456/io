import { router } from '@admin-web/router';
import { ref } from 'vue';
import { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router';

export enum ModuleTypeEnum {
  Max = 'max',
  Midle = 'midle',
  Min = 'min',
  Full = 'full',
}

export interface WindowFeaturesOptions {
  width?: number;
  height?: number;
  top?: number;
  left?: number;
  /** 标签名称 document.title */
  windowTitle?: string;
  /** 模式，ui规范有三个尺寸 */
  model?: ModuleTypeEnum;
  /** vue-route 第一个参数的配置项 */
  routeTo?: RouteLocationRaw;
  /** vue-route 第二个参数的配置项 */
  currentLocation?: RouteLocationNormalizedLoaded;
  /** // * 忽略记录窗口状态，统计分析中心、ETL等插件会有打开窗口个性化要求，切换/刷新父级路由时，不需要关闭打开的窗口
   *  普通路由页面刷新时（非浏览器标签页路由）会根据 useRecordWindowState 中的 hasRecordWindow 判断是否需要关闭通过当前窗口打开的子浏览器窗口
   */
  isIgnoreRecordWindow?: boolean;
  isNewTab?: boolean; // 可选参数，true: 新标签页窗口，false: url弹出层窗口，默认false
}

/**
 * 获取windows.open的样式配置信息
 * @param value windows.open的size配置信息
 * @returns
 */
export const getWindowSizeOptions = ({
  width,
  height,
  top,
  left,
  model,
}: WindowFeaturesOptions) => {
  let iWidth = 0;
  let iHeight = 0;
  const {
    availTop, // 返回浏览器可用空间左边距离屏幕（系统桌面）左边界的距离。
    availLeft, // 返回浏览器可用空间左边距离屏幕（系统桌面）左边界的距离。
    availHeight, // 浏览器在显示屏上的可用高度，即当前屏幕高度
    availWidth, // 浏览器在显示屏上的可用宽度，即当前屏幕宽度
  } = window.screen;

  if (model) {
    switch (model) {
      case 'min':
        iWidth = 320;
        iHeight = 400;
        break;
      case 'midle':
        iWidth = 800;
        iHeight = 560;
        break;
      case 'max':
        iWidth = availWidth * 0.7;
        iHeight = availHeight * 0.7;
        break;
      case 'full':
        iWidth = availWidth - 10;
        iHeight = availHeight - 50;
        break;
      default:
        break;
    }
  }

  if (width) {
    iWidth = width;
  }

  if (height) {
    iHeight = height;
  }

  let iTop = top || (availHeight - iHeight) / 2;
  let iLeft = left || (availWidth - iWidth) / 2;
  if (navigator.userAgent.indexOf('Chrome') !== -1) {
    // 兼容chrome的bug
    iTop += availTop; // 距顶偏移值
    iLeft += availLeft; // 距左偏移值
  }
  return {
    iWidth,
    iHeight,
    iTop,
    iLeft,
    value: `width=${iWidth}, height=${iHeight}, left=${iLeft}, top=${iTop}`,
  };
};

/**
 * 使用内部(当前单页面)链接
 * @returns
 */
export const useNewWindow = () => {
  const isClose = ref(false);

  /** 当前打开窗口的实例 */
  const newIndow = ref<Window | null>();

  /**
   * 使用内部(当前单页面)链接
   * @param path 单页面路径
   * @param name	新窗口名称
   * @param param 配置项
   * @returns
   */
  const openNewWindow = (
    path: string,
    name: string,
    {
      routeTo,
      currentLocation,
      width,
      height,
      top,
      left,
      model,
      isNewTab = false,
    }: WindowFeaturesOptions
  ) => {
    const $_routeTo = routeTo ?? {};

    ($_routeTo as AnyObj).query = { ...($_routeTo as AnyObj).query };

    const { href } = router.resolve(
      {
        path,
        ...($_routeTo as AnyObj),
      },
      currentLocation
    );

    /**
     * edge浏览器会自动打开【翻译】功能，在进入页面直接点击打开新的独立弹框时，会触发【翻译】的关闭，同时聚焦到旧的窗口，需要添加延迟150ms，否则会出现打开后又聚焦到旧窗口的问题。
     */
    const isEdge = /Edg/.test(navigator.userAgent);

    setTimeout(
      () => {
        newIndow.value = window.open(
          href,
          name,
          isNewTab ? '' : getWindowSizeOptions({ width, height, top, left, model }).value
        );

        if (newIndow.value) {
          const $_newIndow = newIndow.value;
          $_newIndow.onload = () => {
            isClose.value = false;

            $_newIndow.addEventListener('unload', () => {
              isClose.value = true;
              newIndow.value = null;
            });
          };
        }
      },
      isEdge ? 150 : 0
    );
  };

  return {
    openNewWindow,
    newIndow,
    isClose,
  };
};

/**
 * 使用外部链接
 * @param href
 * @param name
 * @param params window.open 配置项
 * @returns
 */
export const useNewExternalWindow = () => {
  /** 当前打开窗口的实例 */
  const newIndow = ref<Window | null>();
  /** 打开外部链接 */
  const openNewWindow = (
    href: string,
    name: string,
    { width, height, top, left, model, isNewTab = false }: WindowFeaturesOptions = {
      model: ModuleTypeEnum.Min,
    }
  ) => {
    const targetWindow = window.open(
      href,
      name,
      isNewTab ? '' : getWindowSizeOptions({ width, height, top, left, model }).value
    );

    if (targetWindow) {
      targetWindow.opener = null;
    }
  };
  return {
    newIndow,
    openNewWindow,
  };
};
