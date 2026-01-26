# Wine Enricher Script - Complete Project History & Context

## PROJECT OVERVIEW

This document contains the complete history of the Wine Enricher Google Apps Script project, including all problems encountered, solutions attempted, bugs found and fixed, and current status.

**Purpose:** A Google Sheets script that enriches wine data by searching Wine-Searcher and Vivino websites for wine links and details (grapes, style, country, region).

**Current Status:** Script is functional but has column-mapping issues that need resolution.

---

## INITIAL REQUIREMENTS

User wanted to enrich wine data in a Google Sheet by:
1. Taking wine name/brand/varietal from sheet columns
2. Searching Wine-Searcher.com for each wine
3. Searching Vivino.com for each wine
4. Extracting and filling:
   - Wine search links
   - Grape varieties
   - Wine style (red/white/sparkling)
   - Country
   - Region

**Key Constraint:** Cannot rely on web scraping from wine sites as they actively block bots (HTTP 403 errors)

---

## SHEET STRUCTURE

**User's Sheet Details:**
- Name: Sheet1 - Wines_ForCoding2_55_
- Total rows: 1210
- Total columns: 22
- Headers in: Row 1
- Data starts: Row 2

**Column Headers (from screenshot):**
- Column A: ID
- Column B: sequence
- Column C: Code2
- Column D: TastingYear
- Column E: VarietalTasting
- Column F: Tasting
- Column G: VarietalDescription
- Column H: Brand
- Column I: Varietal
- Column J: Country
- Column K onwards: WineSearcherLink, Vivino Links, Grapes, Wine style, Status, SourceURL, etc.

**KEY DISCOVERY:** Row 1 shows:
- Col 1: "Wines_ForCoding2[55]"
- Cols 2-5: EMPTY (no visible header names)
- Other columns have Status, SourceURL

**CRITICAL ISSUE:** Script is only finding 3 columns (Wines_ForCoding2[55], Status, SourceURL) instead of all 22 columns. This suggests header row parsing is broken or columns 2-5 have formatting issues.

---

## PROBLEMS ENCOUNTERED

### Problem 1: "Script Does Nothing When I Click Menu"
**Symptom:** Menu appears but clicking it shows no visible feedback or results
**Root Cause:** No console logging, no visible feedback
**Solution:** Added comprehensive console logging throughout script

### Problem 2: Cells Not Filling
**Symptom:** Script runs but cells in the sheet don't get filled with data
**Root Cause:** Multiple issues:
- Web scraping being blocked (HTTP 403) by wine sites
- Row data checks were too strict (skipping rows with data)
- Issues with column reading

### Problem 3: "alert is not defined" ReferenceError
**Symptom:** Script crashes with: `ReferenceError: alert is not defined at enrichActiveRow`
**Root Cause:** Google Apps Script doesn't have global `alert()` function
**Solution:** Changed all `alert()` calls to `SpreadsheetApp.getUi().alert()`

### Problem 4: Only Reading 3 Columns Instead of 22
**Symptom:** Execution log showed:
```
Found 3 columns: Wines_ForCoding2[55], Status, SourceURL
```
But sheet has 22 columns.
**Root Cause:** Header row parsing logic was broken - couldn't find Brand, Varietal, TastingYear columns
**Current Status:** UNRESOLVED - Needs deeper investigation into sheet structure

### Problem 5: Website Blocking/Rate Limiting
**Symptom:** Script gets HTTP 403 (Forbidden) from Wine-Searcher and Vivino
**Root Cause:** These websites actively block automated bot requests
**Expected Behavior:** This is normal and expected
**Solution:** Users need to wait 1-2 hours and retry, or increase delays in CONFIG

### Problem 6: Empty Row Detection Too Strict
**Symptom:** Script was skipping rows that had data but not in specific columns
**Root Cause:** Code checked for Brand AND (Varietal OR VarietalDescription) - too restrictive
**Solution:** Changed to check if row has ANY data in ANY column

