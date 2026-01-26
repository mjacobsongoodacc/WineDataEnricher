/**
 * ============================================================================
 * WINE URL GENERATOR - Simple Scraper (No API)
 * ============================================================================
 * 
 * This script fills missing Wine-Searcher and Vivino URLs.
 * It tries scraping first, then generates URLs as fallback.
 * 
 * NO API COSTS - Completely free to run!
 * 
 * HOW TO USE:
 * 1. Copy this code to Google Apps Script (Extensions > Apps Script)
 * 2. Run: startProcessing() to begin
 * 3. Run: stopProcessing() to stop
 * 4. Run: showProgress() to check status
 * 
 * ============================================================================
 */

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // Delays (in milliseconds)
  DELAY_BETWEEN_ROWS: 5000,      // 5 seconds between rows
  DELAY_BETWEEN_SCRAPES: 2000,   // 2 seconds between scrape attempts
  
  // Processing
  ROWS_PER_BATCH: 50,            // Rows to process per trigger run (max ~4 min)
  
  // What to fill
  FILL_WINE_SEARCHER: true,
  FILL_VIVINO: true,
  FILL_OTHER_DATA: true,         // Also fill grapes, region, etc. if found
};

// ============================================================================
// MAIN FUNCTIONS - Run these from the Apps Script editor
// ============================================================================

/**
 * START PROCESSING
 * Sets up automatic trigger to process rows every 5 minutes
 */
function startProcessing() {
  // Remove any existing triggers
  stopProcessing();
  
  // Create new trigger
  ScriptApp.newTrigger('processNextBatch')
    .timeBased()
    .everyMinutes(5)
    .create();
  
  // Initialize position if not set
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('currentRow')) {
    props.setProperty('currentRow', '2');
  }
  props.setProperty('isRunning', 'true');
  props.setProperty('totalProcessed', '0');
  props.setProperty('urlsGenerated', '0');
  props.setProperty('urlsScraped', '0');
  
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('✅ AUTOMATIC PROCESSING STARTED');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('');
  console.log('The script will run every 5 minutes automatically.');
  console.log('Starting from row: ' + props.getProperty('currentRow'));
  console.log('');
  console.log('Run showProgress() to check status');
  console.log('Run stopProcessing() to stop');
  console.log('═══════════════════════════════════════════════════════════════');
  
  // Start first batch immediately
  processNextBatch();
}

/**
 * STOP PROCESSING
 * Removes all automatic triggers
 */
function stopProcessing() {
  const triggers = ScriptApp.getProjectTriggers();
  let count = 0;
  
  for (const trigger of triggers) {
    if (trigger.getHandlerFunction() === 'processNextBatch') {
      ScriptApp.deleteTrigger(trigger);
      count++;
    }
  }
  
  const props = PropertiesService.getScriptProperties();
  props.setProperty('isRunning', 'false');
  
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('🛑 PROCESSING STOPPED');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('Removed ' + count + ' trigger(s)');
  console.log('Current position: Row ' + props.getProperty('currentRow'));
  console.log('');
  console.log('Run startProcessing() to resume');
  console.log('═══════════════════════════════════════════════════════════════');
}

/**
 * SHOW PROGRESS
 * Display current processing status
 */
