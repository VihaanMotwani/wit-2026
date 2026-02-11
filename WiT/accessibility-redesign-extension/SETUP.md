# 🚀 Quick Setup Guide

## Step 1: Secure Your API Key

⚠️ **IMPORTANT**: You shared your OpenAI API key publicly. Follow these steps immediately:

1. Go to https://platform.openai.com/api-keys
2. **Revoke the exposed key** (sk-proj-CKCYY195...)
3. Create a new API key
4. Keep it private this time!

## Step 2: Install the Extension

### Method 1: Load Unpacked (Development)

1. Open Chrome
2. Navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right corner)
4. Click "Load unpacked"
5. Select the `accessibility-redesign-extension` folder
6. You should see the extension appear in your toolbar

### Method 2: Drag and Drop

1. Go to `chrome://extensions/`
2. Enable "Developer mode"
3. Drag the entire extension folder onto the page

## Step 3: Add Extension Icons

The extension currently has no icons. You can either:

### Option A: Use Placeholder
Continue without icons (Chrome will show default icon)

### Option B: Create Simple Icons
1. Go to https://www.favicon-generator.org/
2. Upload any image (or create a simple colored square)
3. Download 16x16, 48x48, and 128x128 PNG files
4. Rename them to:
   - `icon16.png`
   - `icon48.png`
   - `icon128.png`
5. Place them in the extension folder
6. Reload the extension in Chrome

### Option C: Use Unicode Emoji
Create simple text-based icons using an online tool:
1. Go to https://favicon.io/favicon-generator/
2. Use the ♿ symbol
3. Download and rename as above

## Step 4: Configure API Key (Optional)

For AI-powered content simplification:

1. Click the extension icon in your toolbar
2. Scroll to "OpenAI API Key (Optional)"
3. Paste your **NEW** API key (not the exposed one!)
4. Click "Save Key"

**Note**: The extension works without an API key, but won't have AI-powered content simplification.

## Step 5: Test It

### Quick Test
1. Open `demo.html` in Chrome (included in extension folder)
2. Click the extension icon
3. Click "Activate Redesign"
4. Watch the page transform!

### Real-World Test
1. Go to any website (try a news site or form)
2. Click extension icon
3. Click "Activate Redesign"
4. Test:
   - Keyboard navigation (Tab key)
   - Form submission
   - Button clicks
   - "Return to Original" button

## Step 6: Enable Auto-Redesign (Optional)

If you want every page to automatically redesign:

1. Click extension icon
2. Check "Auto-redesign all pages"
3. Every new page will automatically load in accessible mode

## Troubleshooting

### Extension doesn't appear
- Make sure Developer mode is enabled
- Try reloading: click the refresh icon on the extension card

### "Activate Redesign" doesn't work
- Refresh the webpage
- Check the Console for errors (F12 → Console tab)
- Make sure content.js loaded (check Network tab)

### Forms don't submit
- This might happen on complex sites with JavaScript form handling
- Try reverting to original and submitting there
- Report the issue with the URL

### API key not working
- Make sure key starts with "sk-"
- Check you have credits in your OpenAI account
- Look for errors in Console (F12)

## File Permissions

If you get permission errors:

```bash
# Mac/Linux
chmod -R 755 accessibility-redesign-extension/

# Windows: Right-click folder → Properties → Security → Edit permissions
```

## Development Mode

### Watch for errors
1. Open `chrome://extensions/`
2. Click "Errors" button on the extension card
3. See console logs and errors

### Test changes
1. Make code edits
2. Go to `chrome://extensions/`
3. Click reload icon on extension card
4. Refresh your test page

### Debug content script
1. Open any webpage
2. Press F12 to open DevTools
3. Check Console for logs (look for "🔍 Phase 1:" messages)

## Next Steps

✅ Extension installed
✅ Icons added (optional)
✅ API key configured (optional)
✅ Tested on demo page

Now you're ready to:
- Test on real websites
- Customize the design (edit `styles.css`)
- Modify AI prompts (edit `content.js`)
- Add new features
- Prepare your hackathon demo!

## Demo Preparation

For your hackathon presentation:

1. **Prepare 2-3 test sites** (news, form, checkout)
2. **Practice your pitch** (30 seconds on what it does)
3. **Show before/after** (toggle on/off live)
4. **Highlight key features**:
   - Large buttons (44x44px)
   - High contrast
   - Keyboard navigation
   - Form preservation
   - AI simplification
5. **Mention standards**: WCAG 2.2, COGA, touch research

## Support

If you need help:
- Check the README.md
- Open Chrome DevTools Console for errors
- Test on the demo.html page first

---

**Ready to make the web accessible!** ♿
