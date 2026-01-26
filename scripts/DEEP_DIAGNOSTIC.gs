/**
 * DEEP DIAGNOSTIC - Standalone Script
 * 
 * Use this to understand your sheet structure
 * Run this BEFORE using the main Wine Enricher script
 */

function onOpen() {
  try {
    const ui = SpreadsheetApp.getUi();
    ui.createMenu('Deep Diagnostic')
      .addItem('Run Deep Diagnostic', 'deepDiagnostic')
      .addToUi();
  } catch (e) {
    // Silent fail
  }
}

function deepDiagnostic() {
  try {
    Logger.log('\n' + '='.repeat(80));
    Logger.log('DEEP DIAGNOSTIC - Finding Header Structure');
    Logger.log('='.repeat(80));
    
    const sheet = SpreadsheetApp.getActiveSheet();
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    
    Logger.log(`\nSheet: ${sheet.getName()}`);
    Logger.log(`Dimensions: ${lastRow} rows × ${lastCol} columns`);
    
    // Check first 5 rows to find where headers are
    Logger.log(`\n\nChecking first 5 rows for headers:\n`);
    
    for (let row = 1; row <= Math.min(5, lastRow); row++) {
      const rowData = sheet.getRange(row, 1, 1, lastCol).getValues()[0];
      const nonEmptyCols = [];
      
      for (let col = 0; col < lastCol; col++) {
        const val = String(rowData[col] || '').trim();
        if (val) {
          nonEmptyCols.push(`[Col ${col+1}] = "${val}"`);
        }
      }
      
      Logger.log(`ROW ${row}: ${nonEmptyCols.length > 0 ? nonEmptyCols.join(', ') : '(EMPTY)'}`);
    }
    
    // Now show the full first row in detail
    Logger.log(`\n\nFull Row 1 (first 10 columns):\n`);
    const row1 = sheet.getRange(1, 1, 1, Math.min(10, lastCol)).getValues()[0];
    for (let i = 0; i < row1.length; i++) {
      Logger.log(`  Col ${i+1}: "${row1[i]}"`);
    }
    
    // Show all rows with data in columns 1-10
    Logger.log(`\n\nFirst 10 rows (columns 1-10):\n`);
    for (let row = 1; row <= Math.min(10, lastRow); row++) {
      const rowData = sheet.getRange(row, 1, 1, 10).getValues()[0];
      const vals = rowData.map(v => {
        const str = String(v || '').trim();
        return str.length > 20 ? str.substring(0, 20) + '...' : str;
      });
      Logger.log(`Row ${row}: ${vals.join(' | ')}`);
    }
    
    // Look for "Brand" column specifically
    Logger.log(`\n\nSearching for "Brand" in first 10 rows:\n`);
    let foundBrand = false;
    for (let row = 1; row <= Math.min(10, lastRow); row++) {
      const rowData = sheet.getRange(row, 1, 1, lastCol).getValues()[0];
      for (let col = 0; col < lastCol; col++) {
        const val = String(rowData[col] || '').trim();
        if (val.toLowerCase().includes('brand')) {
          Logger.log(`Found "Brand" at Row ${row}, Column ${col+1}: "${val}"`);
          foundBrand = true;
        }
      }
    }
    
    if (!foundBrand) {
      Logger.log(`"Brand" column NOT FOUND in first 10 rows!`);
    }
    
    // Look for other key columns
    Logger.log(`\n\nSearching for key columns in Row 1:\n`);
    const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    const keyColumns = ['Brand', 'Varietal', 'TastingYear', 'WineSearcherLink', 'Status'];
    
    for (const keyCol of keyColumns) {
      const idx = headerRow.findIndex(h => String(h || '').trim() === keyCol);
      if (idx >= 0) {
        Logger.log(`✅ Found "${keyCol}" at Column ${idx + 1}`);
      } else {
        Logger.log(`❌ "${keyCol}" NOT FOUND`);
      }
    }
    
    SpreadsheetApp.getUi().alert('Deep diagnostic complete. Check Execution Log.');
  } catch (e) {
    Logger.log('ERROR: ' + e.message);
    Logger.log('STACK: ' + e.stack);
    SpreadsheetApp.getUi().alert('Error: ' + e.message);
  }
}
