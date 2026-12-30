export interface PltImageCropperProps {
  /** 当前图片地址，确认裁剪后返回 data URL */
  modelValue?: string;
  /** 支持选择的图片 MIME 类型 */
  imgTypes?: string[];
  /** 裁剪区域宽高比，默认 1 */
  aspectRatio?: number;
  /** 上传预览区域的边长，单位为像素，默认 178 */
  size?: number;
}

export interface PltImageCropperResult {
  /** 裁剪结果的 data URL，可直接用于图片预览 */
  dataUrl: string;
  /** 裁剪结果的二进制数据 */
  blob: Blob;
  /** 使用原图片文件名生成的裁剪文件 */
  file: File;
}
