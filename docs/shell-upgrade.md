# App Shell Upgrade

| Area | Implementation |
|---|---|
| Shared shell | `components/AppShell.tsx` wraps `AppSidebar` and `AppHeader`; every workspace view renders through `AppShell`. |
| Desktop/mobile sidebar | `components/AppSidebar.tsx` provides 224/64px collapse, persistence, keyboard shortcut, mobile sheet, backdrop, focus trap, RTL mirroring, and close control. |
| Header | `components/AppHeader.tsx` provides breadcrumbs, notifications, language/theme/focus controls, primary action, and mobile avatar. |
| Primitives | `components/AppShell.tsx` exports `SkipToContent`, `SidebarNavItem`, `CollapseToggle`, `LanguageSwitcher`, `ThemeToggle`, `FocusModeToggle`, `ViewSwitcher`, and `Breadcrumb`; it also defines popover/menu/mobile primitives as shell exports. |
| Internationalization | `i18n/shell.en.json`, `i18n/shell.fr.json`, and `i18n/shell.ar.json`; runtime dictionaries are synchronized in `lib/i18n.ts`. |
| Persistence | `sb_collapsed`, `sb_focus`, `sb_lang`, `sb_theme`, `sb_test_panel`, and `sb_test_notif` use localStorage. |
| Theme bootstrap | `app/layout.tsx` applies the stored or OS dark preference before paint. |
| Test mode | Fixed native `<details>` panel is guarded by `NEXT_PUBLIC_ONBOARDING_TEST_MODE` or `ONBOARDING_TEST_MODE`. |
| Accessibility | Skip link, landmarks, focus trap, `aria-*` state, logical properties, and global focus-visible rings are included. |
| Testing | Shell acceptance scenarios are in `tests/shell.e2e.mjs`; visual snapshots are stored in `tests/visual/shell/`. |
