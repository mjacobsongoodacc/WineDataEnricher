/**
 * WINE ENRICHER - DIAGNOSTIC VERSION
 * 
 * Simplified version focused on diagnostics
 * Only searches Wine-Searcher (not Vivino)
 * Clear, step-by-step logging
 */

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  BASE_DELAY: 1000,
  FETCH_TIMEOUT: 15000,
  USER_AGENT: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
};

// ============================================================================
// MENU
// ============================================================================

function onOpen() {
  try {
    const ui = SpreadsheetApp.getUi();
    ui.createMenu('Wine Enricher (Diagnostic)')
      .addItem('Run on Active Row', 'enrichActiveRow')
      .addItem('Debug: Show Sheet Info', 'debugShowSheetInfo')
      .addToUi();
  } catch (e) {
    // Silent fail
  }
}

// ============================================================================
// MAIN FUNCTIONS
// ============================================================================

function enrichActiveRow() {
  try {
    Logger.log('\n' + '='.repeat(80));
    Logger.log('DIAGNOSTIC MODE - enrichActiveRow()');
    Logger.log('='.repeat(80));
    
    const sheet = SpreadsheetApp.getActiveSheet();
    const rowNum = sheet.getActiveRange().getRow();
    
    Logger.log(`Selected row: ${rowNum}`);
    
    if (rowNum === 1) {
      SpreadsheetApp.getUi().alert('Select a data row, not the header');
      return;
    }
    
    processRow(sheet, rowNum);
    SpreadsheetApp.getUi().alert(`Row ${rowNum} processed! Check Execution Log.`);
  } catch (e) {
    Logger.log('ERROR: ' + e.message);
    Logger.log('STACK: ' + e.stack);
    SpreadsheetApp.getUi().alert('Error: ' + e.message);
  }
}

function debugShowSheetInfo() {
  try {
    Logger.log('\n' + '='.repeat(80));
    Logger.log('DEBUG: Sheet Information');
    Logger.log('='.repeat(80));
    
    const sheet = SpreadsheetApp.getActiveSheet();
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    
    Logger.log(`Sheet: ${sheet.getName()}`);
    Logger.log(`Dimensions: ${lastRow} rows × ${lastCol} columns`);
    
    const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    
    Logger.log(`\nAll ${lastCol} columns:`);
    for (let i = 0; i < headerRow.length; i++) {
      const colName = String(headerRow[i] || '').trim();
      Logger.log(`  [${i+1}] "${colName}"`);
    }
    
    SpreadsheetApp.getUi().alert('Check Execution Log for sheet info');
  } catch (e) {
    Logger.log('ERROR: ' + e.message);
    SpreadsheetApp.getUi().alert('Error: ' + e.message);
  }
}

// ============================================================================
// CORE PROCESSING
// ============================================================================

function processRow(sheet, rowNum) {
  Logger.log(`\n[STEP 1] Reading row ${rowNum}...`);
  
  const lastCol = sheet.getLastColumn();
  Logger.log(`[STEP 2] Sheet has ${lastCol} columns`);
  
  const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  Logger.log(`[STEP 3] Header row length: ${headerRow.length}`);
  
  Logger.log(`[STEP 4] First 10 headers:`);
  for (let i = 0; i < Math.min(10, headerRow.length); i++) {
    Logger.log(`  Column ${i+1}: "${headerRow[i]}"`);
  }
  
  const dataRow = sheet.getRange(rowNum, 1, 1, lastCol).getValues()[0];
  Logger.log(`[STEP 5] Data row length: ${dataRow.length}`);
  
  // Find columns
  Logger.log(`[STEP 6] Searching for column names...`);
  const brandIdx = headerRow.findIndex(h => String(h || '').trim() === 'Brand');
  const varietalIdx = headerRow.findIndex(h => String(h || '').trim() === 'Varietal');
  const yearIdx = headerRow.findIndex(h => String(h || '').trim() === 'TastingYear');
  
  Logger.log(`[STEP 7] Column indices:`);
  Logger.log(`  Brand: ${brandIdx >= 0 ? brandIdx + 1 : 'NOT FOUND'}`);
  Logger.log(`  Varietal: ${varietalIdx >= 0 ? varietalIdx + 1 : 'NOT FOUND'}`);
  Logger.log(`  Year: ${yearIdx >= 0 ? yearIdx + 1 : 'NOT FOUND'}`);
  
  const brand = brandIdx >= 0 ? String(dataRow[brandIdx] || '').trim() : '';
  const varietal = varietalIdx >= 0 ? String(dataRow[varietalIdx] || '').trim() : '';
  const year = yearIdx >= 0 ? String(dataRow[yearIdx] || '').trim() : '';
  
  Logger.log(`[STEP 8] Extracted data:`);
  Logger.log(`  Brand: "${brand}"`);
  Logger.log(`  Varietal: "${varietal}"`);
  Logger.log(`  Year: "${year}"`);
  
  if (!brand && !varietal) {
    Logger.log(`[STEP 9] SKIPPED: No Brand or Varietal data`);
    return;
  }
  
  const query = `${brand} ${varietal} ${year}`.trim();
  Logger.log(`[STEP 10] Search query: "${query}"`);
  
  Logger.log(`[STEP 11] Searching Wine-Searcher...`);
  const wsLink = searchWineSearcher(query);
  
  if (wsLink) {
    Logger.log(`[STEP 12] ✅ Found: ${wsLink}`);
    
    const wsLinkIdx = headerRow.findIndex(h => String(h || '').trim() === 'WineSearcherLink');
    if (wsLinkIdx >= 0) {
      sheet.getRange(rowNum, wsLinkIdx + 1).setValue(wsLink);
      Logger.log(`[STEP 13] ✅ Wrote to column ${wsLinkIdx + 1}`);
    } else {
      Logger.log(`[STEP 13] ⚠️  WineSearcherLink column not found`);
    }
  } else {
    Logger.log(`[STEP 12] ❌ Not found or blocked`);
  }
}

// ============================================================================
// WEB SCRAPING
// ============================================================================

function searchWineSearcher(query) {
  try {
    const url = `https://www.wine-searcher.com/find/${encodeURIComponent(query)}`;
    Logger.log(`  URL: ${url}`);
    
    const response = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      timeout: 15,
      headers: {
        'User-Agent': CONFIG.USER_AGENT
      }
    });
    
    const code = response.getResponseCode();
    Logger.log(`  HTTP ${code}`);
    
    if (code === 200) {
      const html = response.getContentText();
      Logger.log(`  Got ${html.length} bytes`);
      
      const match = html.match(/href="(\/wines\/[^"]+)"/);
      if (match) {
        return 'https://www.wine-searcher.com' + match[1];
      } else {
        Logger.log(`  Couldn't extract link from HTML`);
        return null;
      }
    } else if (code === 403) {
      Logger.log(`  BLOCKED (403)`);
      return null;
    } else {
      Logger.log(`  Error: HTTP ${code}`);
      return null;
    }
  } catch (e) {
    Logger.log(`  Exception: ${e.message}`);
    return null;
  }
}
