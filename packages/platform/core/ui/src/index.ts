import './styles/index.scss';

import pltCommonComponents from './components';

export const platformUIComponents = [...pltCommonComponents];

export * from './components';
export { PltLoading } from './components/plt-loading';
export * from './enums';
export type * from './types';
export * from './locale';
export * from './plugin';
export * from './theme';
