/**
 * 获取文件类型
 * @description 用于文件上传时前端判断后缀名是否符合要求（如：图标库上传svg）
 * @param filePath 文件名称
 * @returns 文件后缀名（小写）
 */
export const getFileType = (filePath: string) => {
    const startIndex = filePath.lastIndexOf('.');
    if (startIndex !== -1) return filePath.substring(startIndex + 1, filePath.length).toLowerCase();
    return '';
};

/** 换算文件大小单位 */
export const formatFileSize = (filesize: number) => {
    if (!filesize || filesize <= 1024) {
        return '1.0 KB';
    }
    let size: string | number = String(filesize / 1024)?.replace(/([0-9]+.[0-9]{1})[0-9]*/, '$1'); // 直接截断，不四舍五入
    size = Number(size);
    // 必须保留一位小数
    if (!String(size).includes('.')) {
        size = size.toFixed(1);
    }
    return `${size.toLocaleString('en-US')} KB`;
};

/** 获取文件名 */
export const getFileName = (filePath: string) => {
    const startIndex = filePath.lastIndexOf('/');
    if (startIndex !== -1) return filePath.substring(startIndex + 1, filePath.length);
    return '';
};
