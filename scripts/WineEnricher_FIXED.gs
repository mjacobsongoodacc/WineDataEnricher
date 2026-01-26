/**
 * WINE ENRICHER - WITH CLAUDE AI WEB SEARCH
 * 
 * Fills ALL missing data for each row using Claude AI with web search
 */

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // API Settings
  ANTHROPIC_API_KEY: 'YOUR_ANTHROPIC_API_KEY_HERE',  // Get your key at: https://console.anthropic.com/
  CLAUDE_MODEL: 'claude-sonnet-4-5-20250929',
  
  // Processing Mode
  // 'auto' = Try scraping first, use Claude API if scraping fails
  // 'scrape_only' = Only use scraping, never use Claude API (free but may miss some wines)
  // 'api_only' = Only use Claude API (most reliable but costs money)
  PROCESSING_MODE: 'auto',
  
  // Scraping Strategy
  // Wine-Searcher aggressively blocks scrapers, so we generate URLs instead of scraping
  // Vivino and Wine.com are more scraper-friendly
  SKIP_WINE_SEARCHER_SCRAPING: true,  // Generate URLs instead of scraping (avoids 403 blocks)
  
  // Delay Settings
  BASE_DELAY: 15000,      // 15 seconds between rows (to avoid rate limits)
  SCRAPE_DELAY: 3000,     // 3 seconds between scrape requests (to avoid blocking)
  RATE_LIMIT_WAIT: 65000  // Wait 65 seconds if rate limited
};

/**
 * Get the spreadsheet - works from both editor and sheet
 */
function getSpreadsheet() {
  // For bound scripts, SpreadsheetApp.getActive() always works
  // (even when run from the editor)
  let ss = SpreadsheetApp.getActive();
  
  if (!ss) {
    // Fallback to getActiveSpreadsheet
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  
  if (!ss) {
    throw new Error('Could not access spreadsheet. Make sure you opened this script from your Google Sheet via Extensions > Apps Script.');
  }
  
  return ss;
}

/**
 * Get the active sheet - works from both editor and sheet
 */
function getSheet() {
  const ss = getSpreadsheet();
  return ss.getActiveSheet();
}

// All columns that can be filled by the script
const FILLABLE_COLUMNS = [
  'VarietalDescription',
  'Varietal', 
  'Country',
  'WineSearcherLink',
  'Vivino Links',
  'Grapes',
  'Wine style',
  'Region',
  'Status'
];

// Global log collector
let LOG_MESSAGES = [];

function log(msg) {
  LOG_MESSAGES.push(msg);
  console.log(msg);
  Logger.log(msg);
}

function clearLog() {
  LOG_MESSAGES = [];
}

function showLog(title) {
  const ui = SpreadsheetApp.getUi();
  const logText = LOG_MESSAGES.join('\n');
  
  const htmlOutput = HtmlService
    .createHtmlOutput('<pre style="font-family: monospace; font-size: 12px; white-space: pre-wrap; word-wrap: break-word;">' + 
      logText.replace(/</g, '&lt;').replace(/>/g, '&gt;') + 
      '</pre>')
    .setWidth(750)
    .setHeight(550);
  
  ui.showModalDialog(htmlOutput, title || 'Wine Enricher Log');
}

// ============================================================================
// MENU
// ============================================================================

function onOpen() {
  createMenu_();
}

function createMenuManually() {
  createMenu_();
  SpreadsheetApp.getUi().alert('✅ Menu created!\n\nLook for "🍷 Wine Enricher" in the menu bar.');
}

function createMenu_() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🍷 Wine Enricher')
    .addItem('▶ Run on Active Row', 'enrichActiveRow')
    .addItem('▶▶ Run All Rows (max 20)', 'enrichAllRows')
    .addSeparator()
    .addItem('🔍 Debug: Show Sheet Info', 'debugShowSheetInfo')
    .addItem('🧪 Test: Claude API', 'testClaudeAPI')
    .addToUi();
}

// ============================================================================
// AUTOMATIC PROCESSING - Runs continuously using triggers
// ============================================================================

// Store the current row being processed (persists between runs)
const SCRIPT_PROPERTIES = PropertiesService.getScriptProperties();

/**
 * START AUTOMATIC PROCESSING
 * This sets up a trigger that runs every 5 minutes until all rows are done
 * Run this once to start - it will continue automatically for hours/days
 */
function startAutoProcessing() {
  // Delete any existing triggers first
  stopAutoProcessing();
  
  // Create a trigger that runs every 5 minutes
  ScriptApp.newTrigger('autoProcessBatch')
    .timeBased()
    .everyMinutes(5)
    .create();
  
  // Reset to row 2 if you want to start fresh
  // SCRIPT_PROPERTIES.setProperty('currentRow', '2');
  
  // Mark as running
  SCRIPT_PROPERTIES.setProperty('autoProcessing', 'true');
  
  const currentRow = SCRIPT_PROPERTIES.getProperty('currentRow') || '2';
  
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('✅ AUTOMATIC PROCESSING STARTED');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('');
  console.log('The script will now run automatically every 5 minutes.');
  console.log('Starting from row: ' + currentRow);
  console.log('');
  console.log('To check progress: Run showProgress()');
  console.log('To stop: Run stopAutoProcessing()');
  console.log('═══════════════════════════════════════════════════════════════');
  
  // Run the first batch immediately
  autoProcessBatch();
}

/**
 * STOP AUTOMATIC PROCESSING
 * Run this to stop the automatic triggers
 */
function stopAutoProcessing() {
  // Delete all triggers for autoProcessBatch
  const triggers = ScriptApp.getProjectTriggers();
  let deleted = 0;
  
  for (const trigger of triggers) {
    if (trigger.getHandlerFunction() === 'autoProcessBatch') {
      ScriptApp.deleteTrigger(trigger);
      deleted++;
    }
  }
  
  SCRIPT_PROPERTIES.setProperty('autoProcessing', 'false');
  
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('🛑 AUTOMATIC PROCESSING STOPPED');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('Deleted ' + deleted + ' trigger(s)');
  console.log('');
  console.log('Current position saved at row: ' + SCRIPT_PROPERTIES.getProperty('currentRow'));
  console.log('Run startAutoProcessing() to resume');
  console.log('═══════════════════════════════════════════════════════════════');
}

/**
 * SHOW PROGRESS
 * Check how far along the processing is
 */
function showProgress() {
  const currentRow = parseInt(SCRIPT_PROPERTIES.getProperty('currentRow') || '2');
  const isRunning = SCRIPT_PROPERTIES.getProperty('autoProcessing') === 'true';
  const processedCount = SCRIPT_PROPERTIES.getProperty('totalProcessed') || '0';
  const lastRunTime = SCRIPT_PROPERTIES.getProperty('lastRunTime') || 'Never';
  
  const sheet = getSheet();
  const totalRows = sheet.getLastRow();
  const remaining = totalRows - currentRow + 1;
  const percentDone = Math.round((currentRow / totalRows) * 100);
  
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('📊 PROCESSING PROGRESS');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('');
  console.log('Status: ' + (isRunning ? '🟢 RUNNING' : '🔴 STOPPED'));
  console.log('');
  console.log('Current row: ' + currentRow + ' of ' + totalRows);
  console.log('Progress: ' + percentDone + '%');
  console.log('Rows remaining: ~' + remaining);
  console.log('');
  console.log('Total API calls made: ' + processedCount);
  console.log('Last run: ' + lastRunTime);
  console.log('');
  
  // Estimate time remaining (assuming ~3 rows per 5 min = 36 rows/hour)
  const rowsPerHour = 36;
  const hoursRemaining = Math.ceil(remaining / rowsPerHour);
  console.log('⏱️ Estimated time remaining: ~' + hoursRemaining + ' hours');
  console.log('');
  console.log('═══════════════════════════════════════════════════════════════');
}

