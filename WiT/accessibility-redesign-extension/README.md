# ♿ Accessibility Redesign Engine

A Chrome Extension (Manifest V3) that acts as a **client-side redesign engine** for any website, transforming complex pages into **elderly- and PWD-friendly** interfaces.

## 🎯 Core Concept

**This is not an overlay or style tweak** — it's a **structural redesign layer** applied dynamically in the browser.

The extension treats the original webpage as raw input, then:
1. ✅ Parses and understands page structure
2. ✅ Extracts core content and actions
3. ✅ Discards non-essential UI
4. ✅ Rebuilds the interface using accessibility-first patterns

## ✨ Features

### Accessibility Standards Implemented

Based on:
- **WCAG 2.2** (Level AA/AAA)
- **EN 301 549** (EU ICT accessibility)
- **W3C Cognitive Accessibility (COGA)**
- **Touch target research** (44x44px minimum)

### Design Principles

#### 🧓 Elderly UX
- Large font sizes (20px base, 40px headings)
- Minimal choices per screen
- Clear "Next / Back" flow
- No hidden or hover-only interactions

#### 🖐️ Motor Accessibility
- Oversized click targets (44x44px minimum, 60px for primary actions)
- Increased spacing between elements
- No precision-based actions
- Full keyboard navigation

#### 🧠 Cognitive Accessibility
- Short sentences and plain language
- Bullet-point structure
- One task per section
- Clear instructions at the top
- AI-powered content simplification (optional)

#### 👁️ Visual Accessibility
- High contrast colors (4.5:1 minimum)
- Single-column layout
- Clear focus indicators (4px orange outline)
- Support for text zoom up to 200%
- Dark mode support

## 🏗️ Architecture

```
accessibility-redesign-extension/
├── manifest.json          # Chrome Extension manifest V3
├── content.js             # DOM extraction + AI redesign logic
├── popup.html             # Toggle UI
├── popup.js               # Popup interactions
├── styles.css             # Accessible styling (WCAG AAA)
└── README.md
```

## 🚀 Installation

### For Development

1. **Clone or download this extension folder**

2. **Open Chrome Extensions page**
   - Go to `chrome://extensions/`
   - Enable "Developer mode" (top right)

3. **Load the extension**
   - Click "Load unpacked"
   - Select the `accessibility-redesign-extension` folder

4. **Test it**
   - Navigate to any website
   - Click the extension icon
   - Click "Activate Redesign"

### For Users

*Coming soon to Chrome Web Store*

## 🎮 How to Use

### Basic Usage

1. **Navigate to any website** (e.g., news site, form, checkout page)

2. **Click the extension icon** in your toolbar

3. **Click "Activate Redesign"**
   - The page will be restructured with accessible UI
   - A banner will appear: "You are viewing an accessibility-optimized redesign"

4. **To revert**: Click "Return to Original" or toggle off in popup

### Settings

#### Auto-Redesign Mode
Enable "Auto-redesign all pages" to automatically apply redesign to every page you visit.

#### AI-Powered Simplification (Optional)
1. Get an OpenAI API key at https://platform.openai.com/api-keys
2. Open extension popup
3. Paste your API key in the "OpenAI API Key" field
4. Click "Save Key"

**With AI enabled:**
- Content is rewritten in plain language
- Complex sentences are simplified
- Technical jargon is removed
- Instructions are numbered

**Without AI:**
- Uses rule-based content extraction
- Still provides accessible layout and controls
- No external API calls

## 🔧 Technical Details

### The 4-Phase Redesign Pipeline

#### Phase 1: DOM Extraction
- Uses semantic HTML and ARIA landmarks to identify content
- Extracts: title, main content, forms, primary actions, navigation
- Removes: ads, sidebars, decorative elements, non-essential links
- Preserves: original form elements and submission handlers

#### Phase 2: Page Classification
Classifies page into one of:
- **Article**: Content-heavy pages (news, blogs)
- **Form**: Login, signup, survey pages
- **Checkout**: E-commerce transaction flows
- **Navigation**: Landing pages, directories
- **General**: Mixed-purpose pages

#### Phase 3: AI Simplification (Optional)
- Sends content to OpenAI GPT-4
- Rewrites in plain language
- Breaks into clear sections
- Maximum 500 words output

#### Phase 4: UI Rebuild
- Clears visual UI (saves original HTML)
- Constructs new single-column layout
- Re-mounts form elements (functionality preserved)
- Adds redesign indicator banner
- Initializes keyboard navigation

### Accessibility Features

