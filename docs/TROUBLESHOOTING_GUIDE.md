# Troubleshooting Guide - Common Issues and Solutions

## Quick Reference

| Problem | Solution | Check |
|---------|----------|-------|
| Menu doesn't appear | Refresh sheet, check script saved | Execution Log |
| Script does nothing | Check Execution Log, verify row selected | Execution Log |
| Columns not found | Run Deep Diagnostic, check column names | Deep Diagnostic |
| HTTP 403 errors | Wait 1-2 hours, increase delay | Normal behavior |
| Cells not filling | Check Execution Log, verify columns exist | Execution Log |
| Rows skipped | Check if row has Brand/Varietal data | Execution Log |

---

## Problem 1: Menu Doesn't Appear

### Symptoms:
- No "Wine Enricher" menu in Google Sheet
- Menu was there but disappeared

### Solutions:

#### Solution 1: Refresh Sheet
1. Press **F5** or reload the page
2. Menu should appear
3. `onOpen()` runs when sheet opens

#### Solution 2: Check Script Saved
1. Go to: **Extensions** → **Apps Script**
2. Check if script is saved (no unsaved changes)
3. Save if needed (Ctrl+S / Cmd+S)
4. Refresh sheet

#### Solution 3: Check onOpen() Function
1. Open Apps Script editor
2. Verify `onOpen()` function exists
3. Should create menu with `ui.createMenu()`
4. If missing, copy from script file

#### Solution 4: Manual Trigger
1. In Apps Script, click **Run** → **onOpen**
2. Or add this code temporarily:
```javascript
function testMenu() {
  onOpen();
}
```
3. Run `testMenu()` manually

---

## Problem 2: Script Does Nothing

### Symptoms:
- Click menu item, nothing happens
- No errors, no results, no feedback

### Solutions:

#### Solution 1: Check Execution Log
1. Go to: **Extensions** → **Apps Script** → **Execution Log**
2. Click on most recent execution
3. Read error messages
4. Look for what went wrong

#### Solution 2: Verify Row Selected
1. Make sure you selected a **data row** (not header row)
2. Header row is Row 1 - script skips it
3. Select Row 2 or higher

#### Solution 3: Check for Errors
1. Look in Execution Log for:
   - `ERROR: ...` messages
   - Red error text
   - Stack traces
2. Fix errors shown

#### Solution 4: Test with Mock Version
1. Use `WineEnricher_MOCK.gs` instead
2. If mock works, issue is with web requests
3. If mock doesn't work, issue is with script logic

---

## Problem 3: Columns Not Found

### Symptoms:
- Execution Log shows: `Brand column index: -1`
- `Found 3 columns` instead of 22
- Rows skipped: "No Brand or Varietal data"

### Solutions:

#### Solution 1: Run Deep Diagnostic
1. Click: **Wine Enricher** → **Debug: Deep Diagnostic**
2. Check Execution Log output
3. See what columns actually exist
4. Note exact column names

#### Solution 2: Check Column Names
1. Column names must match exactly (case-sensitive)
2. Script looks for: "Brand", "Varietal", "TastingYear"
3. Your sheet might have: "BrandName", "WineVarietal", "Year"
4. Update script with correct names

#### Solution 3: Update Script
```javascript
// In processRow(), change:
const brandIdx = headerRow.findIndex(h => String(h || '').trim() === 'Brand');
// To your actual column name:
const brandIdx = headerRow.findIndex(h => String(h || '').trim() === 'BrandName');
```

#### Solution 4: Check Header Row
1. Verify headers are in Row 1
2. If headers in Row 2, update script:
```javascript
const headerRow = sheet.getRange(2, 1, 1, lastCol).getValues()[0]; // Row 2
```

---

## Problem 4: HTTP 403 Errors (Website Blocking)

### Symptoms:
- Execution Log shows: `BLOCKED (403)`
- `HTTP 403` in logs
- No links found, status shows "NOT_FOUND"

### Solutions:

#### Solution 1: Wait and Retry
1. **This is NORMAL** - wine sites block bots
2. Wait **1-2 hours** for IP cooldown
3. Try again later
4. Some requests will always be blocked

#### Solution 2: Increase Delay
```javascript
// In CONFIG, increase BASE_DELAY:
const CONFIG = {
  BASE_DELAY: 3000,  // Changed from 1000 to 3000 (3 seconds)
  // ... rest of config
};
```

#### Solution 3: Process Fewer Rows
1. Instead of "Run All Rows" (20 rows)
2. Process 5-10 rows at a time
3. Wait between batches
4. Reduces chance of blocking