function showProgress() {
  const props = PropertiesService.getScriptProperties();
  const sheet = getSheet();
  
  const currentRow = parseInt(props.getProperty('currentRow') || '2');
  const totalRows = sheet.getLastRow();
  const isRunning = props.getProperty('isRunning') === 'true';
  const totalProcessed = props.getProperty('totalProcessed') || '0';
  const urlsGenerated = props.getProperty('urlsGenerated') || '0';
  const urlsScraped = props.getProperty('urlsScraped') || '0';
  
  const remaining = totalRows - currentRow + 1;
  const percent = Math.round((currentRow / totalRows) * 100);
  
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('📊 WINE URL GENERATOR - Progress');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('');
  console.log('Status: ' + (isRunning ? '🟢 RUNNING' : '🔴 STOPPED'));
  console.log('');
  console.log('Current row: ' + currentRow + ' of ' + totalRows);
  console.log('Progress: ' + percent + '%');
  console.log('Rows remaining: ' + remaining);
  console.log('');
  console.log('📈 STATS:');
  console.log('   Rows processed: ' + totalProcessed);
  console.log('   URLs from scraping: ' + urlsScraped);
  console.log('   URLs generated: ' + urlsGenerated);
  console.log('');
  
  // Estimate time (assuming ~10 rows per 5 minutes = 120 rows/hour)
  const hoursRemaining = Math.ceil(remaining / 120);
  console.log('⏱️ Estimated time remaining: ~' + hoursRemaining + ' hours');
  console.log('═══════════════════════════════════════════════════════════════');
}

/**
 * RESET TO START
 * Reset processing to row 2
 */
function resetToStart() {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('currentRow', '2');
  props.setProperty('totalProcessed', '0');
  props.setProperty('urlsGenerated', '0');
  props.setProperty('urlsScraped', '0');
  
  console.log('✅ Reset to row 2');
}

/**
 * PROCESS SINGLE ROW
 * Process just the current row (for testing)
 */
function processSingleRow() {
  const props = PropertiesService.getScriptProperties();
  const currentRow = parseInt(props.getProperty('currentRow') || '2');
  
  console.log('Processing row ' + currentRow + '...');
  console.log('');
  
  const sheet = getSheet();
  const result = processRow(sheet, currentRow);
  
  console.log('');
  console.log('Result: ' + result);
  
  // Move to next row
  props.setProperty('currentRow', String(currentRow + 1));
}

// ============================================================================
// BATCH PROCESSING (Called by trigger)
// ============================================================================

function processNextBatch() {
  const startTime = Date.now();
  const maxRunTime = 4 * 60 * 1000; // 4 minutes max
  
  const props = PropertiesService.getScriptProperties();
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  
  let currentRow = parseInt(props.getProperty('currentRow') || '2');
  let totalProcessed = parseInt(props.getProperty('totalProcessed') || '0');
  let urlsGenerated = parseInt(props.getProperty('urlsGenerated') || '0');
  let urlsScraped = parseInt(props.getProperty('urlsScraped') || '0');
  
  // Check if done
  if (currentRow > lastRow) {
    console.log('🎉 ALL ROWS PROCESSED!');
    console.log('Total processed: ' + totalProcessed);
    console.log('URLs from scraping: ' + urlsScraped);
    console.log('URLs generated: ' + urlsGenerated);
    stopProcessing();
    return;
  }
  
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('PROCESSING BATCH - Starting at row ' + currentRow);
  console.log('═══════════════════════════════════════════════════════════════');
  
  let batchCount = 0;
  
  while (currentRow <= lastRow && batchCount < CONFIG.ROWS_PER_BATCH) {
    // Check time limit
    if (Date.now() - startTime > maxRunTime) {
      console.log('⏱️ Time limit reached');
      break;
    }
    
    // Skip empty rows
    const rowData = sheet.getRange(currentRow, 1, 1, lastCol).getValues()[0];
    const hasData = rowData.some(cell => String(cell || '').trim() !== '');
    
    if (!hasData) {
      currentRow++;
      continue;
    }
    
    // Check if URLs already filled
    const wsColIdx = findColumnIndex(headerRow, 'WineSearcherLink');
    const vvColIdx = findColumnIndex(headerRow, 'Vivino Links');
    
    const hasWS = wsColIdx >= 0 && String(rowData[wsColIdx] || '').trim() !== '';
    const hasVV = vvColIdx >= 0 && String(rowData[vvColIdx] || '').trim() !== '';
    
    if (hasWS && hasVV) {
      // Both URLs already filled, skip
      currentRow++;
      continue;
    }
    
    // Process this row
    console.log('───────────────────────────────────────────────────────────────');
    console.log('Row ' + currentRow + ':');
    
    const result = processRow(sheet, currentRow);
    
    if (result.scraped > 0) urlsScraped += result.scraped;
    if (result.generated > 0) urlsGenerated += result.generated;
    
    totalProcessed++;
    batchCount++;
    currentRow++;
    
    // Save progress
    props.setProperty('currentRow', String(currentRow));
    props.setProperty('totalProcessed', String(totalProcessed));
    props.setProperty('urlsGenerated', String(urlsGenerated));
    props.setProperty('urlsScraped', String(urlsScraped));
    
    // Delay between rows
    if (currentRow <= lastRow) {
      Utilities.sleep(CONFIG.DELAY_BETWEEN_ROWS);
    }
  }
  
  console.log('');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('BATCH COMPLETE');
  console.log('Processed: ' + batchCount + ' rows');
  console.log('Next row: ' + currentRow);
  console.log('═══════════════════════════════════════════════════════════════');
}