/**
 * AUTO PROCESS BATCH - Called automatically by trigger
 * Processes rows for ~4 minutes, then stops to let next trigger continue
 */
function autoProcessBatch() {
  const startTime = new Date().getTime();
  const maxRunTime = 4 * 60 * 1000; // 4 minutes (leave 1 min buffer before 5 min trigger)
  const delayBetweenRows = 20 * 1000; // 20 seconds between API calls
  
  clearLog();
  
  try {
    const sheet = getSheet();
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    
    let currentRow = parseInt(SCRIPT_PROPERTIES.getProperty('currentRow') || '2');
    let totalProcessed = parseInt(SCRIPT_PROPERTIES.getProperty('totalProcessed') || '0');
    
    if (currentRow > lastRow) {
      // All done!
      log('🎉 ALL ROWS PROCESSED!');
      log('Total API calls made: ' + totalProcessed);
      stopAutoProcessing();
      console.log('\n' + LOG_MESSAGES.join('\n'));
      return;
    }
    
    log('═══════════════════════════════════════════════════════════════');
    log('AUTO PROCESSING BATCH');
    log('═══════════════════════════════════════════════════════════════');
    log('⏱️ Time: ' + new Date().toLocaleString());
    log('📍 Starting at row: ' + currentRow);
    log('');
    
    let batchProcessed = 0;
    
    while (currentRow <= lastRow) {
      // Check if we're running out of time
      const elapsed = new Date().getTime() - startTime;
      if (elapsed > maxRunTime) {
        log('');
        log('⏱️ Time limit reached - stopping this batch');
        break;
      }
      
      if (!hasData(sheet, currentRow)) {
        currentRow++;
        continue;
      }
      
      const dataRow = sheet.getRange(currentRow, 1, 1, lastCol).getValues()[0];
      const needsData = checkIfRowNeedsData(headerRow, dataRow);
      
      if (!needsData) {
        // Row already complete, skip
        currentRow++;
        continue;
      }
      
      // Process this row
      log('───────────────────────────────────────────────────────────────');
      log('ROW ' + currentRow);
      
      processRow(sheet, currentRow);
      
      batchProcessed++;
      totalProcessed++;
      currentRow++;
      
      // Save progress after each row
      SCRIPT_PROPERTIES.setProperty('currentRow', String(currentRow));
      SCRIPT_PROPERTIES.setProperty('totalProcessed', String(totalProcessed));
      SCRIPT_PROPERTIES.setProperty('lastRunTime', new Date().toLocaleString());
      
      // Wait between API calls
      if (currentRow <= lastRow) {
        const remaining = maxRunTime - (new Date().getTime() - startTime);
        if (remaining > delayBetweenRows) {
          log('   ⏳ Waiting 20 seconds...');
          Utilities.sleep(delayBetweenRows);
        }
      }
    }
    
    log('');
    log('═══════════════════════════════════════════════════════════════');
    log('BATCH COMPLETE');
    log('═══════════════════════════════════════════════════════════════');
    log('Processed in this batch: ' + batchProcessed + ' rows');
    log('Total processed: ' + totalProcessed + ' rows');
    log('Next row: ' + currentRow);
    log('');
    log('⏱️ Next batch will run in ~5 minutes');
    log('═══════════════════════════════════════════════════════════════');
    
  } catch (e) {
    log('');
    log('❌ ERROR: ' + e.message);
    log(e.stack);
    log('');
    log('Will retry in next batch...');
  }
  
  console.log('\n' + LOG_MESSAGES.join('\n'));
}

/**
 * RESET AND START FRESH
 * Resets to row 2 and starts automatic processing
 */
function resetAndStart() {
  SCRIPT_PROPERTIES.setProperty('currentRow', '2');
  SCRIPT_PROPERTIES.setProperty('totalProcessed', '0');
  console.log('✅ Reset to row 2');
  startAutoProcessing();
}

// ============================================================================
// MANUAL PROCESSING - Run one row at a time
// ============================================================================

/**
 * RUN THIS - Processes the NEXT row that needs data
 * Run this repeatedly to process one row at a time
 */
function processNextRow() {
  clearLog();
  
  try {
    const sheet = getSheet();
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    
    // Get where we left off (default to row 2)
    let startRow = parseInt(SCRIPT_PROPERTIES.getProperty('currentRow') || '2');
    if (startRow < 2) startRow = 2;
    if (startRow > lastRow) startRow = 2; // Loop back to start
    
    log('═══════════════════════════════════════════════════════════════');
    log('WINE ENRICHER - Process Next Row');
    log('═══════════════════════════════════════════════════════════════');
    log('📊 Sheet: ' + sheet.getName());
    log('📊 Total rows: ' + lastRow);
    log('📍 Starting from row: ' + startRow);
    log('');
    
    // Find next row that needs processing
    let foundRow = null;
    
    for (let row = startRow; row <= lastRow; row++) {
      if (!hasData(sheet, row)) continue;
      
      // Check if this row needs any data
      const dataRow = sheet.getRange(row, 1, 1, lastCol).getValues()[0];
      const needsData = checkIfRowNeedsData(headerRow, dataRow);
      
      if (needsData) {
        foundRow = row;
        break;
      } else {
        log('Row ' + row + ': ✅ Already complete, skipping...');
      }
    }
    
    if (foundRow) {
      log('');
      log('───────────────────────────────────────────────────────────────');
      log('PROCESSING ROW ' + foundRow);
      log('───────────────────────────────────────────────────────────────');
      
      processRow(sheet, foundRow);
      
      // Save next row to process
      SCRIPT_PROPERTIES.setProperty('currentRow', String(foundRow + 1));
      
      log('');
      log('═══════════════════════════════════════════════════════════════');
      log('✅ Row ' + foundRow + ' processed!');
      log('📍 Next run will start at row ' + (foundRow + 1));
      log('💡 Run processNextRow() again to process the next row');
      log('═══════════════════════════════════════════════════════════════');
      
    } else {
      log('');
      log('═══════════════════════════════════════════════════════════════');
      log('🎉 ALL ROWS COMPLETE!');
      log('No more rows need processing from row ' + startRow + ' onwards.');
      log('');
      log('To start over from the beginning, run: resetToRow2()');
      log('═══════════════════════════════════════════════════════════════');
      
      // Reset to beginning
      SCRIPT_PROPERTIES.setProperty('currentRow', '2');
    }
    
  } catch (e) {
    log('❌ ERROR: ' + e.message);
    log(e.stack);
  }
  
  console.log('\n' + LOG_MESSAGES.join('\n'));
}

/**
 * PROCESS CONTINUOUSLY - Runs through multiple rows with delays
 * This is the main function to process many rows automatically
 */
