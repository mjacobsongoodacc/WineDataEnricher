# Quick Start Guide - Wine Enricher Script

## 3-Step Installation

### Step 1: Open Google Apps Script
1. Open your Google Sheet
2. Click **Extensions** → **Apps Script**
3. Delete any existing code in the editor

### Step 2: Copy Script
1. Open `scripts/WineEnricher_FIXED.gs` from this project
2. Copy ALL the code
3. Paste it into the Apps Script editor
4. Click **Save** (💾 icon or Ctrl+S / Cmd+S)

### Step 3: Use the Script
1. Close the Apps Script window
2. Refresh your Google Sheet (F5 or reload page)
3. You should see a new menu: **Wine Enricher**
4. Click **Wine Enricher** → **Run on Active Row** (test on one row first!)

---

## First Time Setup

### Before Running on All Rows:
1. **Run Deep Diagnostic First:**
   - Click: Wine Enricher → Debug: Deep Diagnostic
   - Check Execution Log (Extensions → Apps Script → Execution Log)
   - Verify that Brand, Varietal, TastingYear columns are found

2. **Test on One Row:**
   - Select a row with wine data (not the header row)
   - Click: Wine Enricher → Run on Active Row
   - Check Execution Log to see what happened

3. **Check Results:**
   - Look at your sheet - did it fill the WineSearcherLink column?
   - Check the Status column - what does it say?

---

## Understanding Execution Logs

### How to View Logs:
1. Go to: **Extensions** → **Apps Script**
2. Click **Execution Log** (clock icon on left sidebar)
3. Click on the most recent execution
4. Read the log output

### What to Look For:
- ✅ **Success:** "Found: https://..." means wine link was found
- ⚠️ **Blocked:** "BLOCKED (403)" means website blocked your request (wait 1-2 hours)
- ❌ **Not Found:** "Couldn't extract link" means wine not in database
- 🔍 **Column Issues:** "Brand column index: -1" means column not found

---

## Troubleshooting

### Menu Doesn't Appear?
- Refresh the sheet (F5)
- Make sure you saved the script
- Check that `onOpen()` function exists in your script

### Script Does Nothing?
- Check Execution Log for errors
- Make sure you selected a data row (not header row)
- Verify columns exist: Brand, Varietal, TastingYear

### Getting HTTP 403 Errors?
- This is NORMAL - wine sites block bots
- Wait 1-2 hours and try again
- Or increase delay in CONFIG (change BASE_DELAY to 3000-5000)

### Columns Not Found?
- Run: Wine Enricher → Debug: Deep Diagnostic
- Check Execution Log to see actual column names
- Column names might be different than expected

---

## Next Steps

1. ✅ Install script
2. ✅ Run Deep Diagnostic
3. ✅ Test on one row
4. ✅ Check Execution Log
5. ✅ If working, try "Run All Rows" (processes max 20 rows)

---

**Need Help?** Check the other documentation files in the `docs/` folder.
