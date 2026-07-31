declare global {
  type AnyObj = {
    [key: string]: any;
    [key: number]: any;
  };

  type Vo<T> = Promise<Result<T>>;

  interface Result<T> {
    success: boolean;
    message: string;
    data: T;
  }

  interface PageResult<T> {
    records: T[];
    total: number;
    start: number;
    limit: number;
  }

  /** 查询参数 */
  interface QueryRequest {
    start: number;
    limit: number;
    keyword?: string;
    andList?: string[];
    orList?: string[];
    orders: { name: string; order: 'desc' | 'asc' }[];
  }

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
