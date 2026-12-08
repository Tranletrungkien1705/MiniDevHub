# Mobile Responsive Dev Standard (All 36 + 2 New Web Apps)

## Target Breakpoints
- **Desktop**: `1440×900` (`scrollWidth <= clientWidth`)
- **Tablet**: `768×1024` (`scrollWidth <= clientWidth`)
- **Mobile (Phone)**: `390×844` (iPhone 14/15) & `375×812` (`scrollWidth <= clientWidth`, `isMobile: true`, `hasTouch: true`)

## Mandatory 6-Point Mobile Retrofit Checklist (Per App)
1. **Viewport Meta**: `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />` in `clientapp/index.html`.
2. **Slide-Over Drawer Sidebar (`<= 1024px`)**:
   - Add mobile drawer state (`mobileNavOpen`) + hamburger toggle button (`☰`, `aria-label="Mở menu"`, `40×40px`) in topbar (visible at `<= 1024px`).
   - At `<= 1024px`, sidebar switches to `position: fixed; top: 0; left: 0; bottom: 0; width: min(290px, 84vw); z-index: 1200; transform: translateX(-100%); transition: transform 0.22s ease;` and `.mobile-open { transform: translateX(0); }`.
   - Render dark backdrop `.mobile-nav-backdrop` (`position: fixed; inset: 0; background: rgba(15,23,42,.5); z-index: 1190;`) when open; clicking backdrop or any nav link automatically closes the drawer.
3. **Topbar & Subbar Responsive Layout (`<= 768px`)**:
   - Prevent topbar overflow: allow `.topbar` / `.vc-topbar` to wrap cleanly or place top nav tabs in a smooth horizontally-scrollable pill strip (`overflow-x: auto; scrollbar-width: none; max-width: 100%`) while keeping brand + hamburger + primary actions clean and unclipped.
   - Keep `Xuất Excel (.xlsx)`, `In / Tải PDF` (and `XML TT78 / Hilo`) visible and tappable (`min-height: 36px`, `flex-wrap: wrap`, `gap: 6px`).
4. **Fluid Grids, Cards & Charts (`<= 768px`)**:
   - All multi-column KPI/card grids (`grid-4`, `grid-3`, `grid-2`, `grid-template-columns: repeat(...)`) collapse to `1fr` (or `repeat(2, minmax(0, 1fr))` for compact KPI tiles) at `<= 768px`, and `1fr` at `<= 480px`.
   - All main containers have `min-width: 0; max-width: 100%; overflow-x: clip;` so flex/grid children NEVER push `documentElement.scrollWidth > clientWidth`.
   - All SVG charts use `width: 100%; max-width: 100%; height: auto;` with proper `viewBox`.
5. **Contained Table Horizontal Scroll**:
   - Every `<table>` sits inside a `.table-wrap` / `.table-responsive` (`width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch;`) with `white-space: nowrap` on key code/amount cells so tables stay readable without pushing page width past `390px`.
6. **Touch-Friendly Modals & Forms (`<= 768px`)**:
   - Modals: `width: calc(100vw - 24px); max-width: calc(100vw - 24px); max-height: 90dvh; overflow-y: auto; margin: 12px;`.
   - Multi-column form rows collapse to `grid-template-columns: 1fr`.
   - Inputs/selects/textareas use `font-size: 16px` on mobile to prevent iOS Safari forced zoom, and buttons have `min-height: 38px`.

## Live Chrome Mobile Verification Gate
- Run Playwright Headless Chrome with `{ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }` on ALL 36+ live Render URLs:
  - Assert `document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`
  - Assert hamburger button opens drawer cleanly without JS error
  - Assert `0 pageerror`, `0 console.error`, `0 HTTP >= 400`
  - Capture screenshots and inspect visually via `read_file`.
