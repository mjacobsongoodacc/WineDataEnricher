# How to Read Execution Logs

## What Are Execution Logs?

Execution logs are detailed console output from your Google Apps Script. They show exactly what the script is doing, step by step.

---

## How to View Execution Logs

### Step 1: Open Apps Script
1. In your Google Sheet, click **Extensions** → **Apps Script**
2. Or go directly to: [script.google.com](https://script.google.com)

### Step 2: Open Execution Log
1. Click the **Execution Log** icon (⏱️ clock icon) in the left sidebar
2. You'll see a list of all script executions
3. Click on the most recent one to see details

### Step 3: Read the Log
- Logs show timestamps and messages
- Each `Logger.log()` statement appears as a line
- Errors appear in red

---

## Understanding Log Output

### Example Log Structure:

```
================================================================================
enrichActiveRow() CALLED
================================================================================
Selected row: 5

[ROW 5] Processing...
lastCol: 22
headerRow.length: 22
First 5 headers: "Wines_ForCoding2[55]", "", "", "", ""
Found 3 columns: Wines_ForCoding2[55], Status, SourceURL
Brand column index: -1
Varietal column index: -1
Year column index: -1
Brand: ""
Varietal: ""
Year: ""
⚠️  SKIPPED: No Brand or Varietal data
```

### What This Tells You:

1. **Function Called:** `enrichActiveRow()` - you clicked "Run on Active Row"
2. **Row Selected:** Row 5 was selected
3. **Sheet Info:** Sheet has 22 columns
4. **Problem:** Only found 3 columns, Brand/Varietal not found (index: -1)
5. **Result:** Row was skipped because no Brand/Varietal data

---

## Common Log Messages

### ✅ Success Messages:
- `✅ Found: https://...` - Wine link found successfully
- `✅ Wrote to WineSearcherLink column (12)` - Data written to sheet
- `HTTP 200` - Website request successful

### ⚠️ Warning Messages:
- `⚠️ SKIPPED: No Brand or Varietal data` - Row skipped (no data)
- `⚠️ WineSearcherLink column not found` - Column doesn't exist in sheet
- `Brand column index: -1` - Column not found (might be wrong name)

### ❌ Error Messages:
- `❌ Not found or blocked` - Wine not found or website blocked
- `BLOCKED (403)` - Website blocked your IP address
- `ERROR: ...` - Something went wrong (check error message)

### 🔍 Diagnostic Messages:
- `Found X columns: ...` - Shows which columns script found
- `Brand: "..."` - Shows extracted wine data
- `Searching for: "..."` - Shows search query being used

---

## What to Look For

### When Testing:
1. **Check column detection:**
   - Look for: `Found X columns: ...`
   - Should find Brand, Varietal, TastingYear
   - If not, columns might have different names

2. **Check data extraction:**
   - Look for: `Brand: "..."`, `Varietal: "..."`, `Year: "..."`
   - Should show actual wine data from your sheet
   - If empty, column mapping is wrong

3. **Check web requests:**
   - Look for: `HTTP 200` (success) or `HTTP 403` (blocked)
   - 403 is normal - wait 1-2 hours and retry

4. **Check results:**
   - Look for: `✅ Wrote to...` or `❌ Not found`
   - This tells you if data was written to sheet

---

## Debugging Tips

### If Columns Not Found:
1. Run: **Debug: Deep Diagnostic**
2. Check log for: `Searching for "Brand" in first 10 rows`
3. See what column names actually exist
4. Update script with correct column names

### If Data Not Extracted:
1. Check log for: `Brand: "..."` - is it empty?
2. Verify row has data in Brand/Varietal columns
3. Check column indices match your sheet

### If Website Blocked:
1. Look for: `BLOCKED (403)` in log
2. This is normal - wine sites block bots
3. Wait 1-2 hours, then try again
4. Or increase delay in CONFIG

---

## Example: Successful Execution

```
================================================================================
enrichActiveRow() CALLED
================================================================================
Selected row: 10

[ROW 10] Processing...
lastCol: 22
Found 22 columns: ID, sequence, Code2, TastingYear, ..., Brand, Varietal, ...
Brand column index: 7
Varietal column index: 8
Year column index: 3
Brand: "Château Margaux"
Varietal: "Bordeaux Blend"
Year: "2019"
Searching for: "Château Margaux Bordeaux Blend 2019"
Fetching from Wine-Searcher...
  URL: https://www.wine-searcher.com/find/Ch%C3%A2teau%20Margaux%20Bordeaux%20Blend%202019
  HTTP 200
  Got 45231 bytes
✅ Found: https://www.wine-searcher.com/wines/chateau-margaux-2019
✅ Wrote to WineSearcherLink column (11)
```

This shows a successful run - columns found, data extracted, website responded, link written to sheet.

---

## Example: Failed Execution

```
================================================================================
enrichActiveRow() CALLED
================================================================================
Selected row: 5

[ROW 5] Processing...
Found 3 columns: Wines_ForCoding2[55], Status, SourceURL
Brand column index: -1
Varietal column index: -1
Year column index: -1
Brand: ""
Varietal: ""
Year: ""
⚠️  SKIPPED: No Brand or Varietal data
```

This shows columns weren't found - need to run Deep Diagnostic to understand sheet structure.

---

**Tip:** Always check Execution Log when something doesn't work - it tells you exactly what went wrong!
