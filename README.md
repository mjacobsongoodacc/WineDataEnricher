# 🍷 Wine Data Enricher for Google Sheets

Automatically enrich wine data in Google Sheets with links and details from Wine-Searcher, Vivino, and Wine.com. Features both a **free scraping-only version** and an **AI-powered version** using Claude API.

![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-4285F4?style=flat&logo=google&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green.svg)

---

## ✨ Features

- 🔍 **Automatic URL Generation** - Creates Wine-Searcher and Vivino links for your wines
- 🌐 **Web Scraping** - Extracts grape varieties, regions, and countries from wine sites
- 🤖 **AI-Powered Option** - Uses Claude API with web search for hard-to-find wines
- ⏱️ **Background Processing** - Runs automatically via triggers (even when your computer is off!)
- 📊 **Progress Tracking** - Monitor processing status and statistics
- 🆓 **Free Version Available** - URL generator works without any API costs

---

## 📁 Project Structure

```
wine-data-enricher/
├── scripts/
│   ├── WineURLGenerator.gs      # 🆓 FREE - Scraping + URL generation (no API)
│   ├── WineEnricher_FIXED.gs    # 🤖 FULL - Includes Claude AI fallback
│   └── WineEnricher_MOCK.gs     # 🧪 TEST - Mock data for testing
│
└── README.md
```

---

## 🚀 Quick Start

### Option 1: Free Version (WineURLGenerator.gs)
*No API key required - completely free!*

1. Open your Google Sheet with wine data
2. Go to **Extensions → Apps Script**
3. Delete any existing code
4. Copy & paste the contents of `scripts/WineURLGenerator.gs`
5. Save (Ctrl+S)
6. Run `startProcessing` from the function dropdown
7. Authorize when prompted

### Option 2: AI-Enhanced Version (WineEnricher_FIXED.gs)
*Requires Anthropic API key - more accurate results*