| Feature | Implementation | Standard |
|---------|---------------|----------|
| Touch targets | 44x44px minimum (60px primary) | W3C Touch Research |
| Text size | 20px base, 40px headings | WCAG 2.2 (1.4.4) |
| Contrast | 4.5:1 minimum | WCAG 2.2 (1.4.3) |
| Focus indicators | 4px solid outline | WCAG 2.2 (2.4.7) |
| Keyboard nav | Full support, focus trap | WCAG 2.2 (2.1.1) |
| Screen readers | ARIA labels, semantic HTML | WCAG 2.2 (4.1.2) |
| Cognitive load | Single column, plain language | COGA Guidelines |

### Browser Support

- ✅ Chrome 88+ (Manifest V3 support)
- ✅ Edge 88+
- ⚠️ Firefox (requires manifest conversion)
- ❌ Safari (no Manifest V3 support yet)

## 🔐 Privacy & Security

### Data Collection
- **None.** No analytics, tracking, or data collection.

### API Key Storage
- Stored locally in `chrome.storage.sync`
- Never transmitted except to OpenAI API (if you enable AI features)
- Encrypted by Chrome's storage API

### Permissions
- `activeTab`: Read and modify current tab (only when activated)
- `storage`: Save settings and API key
- `scripting`: Inject content script
- `<all_urls>`: Allow redesign on any website

### External Services
- **OpenAI API** (optional): Used only if you provide an API key
- No other external services or network requests

## 🛠️ Development

### Prerequisites
- Chrome 88+
- (Optional) OpenAI API key for testing AI features

### Testing

1. **Test on various page types:**
   - Article: https://example.com/blog-post
   - Form: https://example.com/login
   - Checkout: https://example.com/cart

2. **Test accessibility:**
   - Keyboard navigation (Tab, Shift+Tab, Enter)
   - Screen reader (VoiceOver on Mac: Cmd+F5)
   - High contrast mode (Windows)
   - Text zoom (Ctrl/Cmd + Plus)

3. **Test forms:**
   - Ensure forms still submit correctly
   - Check that all fields are labeled
   - Verify validation works

### Customization

#### Modify colors/fonts
Edit CSS custom properties in `styles.css`:
```css
:root {
  --color-accent: #0066CC;
  --font-size-base: 20px;
  --touch-target-min: 44px;
}
```

#### Change AI prompt
Edit the prompt in `content.js` → `simplifyContentWithAI()` function.

#### Add new page classifications
Edit `classifyPageType()` in `content.js`.

## 📊 Demo for Hackathon

### Story
> "Our extension doesn't just style websites—it **restructures them from the ground up** for accessibility. A senior citizen who struggles with tiny buttons and cluttered layouts can now navigate confidently. A person with tremors can use large, well-spaced controls. Someone with cognitive disabilities sees plain language and clear instructions."

### Key Demo Points

1. **Before/After comparison**
   - Show complex news site → clean single-column design
   - Show checkout flow → simplified step-by-step

2. **Live interaction**
   - Toggle on/off
   - Navigate with keyboard only
   - Show focus indicators

3. **Form preservation**
   - Fill out a form in redesigned view
   - Submit successfully
   - Show that functionality is intact

4. **AI simplification**
   - Show original jargon-heavy text
   - Activate AI mode
   - Display plain language version

## 🔮 Future Enhancements

### Multimodal Extensions (for hackathon judging)
- 🔊 **Text-to-Speech**: Read content aloud
- 🎤 **Voice Commands**: "Next page", "Submit form"
- ⌨️ **Audio Feedback**: Spoken focus indicators
- 🧑‍🦯 **Screen Reader Optimization**: Enhanced ARIA

### Additional Features
- Custom user profiles (save preferences)
- Reading mode for articles
- Translation support
- Dyslexia-friendly fonts (OpenDyslexic)
- Color blindness filters
- Reading speed adjustment

## 📚 References

### Standards
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [EN 301 549](https://www.etsi.org/human-factors-accessibility/)
- [W3C COGA](https://www.w3.org/WAI/cognitive/)
- [Section 508](https://www.section508.gov/)

### Research
- [Touch Target Size Research](https://www.w3.org/WAI/GL/mobile-a11y-tf/wiki/Summary_of_Research_on_Touch/Pointer_Target_Size)
- [Inclusive Design Principles](https://inclusive.microsoft.design/)
- [Screen Reader Challenges](https://www.nngroup.com/articles/screen-reader-users-on-mobile/)

## 🤝 Contributing

This is a hackathon project, but contributions are welcome!

### How to Contribute
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

### Areas for Contribution
- Support for more page types
- Improved content extraction
- Better AI prompts
- Additional language support
- Accessibility audits

## 📄 License

MIT License - feel free to use this for your own projects!

## 🙏 Acknowledgments

Built with guidance from:
- W3C Web Accessibility Initiative
- Microsoft Inclusive Design Toolkit
- OpenAI API (for content simplification)
- Chrome Extensions documentation

---

**Built for [Hackathon Name] 2026**

*Making the web accessible to everyone, one redesign at a time.* ♿
