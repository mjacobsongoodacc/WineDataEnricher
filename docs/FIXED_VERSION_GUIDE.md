# Fixed Version Guide - WineEnricher_FIXED.gs

## What's Fixed

This version includes all the bug fixes and improvements:

### ✅ Fixed Bugs:
1. **alert() Error** - Changed all `alert()` to `SpreadsheetApp.getUi().alert()`
2. **Column Reading** - Improved using `.findIndex()` method
3. **Better Logging** - Comprehensive logging throughout

### ✅ New Features:
1. **Deep Diagnostic** - Menu option to analyze sheet structure
2. **Show Sheet Info** - Quick view of column names
3. **Better Error Handling** - More informative error messages

---

## Installation

### Step 1: Copy Script
1. Open `scripts/WineEnricher_FIXED.gs`
2. Copy ALL the code
3. Paste into Google Apps Script editor
4. Save (Ctrl+S / Cmd+S)

### Step 2: Refresh Sheet
1. Close Apps Script window
2. Refresh Google Sheet (F5)
3. New menu should appear: **Wine Enricher**

---

## Menu Options

### 1. Run on Active Row
- Processes the currently selected row
- Good for testing one wine at a time
- Shows alert when done

**How to use:**
1. Click on a row with wine data (not header row)
2. Click: Wine Enricher → Run on Active Row
3. Check Execution Log for details

### 2. Run All Rows
- Processes all rows with data (max 20 rows)
- Skips empty rows automatically
- Adds 1 second delay between rows

**How to use:**
1. Click: Wine Enricher → Run All Rows
2. Wait for completion (shows alert)
3. Check Execution Log to see results

### 3. Debug: Show Sheet Info
- Shows basic sheet information
- Lists all column names
- Shows first data row

**How to use:**
1. Click: Wine Enricher → Debug: Show Sheet Info
2. Check Execution Log for output
3. Useful for quick column check

### 4. Debug: Deep Diagnostic
- **MOST IMPORTANT** - Run this first!
- Analyzes entire sheet structure
- Finds where Brand/Varietal columns actually are
- Shows detailed column mapping

**How to use:**
1. Click: Wine Enricher → Debug: Deep Diagnostic
2. Wait for completion
3. Check Execution Log - read carefully!
4. Use output to understand your sheet structure

---

## First Time Setup

### Recommended Workflow:

1. **Install Script** ✅
   - Copy WineEnricher_FIXED.gs
   - Paste into Apps Script
   - Save

2. **Run Deep Diagnostic** 🔍
   - Click: Wine Enricher → Debug: Deep Diagnostic
   - Check Execution Log
   - Note which columns exist and their names

3. **Verify Column Names** 📋
   - Check if Brand, Varietal, TastingYear columns exist
   - If names are different, note the exact names
   - If columns not found, see troubleshooting

4. **Test on One Row** 🧪
   - Select a row with wine data
   - Click: Wine Enricher → Run on Active Row
   - Check Execution Log for results
   - Check sheet - did WineSearcherLink get filled?

5. **If Working, Run All** ✅
   - If single row worked, try "Run All Rows"
   - Processes up to 20 rows
   - Check results in sheet and Execution Log

---

## Understanding the Code

### Key Functions:

#### `onOpen()`
- Creates the menu when sheet opens
- Runs automatically

#### `enrichActiveRow()`
- Processes single selected row
- Gets row number from selection
- Calls `processRow()`

#### `enrichAllRows()`
- Loops through all rows (starting at row 2)
- Checks if row has data with `hasData()`
- Processes up to 20 rows
- Adds delay between rows

#### `processRow(sheet, rowNum)`
- Main processing function
- Finds Brand, Varietal, TastingYear columns
- Extracts wine data
- Searches Wine-Searcher
- Writes results to sheet

#### `searchWineSearcher(query)`
- Builds search URL
- Fetches from Wine-Searcher.com
- Parses HTML for wine link
- Returns link or null

#### `deepDiagnostic()`
- Analyzes sheet structure
- Shows all columns
- Searches for key columns
- Logs everything for debugging

---

## Configuration

### CONFIG Object:

```javascript
const CONFIG = {
  BASE_DELAY: 1000,        // Delay between requests (milliseconds)
  FETCH_TIMEOUT: 15000,    // Request timeout (milliseconds)
  USER_AGENT: 'Mozilla/5.0...'  // Browser user agent string
};
```

### Adjusting Settings:

**If getting blocked (HTTP 403):**
```javascript
BASE_DELAY: 3000,  // Increase to 3 seconds
```

**If getting timeouts:**
```javascript
FETCH_TIMEOUT: 20000,  // Increase to 20 seconds
```

---

## Troubleshooting

### Menu Doesn't Appear?
- Refresh sheet (F5)
- Make sure script is saved
- Check that `onOpen()` function exists

### Columns Not Found?
- Run Deep Diagnostic first
- Check Execution Log for actual column names
- Column names must match exactly (case-sensitive)

### Getting HTTP 403?
- Normal - wine sites block bots
- Wait 1-2 hours, then retry
- Or increase BASE_DELAY in CONFIG

### Script Does Nothing?
- Check Execution Log for errors
- Make sure you selected a data row (not header)
- Verify columns exist in your sheet

---

## Expected Results

### Success:
- Execution Log shows: `✅ Found: https://...`
- Sheet shows link in WineSearcherLink column
- Status column shows: "OK"

### Blocked:
- Execution Log shows: `BLOCKED (403)`
- Status column shows: "NOT_FOUND"
- Wait 1-2 hours, then retry

### Not Found:
- Execution Log shows: `Couldn't extract link`
- Status column shows: "NOT_FOUND"
- Wine might not be in database

---

## Next Steps

After installing and testing:

1. ✅ Run Deep Diagnostic to understand your sheet
2. ✅ Test on one row to verify it works
3. ✅ If working, process all rows
4. ✅ Check results and Execution Log
5. ✅ Adjust CONFIG if needed (delays, timeouts)

---

## Key Differences from Original

### What Changed:
- ✅ Fixed `alert()` errors
- ✅ Better column reading (`.findIndex()`)
- ✅ Added Deep Diagnostic
- ✅ Improved logging
- ✅ Better error messages

### What Stayed the Same:
- Core functionality (search Wine-Searcher)
- Web scraping logic
- Sheet writing logic
- Menu structure

---

**This is the recommended version** - use this for production!