#### Solution 4: Accept It
1. HTTP 403 is **expected behavior**
2. Not a bug - sites protect themselves
3. Success rate of 30-50% is normal
4. Some wines will always fail

---

## Problem 5: Cells Not Filling

### Symptoms:
- Script runs successfully
- No errors in Execution Log
- But cells don't get filled with data

### Solutions:

#### Solution 1: Check Execution Log
1. Look for: `✅ Wrote to WineSearcherLink column`
2. If not present, check why:
   - Was link found? (`✅ Found: https://...`)
   - Was column found? (`WineSearcherLink column not found`)

#### Solution 2: Verify Columns Exist
1. Check if "WineSearcherLink" column exists
2. Column name must match exactly
3. If missing, add column to sheet
4. Or update script to use different name

#### Solution 3: Check HTTP Status
1. Look for: `HTTP 200` (success) or `HTTP 403` (blocked)
2. If 403, website blocked you (see Problem 4)
3. If 200 but no link, wine not in database

#### Solution 4: Check Row Selection
1. Make sure you selected correct row
2. Row should have Brand/Varietal data
3. Check Execution Log shows correct row number

---

## Problem 6: Rows Being Skipped

### Symptoms:
- "Run All Rows" processes fewer rows than expected
- Execution Log shows: `⚠️ SKIPPED: No Brand or Varietal data`

### Solutions:

#### Solution 1: Check Row Data
1. Look at skipped rows in your sheet
2. Do they have data in Brand column?
3. Do they have data in Varietal column?
4. If both empty, skipping is correct

#### Solution 2: Check Execution Log
1. Look for: `Brand: ""`, `Varietal: ""`
2. If empty, row has no wine data
3. This is expected - empty rows should be skipped

#### Solution 3: Verify Column Mapping
1. Run Deep Diagnostic
2. Check if Brand/Varietal columns are found
3. If columns not found, rows will be skipped
4. Fix column names (see Problem 3)

---

## Problem 7: Wrong Data Extracted

### Symptoms:
- Script extracts wrong data
- Brand shows data from different column
- Varietal shows wrong value

### Solutions:

#### Solution 1: Check Column Indices
1. Run Deep Diagnostic
2. Check Execution Log for column positions
3. Verify indices match your sheet
4. Update script if wrong

#### Solution 2: Verify Column Names
1. Check actual column names in sheet
2. Compare with what script expects
3. Update script with correct names

#### Solution 3: Check Data Location
1. Maybe data is in different columns
2. Run Deep Diagnostic to see structure
3. Update script to read from correct columns

---

## Problem 8: Script Runs Too Slowly

### Symptoms:
- "Run All Rows" takes very long
- Each row takes several seconds

### Solutions:

#### Solution 1: This is Normal
1. Script waits 1 second between rows
2. Web requests take time
3. 20 rows = ~20+ seconds minimum

#### Solution 2: Reduce Delay (Risky)
```javascript
// In enrichAllRows(), reduce delay:
Utilities.sleep(500);  // Changed from 1000 to 500 (0.5 seconds)
// Warning: May increase blocking risk
```

#### Solution 3: Process Fewer Rows
1. Instead of 20 rows, process 10
2. Or process one row at a time
3. Faster but more manual

---

## Getting Help

### What to Include:

1. **Execution Log Output:**
   - Copy entire log from most recent execution
   - Shows exactly what happened

2. **Deep Diagnostic Output:**
   - Run Deep Diagnostic
   - Copy the output
   - Shows sheet structure

3. **Sheet Structure:**
   - Column names (Row 1)
   - Sample data (Row 2)
   - Which version of script you're using

4. **What You Tried:**
   - Which solutions you attempted
   - What happened with each

---

## Prevention Tips

### Before Running:
1. ✅ Run Deep Diagnostic first
2. ✅ Verify column names match
3. ✅ Test on one row before all rows
4. ✅ Check Execution Log after each test

### Best Practices:
1. ✅ Always check Execution Log
2. ✅ Test with Mock version first
3. ✅ Process small batches
4. ✅ Accept that some requests will fail

---

## Summary

**Most Common Issues:**
1. Columns not found → Run Deep Diagnostic
2. HTTP 403 → Wait and retry (normal)
3. Menu doesn't appear → Refresh sheet
4. Cells not filling → Check Execution Log

**Always Check:**
- Execution Log (shows what happened)
- Deep Diagnostic (shows sheet structure)
- Column names (must match exactly)

**Remember:**
- HTTP 403 is normal (not a bug)
- Empty rows should be skipped
- Some wines won't be found
- Success rate of 30-50% is reasonable

---

**When in doubt, check the Execution Log - it tells you everything!**