function processContinuously() {
  const HOW_MANY_ROWS = 20;  // ← Number of rows to process in this run
  const DELAY_SECONDS = 20;  // ← Seconds to wait between rows (20 = safe for rate limits)
  
  clearLog();
  log('═══════════════════════════════════════════════════════════════');
  log('WINE ENRICHER - Processing ' + HOW_MANY_ROWS + ' rows continuously');
  log('═══════════════════════════════════════════════════════════════');
  log('⏱️ Delay between rows: ' + DELAY_SECONDS + ' seconds');
  log('');
  
  try {
    const sheet = getSheet();
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    
    let startRow = parseInt(SCRIPT_PROPERTIES.getProperty('currentRow') || '2');
    if (startRow < 2) startRow = 2;
    if (startRow > lastRow) {
      log('🎉 All rows processed! Starting over from row 2.');
      startRow = 2;
      SCRIPT_PROPERTIES.setProperty('currentRow', '2');
    }
    
    log('📊 Sheet: ' + sheet.getName());
    log('📊 Total rows: ' + lastRow);
    log('📍 Starting from row: ' + startRow);
    log('');
    
    let processed = 0;
    let skipped = 0;
    let alreadyComplete = 0;
    let currentRow = startRow;
    
    while (currentRow <= lastRow && processed < HOW_MANY_ROWS) {
      if (!hasData(sheet, currentRow)) {
        skipped++;
        currentRow++;
        continue;
      }
      
      const dataRow = sheet.getRange(currentRow, 1, 1, lastCol).getValues()[0];
      const needsData = checkIfRowNeedsData(headerRow, dataRow);
      
      if (!needsData) {
        alreadyComplete++;
        currentRow++;
        continue;
      }
      
      // This row needs processing
      log('───────────────────────────────────────────────────────────────');
      log('ROW ' + currentRow + ' [' + (processed + 1) + '/' + HOW_MANY_ROWS + ']');
      log('───────────────────────────────────────────────────────────────');
      
      processRow(sheet, currentRow);
      processed++;
      
      // Save progress
      SCRIPT_PROPERTIES.setProperty('currentRow', String(currentRow + 1));
      
      currentRow++;
      
      // Wait between API calls (except for last row)
      if (processed < HOW_MANY_ROWS && currentRow <= lastRow) {
        log('');
        log('⏳ Waiting ' + DELAY_SECONDS + ' seconds before next row...');
        log('   (Progress saved - you can stop anytime)');
        Utilities.sleep(DELAY_SECONDS * 1000);
        log('');
      }
    }
    
    log('');
    log('═══════════════════════════════════════════════════════════════');
    log('SUMMARY');
    log('═══════════════════════════════════════════════════════════════');
    log('✅ Rows processed (API calls): ' + processed);
    log('⏭️ Rows already complete: ' + alreadyComplete);
    log('⏭️ Empty rows skipped: ' + skipped);
    log('📍 Next run will start at row: ' + SCRIPT_PROPERTIES.getProperty('currentRow'));
    log('');
    log('💡 Run processContinuously() again to continue');
    log('═══════════════════════════════════════════════════════════════');
    
  } catch (e) {
    log('');
    log('❌ ERROR: ' + e.message);
    log(e.stack);
    log('');
    log('📍 Progress saved at row: ' + SCRIPT_PROPERTIES.getProperty('currentRow'));
    log('💡 Run processContinuously() again to retry');
  }
  
  console.log('\n' + LOG_MESSAGES.join('\n'));
}

/**
 * Process a SPECIFIC row number
 */
function processSpecificRow() {
  const ROW_NUMBER = 5; // ← CHANGE THIS to the row you want to process
  
  clearLog();
  log('Processing row ' + ROW_NUMBER + '...');
  log('');
  
  try {
    const sheet = getSheet();
    
    processRow(sheet, ROW_NUMBER);
    
    log('');
    log('✅ Done!');
    
  } catch (e) {
    log('❌ ERROR: ' + e.message);
  }
  
  console.log('\n' + LOG_MESSAGES.join('\n'));
}

/**
 * Reset to start processing from row 2
 */
function resetToRow2() {
  SCRIPT_PROPERTIES.setProperty('currentRow', '2');
  console.log('✅ Reset! Next run will start from row 2');
}

/**
 * Set which row to start from
 */
function setStartRow() {
  const START_FROM_ROW = 10; // ← CHANGE THIS to set starting row
  
  SCRIPT_PROPERTIES.setProperty('currentRow', String(START_FROM_ROW));
  console.log('✅ Set! Next run will start from row ' + START_FROM_ROW);
}

/**
 * Check current position
 */
function showCurrentPosition() {
  const currentRow = SCRIPT_PROPERTIES.getProperty('currentRow') || '2';
  console.log('📍 Current position: Row ' + currentRow);
  console.log('💡 Run processNextRow() to process this row');
}

/**
 * Check if a row needs any data filled
 */
function checkIfRowNeedsData(headerRow, dataRow) {
  const findColIdx = (name) => headerRow.findIndex(h => 
    String(h || '').trim().toLowerCase() === name.toLowerCase()
  );
  
  const getVal = (name) => {
    const idx = findColIdx(name);
    return idx >= 0 ? String(dataRow[idx] || '').trim() : '';
  };
  
  // Check if any fillable column is empty
  const fillableColumns = [
    'VarietalDescription',
    'WineSearcherLink',
    'Vivino Links',
    'Grapes',
    'Wine style',
    'Region'
  ];
  
  for (const col of fillableColumns) {
    if (!getVal(col)) {
      return true; // This row needs data
    }
  }
  
  return false; // Row is complete
}

// ============================================================================
// TEST FUNCTION
// ============================================================================

function testClaudeAPI() {
  clearLog();
  
  log('═══════════════════════════════════════════════════════════════');
  log('TESTING CLAUDE API CONNECTION');
  log('═══════════════════════════════════════════════════════════════');
  log('');
  
  try {
    log('🔄 Sending test request to Claude...');
    const response = callClaudeWithWebSearch('What is 2 + 2? Just answer with the number.');
    
    if (response) {
      log('✅ Claude API is working!');
      log('Response: ' + response);
    } else {
      log('❌ No response from Claude');
    }
  } catch (e) {
    log('❌ Error: ' + e.message);
  }
  
  showLog('Claude API Test');
}

// ============================================================================
// MAIN FUNCTIONS
// ============================================================================

function enrichActiveRow() {
  clearLog();
  
  try {
    log('═══════════════════════════════════════════════════════════════');
    log('WINE ENRICHER - Fill All Missing Data');
    log('═══════════════════════════════════════════════════════════════');
    
    const sheet = SpreadsheetApp.getActiveSheet();
    const rowNum = sheet.getActiveRange().getRow();
    
    log('');
    log('📍 Selected row: ' + rowNum);
    log('📊 Sheet: ' + sheet.getName());
    
    if (rowNum === 1) {
      log('');
      log('❌ ERROR: Select a data row, not the header');
      showLog('Error');
      return;
    }
    
    log('');
    processRow(sheet, rowNum);
    
    log('');
    log('═══════════════════════════════════════════════════════════════');
    log('DONE');
    log('═══════════════════════════════════════════════════════════════');
    
    showLog('Row ' + rowNum + ' Processed');
    
  } catch (e) {
    log('❌ ERROR: ' + e.message);
    log(e.stack);
    showLog('Error');
  }
}

