/**
 * SIMPLE DIAGNOSTIC - Show Data
 * 
 * Simple script to show what data is in your sheet
 */

function onOpen() {
  try {
    const ui = SpreadsheetApp.getUi();
    ui.createMenu('Show Data')
      .addItem('Show First Row Data', 'showFirstRow')
      .addItem('Show All Headers', 'showAllHeaders')
      .addToUi();
  } catch (e) {
    // Silent fail
  }
}

function showFirstRow() {
  try {
    const sheet = SpreadsheetApp.getActiveSheet();
    const lastCol = sheet.getLastColumn();
    const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    
    Logger.log('\n=== FIRST ROW (HEADERS) ===');
    for (let i = 0; i < headerRow.length; i++) {
      Logger.log(`Column ${i+1}: "${headerRow[i]}"`);
    }
    
    SpreadsheetApp.getUi().alert('Check Execution Log for first row data');
  } catch (e) {
    Logger.log('ERROR: ' + e.message);
    SpreadsheetApp.getUi().alert('Error: ' + e.message);
  }
}

function showAllHeaders() {
  try {
    const sheet = SpreadsheetApp.getActiveSheet();
    const lastCol = sheet.getLastColumn();
    const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    
    Logger.log('\n=== ALL HEADERS ===');
    Logger.log(`Total columns: ${lastCol}`);
    Logger.log('\nColumn list:');
    
    for (let i = 0; i < headerRow.length; i++) {
      const colName = String(headerRow[i] || '').trim();
      Logger.log(`${i+1}. "${colName}"`);
    }
    
    SpreadsheetApp.getUi().alert('Check Execution Log for all headers');
  } catch (e) {
    Logger.log('ERROR: ' + e.message);
    SpreadsheetApp.getUi().alert('Error: ' + e.message);
  }
}
