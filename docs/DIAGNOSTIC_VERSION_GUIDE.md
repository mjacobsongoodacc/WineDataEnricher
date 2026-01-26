# Diagnostic Version Guide

## What Is This?

`WineEnricher_DIAGNOSTIC.gs` is a simplified version of the script focused on debugging and diagnostics. It has step-by-step logging to help you understand what's happening.

---

## When to Use This Version

### Use Diagnostic Version When:
- ✅ You're troubleshooting issues
- ✅ You want detailed step-by-step logging
- ✅ You want to see exactly what the script is doing
- ✅ You're debugging column reading issues

### Don't Use Diagnostic Version When:
- ❌ You want to process many rows quickly
- ❌ You want full functionality (only searches Wine-Searcher, not Vivino)
- ❌ You're ready for production use

---

## Installation

### Step 1: Copy Script
1. Open `scripts/WineEnricher_DIAGNOSTIC.gs`
2. Copy ALL the code
3. Paste into Google Apps Script editor
4. Save (Ctrl+S / Cmd+S)

### Step 2: Refresh Sheet
1. Close Apps Script window
2. Refresh Google Sheet (F5)
3. Menu should appear: **Wine Enricher (Diagnostic)**

---

## Features

### What It Does:
- ✅ Searches Wine-Searcher.com
- ✅ Detailed step-by-step logging
- ✅ Shows exactly what's happening at each step
- ✅ Processes single row (for debugging)

### What It Doesn't Do:
- ❌ Doesn't search Vivino (simplified)
- ❌ Doesn't process all rows (single row only)
- ❌ Doesn't extract grapes/style/country (just links)

---

## Menu Options

### 1. Run on Active Row
- Processes selected row with detailed logging
- Shows each step in Execution Log
- Perfect for debugging

### 2. Debug: Show Sheet Info
- Shows basic sheet information
- Lists all column names
- Quick diagnostic tool

---

## Understanding the Log Output

### Step-by-Step Logging:

The diagnostic version logs each step:

```
[STEP 1] Reading row 5...
[STEP 2] Sheet has 22 columns
[STEP 3] Header row length: 22
[STEP 4] First 10 headers:
  Column 1: "Wines_ForCoding2[55]"
  Column 2: ""
  Column 3: ""
  ...
[STEP 5] Data row length: 22
[STEP 6] Searching for column names...
[STEP 7] Column indices:
  Brand: 8
  Varietal: 9
  Year: 4
[STEP 8] Extracted data:
  Brand: "Château Margaux"
  Varietal: "Bordeaux Blend"
  Year: "2019"
[STEP 9] Search query: "Château Margaux Bordeaux Blend 2019"
[STEP 10] Searching Wine-Searcher...
[STEP 11] ✅ Found: https://www.wine-searcher.com/wines/...
[STEP 12] ✅ Wrote to column 11
```

### What Each Step Means:

- **STEP 1-3:** Reading sheet structure
- **STEP 4:** Showing column headers
- **STEP 5:** Reading data row
- **STEP 6-7:** Finding column positions
- **STEP 8:** Extracting wine data
- **STEP 9:** Building search query
- **STEP 10-11:** Searching website
- **STEP 12:** Writing results

---

## How to Use for Debugging

### Scenario 1: Columns Not Found

**Problem:** Script can't find Brand/Varietal columns

**What to Do:**
1. Run: Wine Enricher (Diagnostic) → Run on Active Row
2. Check Execution Log
3. Look at STEP 7 - what column indices does it show?
4. If all show "-1", columns aren't found
5. Check STEP 4 - what are the actual column names?
6. Compare with what script expects

**Example:**
```
[STEP 7] Column indices:
  Brand: -1  ← NOT FOUND
  Varietal: -1  ← NOT FOUND
  Year: -1  ← NOT FOUND
```

**Solution:** Column names don't match - update script with correct names

---

### Scenario 2: Data Not Extracted

**Problem:** Columns found but data is empty

**What to Do:**
1. Run diagnostic version
2. Check STEP 8 - what data was extracted?
3. If empty, check STEP 7 - are column indices correct?
4. Check your sheet - does row actually have data?

**Example:**
```
[STEP 7] Column indices:
  Brand: 8  ← FOUND
[STEP 8] Extracted data:
  Brand: ""  ← EMPTY (but column exists!)
```

**Solution:** Row doesn't have data in Brand column, or wrong row selected

---

### Scenario 3: Website Request Failing

**Problem:** Can't fetch from Wine-Searcher

**What to Do:**
1. Run diagnostic version
2. Check STEP 10-11 in Execution Log
3. Look for HTTP status code
4. 200 = success, 403 = blocked, 404 = not found

**Example:**
```
[STEP 10] Searching Wine-Searcher...
  URL: https://www.wine-searcher.com/find/...
  HTTP 403  ← BLOCKED
[STEP 11] ❌ Not found or blocked
```

**Solution:** Website blocked you - wait 1-2 hours and retry

---

## Comparison with Fixed Version

### Diagnostic Version:
- ✅ More detailed logging (step-by-step)
- ✅ Easier to debug
- ❌ Only processes one row
- ❌ Only searches Wine-Searcher
- ❌ No "Run All Rows" option

### Fixed Version:
- ✅ Processes multiple rows
- ✅ Full functionality
- ✅ Production-ready
- ⚠️ Less detailed logging (but still good)

---

## When to Switch to Fixed Version

### Switch When:
- ✅ Diagnostic version works correctly
- ✅ You understand what was wrong
- ✅ You've fixed any column name issues
- ✅ You're ready to process many rows

### Stay on Diagnostic When:
- ❌ Still troubleshooting
- ❌ Columns not found
- ❌ Data not extracting
- ❌ Need more detailed logs

---

## Tips for Using Diagnostic Version

### Tip 1: Read Logs Carefully
- Each step is numbered
- Read sequentially
- Stop at first error/problem

### Tip 2: Compare with Expected
- Know what you expect at each step
- Compare actual vs expected
- Identify where it goes wrong

### Tip 3: Test One Row at a Time
- Don't rush
- Test one row, check logs
- Fix issues before testing more

### Tip 4: Use Show Sheet Info
- Quick way to see column names
- Verify sheet structure
- Check before running main function

---

## Summary

**Diagnostic Version is for:**
- 🔍 Debugging and troubleshooting
- 📊 Understanding what script does
- 🐛 Finding problems step-by-step
- 🧪 Testing before production

**Use it when:**
- Something's not working
- You want detailed logs
- You're learning how it works
- You need to fix column issues

**Then switch to Fixed Version:**
- Once everything works
- When ready for production
- To process many rows

---

**Diagnostic version helps you understand and fix issues before using the full version!**