function enrichAllRows() {
  clearLog();
  
  try {
    log('═══════════════════════════════════════════════════════════════');
    log('WINE ENRICHER - Processing All Rows');
    log('═══════════════════════════════════════════════════════════════');
    
    const sheet = SpreadsheetApp.getActiveSheet();
    const lastRow = sheet.getLastRow();
    
    log('');
    log('📊 Sheet: ' + sheet.getName());
    log('📊 Total rows: ' + lastRow);
    log('');
    
    let count = 0;
    let skipped = 0;
    
    for (let row = 2; row <= lastRow && count < 20; row++) {
      if (hasData(sheet, row)) {
        log('───────────────────────────────────────────────────────────────');
        log('ROW ' + row + ':');
        processRow(sheet, row);
        count++;
        
        if (count < 20 && row < lastRow) {
          log('   ⏳ Waiting 2 seconds...');
          Utilities.sleep(CONFIG.BASE_DELAY);
        }
      } else {
        skipped++;
      }
    }
    
    log('');
    log('═══════════════════════════════════════════════════════════════');
    log('SUMMARY: Processed ' + count + ' rows, Skipped ' + skipped + ' empty rows');
    log('═══════════════════════════════════════════════════════════════');
    
    showLog('Processed ' + count + ' Rows');
    
  } catch (e) {
    log('❌ ERROR: ' + e.message);
    log(e.stack);
    showLog('Error');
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
  const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const dataRow = sheet.getRange(rowNum, 1, 1, lastCol).getValues()[0];
  
  // Helper functions
  const findColIdx = (name) => headerRow.findIndex(h => 
    String(h || '').trim().toLowerCase() === name.toLowerCase()
  );
  
  const getColValue = (name) => {
    const idx = findColIdx(name);
    return idx >= 0 ? String(dataRow[idx] || '').trim() : '';
  };
  
  // Get existing data
  const existingData = {
    brand: getColValue('Brand'),
    varietal: getColValue('Varietal'),
    varietalDescription: getColValue('VarietalDescription'),
    varietalTasting: getColValue('VarietalTasting'),
    tasting: getColValue('Tasting'),
    year: getColValue('TastingYear'),
    country: getColValue('Country'),
    wineSearcherLink: getColValue('WineSearcherLink'),
    vivinoLink: getColValue('Vivino Links'),
    grapes: getColValue('Grapes'),
    wineStyle: getColValue('Wine style'),
    region: getColValue('Region')
  };
  
  log('   📋 EXISTING DATA:');
  log('      Brand: ' + (existingData.brand || '(empty)'));
  log('      Varietal: ' + (existingData.varietal || '(empty)'));
  log('      VarietalDescription: ' + (existingData.varietalDescription || '(empty)'));
  log('      Year: ' + (existingData.year || '(empty)'));
  log('      Country: ' + (existingData.country || '(empty)'));
  
  // Find what's missing
  const missing = [];
  if (!existingData.varietalDescription) missing.push('VarietalDescription (grape varieties)');
  if (!existingData.country) missing.push('Country');
  if (!existingData.wineSearcherLink) missing.push('WineSearcherLink');
  if (!existingData.vivinoLink) missing.push('Vivino Links');
  if (!existingData.grapes) missing.push('Grapes');
  if (!existingData.wineStyle) missing.push('Wine style');
  if (!existingData.region) missing.push('Region');
  
  log('');
  log('   📝 MISSING COLUMNS: ' + (missing.length > 0 ? missing.join(', ') : 'None'));
  
  if (missing.length === 0) {
    log('   ✅ All data already filled!');
    return 'already_filled';
  }
  
  if (!existingData.brand && !existingData.varietal && !existingData.varietalDescription) {
    log('   ⚠️ SKIPPED: No wine identifier (Brand/Varietal) to search');
    return 'skipped';
  }
  
  // Build search query from what we have
  const searchQuery = [
    existingData.brand,
    existingData.varietalDescription || existingData.varietal || existingData.varietalTasting,
    existingData.year,
    existingData.country
  ].filter(x => x).join(' ');
  
  log('');
  log('   🔍 Search query: "' + searchQuery + '"');
  
  // Collect wine info from different sources
  let wineInfo = {};
  let usedClaude = false;
  
  // ========================================
  // STEP 1: Try direct web scraping first (FREE)
  // ========================================
  if (CONFIG.PROCESSING_MODE !== 'api_only') {
    log('');
    log('   📡 STEP 1: Trying direct web scraping (free)...');
    
    // ---- STEP 1A: Scrape EXISTING links for additional info ----
    // If we have a Vivino link, scrape it to get grape info, region, etc.
    if (existingData.vivinoLink) {
      log('      📎 Scraping existing Vivino link...');
      const vivinoData = scrapeExistingVivinoUrl(existingData.vivinoLink);
      if (vivinoData) {
        if (vivinoData.grapes && !wineInfo.grapes) wineInfo.grapes = vivinoData.grapes;
        if (vivinoData.region && !wineInfo.region) wineInfo.region = vivinoData.region;
        if (vivinoData.country && !wineInfo.country) wineInfo.country = vivinoData.country;
        if (vivinoData.wineStyle && !wineInfo.wineStyle) wineInfo.wineStyle = vivinoData.wineStyle;
        if (vivinoData.wineName) wineInfo.wineName = vivinoData.wineName;
        log('      ✅ Got data from existing Vivino link');
      } else {
        log('      ⚠️ Could not scrape existing Vivino link');
      }
      Utilities.sleep(CONFIG.SCRAPE_DELAY);
    }
    
    // If we have a Wine-Searcher link, scrape it for additional info
    if (existingData.wineSearcherLink) {
      log('      📎 Scraping existing Wine-Searcher link...');
      const wsData = scrapeExistingWineSearcherUrl(existingData.wineSearcherLink);
      if (wsData) {
        if (wsData.grapes && !wineInfo.grapes) wineInfo.grapes = wsData.grapes;
        if (wsData.region && !wineInfo.region) wineInfo.region = wsData.region;
        if (wsData.country && !wineInfo.country) wineInfo.country = wsData.country;
        if (wsData.wineStyle && !wineInfo.wineStyle) wineInfo.wineStyle = wsData.wineStyle;
        if (wsData.wineName) wineInfo.wineName = wsData.wineName;
        log('      ✅ Got data from existing Wine-Searcher link');
      } else {
        log('      ⚠️ Could not scrape existing Wine-Searcher link');
      }
      Utilities.sleep(CONFIG.SCRAPE_DELAY);
    }
    
    // ---- STEP 1B: Search Wine.com for additional info (good for grapes/region) ----
    // Wine.com often has detailed grape and region info
    log('      🔍 Searching Wine.com for details...');
    const wineComResult = scrapeWineDotCom(searchQuery);
    if (wineComResult) {
      if (wineComResult.grapes && !wineInfo.grapes) wineInfo.grapes = wineComResult.grapes;
      if (wineComResult.region && !wineInfo.region) wineInfo.region = wineComResult.region;
      if (wineComResult.country && !wineInfo.country) wineInfo.country = wineComResult.country;
      if (wineComResult.wineStyle && !wineInfo.wineStyle) wineInfo.wineStyle = wineComResult.wineStyle;
      if (wineComResult.link) wineInfo.wineComLink = wineComResult.link;
      log('      ✅ Wine.com: Found!');
    } else {
      log('      ❌ Wine.com: Not found or blocked');
    }
    Utilities.sleep(CONFIG.SCRAPE_DELAY);
    
    // ---- STEP 1C: Use scraped wine name to find missing links ----
    // If we got a wine name from scraping, use it for better search results
    const betterSearchQuery = wineInfo.wineName || searchQuery;
    
    // Wine-Searcher: Generate URL instead of scraping (they block scrapers)
    if (!existingData.wineSearcherLink) {
      if (CONFIG.SKIP_WINE_SEARCHER_SCRAPING) {
        // Generate a search URL directly (no scraping needed, avoids 403 blocks)
        const wsUrl = buildWineSearcherUrl(existingData.brand, 
          existingData.varietalDescription || existingData.varietal, 
          existingData.year);
        if (wsUrl) {
          wineInfo.wineSearcherLink = wsUrl;
          log('      📎 Wine-Searcher: Generated URL (scraping skipped - they block bots)');
          log('         ' + wsUrl);
        }
      } else {
        // Try scraping (will likely get blocked)
        log('      🔍 Searching Wine-Searcher...');
        const wsResult = scrapeWineSearcher(betterSearchQuery);
        if (wsResult) {
          wineInfo.wineSearcherLink = wsResult.link;
          if (wsResult.grapes && !wineInfo.grapes) wineInfo.grapes = wsResult.grapes;
          if (wsResult.region && !wineInfo.region) wineInfo.region = wsResult.region;
          if (wsResult.country && !wineInfo.country) wineInfo.country = wsResult.country;
          if (wsResult.wineStyle && !wineInfo.wineStyle) wineInfo.wineStyle = wsResult.wineStyle;
          log('      ✅ Wine-Searcher: Found!');
        } else {
          log('      ❌ Wine-Searcher: Blocked (403) - generating URL instead');
          const wsUrl = buildWineSearcherUrl(existingData.brand, 
            existingData.varietalDescription || existingData.varietal, 
            existingData.year);
          if (wsUrl) {
            wineInfo.wineSearcherLink = wsUrl;
            log('      📎 Generated: ' + wsUrl);
          }
        }
        Utilities.sleep(CONFIG.SCRAPE_DELAY);
      }
    }
    
    // Search Vivino if we don't have a link (more scraper-friendly)
    if (!existingData.vivinoLink) {
      log('      🔍 Searching Vivino...');
      const vivinoResult = scrapeVivino(betterSearchQuery);
      if (vivinoResult) {
        wineInfo.vivinoLink = vivinoResult.link;
        if (vivinoResult.grapes && !wineInfo.grapes) wineInfo.grapes = vivinoResult.grapes;
        if (vivinoResult.region && !wineInfo.region) wineInfo.region = vivinoResult.region;
        if (vivinoResult.country && !wineInfo.country) wineInfo.country = vivinoResult.country;
        if (vivinoResult.wineStyle && !wineInfo.wineStyle) wineInfo.wineStyle = vivinoResult.wineStyle;
        log('      ✅ Vivino: Found!');
      } else {
        log('      ❌ Vivino: Not found or blocked - generating URL instead');
        const vvUrl = buildVivinoUrl(existingData.brand, 
          existingData.varietalDescription || existingData.varietal, 
          existingData.year);
        if (vvUrl) {
          wineInfo.vivinoLink = vvUrl;
          log('      📎 Generated: ' + vvUrl);
        }
      }
    }
  } else {
    log('');
    log('   ⏭️ STEP 1: Skipping scraping (api_only mode)');
  }
  
  // Check what we still need
  const stillMissing = [];
  if (!existingData.varietalDescription && !wineInfo.varietalDescription && !wineInfo.grapes) stillMissing.push('grapes');
  if (!existingData.wineSearcherLink && !wineInfo.wineSearcherLink) stillMissing.push('wineSearcherLink');
  if (!existingData.vivinoLink && !wineInfo.vivinoLink) stillMissing.push('vivinoLink');
  if (!existingData.region && !wineInfo.region) stillMissing.push('region');
  if (!existingData.wineStyle && !wineInfo.wineStyle) stillMissing.push('wineStyle');
  
  // ========================================
  // STEP 2: Use Claude API if still missing data (unless scrape_only mode)
  // ========================================
  if (stillMissing.length > 0 && CONFIG.PROCESSING_MODE !== 'scrape_only') {
    log('');
    log('   🤖 STEP 2: Using Claude API for missing data...');
    log('      Still need: ' + stillMissing.join(', '));
    
    const claudeResult = searchWineWithClaude(existingData, stillMissing);
    
    if (claudeResult) {
      usedClaude = true;
      // Merge Claude results (only for fields we don't have yet)
      if (claudeResult.wineSearcherLink && !wineInfo.wineSearcherLink) wineInfo.wineSearcherLink = claudeResult.wineSearcherLink;
      if (claudeResult.vivinoLink && !wineInfo.vivinoLink) wineInfo.vivinoLink = claudeResult.vivinoLink;
      if (claudeResult.grapes && !wineInfo.grapes) wineInfo.grapes = claudeResult.grapes;
      if (claudeResult.varietalDescription && !wineInfo.varietalDescription) wineInfo.varietalDescription = claudeResult.varietalDescription;
      if (claudeResult.region && !wineInfo.region) wineInfo.region = claudeResult.region;
      if (claudeResult.country && !wineInfo.country) wineInfo.country = claudeResult.country;
      if (claudeResult.wineStyle && !wineInfo.wineStyle) wineInfo.wineStyle = claudeResult.wineStyle;
      log('      ✅ Claude found additional data');
    } else {
      log('      ❌ Claude could not find additional data');
    }
  } else if (stillMissing.length > 0 && CONFIG.PROCESSING_MODE === 'scrape_only') {
    log('');
    log('   ⏭️ STEP 2: Skipping Claude API (scrape_only mode)');
    log('      Still missing: ' + stillMissing.join(', '));
    
    // In scrape_only mode, generate URLs directly if we couldn't scrape them
    if (!wineInfo.wineSearcherLink && stillMissing.includes('wineSearcherLink')) {
      const wsUrl = buildWineSearcherUrl(existingData.brand, existingData.varietal || existingData.varietalDescription, existingData.year);
      if (wsUrl) {
        wineInfo.wineSearcherLink = wsUrl;
        log('      📎 Generated Wine-Searcher URL: ' + wsUrl);
      }
    }
    if (!wineInfo.vivinoLink && stillMissing.includes('vivinoLink')) {
      const vvUrl = buildVivinoUrl(existingData.brand, existingData.varietal || existingData.varietalDescription, existingData.year);
      if (vvUrl) {
        wineInfo.vivinoLink = vvUrl;
        log('      📎 Generated Vivino URL: ' + vvUrl);
      }
    }
  } else {
    log('');
    log('   ✅ Got all needed data from direct scraping (no API used)');
  }
  
  // ========================================
  // STEP 3: Write results to sheet
  // ========================================
  const hasAnyData = Object.keys(wineInfo).length > 0;
  
  if (hasAnyData) {
    log('');
    log('   📝 WRITING RESULTS:');
    
    // Use grapes as varietalDescription if we have it
    if (wineInfo.grapes && !wineInfo.varietalDescription) {
      wineInfo.varietalDescription = wineInfo.grapes;
    }
    
    const columnMappings = {
      varietalDescription: 'VarietalDescription',
      varietal: 'Varietal',
      country: 'Country',
      wineSearcherLink: 'WineSearcherLink',
      vivinoLink: 'Vivino Links',
      grapes: 'Grapes',
      wineStyle: 'Wine style',
      region: 'Region'
    };
    
    for (const [jsonField, colName] of Object.entries(columnMappings)) {
      const value = wineInfo[jsonField];
      if (value && value !== 'null' && value !== null && value !== 'Unknown' && value !== 'N/A') {
        const colIdx = findColIdx(colName);
        if (colIdx >= 0) {
          const currentValue = String(dataRow[colIdx] || '').trim();
          if (!currentValue) {
            sheet.getRange(rowNum, colIdx + 1).setValue(value);
            log('      ✅ ' + colName + ': ' + value);
          }
        }
      }
    }
    
    // Set status
    const statusIdx = findColIdx('Status');
    if (statusIdx >= 0) {
      const statusValue = usedClaude ? 'OK (API)' : 'OK (scraped)';
      sheet.getRange(rowNum, statusIdx + 1).setValue(statusValue);
      log('      ✅ Status: ' + statusValue);
    }
    
  } else {
    log('   ❌ Could not find any wine information');
    
    const statusIdx = findColIdx('Status');
    if (statusIdx >= 0) {
      sheet.getRange(rowNum, statusIdx + 1).setValue('NOT_FOUND');
    }
  }
  
  return usedClaude ? 'api_called' : 'scraped';
}

// ============================================================================
// DIRECT WEB SCRAPING (FREE - No API costs)
// ============================================================================

/**
 * Scrape Wine-Searcher for wine information
 */
function scrapeWineSearcher(searchQuery) {
  try {
    const encodedQuery = encodeURIComponent(searchQuery);
    const searchUrl = 'https://www.wine-searcher.com/find/' + encodedQuery.replace(/%20/g, '+');
    
    const options = {
      method: 'GET',
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      },
      followRedirects: true
    };
    
    const response = UrlFetchApp.fetch(searchUrl, options);
    const statusCode = response.getResponseCode();
    
    if (statusCode === 403) {
      log('         ⚠️ Blocked by Wine-Searcher (403)');
      return null;
    }
    
    if (statusCode !== 200) {
      log('         ⚠️ HTTP ' + statusCode);
      return null;
    }
    
    const html = response.getContentText();
    
    // Check if we got results
    if (html.includes('No wines found') || html.includes('did not match any')) {
      return null;
    }
    
    const result = { link: searchUrl };
    
    // Try to extract grape varieties
    const grapeMatch = html.match(/Grape[s]?:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/Varietal[s]?:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/data-grape="([^"]+)"/i);
    if (grapeMatch) {
      result.grapes = grapeMatch[1].trim();
    }
    
    // Try to extract region
    const regionMatch = html.match(/Region:?\s*<[^>]*>([^<]+)/i) ||
                        html.match(/data-region="([^"]+)"/i) ||
                        html.match(/<span[^>]*class="[^"]*region[^"]*"[^>]*>([^<]+)/i);
    if (regionMatch) {
      result.region = regionMatch[1].trim();
    }
    
    // Try to extract country
    const countryMatch = html.match(/Country:?\s*<[^>]*>([^<]+)/i) ||
                         html.match(/data-country="([^"]+)"/i);
    if (countryMatch) {
      result.country = countryMatch[1].trim();
    }
    
    // Try to extract wine style/type
    const styleMatch = html.match(/Type:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/Style:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/Wine Type:?\s*<[^>]*>([^<]+)/i);
    if (styleMatch) {
      result.wineStyle = styleMatch[1].trim();
    }
    
    return result;
    
  } catch (e) {
    log('         ⚠️ Scraping error: ' + e.message);
    return null;
  }
}