// ============================================================================
// ROW PROCESSING
// ============================================================================

function processRow(sheet, rowNum) {
  const lastCol = sheet.getLastColumn();
  const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const dataRow = sheet.getRange(rowNum, 1, 1, lastCol).getValues()[0];
  
  const result = { scraped: 0, generated: 0 };
  
  // Get existing data
  const brand = getColumnValue(headerRow, dataRow, 'Brand');
  const varietal = getColumnValue(headerRow, dataRow, 'Varietal');
  const varietalDesc = getColumnValue(headerRow, dataRow, 'VarietalDescription');
  const year = getColumnValue(headerRow, dataRow, 'TastingYear');
  const country = getColumnValue(headerRow, dataRow, 'Country');
  
  const existingWS = getColumnValue(headerRow, dataRow, 'WineSearcherLink');
  const existingVV = getColumnValue(headerRow, dataRow, 'Vivino Links');
  
  // Build search query
  const wineDescription = varietalDesc || varietal;
  const searchQuery = [brand, wineDescription, year].filter(x => x).join(' ');
  
  if (!searchQuery) {
    console.log('   ⚠️ No wine info to search');
    return result;
  }
  
  console.log('   🍷 ' + searchQuery);
  
  // Collect found data
  let foundData = {};
  
  // ========================================
  // STEP 1: Try scraping Wine.com for extra info
  // ========================================
  if (CONFIG.FILL_OTHER_DATA) {
    console.log('   🔍 Scraping Wine.com...');
    const wineComData = scrapeWineDotCom(searchQuery);
    if (wineComData) {
      console.log('   ✅ Wine.com: Found info');
      if (wineComData.grapes) foundData.grapes = wineComData.grapes;
      if (wineComData.region) foundData.region = wineComData.region;
      if (wineComData.country) foundData.country = wineComData.country;
      if (wineComData.wineStyle) foundData.wineStyle = wineComData.wineStyle;
    } else {
      console.log('   ❌ Wine.com: Not found');
    }
    Utilities.sleep(CONFIG.DELAY_BETWEEN_SCRAPES);
  }
  
  // ========================================
  // STEP 2: Get Wine-Searcher URL
  // ========================================
  if (CONFIG.FILL_WINE_SEARCHER && !existingWS) {
    // Generate URL directly (Wine-Searcher blocks scrapers)
    const wsUrl = buildWineSearcherUrl(brand, wineDescription, year);
    if (wsUrl) {
      foundData.wineSearcherLink = wsUrl;
      result.generated++;
      console.log('   📎 Wine-Searcher: Generated URL');
    }
  }
  
  // ========================================
  // STEP 3: Get Vivino URL (try scraping first)
  // ========================================
  if (CONFIG.FILL_VIVINO && !existingVV) {
    console.log('   🔍 Scraping Vivino...');
    const vivinoData = scrapeVivino(searchQuery);
    
    if (vivinoData && vivinoData.link) {
      foundData.vivinoLink = vivinoData.link;
      result.scraped++;
      console.log('   ✅ Vivino: Found via scraping');
      
      // Also get extra data if available
      if (CONFIG.FILL_OTHER_DATA) {
        if (vivinoData.grapes && !foundData.grapes) foundData.grapes = vivinoData.grapes;
        if (vivinoData.region && !foundData.region) foundData.region = vivinoData.region;
        if (vivinoData.country && !foundData.country) foundData.country = vivinoData.country;
      }
    } else {
      // Fallback: Generate URL
      const vvUrl = buildVivinoUrl(brand, wineDescription, year);
      if (vvUrl) {
        foundData.vivinoLink = vvUrl;
        result.generated++;
        console.log('   📎 Vivino: Generated URL (scraping failed)');
      }
    }
  }
  
  // ========================================
  // STEP 4: Write data to sheet
  // ========================================
  writeDataToSheet(sheet, rowNum, headerRow, dataRow, foundData);
  
  return result;
}