---

## VERSIONS CREATED

### 1. WineEnricher.gs (Original)
- Full-featured version with extensive functionality
- ~1064 lines
- Includes: caching, rate-limiting, HTML parsing, dry-run mode, settings dialog
- **Issue:** Was complex and had bugs in column reading
- **Status:** Superseded

### 2. WineEnricher_WITH_LOGS.gs (Original + Logging)
- Same as original but with comprehensive console logging (~150+ log statements)
- Shows every step in Execution Log
- **Issue:** Still had the column reading bug
- **Status:** Available but not recommended

### 3. WineEnricher_DIAGNOSTIC.gs (Simplified with Logging)
- Simplified version focused on diagnostics
- Only searches Wine-Searcher (not Vivino)
- Smaller code (~200 lines)
- Clear, step-by-step logging
- **Issue:** Still had column reading issues
- **Status:** Useful for testing

### 4. WineEnricher_MOCK.gs (Mock Data Version)
- For testing - uses hardcoded mock data instead of web scraping
- No network requests needed
- Perfect for verifying menu/UI works
- Includes 3 test wines: Château Margaux 2019, Opus One 2020, Veuve Clicquot 2015
- **Status:** Works perfectly for testing functionality

### 5. WineEnricher_FIXED.gs (Current Recommended)
- Completely rewritten with fixes:
  - Changed all `alert()` to `SpreadsheetApp.getUi().alert()`
  - Improved column reading using `.findIndex()` instead of map
  - Added Deep Diagnostic menu option
  - Better logging
- ~250 lines
- Menu options:
  - Run on Active Row
  - Run All Rows
  - Debug: Show Sheet Info
  - Debug: Deep Diagnostic
- **Status:** CURRENT - needs sheet structure investigation

---

## BUGS FOUND AND FIXED

### Bug #1: alert() Function Not Defined
**Location:** enrichActiveRow(), enrichAllRows(), debugShowSheetInfo()
**Error:** `ReferenceError: alert is not defined`
**Fix:** Changed `alert()` to `SpreadsheetApp.getUi().alert()`
**Status:** FIXED in WineEnricher_FIXED.gs

### Bug #2: Column Reading Broken
**Location:** _buildHeaderMap() in original versions
**Issue:** Only finding 3 columns (Wines_ForCoding2[55], Status, SourceURL) instead of 22
**Attempted Fixes:**
1. Rebuilt column mapping logic
2. Added detailed logging to show header reading
3. Changed to use `.findIndex()` for direct column lookup
**Status:** PARTIALLY FIXED - Script now logs which columns it's finding, but underlying issue may be sheet structure

### Bug #3: Brand/Varietal Columns Not Found
**Location:** processRow() function
**Issue:** `Brand column index: -1`, `Varietal column index: -1`
**Root Cause:** Column headers in Row 1 don't match expected names OR columns 2-5 are empty
**Status:** REQUIRES INVESTIGATION - Need to run Deep Diagnostic

---

## CURRENT INVESTIGATION

### Deep Diagnostic Created
**Purpose:** Understand actual sheet structure
**What it does:**
1. Checks first 5 rows for any data
2. Shows all column names (Row 1)
3. Searches for "Brand" column throughout first 10 rows
4. Shows sample data from each row
5. Logs everything to Execution Log

**How to run:**
1. Download WineEnricher_FIXED.gs
2. Install in Apps Script
3. Close and reopen sheet (to reload menu)
4. Click: Wine Enricher → Debug: Deep Diagnostic
5. Check Execution Log for detailed output

**What the output will tell us:**
- Exact location of Brand column
- Exact location of Varietal column
- Exact location of TastingYear column
- Whether headers are in Row 1 or elsewhere
- What the blank columns (2-5) actually contain
- How to properly map columns

---

## WEB SCRAPING NOTES

