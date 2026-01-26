# Mock Version Guide - Testing Without Web Requests

## What Is This?

`WineEnricher_MOCK.gs` is a test version that uses hardcoded mock data instead of making real web requests. Perfect for testing the script without worrying about website blocking or network issues.

---

## When to Use Mock Version

### Use Mock Version When:
- ✅ Testing menu and UI functionality
- ✅ Verifying script works without network issues
- ✅ Testing column reading and data extraction
- ✅ Learning how the script works
- ✅ Website is blocking you (HTTP 403)

### Don't Use Mock Version When:
- ❌ You want real wine data
- ❌ You're ready for production
- ❌ You need actual Wine-Searcher links

---

## Installation

### Step 1: Copy Script
1. Open `scripts/WineEnricher_MOCK.gs`
2. Copy ALL the code
3. Paste into Google Apps Script editor
4. Save (Ctrl+S / Cmd+S)

### Step 2: Refresh Sheet
1. Close Apps Script window
2. Refresh Google Sheet (F5)
3. Menu should appear: **Wine Enricher (Mock)**

---

## Mock Data Included

The mock version includes 3 test wines:

### 1. Château Margaux 2019
- **Brand:** Château Margaux (or contains "château margaux")
- **Varietal:** Bordeaux Blend (or any varietal)
- **Year:** 2019 (or any year)
- **Mock Link:** `https://www.wine-searcher.com/wines/chateau-margaux-2019`

### 2. Opus One 2020
- **Brand:** Opus One (or contains "opus one")
- **Varietal:** Any varietal
- **Year:** Any year
- **Mock Link:** `https://www.wine-searcher.com/wines/opus-one-2020`

### 3. Veuve Clicquot 2015
- **Brand:** Veuve Clicquot (or contains "veuve clicquot")
- **Varietal:** Any varietal
- **Year:** Any year
- **Mock Link:** `https://www.wine-searcher.com/wines/veuve-clicquot-2015`

---

## How It Works

### Matching Logic:

The mock version matches wines by brand name (case-insensitive):

```javascript
// If your sheet has:
Brand: "Château Margaux"
Varietal: "Bordeaux Blend"
Year: "2019"

// Mock version will find it and return:
Link: "https://www.wine-searcher.com/wines/chateau-margaux-2019"
Status: "OK (MOCK)"
```

### If Wine Not in Mock Database:

```javascript
// If your sheet has:
Brand: "Some Other Wine"
Varietal: "Pinot Noir"
Year: "2020"

// Mock version will return:
Status: "NOT_FOUND (MOCK)"
```

---

## Menu Options

### 1. Run on Active Row
- Processes selected row with mock data
- Shows "(Mock data)" in alert
- Perfect for testing

### 2. Run All Rows
- Processes up to 20 rows
- Uses mock data for matching wines
- Faster than real version (no network delays)

### 3. Debug: Show Sheet Info
- Shows sheet structure
- Lists all columns
- Same as other versions

---

## Testing Workflow

### Step 1: Test Menu
1. Refresh sheet
2. Verify menu appears: **Wine Enricher (Mock)**
3. Click menu - should show options
4. ✅ Menu works!

### Step 2: Test Column Reading
1. Click: Debug: Show Sheet Info
2. Check Execution Log
3. Verify columns are found
4. ✅ Column reading works!

### Step 3: Test Data Extraction
1. Select row with "Château Margaux" (or other mock wine)
2. Click: Run on Active Row
3. Check Execution Log - should extract Brand/Varietal
4. ✅ Data extraction works!

### Step 4: Test Mock Matching
1. Check Execution Log
2. Should show: `✅ Mock data found: https://...`
3. Check sheet - WineSearcherLink should be filled
4. Status should show: "OK (MOCK)"
5. ✅ Mock matching works!

### Step 5: Test Writing to Sheet
1. Check that link was written to WineSearcherLink column
2. Check that status was written to Status column
3. ✅ Sheet writing works!

---

## Example Execution Log

```
================================================================================
enrichActiveRow() CALLED (MOCK MODE)
================================================================================
Selected row: 5

[ROW 5] Processing (MOCK MODE)...
Brand: "Château Margaux"
Varietal: "Bordeaux Blend"
Year: "2019"
✅ Mock data found: https://www.wine-searcher.com/wines/chateau-margaux-2019
✅ Wrote mock link to column 11
```

---

## Advantages of Mock Version

### ✅ No Network Issues:
- No HTTP 403 errors
- No timeouts
- No rate limiting
- Instant results

### ✅ Reliable Testing:
- Always works (if wine in mock database)
- Predictable results
- Good for testing script logic

### ✅ Fast:
- No network delays
- Processes rows quickly
- Good for testing many rows

### ✅ Safe:
- No risk of getting IP blocked
- No external dependencies
- Can test anytime

---

## Limitations

### ❌ Only 3 Wines:
- Only matches 3 specific wines
- Other wines will show "NOT_FOUND (MOCK)"
- Need to add more wines to mock database

### ❌ Not Real Data:
- Links are fake (but formatted correctly)
- Data is hardcoded
- Not useful for production

### ❌ Simple Matching:
- Only matches by brand name
- Case-insensitive partial match
- Might match incorrectly

---

## Adding More Mock Wines

### How to Add:

Edit the `getMockData()` function:

```javascript
function getMockData(brand, varietal, year) {
  const mockWines = {
    'château margaux': {
      link: 'https://www.wine-searcher.com/wines/chateau-margaux-2019',
      // ... other data
    },
    'opus one': {
      // ... existing
    },
    'veuve clicquot': {
      // ... existing
    },
    // ADD NEW WINE HERE:
    'dom perignon': {
      link: 'https://www.wine-searcher.com/wines/dom-perignon-2012',
      grapes: 'Chardonnay, Pinot Noir',
      style: 'Sparkling',
      country: 'France',
      region: 'Champagne'
    }
  };
  
  // ... rest of function
}
```

### Key Points:
- Key is lowercase brand name (or part of it)
- Value is object with link and other data
- Matching is case-insensitive partial match

---

## When to Switch to Real Version

### Switch When:
- ✅ Mock version works correctly
- ✅ Menu and UI work
- ✅ Column reading works
- ✅ Data extraction works
- ✅ Sheet writing works
- ✅ Ready for real wine data

### Stay on Mock When:
- ❌ Still testing functionality
- ❌ Website blocking you
- ❌ Want to test without network
- ❌ Learning how script works

---

## Summary

**Mock Version is for:**
- 🧪 Testing without network
- 🚀 Verifying functionality
- 📚 Learning how script works
- ✅ Confirming everything works before production

**Use it to:**
- Test menu and UI
- Verify column reading
- Test data extraction
- Test sheet writing
- Avoid website blocking issues

**Then switch to Fixed Version:**
- Once everything works
- When ready for real data
- To get actual Wine-Searcher links

---

**Mock version is perfect for testing - use it to verify everything works before going live!**
