# Vijay Store & Nithish Mavu Mill — Offline POS Billing

A 100% free, offline-first bilingual (**Tamil + English**) POS Billing Web App built with **React**, **TypeScript**, **Tailwind CSS v4**, and **Dexie.js (IndexedDB)**.

## Shop Details
- **Business Name:** Vijay Store & Nithish Mavu Mill (விஜய் ஸ்டோர் & நித்தீஷ் மாவு மில்)
- **Address:** 161, SH58, Walajabad - 631605
- **Phone:** 9994915349

## Key Features
- **Offline-First Storage:** All bills and daily settings persist locally in IndexedDB — works even with zero internet.
- **Chilli Masala Kits (14 Items Each):** One-click **1/2 kg**, **1 kg**, and **2 kg** kits with **replace-on-switch** behavior (never duplicates kits).
- **Dynamic Red Chilli (`மிளகாய்`) Rate Dropdown:** Switch between `₹350 / ₹380 / ₹400 / ₹450` per kg from either the top bar or directly on the bill row.
- **Asafoetida (`பெருங்காயம்`) Size Dropdown:** Switch between `Small (₹16)`, `Medium (₹42)`, and `Big (₹100)` right in the bill table.
- **Smart Quantity Steppers (`−` / `+`):** Edit or step any item quantity (e.g. `1/2 kg` → `1 kg`, `100g` → `200g`, `1 pkt` → `2 pkt`) and the `₹` amount updates automatically.
- **Nithish Mavu Mill Grinding Calculator (`அரவை கூலி`):** Quick fixed rates for Chilli powder (`₹50/kg`), Seeyakai (`₹125/kg`), and Mavu/Flour (`₹20/kg`) with confirmation popup.
- **Confirmation Popups & Top Toast Banner:** Safety confirmation dialogs before Print (`80mm`), WhatsApp share, Save & New Bill, and Mill grinding additions, plus a prominent bilingual green toast after saving.
- **80mm Thermal Receipt Print (`Ctrl+P`) & WhatsApp Share:** Auto-generated daily Token `#1, #2, #3...` with bilingual itemized receipts.
- **Sales Reports (`விற்பனை கணக்கு`):**
  - Today's summary cards (Total Billed, Bills Count, Store vs. Mill split, Cash / UPI / Credit breakdown)
  - Daily Breakdown with date picker, search, **Export Daily Excel/CSV**, and **password-protected bill delete**
  - Monthly Summary with stacked bar chart, day-by-day table, and **Export Monthly Excel/CSV** (UTF-8 BOM for Tamil support in Microsoft Excel)
- **JSON Backup & Restore (Google Drive Sync):** Download `vijay-store-backup-YYYY-MM-DD.json` into your local Google Drive synced folder; restore safely with **Merge** (duplicate-safe) or password-protected **Replace All Data**.

## Keyboard Shortcuts
| Shortcut | Action |
| --- | --- |
| `Alt+1` / `Alt+2` / `Alt+3` | Load / switch `1/2 kg`, `1 kg`, `2 kg` Chilli Masala Kit |
| `Enter` | Add grinding charge / custom item / confirm modal |
| `Esc` | Cancel confirmation popup |
| `Ctrl+P` | Print 80mm thermal receipt (with confirmation) |

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
npm run preview
```

## Notes
- Because this app runs 100% locally in the browser with no backend server, the delete password (`ADMIN_DELETE_PASSWORD` in `src/data/catalog.ts`) is a counter-safety lock against accidental deletion rather than server-side authentication.
- If you push this repository to GitHub, **keep the repository Private** if you don't want your shop phone number or password value publicly visible.
- Never commit exported `vijay-store-backup-*.json` or `.csv` files (already excluded in `.gitignore`).