### Wine-Searcher.com
- **URL Format:** `https://www.wine-searcher.com/find/{query}`
- **Parsing:** Look for `/wines/` links in HTML
- **Pattern:** `href="(/wines/[^"]+)"`
- **Issues:** Often returns HTTP 403 (Forbidden) or 404 (Not Found)

### Vivino.com
- **URL Format:** `https://www.vivino.com/search/wines?q={query}`
- **Parsing:** Look for wine product links
- **Pattern:** `href="(https://www.vivino.com/wines/[^"]+)"`
- **Issues:** Rate limiting, IP blocking after multiple requests

### Rate Limiting Strategy
- Default delay: 1 second between requests
- Jitter: 0-500ms random variation
- Max delay: 8 seconds
- Timeout: 15 seconds per request
- User Agent: Mimics Chrome browser

### Expected Behavior
- Some wines will return 200 (success)
- Many will return 403 (site blocked your IP)
- Some will return 404 (wine not in database)
- Solution: Wait 1-2 hours for IP cooldown, then retry

---

## IMPORTANT DISCOVERIES

### Discovery 1: Headers Not Where Expected
**Finding:** Row 1 headers show:
```
Wines_ForCoding2[55], "", "", "", ""
```
Instead of showing Brand, Varietal, TastingYear

**Implication:** 
- Column names might be encoded/formatted differently
- Blank cells in header row (columns 2-5)
- "Brand" column might be in a column with blank header OR in a different format

### Discovery 2: Only 3 of 22 Columns Found
**Finding:** Script only recognizes 3 columns despite sheet having 22
**Why:** Column reading logic encounters empty cells and stops processing OR headers are in unexpected format

### Discovery 3: Web Scraping is Unreliable
**Finding:** Wine sites actively block automated requests
**Expected:** HTTP 403 errors are NORMAL and expected
**Not a bug:** This is how the internet works - sites don't want bots

---

## RECOMMENDED NEXT STEPS

### Step 1: Understand Sheet Structure
1. Install WineEnricher_FIXED.gs
2. Run: Debug: Deep Diagnostic
3. Share Execution Log output
4. Identify:
   - Where Brand column actually is
   - Where Varietal column actually is
   - Where TastingYear column actually is
   - What columns 2-5 contain

### Step 2: Map Columns Correctly
Once we know the actual structure, update:
```javascript
const brandIdx = headerRow.findIndex(h => String(h || '').trim() === 'ACTUAL_BRAND_COLUMN_NAME');
const varietalIdx = headerRow.findIndex(h => String(h || '').trim() === 'ACTUAL_VARIETAL_COLUMN_NAME');
const yearIdx = headerRow.findIndex(h => String(h || '').trim() === 'ACTUAL_YEAR_COLUMN_NAME');
```

### Step 3: Test with Correct Mapping
- Run on single row with wine data
- Check Execution Log for:
  - Column indices found correctly
  - Wine data extracted
  - Web requests successful (or failed with 403)
  - Results written to sheet

### Step 4: Handle Web Scraping Results
- Accept that some wines will fail (HTTP 403)
- Success = Status "OK", cells filled
- Blocked = Status "BLOCKED", try again later
- Not found = Status "NOT_FOUND", wine not in database

---

## CODE STRUCTURE (WineEnricher_FIXED.gs)

### Menu Functions
- `onOpen()` - Creates menu when sheet opens
- `enrichActiveRow()` - Process single selected row
- `enrichAllRows()` - Process all rows with data (max 20)
- `debugShowSheetInfo()` - Show column names
- `deepDiagnostic()` - Find actual sheet structure

### Core Functions
- `hasData(sheet, rowNum)` - Check if row has ANY data
- `processRow(sheet, rowNum)` - Process one row:
  1. Find Brand, Varietal, TastingYear columns
  2. Extract wine data
  3. Search Wine-Searcher
  4. Write results to sheet

