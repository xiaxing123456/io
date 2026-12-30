---
name: verify
summary: Verify admin-web runtime changes in a real browser
---

# Verify admin-web

1. Start the app from the repo root with `pnpm --filter @io-platform/admin-web dev`; if port 3000 is occupied, read Vite output for the selected port.
2. Open the reported URL with Chrome DevTools MCP and drive the real hash route.
3. Authenticated layout checks require a valid backend login. In a local verification-only browser, the Pinia key is `${VITE_NAMESPACE}-${VITE_VERSION}-dev-user-access`; inspect `env-var.ts` because missing `VITE_VERSION` currently yields `undefined` in the key.
4. For theme checks, use the avatar dropdown switch and capture both screenshots and computed values from `document.documentElement` for `data-plt-theme`, `data-vxe-ui-theme`, `class="dark"`, `--plt-*`, `--el-*`, and `--vxe-*`.
5. Reload after each theme change to verify `app-access` persistence. Check teleported Element poppers and VXE grid/menu in addition to the page shell.
6. Stop the dev server after capture. Vite may regenerate `packages/platform/admin-web/public/config.js`; inspect git status before finishing.
