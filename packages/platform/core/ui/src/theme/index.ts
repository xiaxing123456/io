import { VxeUI } from 'vxe-pc-ui';

export enum PlatformTheme {
  Light = 'light',
  Dark = 'dark',
}

export type AppTheme = `${PlatformTheme}`;

export const setPlatformTheme = (theme: AppTheme) => {
  if (typeof document !== 'undefined') {
    const documentElement = document.documentElement;
    documentElement.dataset.pltTheme = theme;
    documentElement.classList.toggle('dark', theme === 'dark');
  }
  VxeUI.setTheme(theme);
};