/**
 * Scrape Vivino for wine information
 */
function scrapeVivino(searchQuery) {
  try {
    const encodedQuery = encodeURIComponent(searchQuery);
    const searchUrl = 'https://www.vivino.com/search/wines?q=' + encodedQuery;
    
    const options = {
      method: 'GET',
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Connection': 'keep-alive'
      },
      followRedirects: true
    };
    
    const response = UrlFetchApp.fetch(searchUrl, options);
    const statusCode = response.getResponseCode();
    
    if (statusCode === 403 || statusCode === 429) {
      log('         ⚠️ Blocked by Vivino (' + statusCode + ')');
      return null;
    }
    
    if (statusCode !== 200) {
      log('         ⚠️ HTTP ' + statusCode);
      return null;
    }
    
    const html = response.getContentText();
    
    // Check if we got results
    if (html.includes('No results') || html.includes('no wines found')) {
      return null;
    }
    
    // Try to find a wine link
    const wineUrlMatch = html.match(/href="(\/[^"]*\/w\/\d+)"/i) ||
                          html.match(/href="(https:\/\/www\.vivino\.com\/[^"]*\/w\/\d+)"/i);
    
    if (!wineUrlMatch) {
      // Return search URL as fallback
      return { link: searchUrl };
    }
    
    let wineUrl = wineUrlMatch[1];
    if (!wineUrl.startsWith('http')) {
      wineUrl = 'https://www.vivino.com' + wineUrl;
    }
    
    const result = { link: wineUrl };
    
    // Try to extract additional info from search results
    const grapeMatch = html.match(/Grape[s]?:?\s*([^<]+)/i) ||
                       html.match(/"grapes?":\s*"([^"]+)"/i) ||
                       html.match(/grape-name[^>]*>([^<]+)/i);
    if (grapeMatch) {
      result.grapes = grapeMatch[1].trim();
    }
    
    const regionMatch = html.match(/region[^>]*>([^<]+)/i) ||
                        html.match(/"region":\s*"([^"]+)"/i);
    if (regionMatch) {
      result.region = regionMatch[1].trim();
    }
    
    const countryMatch = html.match(/country[^>]*>([^<]+)/i) ||
                         html.match(/"country":\s*"([^"]+)"/i);
    if (countryMatch) {
      result.country = countryMatch[1].trim();
    }
    
    return result;
    
  } catch (e) {
    log('         ⚠️ Scraping error: ' + e.message);
    return null;
  }
}

