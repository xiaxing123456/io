/** 轮询间隔 */
export const FILE_WEB_PREVIEW_POLL_INTERVAL = 1500;
/** 会话到期前提前刷新时间 */
export const FILE_WEB_PREVIEW_RENEW_AHEAD_MS = 30_000;

/** 文件预览页面路由参数 */
export interface FilePreviewRouteQuery {
  fileEntryId: number;
  fileName: string;
}