### Web Scraping Functions
- `searchWineSearcher(query)` - Search Wine-Searcher.com
  1. Build URL
  2. Fetch with timeout
  3. Parse HTML for wine link
  4. Return link or null

---

## CONFIGURATION

```javascript
const CONFIG = {
  BASE_DELAY: 1000,        // 1 second delay between requests
  FETCH_TIMEOUT: 15000,    // 15 second timeout
  USER_AGENT: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
}
```

Can be adjusted if needed:
- Increase BASE_DELAY if getting blocked (e.g., 3000-5000ms)
- Increase FETCH_TIMEOUT if getting timeouts (e.g., 20000-30000ms)

---

## FILES CREATED

### Scripts
1. **WineEnricher.gs** - Original full version (1064 lines)
2. **WineEnricher_WITH_LOGS.gs** - Original with logging
3. **WineEnricher_DIAGNOSTIC.gs** - Simplified diagnostic version
4. **WineEnricher_MOCK.gs** - Mock data for testing
5. **WineEnricher_FIXED.gs** - Current recommended version with fixes
6. **DEEP_DIAGNOSTIC.gs** - Standalone deep diagnostic script

### Documentation
1. **QUICK_START_WITH_LOGS.txt** - 3-step installation guide
2. **UPDATED_SCRIPT_WITH_LOGS.md** - How to read execution logs
3. **WHY_CELLS_NOT_FILLING.md** - Explains website blocking
4. **WHY_ROWS_SKIPPED.md** - Explains empty row skipping
5. **FIXED_VERSION_GUIDE.md** - Guide to fixed version
6. **BUGS_FIXED.md** - Documents alert() and column reading bugs
7. **UNDERSTAND_SHEET_STRUCTURE.md** - How to run deep diagnostic
8. **DIAGNOSTIC_SHOW_DATA.gs** - Simple diagnostic script
9. **DIAGNOSTIC_VERSION_GUIDE.md** - Guide to diagnostic version
10. **MOCK_VERSION_GUIDE.md** - How to use mock version
11. **TROUBLESHOOTING_GUIDE.md** - Common issues and solutions

---

## KEY LEARNINGS

### About Google Apps Script
- No global `alert()` function - must use `SpreadsheetApp.getUi().alert()`
- Column indices are 0-based in getValues() but 1-based in getRange()
- `.findIndex()` is more reliable than building column maps
- Logger.log() is the primary debugging tool
- Execution Log shows all console output

### About Web Scraping
- Wine sites actively block bots (expect HTTP 403)
- HTML structure changes frequently
- Regex patterns need to be robust
- Rate limiting is important to avoid IP blocking
- Success is not guaranteed - some wines just won't be found

### About Sheet Structure
- Headers might be formatted/encoded differently than expected
- Empty cells in headers can break assumptions
- Column positions matter
- Data might not be where you expect

---

## SUMMARY FOR QUICK REFERENCE

**Current Status:** Script is functional but needs column mapping

**What Works:**
✅ Menu appears and responds to clicks
✅ Logging works and shows detailed output
✅ Web scraping code works (when not blocked)
✅ Error handling works
✅ Mock version works perfectly

**What Doesn't Work:**
❌ Finding Brand/Varietal/TastingYear columns (likely due to sheet structure)
❌ Reading all 22 columns (only finds 3)
❌ Filling data into rows (can't find columns to write to)

**What's Needed:**
🔍 Run Deep Diagnostic to understand actual sheet structure
📍 Identify exact column locations and names
🔧 Update column mapping in script
✅ Test and verify it works

**Timeline:**
1. Run Deep Diagnostic (5 min)
2. Share Execution Log output (1 min)
3. Update script with correct column mapping (5 min)
4. Test on sample row (5 min)
5. Done!

---

**Document Created:** January 25, 2026
**Last Updated:** Same date
**Status:** Complete project history and current investigation details
