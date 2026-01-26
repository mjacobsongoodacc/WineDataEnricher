# Why Cells Are Not Filling

## The Problem

You run the script, it seems to work, but the cells in your sheet don't get filled with wine links or data.

---

## Common Causes

### 1. Website Blocking (HTTP 403) ⚠️ **MOST COMMON**

**What Happens:**
- Script runs successfully
- Makes request to Wine-Searcher.com
- Gets HTTP 403 (Forbidden) response
- Website blocked your request

**Why This Happens:**
- Wine-Searcher and Vivino actively block automated bot requests
- They detect that you're not a real browser
- This is **NORMAL** and **EXPECTED** behavior

**How to Check:**
- Open Execution Log
- Look for: `BLOCKED (403)` or `HTTP 403`
- This means the website blocked you

**Solutions:**
1. **Wait 1-2 hours** - IP cooldown period
2. **Increase delay** - Change `BASE_DELAY` in CONFIG to 3000-5000ms
3. **Run fewer rows** - Process 5-10 rows at a time instead of 20
4. **Accept it** - Some requests will always be blocked

**This is NOT a bug** - it's how websites protect themselves from bots.

---

### 2. Columns Not Found

**What Happens:**
- Script can't find Brand, Varietal, or TastingYear columns
- Log shows: `Brand column index: -1`
- No data extracted, so nothing to write

**How to Check:**
- Open Execution Log
- Look for: `Found X columns: ...`
- Check if Brand/Varietal/TastingYear are in the list

**Solutions:**
1. Run **Debug: Deep Diagnostic** to see actual column names
2. Column names might be different (e.g., "BrandName" instead of "Brand")
3. Update script with correct column names

---

### 3. Wine Not Found in Database

**What Happens:**
- Script makes request successfully (HTTP 200)
- But wine link not found in HTML
- Log shows: `Couldn't extract link from HTML`

**Why This Happens:**
- Wine doesn't exist in Wine-Searcher database
- Wine name doesn't match database entry
- HTML structure changed (rare)

**Solutions:**
1. Check wine name spelling
2. Try different search query format
3. Manually search Wine-Searcher to verify wine exists

---

### 4. Wrong Column Names for Writing

**What Happens:**
- Script finds wine link successfully
- But can't find "WineSearcherLink" column to write to
- Log shows: `⚠️ WineSearcherLink column not found`

**Solutions:**
1. Make sure column exists in your sheet
2. Column name must match exactly: "WineSearcherLink"
3. Or update script to use your column name

---

### 5. Row Skipped (No Data)

**What Happens:**
- Script checks row for data
- Finds no Brand or Varietal data
- Skips the row
- Log shows: `⚠️ SKIPPED: No Brand or Varietal data`

**Solutions:**
1. Make sure row has data in Brand and/or Varietal columns
2. Check that columns are correctly mapped
3. Verify data isn't in different columns

---

## How to Diagnose

### Step 1: Check Execution Log
1. Go to: **Extensions** → **Apps Script** → **Execution Log**
2. Click on most recent execution
3. Read through the log messages

### Step 2: Look for These Patterns:

**If you see:**
- `HTTP 403` or `BLOCKED` → Website blocking (wait and retry)
- `Brand column index: -1` → Column not found (run Deep Diagnostic)
- `Couldn't extract link` → Wine not in database
- `WineSearcherLink column not found` → Column name mismatch
- `SKIPPED: No Brand` → Row has no data

### Step 3: Run Deep Diagnostic
1. Click: **Wine Enricher** → **Debug: Deep Diagnostic**
2. Check Execution Log output
3. See what columns actually exist
4. Compare with what script expects

---

## Expected Behavior

### Normal Results:
- ✅ Some wines: Success (HTTP 200, link found, written to sheet)
- ⚠️ Some wines: Blocked (HTTP 403, wait and retry)
- ❌ Some wines: Not found (wine not in database)

### This is Normal:
- Not all wines will work on first try
- Website blocking is expected
- Some wines simply won't be in the database
- Success rate of 30-50% is reasonable

---

## Quick Fixes

### If Getting Blocked:
```javascript
// In CONFIG, increase delay:
const CONFIG = {
  BASE_DELAY: 3000,  // Changed from 1000 to 3000 (3 seconds)
  FETCH_TIMEOUT: 20000,  // Increased timeout
  USER_AGENT: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
};
```

### If Columns Not Found:
1. Run Deep Diagnostic
2. Find actual column names
3. Update script:
```javascript
const brandIdx = headerRow.findIndex(h => String(h || '').trim() === 'ACTUAL_COLUMN_NAME');
```

---

## Summary

**Most Common Issue:** Website blocking (HTTP 403)
- **Solution:** Wait 1-2 hours, then retry
- **This is normal** - not a bug

**Second Most Common:** Columns not found
- **Solution:** Run Deep Diagnostic, update column names
- **Check:** Execution Log shows which columns script finds

**Remember:** Execution Log is your friend - it tells you exactly what's happening!