/**
 * Scrape Wine.com for wine information
 */
function scrapeWineDotCom(searchQuery) {
  try {
    const encodedQuery = encodeURIComponent(searchQuery);
    const searchUrl = 'https://www.wine.com/search/' + encodedQuery.replace(/%20/g, '%20');
    
    const options = {
      method: 'GET',
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Connection': 'keep-alive'
      },
      followRedirects: true
    };
    
    const response = UrlFetchApp.fetch(searchUrl, options);
    const statusCode = response.getResponseCode();
    
    if (statusCode === 403 || statusCode === 429) {
      log('         ⚠️ Blocked by Wine.com (' + statusCode + ')');
      return null;
    }
    
    if (statusCode !== 200) {
      log('         ⚠️ HTTP ' + statusCode);
      return null;
    }
    
    const html = response.getContentText();
    
    // Check if we got results
    if (html.includes('No results') || html.includes('0 results') || html.includes('no products found')) {
      return null;
    }
    
    const result = {};
    
    // Try to find a product link
    const productUrlMatch = html.match(/href="(\/product\/[^"]+)"/i) ||
                            html.match(/href="(https:\/\/www\.wine\.com\/product\/[^"]+)"/i);
    
    if (productUrlMatch) {
      let productUrl = productUrlMatch[1];
      if (!productUrl.startsWith('http')) {
        productUrl = 'https://www.wine.com' + productUrl;
      }
      result.link = productUrl;
    } else {
      result.link = searchUrl;
    }
    
    // Try to extract grape/varietal from search results
    const varietalMatch = html.match(/class="[^"]*varietal[^"]*"[^>]*>([^<]+)/i) ||
                          html.match(/Varietal:?\s*<[^>]*>([^<]+)/i) ||
                          html.match(/"varietal":\s*"([^"]+)"/i);
    if (varietalMatch) {
      result.grapes = varietalMatch[1].trim();
    }
    
    // Try to extract region
    const regionMatch = html.match(/class="[^"]*region[^"]*"[^>]*>([^<]+)/i) ||
                        html.match(/Region:?\s*<[^>]*>([^<]+)/i) ||
                        html.match(/"region":\s*"([^"]+)"/i);
    if (regionMatch) {
      result.region = regionMatch[1].trim();
    }
    
    // Try to extract country
    const countryMatch = html.match(/class="[^"]*country[^"]*"[^>]*>([^<]+)/i) ||
                         html.match(/Country:?\s*<[^>]*>([^<]+)/i);
    if (countryMatch) {
      result.country = countryMatch[1].trim();
    }
    
    // Try to extract wine type/style
    const styleMatch = html.match(/class="[^"]*wine-?type[^"]*"[^>]*>([^<]+)/i) ||
                       html.match(/Wine Type:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/"wineType":\s*"([^"]+)"/i);
    if (styleMatch) {
      result.wineStyle = styleMatch[1].trim();
    }
    
    return result;
    
  } catch (e) {
    log('         ⚠️ Wine.com scraping error: ' + e.message);
    return null;
  }
}

/**
 * Scrape an existing Wine.com URL for wine details
 */
