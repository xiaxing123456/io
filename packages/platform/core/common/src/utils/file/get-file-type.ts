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
export const formatFileSize = (size: number) => {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    if (size < 1024 * 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`;
    return `${(size / 1024 / 1024 / 1024).toFixed(1)} GB`;
};

/** 获取文件名 */
export const getFileName = (fullName: string) => {
    if (!fullName) return '';
    const lastDotIndex = fullName.lastIndexOf('.');
    // 若有点且不是首位（避免隐藏文件被误切），则返回点前部分；否则返回整个名称
    if (lastDotIndex > 0) {
        return fullName.substring(0, lastDotIndex);
    }
    return fullName;
};
