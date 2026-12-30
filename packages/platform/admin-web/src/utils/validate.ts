/**
 * 返回字符串长度，中文占3位
 */
export const utf8StriongLen = (val: string) => {
  let str_len = 0;
  for (let i = 0; i < val.length; i++) {
    if (val.charCodeAt(i) < 256) {
      str_len++;
    } else {
      let str = val.charAt(i);
      let pat2 = /[\u4e00-\u9fa5\uFE30-\uFFA0]/g;
      let str_match_pat2 = str.match(pat2);
      if (str_match_pat2) {
        str_len = str_len + 3;
      } else {
        //非英文又不是中文和部分中文字符的接收不到的统一变成2
        str_len = str_len + 2;
      }
    }
  }
  return str_len;
};

/**
 * 判断值是否为空
 *
 * 空值：null、undefined、空字符串、空数组、纯空对象
 * 非空：boolean、number、function、Date、Map、Set、类实例等
 */
export const validateNull = (val: any): boolean => {
  if (val === null || val === undefined || val === '') {
    return true;
  }

  if (Array.isArray(val)) {
    return val.length === 0;
  }

  if (typeof val === 'object' && Object.getPrototypeOf(val) === Object.prototype) {
    return Object.keys(val).length === 0;
  }

  return false;
};

/**
 * 验证数字
 * @param val
 * @returns
 * true: 数字
 * false: 非数字
 */
export const validatorNumber = (val: any): boolean => {
  let numReg = /^[0-9]*$/;
  const numRe = new RegExp(numReg);
  if (!numRe.test(val)) {
    return false;
  }

  return true;
};
