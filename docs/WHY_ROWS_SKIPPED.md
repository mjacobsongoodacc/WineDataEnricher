# Why Rows Are Being Skipped

## The Problem

You run "Run All Rows" but some rows are skipped and not processed.

---

## Why Rows Get Skipped

### 1. Row Has No Data (Most Common)

**What Happens:**
- Script checks if row has ANY data in ANY column
- If row is completely empty, it's skipped
- Log shows: `⚠️ SKIPPED: No Brand or Varietal data`

**Why:**
- Empty rows don't have wine data to process
- No point searching for nothing

**This is Expected:** Empty rows should be skipped.

---

### 2. No Brand AND No Varietal Data

**What Happens:**
- Row has some data, but not in Brand or Varietal columns
- Script needs at least Brand OR Varietal to search
- Row gets skipped

**Example:**
- Row has: ID, sequence, Code2, TastingYear
- But NO Brand and NO Varietal
- Script can't build search query without wine name

**Solution:**
- Make sure Brand or Varietal column has data
- Or update script to use different columns

---

### 3. Header Row (Row 1)

**What Happens:**
- If you select Row 1 (header row), script skips it
- Log shows: `Select a data row, not the header`

**Why:**
- Header row contains column names, not wine data
- Script needs actual wine data to process

**This is Expected:** Header row should always be skipped.

---

## How the Script Checks for Data

### Current Logic:

```javascript
function hasData(sheet, rowNum) {
  const lastCol = sheet.getLastColumn();
  const rowData = sheet.getRange(rowNum, 1, 1, lastCol).getValues()[0];
  
  // Check if row has ANY data
  return rowData.some(cell => String(cell || '').trim() !== '');
}
```

**What This Does:**
- Gets all cells in the row
- Checks if ANY cell has non-empty data
- Returns true if row has any data, false if completely empty

### Then in processRow():

```javascript
if (!brand && !varietal) {
  Logger.log(`⚠️  SKIPPED: No Brand or Varietal data`);
  return;
}
```

**What This Does:**
- Even if row has data, checks if Brand OR Varietal exists
- If both are empty, skips the row
- Needs at least one to build search query

---

## How to Check Why a Row Was Skipped

### Step 1: Check Execution Log

Look for these messages:

```
Processing row 5...
[ROW 5] Processing...
Brand: ""
Varietal: ""
Year: ""
⚠️  SKIPPED: No Brand or Varietal data
```

This tells you:
- Which row was processed
- What data was found (or not found)
- Why it was skipped

### Step 2: Check Your Sheet

1. Look at the row that was skipped
2. Does it have data in Brand column?
3. Does it have data in Varietal column?
4. If both are empty, that's why it was skipped

---

## Common Scenarios

### Scenario 1: Empty Row
```
Row 5: [empty] [empty] [empty] ...
Result: Skipped (no data at all)
```

### Scenario 2: Data But No Wine Info
```
Row 5: ID=123, sequence=5, Code2=ABC, TastingYear=2019
       Brand=[empty], Varietal=[empty]
Result: Skipped (no Brand or Varietal)
```

### Scenario 3: Has Wine Info
```
Row 5: Brand="Château Margaux", Varietal="Bordeaux Blend"
Result: Processed ✅
```

---

## Solutions

### If Rows Should Have Data But Are Skipped:

1. **Check Column Names:**
   - Run: **Debug: Deep Diagnostic**
   - Verify Brand/Varietal columns exist
   - Check if column names match exactly

2. **Check Data Location:**
   - Maybe Brand data is in different column
   - Maybe column name is different (e.g., "BrandName" not "Brand")
   - Update script to use correct column names

3. **Check for Hidden Characters:**
   - Data might have extra spaces
   - Data might be in different format
   - Check Execution Log to see what script reads

### If You Want to Process Rows Without Brand/Varietal:

Update the script to use different columns:

```javascript
// Instead of Brand/Varietal, use other columns:
const wineNameIdx = headerRow.findIndex(h => String(h || '').trim() === 'WineName');
const wineName = wineNameIdx >= 0 ? String(dataRow[wineNameIdx] || '').trim() : '';

if (!wineName) {
  Logger.log(`⚠️  SKIPPED: No wine name data`);
  return;
}
```

---

## Expected Behavior

### Normal Skipping:
- ✅ Empty rows → Skipped (expected)
- ✅ Header row → Skipped (expected)
- ✅ Rows with no Brand/Varietal → Skipped (expected)

### Problem Skipping:
- ❌ Rows WITH Brand/Varietal data → Skipped (problem!)
  - Check column names
  - Run Deep Diagnostic
  - Check Execution Log

---

## Summary

**Rows are skipped when:**
1. Row is completely empty
2. Row has no Brand AND no Varietal data
3. Row is the header row (Row 1)

**This is usually EXPECTED behavior** - empty rows or rows without wine data should be skipped.

**If rows with data are being skipped:**
- Check Execution Log to see why
- Run Deep Diagnostic to verify column structure
- Verify Brand/Varietal columns have correct names

**Check Execution Log** - it tells you exactly why each row was skipped!
