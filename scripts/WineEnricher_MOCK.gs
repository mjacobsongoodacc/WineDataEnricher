/**
 * WINE ENRICHER - MOCK VERSION
 * 
 * For testing - uses hardcoded mock data instead of web scraping
 * No network requests needed
 * Perfect for verifying menu/UI works
 */

// ============================================================================
// MENU
// ============================================================================

function onOpen() {
  try {
    const ui = SpreadsheetApp.getUi();
    ui.createMenu('Wine Enricher (Mock)')
      .addItem('Run on Active Row', 'enrichActiveRow')
      .addItem('Run All Rows', 'enrichAllRows')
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
    Logger.log('enrichActiveRow() CALLED (MOCK MODE)');
    Logger.log('='.repeat(80));
    
    const sheet = SpreadsheetApp.getActiveSheet();
    const rowNum = sheet.getActiveRange().getRow();
    
    Logger.log(`Selected row: ${rowNum}`);
    
    if (rowNum === 1) {
      SpreadsheetApp.getUi().alert('Select a data row, not the header');
      return;
    }
    
    processRow(sheet, rowNum);
    SpreadsheetApp.getUi().alert(`Row ${rowNum} processed! (Mock data)`);
  } catch (e) {
    Logger.log('ERROR: ' + e.message);
    SpreadsheetApp.getUi().alert('Error: ' + e.message);
  }
}

function enrichAllRows() {
  try {
    Logger.log('\n' + '='.repeat(80));
    Logger.log('enrichAllRows() CALLED (MOCK MODE)');
    Logger.log('='.repeat(80));
    
    const sheet = SpreadsheetApp.getActiveSheet();
    const lastRow = sheet.getLastRow();
    let count = 0;
    
    for (let row = 2; row <= lastRow && count < 20; row++) {
      if (hasData(sheet, row)) {
        Logger.log(`\nProcessing row ${row}...`);
        processRow(sheet, row);
        count++;
        Utilities.sleep(500); // Faster in mock mode
      }
    }
    
    SpreadsheetApp.getUi().alert(`Processed ${count} rows (Mock data)`);
  } catch (e) {
    Logger.log('ERROR: ' + e.message);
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

function hasData(sheet, rowNum) {
  const lastCol = sheet.getLastColumn();
  const rowData = sheet.getRange(rowNum, 1, 1, lastCol).getValues()[0];
  return rowData.some(cell => String(cell || '').trim() !== '');
}

function processRow(sheet, rowNum) {
  const lastCol = sheet.getLastColumn();
  Logger.log(`\n[ROW ${rowNum}] Processing (MOCK MODE)...`);
  
  const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const dataRow = sheet.getRange(rowNum, 1, 1, lastCol).getValues()[0];
  
  // Find columns
  const brandIdx = headerRow.findIndex(h => String(h || '').trim() === 'Brand');
  const varietalIdx = headerRow.findIndex(h => String(h || '').trim() === 'Varietal');
  const yearIdx = headerRow.findIndex(h => String(h || '').trim() === 'TastingYear');
  
  const brand = brandIdx >= 0 ? String(dataRow[brandIdx] || '').trim() : '';
  const varietal = varietalIdx >= 0 ? String(dataRow[varietalIdx] || '').trim() : '';
  const year = yearIdx >= 0 ? String(dataRow[yearIdx] || '').trim() : '';
  
  Logger.log(`Brand: "${brand}", Varietal: "${varietal}", Year: "${year}"`);
  
  // Mock data - return fake links for testing
  const mockData = getMockData(brand, varietal, year);
  
  if (mockData) {
    Logger.log(`✅ Mock data found: ${mockData.link}`);
    
    // Write to sheet
    const wsLinkIdx = headerRow.findIndex(h => String(h || '').trim() === 'WineSearcherLink');
    if (wsLinkIdx >= 0) {
      sheet.getRange(rowNum, wsLinkIdx + 1).setValue(mockData.link);
      Logger.log(`✅ Wrote mock link to column ${wsLinkIdx + 1}`);
    }
    
    const statusIdx = headerRow.findIndex(h => String(h || '').trim() === 'Status');
    if (statusIdx >= 0) {
      sheet.getRange(rowNum, statusIdx + 1).setValue('OK (MOCK)');
    }
  } else {
    Logger.log(`❌ No mock data for this wine`);
    
    const statusIdx = headerRow.findIndex(h => String(h || '').trim() === 'Status');
    if (statusIdx >= 0) {
      sheet.getRange(rowNum, statusIdx + 1).setValue('NOT_FOUND (MOCK)');
    }
  }
}

// ============================================================================
// MOCK DATA
// ============================================================================

function getMockData(brand, varietal, year) {
  // Mock database of test wines
  const mockWines = {
    'château margaux': {
      link: 'https://www.wine-searcher.com/wines/chateau-margaux-2019',
      grapes: 'Cabernet Sauvignon, Merlot',
      style: 'Red',
      country: 'France',
      region: 'Bordeaux'
    },
    'opus one': {
      link: 'https://www.wine-searcher.com/wines/opus-one-2020',
      grapes: 'Cabernet Sauvignon, Cabernet Franc',
      style: 'Red',
      country: 'USA',
      region: 'Napa Valley'
    },
    'veuve clicquot': {
      link: 'https://www.wine-searcher.com/wines/veuve-clicquot-2015',
      grapes: 'Chardonnay, Pinot Noir',
      style: 'Sparkling',
      country: 'France',
      region: 'Champagne'
    }
  };
  
  // Simple matching - check if brand contains any mock wine name
  const searchKey = (brand + ' ' + varietal).toLowerCase();
  
  for (const wineName in mockWines) {
    if (searchKey.includes(wineName)) {
      return mockWines[wineName];
    }
  }
  
  return null;
}