// ============================================================================
// SCRAPING FUNCTIONS
// ============================================================================

function scrapeWineDotCom(searchQuery) {
  try {
    const url = 'https://www.wine.com/search/' + encodeURIComponent(searchQuery);
    
    const response = UrlFetchApp.fetch(url, {
      method: 'GET',
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      followRedirects: true
    });
    
    if (response.getResponseCode() !== 200) return null;
    
    const html = response.getContentText();
    if (html.includes('No results') || html.includes('0 results')) return null;
    
    const result = {};
    
    // Extract varietal
    const varietalMatch = html.match(/Varietal:?\s*<[^>]*>([^<]+)/i) ||
                          html.match(/"varietal":\s*"([^"]+)"/i);
    if (varietalMatch) result.grapes = varietalMatch[1].trim();
    
    // Extract region
    const regionMatch = html.match(/Region:?\s*<[^>]*>([^<]+)/i) ||
                        html.match(/Appellation:?\s*<[^>]*>([^<]+)/i);
    if (regionMatch) result.region = regionMatch[1].trim();
    
    // Extract country
    const countryMatch = html.match(/Country:?\s*<[^>]*>([^<]+)/i);
    if (countryMatch) result.country = countryMatch[1].trim();
    
    // Extract wine type
    const typeMatch = html.match(/Wine Type:?\s*<[^>]*>([^<]+)/i);
    if (typeMatch) result.wineStyle = typeMatch[1].trim();
    
    return Object.keys(result).length > 0 ? result : null;
    
  } catch (e) {
    return null;
  }
}

function scrapeVivino(searchQuery) {
  try {
    const url = 'https://www.vivino.com/search/wines?q=' + encodeURIComponent(searchQuery);
    
    const response = UrlFetchApp.fetch(url, {
      method: 'GET',
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      followRedirects: true
    });
    
    const statusCode = response.getResponseCode();
    if (statusCode === 403 || statusCode === 429 || statusCode !== 200) return null;
    
    const html = response.getContentText();
    if (html.includes('No results') || html.includes('no wines found')) return null;
    
    const result = {};
    
    // Find wine link
    const linkMatch = html.match(/href="(\/[^"]*\/w\/\d+)"/i) ||
                      html.match(/href="(https:\/\/www\.vivino\.com\/[^"]*\/w\/\d+)"/i);
    
    if (linkMatch) {
      let wineUrl = linkMatch[1];
      if (!wineUrl.startsWith('http')) {
        wineUrl = 'https://www.vivino.com' + wineUrl;
      }
      result.link = wineUrl;
    } else {
      // Use search URL as fallback
      result.link = url;
    }
    
    // Try to get grape info
    const grapeMatch = html.match(/grape[^>]*>([^<]+)/i);
    if (grapeMatch) result.grapes = grapeMatch[1].trim();
    
    // Try to get region
    const regionMatch = html.match(/region[^>]*>([^<]+)/i);
    if (regionMatch) result.region = regionMatch[1].trim();
    
    // Try to get country
    const countryMatch = html.match(/country[^>]*>([^<]+)/i);
    if (countryMatch) result.country = countryMatch[1].trim();
    
    return result;
    
  } catch (e) {
    return null;
  }
}

