/** 检测值是否存在 */
const hasValue = (value: unknown) => {
  return value !== undefined && value !== null && value !== '';
};

/** 判断是否是有效的数字 */
const isValidNumber = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isFinite(value);
};

/** 解析样式大小 */
export const parseSize = (value?: number | string) => {
  // 值不存在时返回 undefined
  if (!hasValue(value)) return undefined;

  // 值是数字时返回 px 单位
  if (isValidNumber(value)) {
    return { type: 'px' as const, value };
  }

  // 值是字符串时尝试解析
  const stringValue = `${value}`.trim();
  if (!stringValue) return undefined;

  if (stringValue.endsWith('%')) {
    const percent = parseFloat(stringValue);
    return Number.isFinite(percent) ? { type: 'percent' as const, value: percent } : undefined;
  }

  if (stringValue.endsWith('px')) {
    const px = parseFloat(stringValue);
    return Number.isFinite(px) ? { type: 'px' as const, value: px } : undefined;
  }

  if (stringValue.endsWith('rem')) {
    const rem = parseFloat(stringValue);
    const rootFontSize =
      typeof document === 'undefined'
        ? 16
        : parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return Number.isFinite(rem) ? { type: 'px' as const, value: rem * rootFontSize } : undefined;
  }

  const px = parseFloat(stringValue);
  return Number.isFinite(px) ? { type: 'px' as const, value: px } : undefined;
};
