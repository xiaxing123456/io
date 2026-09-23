declare global {
  type AnyObj = {
    [key: string]: any;
    [key: number]: any;
  };

  interface BaseEntity {
    /** 唯一标识 */
    id: number;
    /** 创建时间 */
    createTime: string;
    /** 更新时间 */
    updateTime: string;
    isDeleted: number;
  }

  interface GeneralEntity {
    /** 唯一标识 */
    id: number;
    /** 创建时间 */
    createTime: string;
    /** 更新时间 */
    updateTime: string;
  }

  type Vo<T = null> = Promise<Result<T>>;

  interface Result<T> {
    success: boolean;
    message: string;
    data: T;
    code: BusinessStatusCode;
  }

  interface PageResult<T> {
    records: T[];
    total: number;
    start: number;
    limit: number;
  }

  interface ErrorResult {
    data: AnyObj;
  }

  interface QueryCondition {
    key: string;
    operator: string;
    value: string[] | string;
  }

  /** 查询参数 */
  interface QueryRequest {
    start: number;
    limit: number;
    keyword?: string;
    andList?: QueryCondition[];
    orList?: QueryCondition[];
    orders?: { name: string; order: 'desc' | 'asc' }[];
  }

  // ========================= 文件开始 ====================================
  /** 文件信息 */
  interface FileItem {
    name: string;
    uid?: number;
    size: number;
    raw: File;
  }

  // ========================= 文件结束 ====================================

  const logger: {
    log: (...args: any[]) => void;
    info: (...args: any[]) => void;
    warn: (...args: any[]) => void;
    error: (...args: any[]) => void;
  };

  interface Window {
    logger: logger;
    /** 系统代理，挂载到全局，给其他插件使用 */
    DMS_PIMC_PROXY: {
      baseUrl?: string;
      isDev?: boolean;
    };
    spread: GC.Spread.Sheets.Workbook;
    GC: typeof GC;
  }
}
export {};
