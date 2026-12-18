# Findings: JC8 Expense & Sales Statement (`image-1797423542796.jpg` & `JC8 (5).xlsx`)

## 1. Overview
Both files represent the **same Journey Cycle (JC-8) Expense & Secondary Sales Report** used by an **ISR (In-Store / Field Sales Representative)** based in **Aizawl (Headquarter)** under **Branch Kolkata**.  
Currently, the user prints a spreadsheet template and/or manually writes daily travel, allowance, call, and secondary sales figures by hand, leading to alignment drift, manual arithmetic errors, and repetitive copying of recurring fields (`HOS`, `AIZAWL`, consecutive dates, daily allowance `200`, etc.).

---

## 2. Findings from `JC8 (5).xlsx`
- **Workbook & Sheet**: Single worksheet named `JC2`, spanning **Rows 1–39** and **Columns A–S (19 columns)**.
- **Page & Print Setup**:
  - Orientation: **Landscape**
  - Paper Size: **Legal** (`paperSize="5"`, 8.5" × 14"), margins `0.7"` left/right, `0.75"` top/bottom.
  - Because `19` columns are squeezed onto one landscape page, several column headers wrap awkwardly or get clipped (e.g., `HOTEL` wraps as `HO / TEL`, `FOODING` as `FOOD / ING`, `NIGHT HALT` as `NIGH T HALT`, `DISTANCE UP\DOWN(KM)` clips in print).
- **Header Metadata (Rows 1–3)**:
  - `DESIGNATION - ISR`, `BRANCH - KOLKATA`, `MONTH-JC 8  2025-2026`
  - `HEADQUATER- AIZAWL`, `GRADE -`, `SALES CODE NO.-`, `FOR SO\SSO\PSR -`
  - Top-left cells (`A1:S1`, `A2:F2`, `A3:E3`) are blank merged regions (often used for employee name/code or left empty).
- **Daily Table (Rows 6–33 — 28 Days / 4-Week Cycle)**:
  - Dates are stored as Excel serial numbers (`46193` to `46220`, corresponding to `20.06.26` – `17.07.26`).
  - Columns:
    1. `MODE` (e.g., `HOS`)
    2. `DEPARTURE FROM` (e.g., `AIZAWL`)
    3. `DEPARTURE DATE` (`DD.MM.YY`)
    4. `TIMES IN HRS` (Departure)
    5. `ARRIVAL TO`
    6. `ARRIVAL DATE`
    7. `TIMES IN HRS` (Arrival)
    8. `DISTANCE UP\DOWN(KM)`
    9. `WORKED AT` (Locality/beat name, e.g., `Kulikawn`, `Ramhlun`, `Chanmari`, `Bawngkawn`, `Dawrpui`, `Khatla`, `Sunday`)
    10. `NIGHT HALT AT`
    11. `FOODING`
    12. `ALLOWENCE` (typically `200` on working days)
    13. `HOTEL`
    14. `STAT\ XEROX` (e.g., `300`)
    15. `OTHER MOBILE` (e.g., `500`)
    16. `TOTAL` (Row expense total = Fooding + Allowance + Hotel + Stat/Xerox + Other Mobile)
    17. `NO OF CALLS`
    18. `PRODUCTIVE CALL`
    19. `SECONDARY SALES`
- **Bugs & Inconsistencies Found in `JC8 (5).xlsx`**:
  1. **Broken `SUM` range in Row 34**: `Q34`, `R34`, and `S34` use `=SUM(Q6:Q25)`, `=SUM(R6:R25)`, and `=SUM(S6:S25)` — omitting rows `26` to `33` (the last 8 days of the cycle)! For example, `S26` (`7360.13`), `S29` (`8943.69`), `S30` (`10253.63`), and `S32` (`8379.77`) are excluded from `S34` (`90377.72`).
  2. **Hardcoded / Mismatched Grand Total (`O36`)**: `P35` calculates `=SUM(P6:P34)` = `4400`, whereas `O36` (`Grand Total`) is hardcoded to `5600` (mismatch of `1200`).
  3. **Manual Row Totals**: `P6:P33` (`TOTAL` per day) are hardcoded numbers rather than `=SUM(K6:O6)` formulas.
  4. **Floating-point artifacts**: Raw XML stores numbers like `9998.2800000000007` and `10253.629999999999`.
  5. **Tiny Row Height (`11.25pt`)**: Makes the printed table hard to write in by hand without crossing lines.

---