function scrapeExistingWineDotComUrl(url) {
  try {
    if (!url || !url.includes('wine.com')) return null;
    
    const options = {
      method: 'GET',
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5'
      },
      followRedirects: true
    };
    
    const response = UrlFetchApp.fetch(url, options);
    const statusCode = response.getResponseCode();
    
    if (statusCode !== 200) {
      return null;
    }
    
    const html = response.getContentText();
    const result = {};
    
    // Extract wine name from title
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i) ||
                       html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
    if (titleMatch) {
      let wineName = titleMatch[1].trim();
      wineName = wineName.replace(/\s*\|\s*Wine\.com.*$/i, '').replace(/\s*-\s*Wine\.com.*$/i, '');
      wineName = wineName.replace(/\s*\|\s*Buy.*$/i, '');
      if (wineName && wineName.length > 3) {
        result.wineName = wineName;
      }
    }
    
    // Extract varietal/grape
    const varietalMatch = html.match(/Varietal:?\s*<[^>]*>([^<]+)/i) ||
                          html.match(/class="[^"]*varietal[^"]*"[^>]*>([^<]+)/i) ||
                          html.match(/"varietal":\s*"([^"]+)"/i) ||
                          html.match(/Grape:?\s*<[^>]*>([^<]+)/i);
    if (varietalMatch) {
      result.grapes = varietalMatch[1].trim();
    }
    
    // Extract region
    const regionMatch = html.match(/Region:?\s*<[^>]*>([^<]+)/i) ||
                        html.match(/Appellation:?\s*<[^>]*>([^<]+)/i) ||
                        html.match(/class="[^"]*region[^"]*"[^>]*>([^<]+)/i) ||
                        html.match(/"region":\s*"([^"]+)"/i);
    if (regionMatch) {
      result.region = regionMatch[1].trim();
    }
    
    // Extract country
    const countryMatch = html.match(/Country:?\s*<[^>]*>([^<]+)/i) ||
                         html.match(/class="[^"]*country[^"]*"[^>]*>([^<]+)/i) ||
                         html.match(/"country":\s*"([^"]+)"/i);
    if (countryMatch) {
      result.country = countryMatch[1].trim();
    }
    
    // Extract wine type/style
    const styleMatch = html.match(/Wine Type:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/Type:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/class="[^"]*wine-?type[^"]*"[^>]*>([^<]+)/i);
    if (styleMatch) {
      result.wineStyle = styleMatch[1].trim();
    }
    
    // Try to extract description for more grape info
    const descMatch = html.match(/class="[^"]*description[^"]*"[^>]*>([^<]+)/i) ||
                      html.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);
    if (descMatch && !result.grapes) {
      // Look for grape names in description
      const grapeNames = ['Chardonnay', 'Pinot Noir', 'Cabernet Sauvignon', 'Merlot', 'Sauvignon Blanc', 
                          'Pinot Grigio', 'Riesling', 'Syrah', 'Shiraz', 'Zinfandel', 'Malbec',
                          'Tempranillo', 'Sangiovese', 'Nebbiolo', 'Grenache', 'Mourvedre',
                          'Viognier', 'Gewurztraminer', 'Chenin Blanc', 'Semillon', 'Muscat',
                          'Pinot Meunier', 'Petit Verdot', 'Carmenere', 'Cabernet Franc'];
      const desc = descMatch[1];
      const foundGrapes = grapeNames.filter(g => desc.toLowerCase().includes(g.toLowerCase()));
      if (foundGrapes.length > 0) {
        result.grapes = foundGrapes.join(', ');
      }
    }
    
    return Object.keys(result).length > 0 ? result : null;
    
  } catch (e) {
    log('         ⚠️ Error scraping Wine.com URL: ' + e.message);
    return null;
  }
}

/**
 * Scrape an existing Vivino URL for wine details
 */
function scrapeExistingVivinoUrl(url) {
  try {
    if (!url || !url.includes('vivino.com')) return null;
    
    const options = {
      method: 'GET',
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5'
      },
      followRedirects: true
    };
    
    const response = UrlFetchApp.fetch(url, options);
    const statusCode = response.getResponseCode();
    
    if (statusCode !== 200) {
      return null;
    }
    
    const html = response.getContentText();
    const result = {};
    
    // Extract wine name from title or heading
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i) ||
                       html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
    if (titleMatch) {
      let wineName = titleMatch[1].trim();
      // Clean up the title (remove "| Vivino" suffix, etc.)
      wineName = wineName.replace(/\s*\|\s*Vivino.*$/i, '').replace(/\s*-\s*Vivino.*$/i, '');
      if (wineName && wineName.length > 3) {
        result.wineName = wineName;
      }
    }
    
    // Extract grape varieties
    const grapeMatches = html.match(/class="[^"]*grape[^"]*"[^>]*>([^<]+)/gi) ||
                         html.match(/"grapes?":\s*"([^"]+)"/gi) ||
                         html.match(/Grape[s]?:?\s*<[^>]*>([^<]+)/gi);
    if (grapeMatches) {
      const grapes = [];
      for (const match of grapeMatches) {
        const grapeText = match.replace(/<[^>]+>/g, '').replace(/.*>/, '').trim();
        if (grapeText && grapeText.length > 2 && grapeText.length < 50) {
          grapes.push(grapeText);
        }
      }
      if (grapes.length > 0) {
        result.grapes = [...new Set(grapes)].slice(0, 5).join(', ');
      }
    }
    
    // Extract region
    const regionMatch = html.match(/class="[^"]*region[^"]*"[^>]*>([^<]+)/i) ||
                        html.match(/"region":\s*"([^"]+)"/i) ||
                        html.match(/Region:?\s*<[^>]*>([^<]+)/i);
    if (regionMatch) {
      result.region = regionMatch[1].trim();
    }
    
    // Extract country
    const countryMatch = html.match(/class="[^"]*country[^"]*"[^>]*>([^<]+)/i) ||
                         html.match(/"country":\s*"([^"]+)"/i) ||
                         html.match(/Country:?\s*<[^>]*>([^<]+)/i);
    if (countryMatch) {
      result.country = countryMatch[1].trim();
    }
    
    // Extract wine style
    const styleMatch = html.match(/Wine\s*style:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/class="[^"]*style[^"]*"[^>]*>([^<]+)/i) ||
                       html.match(/"wine_?style":\s*"([^"]+)"/i);
    if (styleMatch) {
      result.wineStyle = styleMatch[1].trim();
    }
    
    return Object.keys(result).length > 0 ? result : null;
    
  } catch (e) {
    log('         ⚠️ Error scraping Vivino URL: ' + e.message);
    return null;
  }
}

/**
 * Scrape an existing Wine-Searcher URL for wine details
 */
function scrapeExistingWineSearcherUrl(url) {
  try {
    if (!url || !url.includes('wine-searcher.com')) return null;
    
    const options = {
      method: 'GET',
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5'
      },
      followRedirects: true
    };
    
    const response = UrlFetchApp.fetch(url, options);
    const statusCode = response.getResponseCode();
    
    if (statusCode === 403) {
      return null;
    }
    
    if (statusCode !== 200) {
      return null;
    }
    
    const html = response.getContentText();
    const result = {};
    
    // Extract wine name from title or heading
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i) ||
                       html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
    if (titleMatch) {
      let wineName = titleMatch[1].trim();
      // Clean up the title
      wineName = wineName.replace(/\s*\|\s*Wine-Searcher.*$/i, '').replace(/\s*-\s*Wine-Searcher.*$/i, '');
      wineName = wineName.replace(/^Find\s+/i, '').replace(/\s+Prices$/i, '');
      if (wineName && wineName.length > 3) {
        result.wineName = wineName;
      }
    }
    
    // Extract grape varieties
    const grapeMatch = html.match(/Grape[s]?:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/Varietal[s]?:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/data-grape="([^"]+)"/i) ||
                       html.match(/"grapes?":\s*\[?"([^"\]]+)/i);
    if (grapeMatch) {
      result.grapes = grapeMatch[1].trim();
    }
    
    // Extract region
    const regionMatch = html.match(/Region:?\s*<[^>]*>([^<]+)/i) ||
                        html.match(/data-region="([^"]+)"/i) ||
                        html.match(/<span[^>]*class="[^"]*region[^"]*"[^>]*>([^<]+)/i);
    if (regionMatch) {
      result.region = regionMatch[1].trim();
    }
    
    // Extract country
    const countryMatch = html.match(/Country:?\s*<[^>]*>([^<]+)/i) ||
                         html.match(/data-country="([^"]+)"/i);
    if (countryMatch) {
      result.country = countryMatch[1].trim();
    }
    
    // Extract wine style/type
    const styleMatch = html.match(/Type:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/Style:?\s*<[^>]*>([^<]+)/i) ||
                       html.match(/Wine Type:?\s*<[^>]*>([^<]+)/i);
    if (styleMatch) {
      result.wineStyle = styleMatch[1].trim();
    }
    
    return Object.keys(result).length > 0 ? result : null;
    
  } catch (e) {
    log('         ⚠️ Error scraping Wine-Searcher URL: ' + e.message);
    return null;
  }
}

