# 🔧 Troubleshooting Guide

## Common Issues & Solutions

### ❌ Error: "Content script not loaded"

**Cause:** Extension was installed after the page was already open.

**Solutions:**

1. **Refresh the page** (Easiest)
   ```
   Press Ctrl+R (Windows/Linux) or Cmd+R (Mac)
   Then try the extension again
   ```

2. **Open a new tab**
   ```
   Close current tab
   Open new tab with the same URL
   Extension will work now
   ```

3. **Test on demo.html**
   ```
   Right-click demo.html → Open With → Chrome
   This guarantees a clean environment
   ```

4. **Updated popup.js now auto-injects!**
   ```
   The extension will now automatically inject
   the content script if it's not loaded.
   Just click "Activate Redesign" - it handles it!
   ```

---

### ❌ Error: "Toggle failed"

**Cause:** Can't communicate with content script.

**Solutions:**

1. **Check the page type:**
   - ✅ Regular websites (http://, https://)
   - ❌ Chrome internal pages (chrome://)
   - ❌ Extension pages (chrome-extension://)
   - ❌ Local files without permission (file://)

2. **Reload extension:**
   ```
   1. Go to chrome://extensions/
   2. Find "Accessibility Redesign Engine"
   3. Click reload icon ↻
   4. Refresh your test page
   ```

3. **Check for JavaScript errors:**
   ```
   1. Press F12 (open DevTools)
   2. Go to Console tab
   3. Look for red errors
   4. Share error messages if asking for help
   ```

---

### ❌ Error: "No OpenAI API key found"

**This is normal!** It's just a warning, not an error.

**What it means:**
- Extension works WITHOUT an API key
- You'll get rule-based redesign (still good!)
- To enable AI-powered redesign, add your API key

**To fix (optional):**
```
1. Get API key from https://platform.openai.com/api-keys
2. Click extension icon
3. Paste key in "OpenAI API Key" field
4. Click "Save Key"
```

---

### ❌ Extension icon doesn't appear

**Solutions:**

1. **Check if extension is enabled:**
   ```
   chrome://extensions/ → Find your extension → Toggle ON
   ```

2. **Pin the extension:**
   ```
   Click puzzle icon 🧩 in toolbar
   Find "Accessibility Redesign Engine"
   Click pin 📌
   ```

3. **Reload extension:**
   ```
   chrome://extensions/ → Click reload ↻
   ```

---

### ❌ "Activate Redesign" does nothing

**Debugging steps:**

1. **Open Console (F12) and check for errors:**
   ```
   Look for red error messages
   Common issues:
   - "Uncaught SyntaxError" = code error
   - "Failed to fetch" = API error
   - "chrome.tabs is undefined" = permission error
   ```

2. **Check Network tab (if using API):**
   ```
   F12 → Network tab → Click "Activate"
   Look for request to api.openai.com
   Check if it's 200 (success) or 4xx/5xx (error)
   ```

3. **Check if content.js loaded:**
   ```
   F12 → Sources tab → Look for content.js in file tree
   If missing: Extension not injected
   ```

4. **Try demo.html:**
   ```
   If extension works on demo.html but not other sites,
   the problem is site-specific (probably JS conflicts)
   ```

---

### ❌ OpenAI API errors

#### "401 Unauthorized"
```
Problem: Invalid API key
Fix:
1. Check key starts with "sk-"
2. Make sure you copied the full key
3. Generate a new key if needed
```

#### "429 Too Many Requests"
```
Problem: Rate limit or no credits
Fix:
1. Check your OpenAI account usage
2. Add credits if balance is $0
3. Wait a few minutes and try again
```

#### "500 Internal Server Error"
```
Problem: OpenAI API is down
Fix:
1. Check status.openai.com
2. Extension will fallback to rule-based
3. Try again later
```

---

### ❌ Page looks broken after redesign

**This can happen on complex sites. Solutions:**

1. **Click "Return to Original"**
   ```
   Banner at top has this button
   Always works to restore page
   ```

2. **Refresh the page:**
   ```
   Ctrl+R / Cmd+R
   Starts fresh
   ```

3. **Report the URL:**
   ```
   Some sites are too complex for redesign
   Test on simpler sites (news, blogs, forms)
   ```

---

### ❌ Forms don't submit after redesign

**This shouldn't happen, but if it does:**

1. **Click "Return to Original"**
2. **Submit the form normally**
3. **Then re-activate redesign after submission**

**If forms consistently break:**
- This is a bug - the extension should preserve form functionality
- Open DevTools (F12) and check Console for errors
- Note the website URL and form type

---

### ❌ Extension slows down browser

**Causes & Fixes:**

1. **AI redesign is slow (2-3 seconds)**
   ```
   This is normal - GPT-4 needs time to analyze
   Wait for "✅ Redesign complete!" in console
   ```

2. **Too many tabs redesigned at once:**
   ```
   Don't enable "Auto-redesign all pages" unless needed
   Redesign manually on pages you actually need
   ```

3. **Memory leak (rare):**
   ```
   Reload extension: chrome://extensions/ → ↻
   Restart Chrome if needed
   ```

---

### ❌ Can't see demo.html

**Opening local HTML files:**

**Method 1: Drag and drop**
```
Drag demo.html file onto Chrome window
```

**Method 2: File menu**
```
Chrome → File → Open File → Select demo.html
```

**Method 3: Double-click**
```
Right-click demo.html
→ Open With
→ Google Chrome
```

**If extension doesn't work on file:// URLs:**
```
1. Go to chrome://extensions/
2. Find "Accessibility Redesign Engine"
3. Click "Details"
4. Enable "Allow access to file URLs"
```

---

## 🧪 Testing Checklist

Before reporting a bug, try these:

- [ ] Extension is enabled (chrome://extensions/)
- [ ] Page is refreshed after installing extension
- [ ] Not on chrome:// internal page
- [ ] Console shows no JavaScript errors (F12)
- [ ] Tested on demo.html (works there?)
- [ ] Extension icon is visible and clickable
- [ ] Using Chrome 88+ (check chrome://version/)

---

## 🐛 Still Having Issues?

### Collect Debug Info:

1. **Chrome version:**
   ```
   chrome://version/ → Copy first line
   ```

2. **Console logs:**
   ```
   F12 → Console → Right-click → Save as...
   ```

3. **Extension errors:**
   ```
   chrome://extensions/ → Click "Errors" button
   Screenshot any errors
   ```

4. **Test URL:**
   ```
   What website were you testing on?
   ```

5. **Steps to reproduce:**
   ```
   1. What did you do?
   2. What happened?
   3. What did you expect?
   ```

---

## 📊 Performance Tips

### Make it faster:

1. **Use rule-based mode (no API)**
   - Instant redesign
   - Still accessible
   - No AI content simplification

2. **Don't auto-redesign everything**
   - Only redesign pages you need
   - Manual activation is faster

3. **Close DevTools when not debugging**
   - F12 → Close
   - Slight performance improvement

---

## ✅ Quick Fixes Summary

| Problem | Quick Fix |
|---------|-----------|
| Content script not loaded | **Refresh page (Ctrl+R)** |
| Toggle failed | **Reload extension** |
| No API key warning | **Normal - add key if you want AI** |
| Extension slow | **Wait 2-3s for AI (normal)** |
| Page broken | **Click "Return to Original"** |
| Forms don't work | **Report as bug (shouldn't happen)** |
| Works on demo.html but not other sites | **Site-specific issue** |

---

## 🎓 Understanding the Console Logs

When working correctly, you should see:

```
🚀 Starting AI-powered accessibility redesign...
🔍 Phase 1: Extracting page content...
📊 Extracted: {title, contentBlocks, forms, actions}
🏷️ Page type: article
🤖 Phase 3: AI analyzing and redesigning page...
📤 Sending page data to OpenAI...
✅ AI redesign complete!
Generated HTML length: 2458 characters
🎨 Phase 4: Rebuilding UI...
✨ Using AI-generated accessible HTML
✅ Redesign complete!
```

**If you see this, everything is working!** ✅

---

## 💡 Pro Tips

1. **Always test on demo.html first**
   - Guaranteed to work
   - Showcases all features
   - No external dependencies

2. **Check console logs early**
   - F12 immediately when testing
   - Catch errors as they happen
   - Understand what's happening

3. **Reload extension after code changes**
   - chrome://extensions/ → ↻
   - Required for updates to take effect

4. **Use simple sites for testing**
   - News sites (BBC, CNN)
   - Simple forms (contact pages)
   - Not complex web apps (Gmail, Docs)

---

**Still stuck? Open an issue with your debug info!** 🚀