// ============================================================================
// URL GENERATION FUNCTIONS
// ============================================================================

function buildWineSearcherUrl(brand, varietal, year) {
  const clean = (str) => {
    if (!str) return '';
    return String(str).trim()
      .replace(/[''`]/g, '')
      .replace(/[àáâãäå]/gi, 'a')
      .replace(/[èéêë]/gi, 'e')
      .replace(/[ìíîï]/gi, 'i')
      .replace(/[òóôõö]/gi, 'o')
      .replace(/[ùúûü]/gi, 'u')
      .replace(/[ñ]/gi, 'n')
      .replace(/[ç]/gi, 'c');
  };
  
  const parts = [clean(brand), clean(varietal), year].filter(x => x);
  if (parts.length === 0) return null;
  
  const searchTerm = parts.join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s\-]/g, '')
    .replace(/\s+/g, '+')
    .replace(/\++/g, '+')
    .replace(/^\+|\+$/g, '');
  
  return searchTerm ? 'https://www.wine-searcher.com/find/' + searchTerm : null;
}

function buildVivinoUrl(brand, varietal, year) {
  const parts = [brand, varietal, year].filter(x => x && String(x).trim());
  if (parts.length === 0) return null;
  
  return 'https://www.vivino.com/search/wines?q=' + encodeURIComponent(parts.join(' '));
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('No active spreadsheet. Open this script from a Google Sheet.');
  }
  return ss.getActiveSheet();
}

function findColumnIndex(headerRow, columnName) {
  const lowerName = columnName.toLowerCase().replace(/\s+/g, '');
  return headerRow.findIndex(h => {
    const headerLower = String(h || '').toLowerCase().replace(/\s+/g, '');
    return headerLower === lowerName || headerLower.includes(lowerName);
  });
}

function getColumnValue(headerRow, dataRow, columnName) {
  const idx = findColumnIndex(headerRow, columnName);
  return idx >= 0 ? String(dataRow[idx] || '').trim() : '';
}

function writeDataToSheet(sheet, rowNum, headerRow, dataRow, foundData) {
  const columnMappings = {
    wineSearcherLink: 'WineSearcherLink',
    vivinoLink: 'Vivino Links',
    grapes: 'Grapes',
    varietalDescription: 'VarietalDescription',
    region: 'Region',
    country: 'Country',
    wineStyle: 'Wine style'
  };
  
  for (const [dataKey, colName] of Object.entries(columnMappings)) {
    const value = foundData[dataKey];
    if (!value) continue;
    
    const colIdx = findColumnIndex(headerRow, colName);
    if (colIdx < 0) continue;
    
    // Only write if cell is empty
    const currentValue = String(dataRow[colIdx] || '').trim();
    if (currentValue) continue;
    
    sheet.getRange(rowNum, colIdx + 1).setValue(value);
    console.log('   ✏️ Wrote ' + colName);
  }
  
  // Also use grapes for VarietalDescription if empty
  if (foundData.grapes && !getColumnValue(headerRow, dataRow, 'VarietalDescription')) {
    const vdIdx = findColumnIndex(headerRow, 'VarietalDescription');
    if (vdIdx >= 0) {
      const currentVD = String(dataRow[vdIdx] || '').trim();
      if (!currentVD) {
        sheet.getRange(rowNum, vdIdx + 1).setValue(foundData.grapes);
        console.log('   ✏️ Wrote VarietalDescription (from grapes)');
      }
    }
  }
}