1. Get an API key from [Anthropic Console](https://console.anthropic.com/)
2. Open your Google Sheet
3. Go to **Extensions → Apps Script**
4. Copy & paste the contents of `scripts/WineEnricher_FIXED.gs`
5. Replace `YOUR_ANTHROPIC_API_KEY_HERE` with your actual key
6. Save and run `startAutoProcessing`

---

## 📊 Required Sheet Structure

Your Google Sheet needs these columns (headers in Row 1):

| Column | Required | Description |
|--------|----------|-------------|
| `Brand` | ✅ Yes | Wine producer/brand name |
| `Varietal` | ✅ Yes | Wine type (Chardonnay, Merlot, etc.) |
| `TastingYear` | Optional | Vintage year |
| `Country` | Optional | Country of origin |
| `VarietalDescription` | Optional | Grape varieties (script can fill this) |
| `WineSearcherLink` | Auto-created | Wine-Searcher URL (script fills this) |
| `Vivino Links` | Auto-created | Vivino URL (script fills this) |
| `Grapes` | Auto-created | Grape varieties found |
| `Region` | Auto-created | Wine region found |
| `Wine style` | Auto-created | Red/White/Sparkling/etc. |

---

## 🎯 How It Works

### Free Version (WineURLGenerator)
```
For each row:
┌─────────────────────────────────────────┐
│  1. Scrape Wine.com for grape/region    │
│  2. Generate Wine-Searcher URL          │
│  3. Try scraping Vivino                 │
│     → If blocked, generate URL instead  │
│  4. Write data to sheet                 │
│  5. Move to next row                    │
└─────────────────────────────────────────┘
```

### AI-Enhanced Version (WineEnricher_FIXED)
```
For each row:
┌─────────────────────────────────────────┐
│  1. Try scraping existing links         │
│  2. Search Wine.com, Vivino             │
│  3. Generate Wine-Searcher URL          │
│  4. If data still missing:              │
│     → Call Claude AI with web search    │
│  5. Write all found data to sheet       │
└─────────────────────────────────────────┘
```

---

## 📋 Available Functions

### WineURLGenerator.gs (Free)

| Function | Description |
|----------|-------------|
| `startProcessing()` | 🚀 Start automatic processing |
| `stopProcessing()` | 🛑 Stop processing |
| `showProgress()` | 📊 View progress and stats |
| `resetToStart()` | 🔄 Reset to row 2 |
| `processSingleRow()` | 🔬 Process one row (testing) |

### WineEnricher_FIXED.gs (AI-Enhanced)

| Function | Description |
|----------|-------------|
| `startAutoProcessing()` | 🚀 Start with Claude AI fallback |
| `stopAutoProcessing()` | 🛑 Stop processing |
| `showProgress()` | 📊 View progress |
| `processNextRow()` | Process single row |

---

## ⚙️ Configuration

### WineURLGenerator.gs
```javascript
const CONFIG = {
  DELAY_BETWEEN_ROWS: 5000,      // 5 seconds between rows
  DELAY_BETWEEN_SCRAPES: 2000,   // 2 seconds between scrape attempts
  ROWS_PER_BATCH: 50,            // Rows per trigger run
  FILL_WINE_SEARCHER: true,      // Generate Wine-Searcher URLs
  FILL_VIVINO: true,             // Generate Vivino URLs
  FILL_OTHER_DATA: true,         // Fill grapes, region, etc.
};
```

### WineEnricher_FIXED.gs
```javascript
const CONFIG = {
  ANTHROPIC_API_KEY: 'YOUR_KEY_HERE',
  CLAUDE_MODEL: 'claude-sonnet-4-5-20250929',
  PROCESSING_MODE: 'auto',       // 'auto', 'scrape_only', or 'api_only'
  BASE_DELAY: 15000,             // 15 seconds between API calls
};
```

---

## 🔄 Background Processing

Both scripts use **Google Apps Script triggers** to run automatically:

- ✅ Runs every 5 minutes
- ✅ Continues when you close your browser
- ✅ Continues when you turn off your computer
- ✅ Saves progress after each row
- ✅ Automatically stops when complete

---

## ⚠️ Known Limitations

### Website Blocking
- **Wine-Searcher** aggressively blocks scrapers (HTTP 403)
  - Solution: Script generates search URLs instead
- **Vivino** occasionally blocks requests
  - Solution: Falls back to generated URLs
- **Wine.com** may return 403 errors
  - Solution: Script continues with other sources

### Rate Limits (AI Version)
- Claude API has rate limits (30,000 tokens/minute on free tier)
- Script includes automatic retry with delays
- Consider upgrading API tier for heavy usage

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| "CONFIG already declared" error | You have multiple scripts - keep only one |
| Menu doesn't appear | Refresh the Google Sheet |
| Columns not found | Check column names match exactly |
| Script runs but no data | Check Execution Log (View → Executions) |
| HTTP 403 errors | Normal - script uses fallback URLs |
| Rate limit errors (AI version) | Wait 1 minute, or increase delays |

---

## 📈 Example Output

**Before:**
| Brand | Varietal | TastingYear | WineSearcherLink | Vivino Links |
|-------|----------|-------------|------------------|--------------|
| Jacob's Creek | Chardonnay | 2019 | | |

**After:**
| Brand | Varietal | TastingYear | WineSearcherLink | Vivino Links |
|-------|----------|-------------|------------------|--------------|
| Jacob's Creek | Chardonnay | 2019 | https://wine-searcher.com/find/jacobs+creek+chardonnay+2019 | https://vivino.com/search/wines?q=Jacob's%20Creek%20Chardonnay%202019 |

---

## 🤝 Contributing

Contributions welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

---

## 📝 License

MIT License - feel free to use, modify, and distribute.

---

## 🙏 Acknowledgments

- [Wine-Searcher](https://www.wine-searcher.com/) - Wine price comparison
- [Vivino](https://www.vivino.com/) - Wine ratings and reviews
- [Wine.com](https://www.wine.com/) - Wine retailer
- [Anthropic](https://www.anthropic.com/) - Claude AI API

---

**Made with 🍷 for wine enthusiasts and data nerds**
