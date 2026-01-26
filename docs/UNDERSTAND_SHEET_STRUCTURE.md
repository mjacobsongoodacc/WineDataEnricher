# Understanding Sheet Structure - Deep Diagnostic Guide

## Why You Need This

The script needs to find specific columns in your sheet:
- **Brand** - Wine brand name
- **Varietal** - Wine type/varietal
- **TastingYear** - Year of the wine
- **WineSearcherLink** - Where to write the results
- **Status** - Where to write status

If these columns aren't found, the script won't work.

---

## What Deep Diagnostic Does

The Deep Diagnostic function analyzes your sheet and shows you:
1. **All column names** - What columns actually exist
2. **Column positions** - Where each column is located
3. **Data structure** - How your data is organized
4. **Key column search** - Finds Brand, Varietal, etc.

---

## How to Run Deep Diagnostic

### Step 1: Install Script
1. Copy `scripts/WineEnricher_FIXED.gs` into Apps Script
2. Save the script
3. Refresh your Google Sheet

### Step 2: Run Diagnostic
1. In your Google Sheet, click: **Wine Enricher** → **Debug: Deep Diagnostic**
2. Wait for completion (shows alert)
3. Open Execution Log to see results

### Step 3: Read Results
1. Go to: **Extensions** → **Apps Script**
2. Click **Execution Log** (clock icon)
3. Click on most recent execution
4. Read the detailed output

---

## Understanding the Output

### Example Output:

```
================================================================================
DEEP DIAGNOSTIC - Finding Header Structure
================================================================================

Sheet: Sheet1 - Wines_ForCoding2_55_
Dimensions: 1210 rows × 22 columns

Checking first 5 rows for headers:

ROW 1: [Col 1] = "Wines_ForCoding2[55]", [Col 6] = "Status", [Col 7] = "SourceURL"
ROW 2: [Col 1] = "1", [Col 8] = "Château Margaux", [Col 9] = "Bordeaux Blend"
ROW 3: [Col 1] = "2", [Col 8] = "Opus One", [Col 9] = "Cabernet Sauvignon"

Full Row 1 (first 10 columns):

  Col 1: "Wines_ForCoding2[55]"
  Col 2: ""
  Col 3: ""
  Col 4: ""
  Col 5: ""
  Col 6: "Status"
  Col 7: "SourceURL"
  Col 8: ""
  Col 9: ""
  Col 10: ""

Searching for "Brand" in first 10 rows:

Found "Brand" at Row 1, Column 8: "Brand"

Searching for key columns in Row 1:

✅ Found "Brand" at Column 8
✅ Found "Varietal" at Column 9
✅ Found "TastingYear" at Column 4
❌ "WineSearcherLink" NOT FOUND
✅ Found "Status" at Column 6
```

### What This Tells You:

1. **Sheet has 22 columns** - Good, matches expected
2. **Row 1 is headers** - Correct
3. **Columns 2-5 are empty** - This is the issue!
4. **Brand is at Column 8** - Found it!
5. **Varietal is at Column 9** - Found it!
6. **TastingYear is at Column 4** - Found it!
7. **WineSearcherLink doesn't exist** - Need to create this column

---

## Common Issues Found

### Issue 1: Empty Columns in Header Row

**Problem:**
```
Col 1: "Wines_ForCoding2[55]"
Col 2: ""  (empty)
Col 3: ""  (empty)
Col 4: ""  (empty)
Col 5: ""  (empty)
```

**Impact:**
- Script might stop reading at first empty column
- Or might get confused about column positions

**Solution:**
- This is OK - script handles empty cells
- Just note which columns have actual headers

---

### Issue 2: Column Names Don't Match

**Problem:**
- Script looks for: "Brand"
- Sheet has: "BrandName" or "Wine Brand"

**Solution:**
- Note the exact column name from diagnostic
- Update script to use correct name:
```javascript
const brandIdx = headerRow.findIndex(h => String(h || '').trim() === 'BrandName');
```

---

### Issue 3: Headers Not in Row 1

**Problem:**
- Diagnostic shows headers in Row 2 or Row 3
- Script assumes Row 1 is headers

**Solution:**
- Update script to read headers from correct row:
```javascript
const headerRow = sheet.getRange(2, 1, 1, lastCol).getValues()[0]; // Row 2 instead of Row 1
```

---

### Issue 4: Missing Columns

**Problem:**
- WineSearcherLink column doesn't exist
- Status column doesn't exist

**Solution:**
- Add these columns to your sheet
- Or update script to use different column names

---

## What to Do After Running Diagnostic

### Step 1: Note Column Names
Write down:
- Brand column: Column X, name: "???"
- Varietal column: Column Y, name: "???"
- TastingYear column: Column Z, name: "???"
- WineSearcherLink column: Column W, name: "???" (or doesn't exist)
- Status column: Column V, name: "???"

### Step 2: Check Column Names Match
Compare with what script expects:
- Script expects: "Brand" - Do you have "Brand"?
- Script expects: "Varietal" - Do you have "Varietal"?
- Script expects: "TastingYear" - Do you have "TastingYear"?

### Step 3: Update Script If Needed
If column names don't match:
1. Open script in Apps Script editor
2. Find the column lookup lines:
```javascript
const brandIdx = headerRow.findIndex(h => String(h || '').trim() === 'Brand');
```
3. Change 'Brand' to your actual column name
4. Save and test

### Step 4: Add Missing Columns
If WineSearcherLink or Status columns don't exist:
1. Add them to your sheet
2. Name them exactly: "WineSearcherLink" and "Status"
3. Or update script to use different names

---

## Example: Fixing Column Names

### Diagnostic Shows:
```
✅ Found "BrandName" at Column 8  (not "Brand")
✅ Found "WineVarietal" at Column 9  (not "Varietal")
✅ Found "Year" at Column 4  (not "TastingYear")
```

### Update Script:
```javascript
// Change these lines in processRow():
const brandIdx = headerRow.findIndex(h => String(h || '').trim() === 'BrandName');
const varietalIdx = headerRow.findIndex(h => String(h || '').trim() === 'WineVarietal');
const yearIdx = headerRow.findIndex(h => String(h || '').trim() === 'Year');
```

---

## Quick Reference

### Run Diagnostic:
1. Wine Enricher → Debug: Deep Diagnostic
2. Check Execution Log
3. Read output carefully

### Key Things to Look For:
- ✅ Which columns exist
- ✅ Exact column names (case-sensitive!)
- ✅ Column positions
- ❌ Missing columns
- ⚠️ Empty columns in header row

### After Diagnostic:
- Note actual column names
- Update script if names don't match
- Add missing columns if needed
- Test on one row

---

**Run Deep Diagnostic FIRST before using the script - it tells you everything you need to know!**