/**
 * Build Wine-Searcher URL directly from wine info (no scraping needed)
 */
function buildWineSearcherUrl(brand, varietal, year) {
  // Clean and normalize the parts
  const cleanPart = (str) => {
    if (!str) return '';
    return String(str).trim()
      .replace(/[''`]/g, '')           // Remove apostrophes
      .replace(/[–—]/g, '-')           // Normalize dashes
      .replace(/[àáâãäå]/gi, 'a')      // Normalize accented chars
      .replace(/[èéêë]/gi, 'e')
      .replace(/[ìíîï]/gi, 'i')
      .replace(/[òóôõö]/gi, 'o')
      .replace(/[ùúûü]/gi, 'u')
      .replace(/[ñ]/gi, 'n')
      .replace(/[ç]/gi, 'c');
  };
  
  const parts = [cleanPart(brand), cleanPart(varietal), year].filter(x => x);
  if (parts.length === 0) return null;
  
  const searchTerm = parts.join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s\-]/g, '')    // Keep only alphanumeric, spaces, hyphens
    .replace(/\s+/g, '+')              // Spaces to plus signs
    .replace(/\++/g, '+')              // Remove duplicate plus signs
    .replace(/^\+|\+$/g, '');          // Remove leading/trailing plus
  
  if (!searchTerm) return null;
  
  return 'https://www.wine-searcher.com/find/' + searchTerm;
}

/**
 * Build Wine.com search URL directly
 */
function buildWineDotComUrl(brand, varietal, year) {
  const parts = [brand, varietal, year].filter(x => x && String(x).trim());
  if (parts.length === 0) return null;
  
  const searchTerm = encodeURIComponent(parts.join(' ').trim());
  return 'https://www.wine.com/search/' + searchTerm;
}

/**
 * Build Vivino search URL directly
 */
function buildVivinoUrl(brand, varietal, year) {
  const parts = [brand, varietal, year].filter(x => x && String(x).trim());
  if (parts.length === 0) return null;
  
  const searchTerm = encodeURIComponent(parts.join(' ').trim());
  return 'https://www.vivino.com/search/wines?q=' + searchTerm;
}

// ============================================================================
// CLAUDE API WITH WEB SEARCH (Fallback - costs API credits)
// ============================================================================

function searchWineWithClaude(existingData, missingFields) {
  // Shorter prompt to use fewer tokens
  const prompt = `Find info for wine: "${existingData.brand} ${existingData.varietal || existingData.varietalTasting || ''} ${existingData.year || ''} ${existingData.country || ''}"

Return JSON only:
{
  "varietalDescription": "grape varieties (e.g. Chardonnay, Pinot Noir)",
  "country": "country",
  "region": "region",
  "wineSearcherLink": "wine-searcher.com URL",
  "vivinoLink": "vivino.com URL",
  "grapes": "grape varieties",
  "wineStyle": "Red/White/Rosé/Sparkling/Dessert/Fortified",
  "status": "OK"
}

If not found: {"status": "NOT_FOUND"}`;

  const response = callClaudeWithWebSearch(prompt);
  
  if (!response) {
    return null;
  }
  
  log('   📨 Response received (' + response.length + ' chars)');
  
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const wineInfo = JSON.parse(jsonMatch[0]);
      
      if (wineInfo.status === 'NOT_FOUND') {
        log('   ℹ️ Wine not found in search');
        return null;
      }
      
      return wineInfo;
    } else {
      log('   ⚠️ No JSON in response');
      log('   Raw: ' + response.substring(0, 300));
      return null;
    }
  } catch (e) {
    log('   ⚠️ JSON parse error: ' + e.message);
    log('   Raw: ' + response.substring(0, 300));
    return null;
  }
}

function callClaudeWithWebSearch(prompt, retryCount) {
  retryCount = retryCount || 0;
  const maxRetries = 3;
  
  const url = 'https://api.anthropic.com/v1/messages';
  
  const payload = {
    model: CONFIG.CLAUDE_MODEL,
    max_tokens: 1024,
    tools: [
      {
        type: "web_search_20250305",
        name: "web_search",
        max_uses: 5
      }
    ],
    messages: [
      {
        role: "user",
        content: prompt
      }
    ]
  };
  
  const options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'x-api-key': CONFIG.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };
  
  try {
    log('   🌐 Calling Claude API...');
    const response = UrlFetchApp.fetch(url, options);
    const code = response.getResponseCode();
    const body = response.getContentText();
    
    // Handle rate limiting with retry
    if (code === 429) {
      if (retryCount < maxRetries) {
        log('   ⚠️ Rate limited. Waiting 65 seconds before retry ' + (retryCount + 1) + '/' + maxRetries + '...');
        Utilities.sleep(CONFIG.RATE_LIMIT_WAIT);
        return callClaudeWithWebSearch(prompt, retryCount + 1);
      } else {
        log('   ❌ Rate limit exceeded after ' + maxRetries + ' retries');
        return null;
      }
    }
    
    if (code !== 200) {
      log('   ❌ API Error: HTTP ' + code);
      log('   ' + body.substring(0, 300));
      return null;
    }
    
    const data = JSON.parse(body);
    
    let searchCount = 0;
    let textResponse = '';
    
    if (data.content && data.content.length > 0) {
      for (const block of data.content) {
        if (block.type === 'web_search_tool_result') {
          searchCount++;
        }
        if (block.type === 'text') {
          textResponse = block.text;
        }
      }
    }
    
    if (searchCount > 0) {
      log('   🔎 Web searches: ' + searchCount);
    }
    
    return textResponse || null;
    
  } catch (e) {
    log('   ❌ API Exception: ' + e.message);
    return null;
  }
}

// ============================================================================
// DEBUG FUNCTIONS
// ============================================================================

function debugShowSheetInfo() {
  clearLog();
  
  try {
    log('═══════════════════════════════════════════════════════════════');
    log('SHEET INFORMATION');
    log('═══════════════════════════════════════════════════════════════');
    
    const sheet = SpreadsheetApp.getActiveSheet();
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    
    log('');
    log('📊 Sheet: ' + sheet.getName());
    log('📊 Size: ' + lastRow + ' rows × ' + lastCol + ' columns');
    log('');
    
    const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    
    log('ALL COLUMNS:');
    for (let i = 0; i < headerRow.length; i++) {
      const colName = String(headerRow[i] || '').trim();
      const isFillable = FILLABLE_COLUMNS.some(fc => fc.toLowerCase() === colName.toLowerCase());
      log('  ' + (i+1) + ': "' + (colName || '(empty)') + '"' + (isFillable ? ' ← will be filled' : ''));
    }
    
    log('');
    log('FILLABLE COLUMNS (script will fill these if empty):');
    for (const col of FILLABLE_COLUMNS) {
      const idx = headerRow.findIndex(h => String(h || '').trim().toLowerCase() === col.toLowerCase());
      log('  ' + (idx >= 0 ? '✅' : '❌') + ' ' + col);
    }
    
    showLog('Sheet Information');
    
  } catch (e) {
    log('❌ ERROR: ' + e.message);
    showLog('Error');
  }
}
