import { format, MathType } from 'mathjs';
// import { isFinite } from 'lodash';

const isFinite = (val: number | string) => {
    return Number.isFinite(Number(val));
};

/**
 *	按照精确度格式化数字(主要用于小数解决双精度问题)
 * @param val 需要格式化的值
 * @param precision 最大精确度
 * @returns
 */
export const numberFormatForDouble = (val: MathType, precision = 14): number => {
    return +format(val, { precision });
};

/**
 * 判断是不是有限数字
 * @param val 值
 * @returns
 */
export const isFiniteNumber = (val: number | string) => {
    return isFinite(Number(val));
};

/**
 * 截取百分比
 * @param value 值
 * @param min 最小值
 * @param max 最大值
 * @returns
 */
export const clampPercent = (value: number, min = 0, max = 100) => {
    return Math.min(max, Math.max(min, value));
};

/**
 * 截取数字
 * @param value 值
 * @returns
 */
export const roundNumber = (value: number) => {
    return Math.round(value * 10000) / 10000;
};