## 3. Findings from `image-1797423542796.jpg`
- **Document Type**: A printed blank/partially-filled version of the same template (with `MODE=HOS`, `FROM=AIZAWL`, and `DATE` pre-printed, and all other fields handwritten in blue pen).
- **Period**: **MONTH - JC-8 2026-2027** (handwritten), covering 28 days from **`10.10.26` to `6.11.26`**.
- **Handwritten Entries Observed**:
  - **Localities (`WORKED AT`)**: `Kulikawn`, `Bawngkawn`, `Khatla`, `Zemabawk`, `Bethlehem`, `Vaivakawn`, `Chanmari`, `Ramhlun`, `Dawrpui`.
  - **Expenses**:
    - Daily `ALLOWENCE`: `200` on active working days (`19` days × `200` = `3,800`).
    - `STAT\XEROX`: `300` (1 entry).
    - `OTHER MOBILE`: `500` (1 entry).
    - **Grand Total**: Handwritten `4600` (`3800 + 300 + 500 = 4600`), which matches the sum of daily totals.
  - **Calls & Sales**: Handwritten daily `NO OF CALLS` (approx. `18`–`38`), `PRODUCTIVE CALL` (approx. `12`–`23`), and `SECONDARY SALES` (approx. `6,926.41` – `11,738.84`).
- **Pain Points Visible in the Photo**:
  - Writing by hand into `11.25pt` rows causes numbers to drift across row boundaries (e.g., `Kulikawn` / `200` / `9453.59` visually shift between adjacent lines).
  - Pre-printed `DISTANCE` and `NIGHT HALT` headers are clipped because of narrow column widths.
  - Totals (`NO OF CALLS`, `PRODUCTIVE CALL`, `SECONDARY SALES`, and `Grand Total`) must be calculated manually with a calculator.
  - Footer boxes (`ASM Sign & Date`, `RSM Sign & Date`, `BCM Sign & Date`, `LEAVE AVAILED DURING THE MONTH`, `CUMULATIVE`, `DURING THE MONTH SALES`, `AS PER APPROVED PJP AMOUNT`) are left for final totals and physical signatures.

---

## 4. Recommended Solution & Tech Stack

### What Should Be Built
A **mobile-first, offline-capable web application** tailored for one person on her phone to enter daily fields effortlessly and immediately generate a **Legal-size Landscape printout** in **Excel (`.xlsx`)**, **PDF (`.pdf`)**, or direct **Browser Print**:
1. **Mobile-First Interactive Entry & Themes**:
   - **4 Selectable Aesthetic Themes**: *Blossom Rose* (default), *Lavender Mist*, *Sage Mint*, and *Peach Sunset* — keeping the official printed `.xlsx`/`.pdf` output crisp black-and-white.
   - **Touch-Friendly 28-Day Cards**: On mobile phones, each day appears as an expandable card with quick-tap locality chips (`Kulikawn`, `Bawngkawn`, `Khatla`, `Zemabawk`, `Bethlehem`, `Vaivakawn`, `Chanmari`, `Ramhlun`, `Dawrpui`, `Sunday`), numeric keypads (`16px` inputs to avoid iOS zoom), `Copy Prev`, `Next Day →`, and a live cycle progress bar.
   - Enter `Start Date` once → automatically generates all **28 consecutive dates** (`DD.MM.YY`) and highlights Sundays.
   - Auto-fills `Allowance` (`200`) whenever a working locality is tapped or entered.
2. **Real-Time Accurate Calculations (Fixing the Excel Bugs)**:
   - Every row's `TOTAL` automatically sums `Fooding + Allowance + Hotel + Stat/Xerox + Other Mobile`.
   - Bottom totals automatically sum **all 28 rows** (fixing the `Q6:Q25` Excel bug): Total Calls, Total Productive Calls, Total Secondary Sales, and **Grand Total** (synced in both the table summary and `Grand Total` footer box).
3. **1-Tap Legal Size Landscape Export (`.xlsx`, `.pdf`, & Print)**:
   - **Download Excel (`.xlsx`)**: Pure client-side OpenXML `.xlsx` generator with live `=SUM(...)` formulas, exact merged cells, and `paperSize="5"` (`Legal`) + `landscape` + `fitToWidth="1" fitToHeight="1"` page setup.
   - **Download PDF (`.pdf`)**: Pure client-side vector PDF 1.4 generator configured directly at **`1008pt × 612pt` (`14" × 8.5"` Legal Landscape)** so it downloads straight to the phone ready to print.
   - **Legal Print Preview + Print**: Fit-to-phone zoomed preview and `@page { size: legal landscape; }` print styling.
4. **Zero-Backend Local Persistence + JSON Backup**:
   - Automatically saves all cycles in `localStorage` on the phone, with **Export / Restore JSON** backups.

### Best Tech Stack for Free Hosting
- **Zero-Build Static Web App (HTML5 + CSS3 + Vanilla JavaScript + Pure-JS `.xlsx` & `.pdf` Generators)**:
  - Requires **no Node.js, no `npm install`, and no build step** (`index.html`, `styles.css`, `app.js`, `xlsxExport.js`, `pdfExport.js`).
  - Works **100% offline** (even by opening `index.html` directly or adding to the phone's Home Screen) and costs **\$0/month** to host.
  - **Best Free Hosting Options** (drag-and-drop or GitHub auto-deploy):
    1. **Netlify Drop** (Drag and drop the folder onto `app.netlify.com/drop` for an instant HTTPS link you can open on your phone).
    2. **Cloudflare Pages** (Free unlimited bandwidth, instant global CDN, upload assets or connect GitHub).
    3. **GitHub Pages** / **Vercel** (100% free static hosting).

