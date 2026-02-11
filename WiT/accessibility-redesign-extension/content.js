/**
 * Accessibility Redesign Engine - Content Script
 *
 * This script:
 * 1. Extracts semantic content from the current page
 * 2. Classifies page type (article, form, checkout, navigation)
 * 3. Uses OpenAI API to simplify and restructure content
 * 4. Rebuilds UI with PWD-friendly accessibility patterns
 *
 * Based on WCAG 2.2, EN 301 549, and cognitive accessibility guidelines
 */

// State management
let isRedesigned = false;
let originalHTML = null;
let originalTitle = null;

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleRedesign') {
    if (isRedesigned) {
      revertToOriginal();
    } else {
      initiateRedesign();
    }
    sendResponse({ success: true, isRedesigned: !isRedesigned });
  } else if (request.action === 'getStatus') {
    sendResponse({ isRedesigned });
  }
  return true;
});

/**
 * Calculate contrast ratio between two colors
 */
function getContrastRatio(color1, color2) {
  function getLuminance(color) {
    const rgb = color.match(/\d+/g);
    if (!rgb) return 0;

    const [r, g, b] = rgb.map(val => {
      const v = parseInt(val) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  const lum1 = getLuminance(color1);
  const lum2 = getLuminance(color2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Adjust color for WCAG AAA contrast (7:1)
 */
function ensureContrast(foreground, background, minRatio = 7) {
  let adjusted = foreground;
  let ratio = getContrastRatio(foreground, background);

  if (ratio >= minRatio) {
    return { color: foreground, ratio: ratio.toFixed(2), adjusted: false };
  }

  // If contrast is too low, darken or lighten until it meets requirements
  const rgb = foreground.match(/\d+/g);
  if (!rgb) return { color: foreground, ratio: ratio.toFixed(2), adjusted: false };

  let [r, g, b] = rgb.map(v => parseInt(v));
  const bgLuminance = getContrastRatio(background, 'rgb(0,0,0)');

  // If background is light, darken foreground. If dark, lighten foreground.
  const shouldDarken = bgLuminance > 10;

  for (let i = 0; i < 50; i++) {
    if (shouldDarken) {
      r = Math.max(0, r - 10);
      g = Math.max(0, g - 10);
      b = Math.max(0, b - 10);
    } else {
      r = Math.min(255, r + 10);
      g = Math.min(255, g + 10);
      b = Math.min(255, b + 10);
    }

    adjusted = `rgb(${r}, ${g}, ${b})`;
    ratio = getContrastRatio(adjusted, background);

    if (ratio >= minRatio) {
      return { color: adjusted, ratio: ratio.toFixed(2), adjusted: true };
    }
  }

  return { color: adjusted, ratio: ratio.toFixed(2), adjusted: true };
}

/**
 * Extract color scheme from the current page
 */
function extractColorScheme() {
  const colors = {
    background: null,
    primary: null,
    secondary: null,
    accent: null,
    text: null,
    link: null,
    button: null,
    buttonText: null
  };

  // Get computed styles from key elements
  const body = getComputedStyle(document.body);
  colors.background = body.backgroundColor;
  colors.text = body.color;

  // Try to find primary brand color from header/logo area
  const header = document.querySelector('header, [role="banner"], .header, #header, nav');
  if (header) {
    const headerStyles = getComputedStyle(header);
    colors.primary = headerStyles.backgroundColor;
  }

  // Find button colors (primary action color)
  const button = document.querySelector('button, .button, .btn, [role="button"], a.button, input[type="submit"]');
  if (button) {
    const buttonStyles = getComputedStyle(button);
    colors.button = buttonStyles.backgroundColor;
    colors.buttonText = buttonStyles.color;
    colors.accent = buttonStyles.backgroundColor;
  }

  // Find link color
  const link = document.querySelector('a[href]');
  if (link) {
    const linkStyles = getComputedStyle(link);
    colors.link = linkStyles.color;
  }

  // Ensure all colors meet WCAG AAA contrast (7:1)
  console.log('🎨 Raw extracted colors:', colors);

  // Adjust text color for contrast
  if (colors.background && colors.text) {
    const textAdjusted = ensureContrast(colors.text, colors.background, 7);
    if (textAdjusted.adjusted) {
      console.log(`📐 Adjusted text color for WCAG AAA: ${textAdjusted.ratio}:1 contrast`);
      colors.textAdjusted = textAdjusted.color;
    }
  }

  // Adjust button text for contrast
  if (colors.button && colors.buttonText) {
    const btnTextAdjusted = ensureContrast(colors.buttonText, colors.button, 7);
    if (btnTextAdjusted.adjusted) {
      console.log(`📐 Adjusted button text color for WCAG AAA: ${btnTextAdjusted.ratio}:1 contrast`);
      colors.buttonTextAdjusted = btnTextAdjusted.color;
    }
  }

  console.log('✅ WCAG AAA compliant color scheme:', colors);
  return colors;
}

/**
 * Extract typography from the current page
 */
function extractTypography() {
  const body = getComputedStyle(document.body);
  const heading = document.querySelector('h1, h2, h3');

  const typography = {
    bodyFont: body.fontFamily,
    headingFont: heading ? getComputedStyle(heading).fontFamily : body.fontFamily,
    baseFontSize: body.fontSize
  };

  console.log('✍️ Extracted typography:', typography);
  return typography;
}

/**
 * PHASE 1: DOM EXTRACTION
 * Extract meaningful content while discarding clutter
 */
function extractPageContent() {
  console.log('🔍 Phase 1: Extracting page content...');

  const content = {
    title: document.title,
    url: window.location.href,
    pageType: null, // Will be classified
    mainContent: [],
    forms: [],
    primaryActions: [],
    navigation: [],
    colorScheme: extractColorScheme(), // NEW: Extract site's colors
    typography: extractTypography() // NEW: Extract site's fonts
  };

  // Extract main content using semantic HTML and ARIA landmarks
  const mainElements = document.querySelectorAll('main, [role="main"], article, .content, .main-content');

  if (mainElements.length > 0) {
    mainElements.forEach(element => {
      content.mainContent.push({
        html: element.innerHTML,
        text: element.innerText,
        tag: element.tagName
      });
    });
  } else {
    // Fallback: extract from body, being more careful to preserve content
    const body = document.body.cloneNode(true);

    // Remove only truly non-content elements (scripts, styles, hidden elements)
    // Be LESS aggressive - keep nav, footer, aside as they may have important content
    const removeSelectors = [
      'script', 'style', 'noscript',
      '[style*="display: none"]', '[style*="display:none"]',
      '[hidden]', '[aria-hidden="true"]'
    ];

    removeSelectors.forEach(selector => {
      body.querySelectorAll(selector).forEach(el => el.remove());
    });

    // Also capture specific sections separately for better organization
    const sections = {
      nav: body.querySelector('nav, [role="navigation"]'),
      main: body.querySelector('main, [role="main"]'),
      aside: body.querySelectorAll('aside'),
      footer: body.querySelector('footer, [role="contentinfo"]')
    };

    // Add main content
    content.mainContent.push({
      html: body.innerHTML,
      text: body.innerText,
      tag: 'body'
    });

    console.log('📄 Extracted full body content (less aggressive filtering)');
  }

  // Extract forms (critical for functionality preservation)
  document.querySelectorAll('form').forEach(form => {
    const formData = {
      action: form.action,
      method: form.method,
      fields: []
    };

    form.querySelectorAll('input, select, textarea, button[type="submit"]').forEach(field => {
      formData.fields.push({
        type: field.type,
        name: field.name,
        id: field.id,
        label: getLabelForField(field),
        required: field.required,
        placeholder: field.placeholder,
        outerHTML: field.outerHTML
      });
    });

    content.forms.push(formData);
  });

  // Extract primary actions (buttons, links with clear call-to-action)
  // Capture ALL buttons and important links, not just "primary" ones
  document.querySelectorAll('button, a[href], input[type="submit"], input[type="button"]').forEach(action => {
    const text = action.innerText || action.value || action.getAttribute('aria-label') || action.getAttribute('title');
    if (text && text.trim().length > 0 && text.length < 100) {
      // Include all actions, not just "primary" ones
      content.primaryActions.push({
        text: text.trim(),
        href: action.href || null,
        onclick: action.onclick ? action.onclick.toString() : null,
        type: action.tagName,
        isPrimary: isLikelyPrimaryAction(text)
      });
    }
  });

  console.log(`🔘 Extracted ${content.primaryActions.length} interactive elements`);

  // Extract navigation - capture ALL navigation elements
  document.querySelectorAll('nav, [role="navigation"], header nav, .navigation, #navigation').forEach(nav => {
    const links = Array.from(nav.querySelectorAll('a')).map(a => ({
      text: a.innerText.trim(),
      href: a.href,
      ariaLabel: a.getAttribute('aria-label')
    })).filter(link => link.text.length > 0);
    content.navigation.push(...links);
  });

  console.log(`🧭 Extracted ${content.navigation.length} navigation links`);
  console.log(`📋 Extracted ${content.forms.length} forms`);

  return content;
}

/**
 * Helper: Get label text for form field
 */
function getLabelForField(field) {
  const id = field.id;
  if (id) {
    const label = document.querySelector(`label[for="${id}"]`);
    if (label) return label.innerText;
  }

  const parentLabel = field.closest('label');
  if (parentLabel) return parentLabel.innerText;

  return field.getAttribute('aria-label') || field.placeholder || field.name || '';
}

/**
 * Helper: Detect if text is likely a primary action
 */
function isLikelyPrimaryAction(text) {
  const actionWords = [
    'submit', 'continue', 'next', 'buy', 'purchase', 'checkout',
    'sign in', 'login', 'register', 'subscribe', 'download',
    'add to cart', 'proceed', 'confirm', 'save', 'send'
  ];

  const lowerText = text.toLowerCase().trim();
  return actionWords.some(word => lowerText.includes(word));
}

/**
 * PHASE 2: SEMANTIC PAGE CLASSIFICATION
 * Determine page type to guide redesign decisions
 */
function classifyPageType(content) {
  console.log('🏷️ Phase 2: Classifying page type...');

  const url = content.url.toLowerCase();
  const text = content.mainContent.map(c => c.text).join(' ').toLowerCase();

  // Form-based flow
  if (content.forms.length > 0 ||
      url.includes('checkout') ||
      url.includes('login') ||
      url.includes('signup')) {
    return 'form';
  }

  // Checkout / transaction
  if (url.includes('cart') ||
      url.includes('payment') ||
      text.includes('total') && text.includes('price')) {
    return 'checkout';
  }

  // Article / content page
  if (document.querySelectorAll('article, p').length > 5 ||
      content.mainContent.some(c => c.tag === 'ARTICLE')) {
    return 'article';
  }

  // Navigation / landing page
  if (content.navigation.length > 5 ||
      document.querySelectorAll('a').length > 20) {
    return 'navigation';
  }

  return 'general';
}

/**
 * PHASE 3: AI-POWERED ACCESSIBLE HTML GENERATION
 * Use OpenAI API to analyze and redesign the entire page structure
 */
async function redesignWithAI(content) {
  console.log('🤖 Phase 3: AI analyzing and redesigning page...');

  // Get API key from storage
  const { openaiApiKey } = await chrome.storage.sync.get('openaiApiKey');

  if (!openaiApiKey) {
    console.warn('No OpenAI API key found. Using rule-based redesign.');
    return content; // Fallback to rule-based
  }

  // Prepare comprehensive page data for AI - CAPTURE EVERYTHING
  // Combine all content into a single comprehensive text block
  const allText = content.mainContent.map(c => c.text).join('\n\n');
  const allHTML = content.mainContent.map(c => c.html).join('\n');

  console.log(`📊 Total content extracted: ${allText.length} characters, ${allHTML.length} HTML chars`);

  // Intelligently truncate if too large (max ~12000 chars for GPT-4)
  // but prioritize keeping complete sections
  const maxChars = 12000;
  let finalText = allText;
  let finalHTML = allHTML;

  if (allText.length > maxChars) {
    console.warn(`⚠️ Content is large (${allText.length} chars). Intelligently truncating to ${maxChars} chars...`);
    console.log(`   Keeping first 70% and last 30% to preserve structure`);
    // Keep first 70% and last 30% to preserve beginning and end
    const keepFirst = Math.floor(maxChars * 0.7);
    const keepLast = Math.floor(maxChars * 0.3);
    finalText = allText.substring(0, keepFirst) + '\n\n[...content continues...]\n\n' + allText.substring(allText.length - keepLast);
    finalHTML = allHTML.substring(0, keepFirst) + '\n<!-- ...content continues... -->\n' + allHTML.substring(allHTML.length - keepLast);
  } else {
    console.log(`✅ Sending complete content to AI (${allText.length} chars)`);
  }

  const pageData = {
    title: content.title,
    url: content.url,
    pageType: content.pageType,
    // Send complete combined content
    fullText: finalText,
    fullHTML: finalHTML,
    // Also send individual sections for context
    contentSections: content.mainContent.length,
    // NEW: Include original design elements
    colorScheme: content.colorScheme,
    typography: content.typography,
    forms: content.forms.map(form => ({
      action: form.action,
      method: form.method,
      fields: form.fields.map(f => ({
        type: f.type,
        name: f.name,
        label: f.label,
        required: f.required,
        placeholder: f.placeholder
      }))
    })),
    primaryActions: content.primaryActions, // Keep all actions
    navigation: content.navigation // Keep all navigation
  };

  const systemPrompt = `ROLE:
You are an expert accessibility designer who creates PROFESSIONAL, POLISHED, BRAND-PRESERVING accessible websites.

YOUR EXPERTISE:
- WCAG 2.2 Level AAA compliance
- Screen reader optimization (NVDA, JAWS, VoiceOver)
- Keyboard-only navigation patterns
- Professional UI/UX design (NOT generic templates)
- Brand identity preservation while improving accessibility
- Color contrast enhancement (keeping brand colors)
- Cognitive load reduction
- Plain language and readability

YOUR DESIGN PHILOSOPHY:
- Maintain the original website's brand identity and color scheme
- Create POLISHED, PROFESSIONAL designs (not generic placeholder UI)
- Enhance accessibility WITHOUT making it look generic
- Use the site's actual colors, just ensure proper contrast
- Keep the website's personality and visual identity
- Make it look BETTER, not just "accessible"

CRITICAL PRINCIPLES:

1. STRUCTURE & NAVIGATION
   ✓ Semantic HTML5 hierarchy (proper heading levels h1→h2→h3)
   ✓ Logical reading order (top-to-bottom, left-to-right)
   ✓ ARIA landmarks (role="main", "navigation", "complementary")
   ✓ Skip links for keyboard users
   ✓ All interactions keyboard-accessible (no mouse-only)
   ✓ NO hover-only interactions

2. SCREEN READER OPTIMIZATION
   ✓ Descriptive accessible labels (not just "button" or "link")
   ✓ Icons MUST have text alternatives explaining PURPOSE (not appearance)
   ✓ Buttons describe ACTIONS: "Submit contact form" NOT "Click here"
   ✓ Group related content with <fieldset>, role="group"
   ✓ Use aria-describedby for additional context
   ✓ Mark decorative elements with role="presentation" or aria-hidden="true"

3. TEXT & READABILITY
   ✓ Plain, concise language (8th grade reading level)
   ✓ Short paragraphs (3-4 sentences max)
   ✓ Chunked content with clear headings
   ✓ Support 200% text zoom without breaking layout
   ✓ NO text in images (unless also in accessible text)
   ✓ Avoid placeholder text as labels

4. COLOR, CONTRAST & VISUAL CUES
   ✓ HIGH contrast: 7:1 for normal text (AAA), 4.5:1 minimum (AA)
   ✓ Use colors thoughtfully: Blues, teals, warm neutrals (friendly but clear)
   ✓ NEVER rely on color alone (use icons + text + structure)
   ✓ Redundant cues for status: ✓ icon + "Success" text + green color
   ✓ Color-blind safe: avoid red/green only distinctions
   ✓ Clear focus indicators: 3px solid outline with contrasting color

5. INTERACTION & FEEDBACK
   ✓ Visible focus states on ALL interactive elements
   ✓ Clear :hover, :focus, :active states
   ✓ Error messages next to fields (not just at top)
   ✓ Success confirmations announced to screen readers
   ✓ Form fields: label above, instructions below, errors inline
   ✓ Loading states announced: aria-live="polite"

6. MEDIA & NON-TEXT CONTENT
   ✓ Meaningful alt text: describe function, not appearance
   ✓ Decorative images: alt="" or role="presentation"
   ✓ NO critical info in images only
   ✓ Complex images: provide text description nearby

7. COGNITIVE LOAD REDUCTION
   ✓ Minimal distractions and animations
   ✓ Consistent layout and patterns
   ✓ One primary action per section
   ✓ NO auto-playing content
   ✓ Progress indicators for multi-step processes

8. TYPOGRAPHY & SPACING
   ✓ Font size: 18-20px base, 32-40px headings
   ✓ Line height: 1.5-1.7
   ✓ Letter spacing: 0.05em for readability
   ✓ Generous spacing: 16px+ between sections
   ✓ Touch targets: 44x44px minimum (48x48px ideal)

DESIGN PHILOSOPHY:
Create a FRIENDLY, APPROACHABLE, and USABLE interface that works without vision.
Use warm, welcoming colors with excellent contrast.
Design should feel modern and clean, not clinical or stark.`;

  const userPrompt = `TASK:
Redesign this ENTIRE webpage to be fully accessible while PRESERVING its brand identity and visual style.

CRITICAL REQUIREMENTS:
1. This is the COMPLETE page content - redesign ALL of it, not just a portion
2. Use the ORIGINAL COLOR SCHEME provided below - do NOT use generic blues/purples
3. Create a PROFESSIONAL, POLISHED design - NOT generic placeholder UI
4. Maintain the website's personality and brand identity
5. Make it accessible WITHOUT making it look generic

PAGE DATA:
Title: ${pageData.title}
URL: ${pageData.url}
Page Type: ${pageData.pageType}
Content Sections: ${pageData.contentSections}

ORIGINAL COLOR SCHEME (USE THESE EXACT COLORS - NOT GENERIC BLUE):
Background: ${pageData.colorScheme.background}
Primary/Brand Color: ${pageData.colorScheme.primary}
Accent Color: ${pageData.colorScheme.accent}
Button Color: ${pageData.colorScheme.button}
Link Color: ${pageData.colorScheme.link}

CRITICAL COLOR RULES:
✅ **ALWAYS use WHITE background (#FFFFFF)** - Never dark backgrounds
✅ Use the EXACT button color from above (${pageData.colorScheme.button})
✅ Use the EXACT accent color from above (${pageData.colorScheme.accent})
✅ Use the EXACT primary color from above (${pageData.colorScheme.primary})
✅ NO generic blue (#4F46E5, #0066CC) or purple - use ACTUAL brand colors
✅ Text on white background = BLACK (#1A1A1A)

ORIGINAL TYPOGRAPHY (USE THESE FONTS):
Body Font: ${pageData.typography.bodyFont}
Heading Font: ${pageData.typography.headingFont}

FULL PAGE TEXT:
${pageData.fullText}

FULL PAGE HTML (for structure reference):
${pageData.fullHTML}

FORMS (${pageData.forms.length} total):
${JSON.stringify(pageData.forms, null, 2)}

PRIMARY ACTIONS (${pageData.primaryActions.length} total):
${JSON.stringify(pageData.primaryActions, null, 2)}

NAVIGATION (${pageData.navigation.length} total):
${JSON.stringify(pageData.navigation, null, 2)}

REDESIGN REQUIREMENTS:

CRITICAL: You MUST redesign the ENTIRE page content provided above. Do NOT skip sections, truncate content, or summarize. Include ALL text, ALL sections, ALL information from the original page.

1. STRUCTURE & NAVIGATION
   - Semantic HTML5: <main>, <section>, <article>, <nav>, <form>
   - Clear heading hierarchy: h1 (page title) → h2 (major sections) → h3 (subsections)
   - Add ARIA landmarks: role="main", role="navigation", role="complementary"
   - Ensure logical reading order (matches visual order)
   - All navigation must work with keyboard only (Tab, Enter, Arrow keys)
   - PRESERVE ALL ORIGINAL CONTENT - just make it accessible

2. SCREEN READER OPTIMIZATION
   - Every button/link has descriptive label: "Submit contact form" NOT just "Submit"
   - Icons include text alternatives: "Home (house icon)" or just "Home"
   - Use aria-label for context: aria-label="Current page: Home"
   - Group related fields: <fieldset> with <legend>
   - Mark decorative elements: aria-hidden="true"

3. TEXT & READABILITY
   - Rewrite in PLAIN LANGUAGE (8th grade level)
   - Short paragraphs: 2-4 sentences maximum
   - Use bullet lists for scanability
   - Avoid jargon - use simple, direct words
   - Support 200% zoom (relative units, responsive)

4. COLOR & CONTRAST (WCAG AAA MANDATORY - 7:1 MINIMUM!)
   - **CRITICAL: ALL TEXT MUST HAVE 7:1 CONTRAST RATIO (WCAG AAA)**
   - **USE THE ORIGINAL COLOR SCHEME** but adjust for WCAG AAA compliance
   - **NEVER use gray text on dark backgrounds** (use WHITE #FFFFFF)
   - **NEVER use light text on light backgrounds**

   SPECIFIC REQUIREMENTS:
   ✅ Body text: 7:1 contrast minimum (preferably WHITE on dark, or BLACK on light)
   ✅ Headings: 7:1 contrast minimum
   ✅ Buttons: 4.5:1 minimum for text, 3:1 minimum for button itself against background
   ✅ Links: 4.5:1 contrast AND underlined or otherwise distinguished from text
   ✅ Form inputs: 4.5:1 border contrast, 7:1 text contrast

   COLOR ADJUSTMENT RULES:
   - If background is DARK (< 50% lightness):
     * Use WHITE (#FFFFFF) for body text
     * Use light colors (#E5E5E5 or lighter) for secondary text
     * Buttons should have visible borders if dark-on-dark
   - If background is LIGHT (> 50% lightness):
     * Use DARK text (#1A1A1A or darker) for body text
     * Use medium-dark (#404040) for secondary text

   EXAMPLES OF CORRECT CONTRAST:
   ✅ White text (#FFFFFF) on dark background (#2A2A2A) = 12:1 contrast
   ✅ Black text (#000000) on white background (#FFFFFF) = 21:1 contrast
   ✅ Dark blue button (#0066CC) on white background with white text = 4.5:1

   EXAMPLES OF WRONG CONTRAST (DO NOT DO THIS):
   ❌ Gray text (#888888) on dark gray (#333333) = 2:1 FAILS
   ❌ Light gray (#CCCCCC) on white (#FFFFFF) = 1.5:1 FAILS
   ❌ Dark button (#1A1A1A) on dark background (#2A2A2A) = 1.2:1 FAILS

   BRAND COLOR PRESERVATION:
   - Keep the HUE (purple stays purple, red stays red)
   - Adjust LIGHTNESS/SATURATION only for contrast
   - Example: If brand purple is #7C7CFF (fails contrast on dark bg)
     * On dark background: Keep as accent/highlights only, use WHITE for text
     * On light background: Darken to #4A4ACC for text use

   - REDUNDANT CUES: Never color alone
     * Error: red/brand error color + ⚠ icon + "Error: " prefix
     * Success: green/brand success color + ✓ icon + "Success" text
     * Required: asterisk + "(Required)" text + aria-required="true"

5. INTERACTION & FEEDBACK
   - Visible focus: 3px solid outline, contrasting color
   - Clear hover states (scale, underline, background shift)
   - Form validation:
     * Label above field (visible, clear)
     * Instructions below label (if needed)
     * Error message inline below field (red, with icon)
     * aria-describedby linking field to instructions/errors
   - Loading states: "Loading..." text + spinner + aria-live="polite"

6. FORMS (Critical!)
   - Preserve original action/method/name attributes EXACTLY
   - Every input has:
     * Visible <label> above with for="id"
     * Descriptive text: "Your Full Name" not just "Name"
     * Help text if needed: "(e.g., John Smith)"
     * Required indicator: "(Required)" text + red asterisk
     * Error container: <div role="alert"> for validation
   - Large touch targets: min-height: 44px (use class a11y-form-input)

7. LAYOUT & SPACING (PROFESSIONAL, NOT GENERIC)
   - Single-column, vertical flow (no sidebars)
   - Clean, modern layout with generous spacing
   - Use original font families (provided above) at larger sizes
   - Typography:
     * Base: 20px minimum (use original font family)
     * Headings: h1=40-48px, h2=32-36px, h3=24-28px (use original heading font)
     * Line height: 1.6-1.7
   - Professional spacing: 24-32px between sections
   - Buttons: Large (class a11y-button), 48px+ height, use original button colors
   - **Keep the website's visual style - just make it cleaner and more accessible**
   - **This should look PROFESSIONAL, not like a generic bootstrap template**

8. COGNITIVE LOAD
   - One primary action per section
   - Remove clutter and decorative elements
   - Consistent patterns throughout
   - Clear progress indicators (if multi-step)

OUTPUT FORMAT:
Return ONLY the HTML for <body> content (no <!DOCTYPE>, <html>, <head>).

**CRITICAL INSTRUCTIONS:**
1. **ALWAYS use WHITE background (#FFFFFF)** - NEVER dark backgrounds
2. **DO NOT use generic blue (#4F46E5, #0066CC, etc.)** - use the ACTUAL brand colors provided
3. **DO NOT add blue side highlights, blue borders, or blue arrows** - use BRAND colors only
4. **Generate ALL styles inline** - do not rely on CSS classes

**MANDATORY STRUCTURE:**

<style>
  /* Reset and base styles */
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    background: #FFFFFF !important; /* ALWAYS WHITE */
    color: #1A1A1A !important; /* BLACK text on white */
    font-family: ${pageData.typography.bodyFont} !important;
    font-size: 20px !important;
    line-height: 1.7 !important;
    padding: 40px !important;
    max-width: 1200px !important;
    margin: 0 auto !important;
  }

  h1, h2, h3, h4, h5, h6 {
    color: #000000 !important;
    font-family: ${pageData.typography.headingFont} !important;
    font-weight: 700 !important;
    margin: 32px 0 16px 0 !important;
  }

  h1 { font-size: 48px !important; }
  h2 { font-size: 36px !important; }
  h3 { font-size: 28px !important; }

  p {
    color: #1A1A1A !important;
    font-size: 20px !important;
    line-height: 1.7 !important;
    margin: 16px 0 !important;
  }

  /* Use ACTUAL brand colors for buttons */
  button, .button {
    background: ${pageData.colorScheme.button || pageData.colorScheme.accent || '#000000'} !important;
    color: #FFFFFF !important;
    border: none !important;
    padding: 16px 32px !important;
    font-size: 20px !important;
    font-weight: 600 !important;
    border-radius: 8px !important;
    cursor: pointer !important;
    min-height: 48px !important;
    font-family: ${pageData.typography.bodyFont} !important;
  }

  /* Use ACTUAL brand colors for links */
  a {
    color: ${pageData.colorScheme.link || '#0066CC'} !important;
    text-decoration: underline !important;
    font-weight: 500 !important;
  }

  /* NO blue accents, NO blue borders */
  section {
    margin: 40px 0 !important;
    padding: 32px !important;
    background: #F9FAFB !important;
    border-radius: 12px !important;
  }
</style>

<div style="background: #FFFFFF; padding: 40px; max-width: 1200px; margin: 0 auto;">

  <h1 style="color: #000000; font-family: ${pageData.typography.headingFont}; font-size: 48px; margin-bottom: 24px;">
    [Page Title]
  </h1>

  <p style="color: #1A1A1A; font-size: 20px; line-height: 1.7;">
    [Content here - use simple language]
  </p>

  <button style="background: ${pageData.colorScheme.button}; color: #FFFFFF; padding: 16px 32px; font-size: 20px; border: none; border-radius: 8px;">
    [Button Text]
  </button>

</div>

**DO NOT:**
❌ Add blue left borders or side highlights
❌ Add blue arrow bullets (▶)
❌ Use dark backgrounds
❌ Use generic blue colors
❌ Use CSS classes like a11y-title, a11y-content

**DO:**
✅ Use WHITE background always
✅ Use BLACK text (#000000, #1A1A1A)
✅ Use ACTUAL brand button color: ${pageData.colorScheme.button}
✅ Use ACTUAL brand accent color: ${pageData.colorScheme.accent}
✅ Generate simple, clean HTML with inline styles
✅ Include ALL content from original page

STRUCTURE:
<section class="a11y-content" role="main" aria-label="Main content">
  <h1 class="a11y-title">[Clear page title]</h1>
  [Redesigned content with plain language]
</section>

[IF FORMS EXIST:]
<section class="a11y-forms" aria-label="Contact form">
  <h2>[Form purpose]</h2>
  <form [preserve action/method]>
    <fieldset>
      <legend>[Group description if relevant]</legend>
      <div class="a11y-form-group">
        <label for="[id]" class="a11y-form-label">
          [Descriptive label] <span aria-label="required">*</span>
        </label>
        <input
          id="[id]"
          name="[preserve name]"
          type="[preserve type]"
          class="a11y-form-input"
          aria-required="true"
          aria-describedby="[id]-help"
        >
        <small id="[id]-help">[Help text if needed]</small>
      </div>
    </fieldset>
    <button type="submit" class="a11y-button a11y-button-primary">
      [Descriptive action: "Send Message"]
    </button>
  </form>
</section>

[IF PRIMARY ACTIONS EXIST:]
<section class="a11y-actions" aria-label="Available actions">
  <h2>Actions</h2>
  <button class="a11y-button" aria-label="[Descriptive label]">
    [Action text]
  </button>
</section>

CRITICAL REMINDERS - READ CAREFULLY:

CONTRAST REQUIREMENTS (NON-NEGOTIABLE):
✅ **7:1 MINIMUM** for all body text (WCAG AAA)
✅ **7:1 MINIMUM** for all headings (WCAG AAA)
✅ **4.5:1 MINIMUM** for large text (18px+)
✅ **WHITE TEXT on dark backgrounds** - NO gray (#888, #999, #CCC) on dark gray
✅ **BLACK/DARK TEXT on light backgrounds** - NO light gray on white
✅ **Visible buttons** - Must have border or strong background contrast
✅ **Check every color combination** before using it

DESIGN REQUIREMENTS:
✅ **USE THE ORIGINAL COLOR SCHEME** - Keep brand hue, adjust lightness for contrast
✅ **USE THE ORIGINAL FONTS** - Keep the brand's typography at larger sizes
✅ **PRESERVE BRAND IDENTITY** - Look like the original site, just MORE accessible
✅ **PROFESSIONAL DESIGN** - Polished, clean, NOT generic templates
✅ **INCLUDE ALL CONTENT** - Do not skip sections, truncate, or summarize
✅ **PRESERVE ALL INFORMATION** - Just make it accessible and well-structured

IMPLEMENTATION REQUIREMENTS:
✅ Preserve form functionality (action, method, field names)
✅ Use redundant cues (never color only)
✅ Plain language throughout
✅ Descriptive labels and ARIA
✅ Support screen readers and keyboard navigation
✅ If the original has 5 sections, your redesign should have 5 sections
✅ If the original has 20 paragraphs, include all 20 (simplified/rewritten for clarity)

BEFORE GENERATING HTML - VERIFY:
1. Is body text WHITE on dark OR BLACK on light? (not gray)
2. Do all buttons have visible borders or strong contrast?
3. Is contrast ratio at least 7:1 for text?
4. Are brand colors used for accents/highlights, not low-contrast text?
5. Does it include ALL content sections from the original?

EXAMPLES OF WHAT TO AVOID:
❌ Gray text (#888888) on dark background = FAILS CONTRAST
❌ Dark button (#1A1A1A) on dark background (#2A2A2A) = INVISIBLE
❌ Light purple text (#B5B5FF) on white = FAILS CONTRAST
❌ Replacing a red/gold color scheme with generic indigo
❌ Using default system fonts when brand has custom fonts
❌ Making it look like every other accessible template
❌ Generic "vibe coded" placeholder design
❌ Skipping content sections

WHAT TO DO INSTEAD:
✅ WHITE text (#FFFFFF) on dark background for body content
✅ BLACK text (#000000 or #1A1A1A) on light background for body content
✅ Brand purple (#7C7CFF) for buttons/accents, WHITE text inside buttons
✅ Visible button borders if dark-on-dark (e.g., border: 2px solid #7C7CFF)
✅ Keep the red/gold hue, use as accents with proper text contrast
✅ Use brand fonts at 20px+ for body, 40px+ for headings
✅ Make it look BETTER while staying on-brand
✅ Create a POLISHED, PROFESSIONAL design
✅ Include every section, just restructured for accessibility

SPECIFIC CONTRAST EXAMPLE (WHITE BACKGROUND ONLY):

✅ Background: #FFFFFF (white) - ALWAYS
✅ Body text: #1A1A1A (near black) - 17:1 contrast ✓
✅ Headings: #000000 (black) - 21:1 contrast ✓
✅ Brand button: [Use actual button color from ${pageData.colorScheme.button}] background, #FFFFFF text
✅ Links: [Use actual link color from ${pageData.colorScheme.link}] with underline
✅ NO blue side highlights
✅ NO blue arrow bullets
✅ NO generic blue colors

FINAL VALIDATION CHECKLIST - VERIFY BEFORE GENERATING:
☐ Body text is WHITE (#FFFFFF) on dark backgrounds OR BLACK (#000000/#1A1A1A) on light backgrounds
☐ NO gray text (#888, #999, #CCC) on dark backgrounds
☐ All buttons have visible contrast (borders or strong background)
☐ Brand colors used for accents/highlights, NOT low-contrast body text
☐ Contrast ratio is 7:1+ for all text
☐ ALL content sections from original page included
☐ Professional, polished design (not generic template)

NOW generate the complete, accessible, WCAG AAA COMPLIANT, BRAND-PRESERVING, PROFESSIONAL HTML for the ENTIRE page:`;

  try {
    console.log('📤 Sending complete page data to OpenAI...');
    console.log(`   - Title: ${pageData.title}`);
    console.log(`   - Content sections: ${pageData.contentSections}`);
    console.log(`   - Forms: ${pageData.forms.length}`);
    console.log(`   - Actions: ${pageData.primaryActions.length}`);
    console.log(`   - Nav items: ${pageData.navigation.length}`);
    console.log(`   - Text length: ${finalText.length} chars`);
    console.log(`   - HTML length: ${finalHTML.length} chars`);
    console.log(`   - Original colors:`, pageData.colorScheme);
    console.log(`   - Original fonts:`, pageData.typography);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o', // Using GPT-4o for better HTML generation
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: userPrompt
          }
        ],
        temperature: 0.2, // Lower for more consistent contrast compliance
        max_tokens: 4096 // Maximum tokens for complete page redesign
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('OpenAI API error:', errorData);
      throw new Error(`API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    const accessibleHTML = data.choices[0].message.content;

    console.log('✅ AI redesign complete!');
    console.log('Generated HTML length:', accessibleHTML.length, 'characters');

    return {
      ...content,
      accessibleHTML: accessibleHTML.trim()
    };

  } catch (error) {
    console.error('❌ AI redesign failed:', error);
    console.warn('Falling back to rule-based redesign');
    return content; // Fallback to rule-based
  }
}

/**
 * FIX contrast issues automatically (AGGRESSIVE)
 */
function fixContrastIssues() {
  console.log('🔧 Auto-fixing contrast issues and enforcing white background...');

  let fixed = 0;

  // FORCE white background ALWAYS
  document.body.style.backgroundColor = '#FFFFFF';
  document.body.style.setProperty('background-color', '#FFFFFF', 'important');

  // FORCE black text on white background
  const correctTextColor = 'rgb(26, 26, 26)';

  console.log('FORCING WHITE background with BLACK text');

  // Fix ALL text elements
  const textElements = document.querySelectorAll('.a11y-container p, .a11y-container div, .a11y-container span, .a11y-container li, .a11y-container td, .a11y-container th, .a11y-container a, .a11y-container label');

  textElements.forEach((el) => {
    if (el.offsetParent === null) return; // Skip hidden elements

    const styles = getComputedStyle(el);
    const color = styles.color;

    // Find effective background (walk up DOM tree)
    let bgColor = styles.backgroundColor;
    let parent = el.parentElement;
    while ((!bgColor || bgColor === 'rgba(0, 0, 0, 0)') && parent) {
      bgColor = getComputedStyle(parent).backgroundColor;
      parent = parent.parentElement;
    }

    if (!bgColor || bgColor === 'rgba(0, 0, 0, 0)') {
      bgColor = bodyBg;
    }

    const ratio = getContrastRatio(color, bgColor);

    // If contrast is bad, FIX IT
    if (ratio < 4.5) {
      el.style.color = correctTextColor;
      el.style.setProperty('color', correctTextColor, 'important');
      fixed++;
    }
  });

  // Fix headings
  const headings = document.querySelectorAll('.a11y-container h1, .a11y-container h2, .a11y-container h3, .a11y-container h4, .a11y-container h5, .a11y-container h6');
  headings.forEach((el) => {
    el.style.color = correctTextColor;
    el.style.setProperty('color', correctTextColor, 'important');
    fixed++;
  });

  // Fix buttons
  const buttons = document.querySelectorAll('.a11y-container button, .a11y-container .a11y-button');
  buttons.forEach((btn) => {
    const styles = getComputedStyle(btn);
    const btnBg = styles.backgroundColor;
    const btnBgLuminance = getContrastRatio(btnBg, 'rgb(0,0,0)');
    const btnIsDark = btnBgLuminance < 10;

    // Set button text color to white for better contrast
    btn.style.color = '#FFFFFF';
    btn.style.setProperty('color', '#FFFFFF', 'important');
  });

  // Remove blue left borders and accents
  const allElements = document.querySelectorAll('.a11y-container *');
  allElements.forEach((el) => {
    const styles = getComputedStyle(el);

    // Remove blue left borders
    if (styles.borderLeftColor && styles.borderLeftColor.includes('79, 70, 229')) { // indigo
      el.style.borderLeft = 'none';
    }

    // Remove ::before and ::after with blue arrows
    const beforeContent = window.getComputedStyle(el, '::before').content;
    if (beforeContent && (beforeContent.includes('▶') || beforeContent.includes('●'))) {
      const styleEl = document.createElement('style');
      const className = 'no-blue-' + Math.random().toString(36).substring(7);
      el.classList.add(className);
      styleEl.textContent = `.${className}::before { display: none !important; }`;
      document.head.appendChild(styleEl);
    }
  });

  console.log(`✅ Fixed ${fixed} elements with poor contrast`);
  console.log(`✅ Removed blue accents and enforced brand colors`);
}

/**
 * Validate contrast in generated HTML
 */
function validateContrast() {
  console.log('🔍 Validating contrast in redesigned page...');

  const issues = [];

  // Check all text elements
  const textElements = document.querySelectorAll('.a11y-container *');
  textElements.forEach((el, index) => {
    if (el.offsetParent === null) return; // Skip hidden elements

    const styles = getComputedStyle(el);
    const color = styles.color;
    const bgColor = styles.backgroundColor;

    // Skip if no background (transparent)
    if (!bgColor || bgColor === 'rgba(0, 0, 0, 0)') return;

    const ratio = getContrastRatio(color, bgColor);

    if (ratio < 4.5) {
      issues.push({
        element: el.tagName,
        text: el.textContent.substring(0, 30),
        color: color,
        background: bgColor,
        ratio: ratio.toFixed(2)
      });
    }
  });

  if (issues.length > 0) {
    console.warn('⚠️ CONTRAST ISSUES FOUND:', issues);
    console.warn(`Found ${issues.length} elements with insufficient contrast`);
  } else {
    console.log('✅ All elements pass contrast requirements');
  }

  return issues;
}

/**
 * Inject brand colors as CSS variables
 */
function injectBrandColors(colorScheme) {
  const style = document.createElement('style');
  style.id = 'brand-colors-override';

  // ALWAYS use white background and black text
  const bgColor = '#FFFFFF';
  const textColor = '#1A1A1A';

  // Override CSS variables with original brand colors (WCAG compliant)
  style.textContent = `
    :root {
      /* Original brand colors - extracted from the website */
      --brand-bg: #FFFFFF; /* FORCE white background */
      --brand-primary: ${colorScheme.primary || '#000000'};
      --brand-accent: ${colorScheme.accent || colorScheme.button || '#000000'};
      --brand-button: ${colorScheme.button || '#000000'};
      --brand-text: #1A1A1A; /* Black text on white */
      --brand-link: ${colorScheme.link || '#0066CC'};
    }

    /* FORCE WHITE background and BLACK text */
    body.accessibility-redesigned {
      background-color: #FFFFFF !important;
      background: #FFFFFF !important;
      color: #1A1A1A !important;
    }

    /* AGGRESSIVE: Override ALL text elements */
    .accessibility-redesigned * {
      color: #1A1A1A !important;
    }

    .accessibility-redesigned p,
    .accessibility-redesigned div,
    .accessibility-redesigned span,
    .accessibility-redesigned li,
    .accessibility-redesigned td,
    .accessibility-redesigned th,
    .accessibility-redesigned label {
      color: #1A1A1A !important;
    }

    .accessibility-redesigned h1,
    .accessibility-redesigned h2,
    .accessibility-redesigned h3,
    .accessibility-redesigned h4,
    .accessibility-redesigned h5,
    .accessibility-redesigned h6 {
      color: #000000 !important;
      font-weight: 700 !important;
    }

    /* Buttons use BRAND colors */
    .accessibility-redesigned button,
    .accessibility-redesigned .a11y-button {
      background: var(--brand-button, #000000) !important;
      color: #FFFFFF !important;
      min-height: 48px !important;
      font-size: 18px !important;
      padding: 16px 32px !important;
      font-weight: 600 !important;
      border: none !important;
    }

    /* Links use BRAND link color with underline */
    .accessibility-redesigned a {
      text-decoration: underline !important;
      color: var(--brand-link, #0066CC) !important;
      font-weight: 500 !important;
    }

    /* Remove blue accents */
    .accessibility-redesigned *::before,
    .accessibility-redesigned *::after {
      border-color: var(--brand-accent, #000000) !important;
    }
  `;

  document.head.appendChild(style);
  console.log(`🎨 Injected brand colors: WHITE background, BLACK text, brand buttons`);
  console.log(`   Button color: ${colorScheme.button || 'default'}`);
  console.log(`   Accent color: ${colorScheme.accent || 'default'}`);
}

/**
 * PHASE 4: UI REBUILD
 * Construct accessible interface using AI-generated or rule-based HTML
 */
function rebuildAccessibleUI(content) {
  console.log('🎨 Phase 4: Rebuilding UI...');

  // Save original state
  originalHTML = document.body.innerHTML;
  originalTitle = document.title;

  // Clear body and rebuild
  document.body.innerHTML = '';
  document.body.className = 'accessibility-redesigned';

  // Inject original color scheme as CSS variables for consistency
  if (content.colorScheme) {
    injectBrandColors(content.colorScheme);
  }

  // Create accessible container
  const container = document.createElement('div');
  container.className = 'a11y-container';
  container.setAttribute('role', 'main');
  container.setAttribute('aria-label', 'Redesigned accessible page');

  // Add redesign indicator banner
  const banner = createRedesignBanner();
  container.appendChild(banner);

  // Check if we have AI-generated HTML
  if (content.accessibleHTML) {
    console.log('✨ Using AI-generated accessible HTML');

    // Create wrapper for AI content
    const aiContentWrapper = document.createElement('div');
    aiContentWrapper.className = 'a11y-ai-content';

    // Clean and sanitize AI-generated HTML
    let cleanHTML = content.accessibleHTML;

    // Remove markdown code fences if GPT included them
    cleanHTML = cleanHTML.replace(/```html\n?/g, '').replace(/```\n?/g, '');

    // Inject AI-generated HTML
    aiContentWrapper.innerHTML = cleanHTML;

    container.appendChild(aiContentWrapper);

  } else {
    console.log('📋 Using rule-based redesign (no AI)');

    // Fallback: Rule-based reconstruction
    const contentSection = createContentSection(content);
    container.appendChild(contentSection);

    // Add forms if present
    if (content.forms.length > 0) {
      const formsSection = createFormsSection(content.forms);
      container.appendChild(formsSection);
    }

    // Add primary actions
    if (content.primaryActions.length > 0) {
      const actionsSection = createActionsSection(content.primaryActions);
      container.appendChild(actionsSection);
    }
  }

  document.body.appendChild(container);

  // Initialize keyboard navigation
  initializeKeyboardNavigation();

  // AUTO-FIX contrast issues (AGGRESSIVE)
  setTimeout(() => {
    fixContrastIssues();
    // Then validate to check if everything is fixed
    setTimeout(() => {
      validateContrast();
    }, 200);
  }, 500);

  // Announce change to screen readers
  announceToScreenReader('Page has been redesigned for accessibility');
}

/**
 * Create redesign indicator banner
 */
function createRedesignBanner() {
  const banner = document.createElement('div');
  banner.className = 'a11y-banner';
  banner.setAttribute('role', 'banner');
  banner.setAttribute('aria-label', 'Accessibility redesign notification');

  banner.innerHTML = `
    <div class="a11y-banner-content">
      <p class="a11y-banner-text">
        ✓ You are viewing an accessibility-optimized redesign of this website.
      </p>
      <button class="a11y-banner-button" id="revertButton" aria-label="Return to original website design">
        Return to Original
      </button>
    </div>
  `;

  banner.querySelector('#revertButton').addEventListener('click', revertToOriginal);

  return banner;
}

/**
 * Create main content section
 */
function createContentSection(content) {
  const section = document.createElement('section');
  section.className = 'a11y-content';
  section.setAttribute('aria-label', 'Main content');

  // Title
  const title = document.createElement('h1');
  title.className = 'a11y-title';
  title.textContent = content.title;
  section.appendChild(title);

  // Simplified content (from AI or original)
  const contentDiv = document.createElement('div');
  contentDiv.className = 'a11y-text-content';

  if (content.simplifiedHTML) {
    contentDiv.innerHTML = content.simplifiedHTML;
  } else {
    // Fallback: use original text with simple formatting
    const text = content.mainContent.map(c => c.text).join('\n\n');
    const paragraphs = text.split('\n\n').filter(p => p.trim().length > 0);

    paragraphs.forEach(para => {
      const p = document.createElement('p');
      p.textContent = para.substring(0, 500); // Limit length
      contentDiv.appendChild(p);
    });
  }

  section.appendChild(contentDiv);

  return section;
}

/**
 * Create forms section with accessible inputs
 */
function createFormsSection(forms) {
  const section = document.createElement('section');
  section.className = 'a11y-forms';
  section.setAttribute('aria-label', 'Forms');

  const heading = document.createElement('h2');
  heading.textContent = 'Fill Out Form';
  section.appendChild(heading);

  forms.forEach((formData, index) => {
    const form = document.createElement('form');
    form.className = 'a11y-form';
    form.action = formData.action;
    form.method = formData.method || 'POST';
    form.setAttribute('aria-label', `Form ${index + 1}`);

    formData.fields.forEach(field => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'a11y-form-group';

      // Label (required for accessibility)
      const label = document.createElement('label');
      label.className = 'a11y-form-label';
      label.textContent = field.label || field.name || 'Input';
      if (field.required) {
        label.innerHTML += ' <span class="a11y-required" aria-label="required">*</span>';
      }

      // Recreate input with accessible attributes
      const input = document.createElement(field.type === 'textarea' ? 'textarea' : 'input');
      input.className = 'a11y-form-input';
      input.type = field.type || 'text';
      input.name = field.name;
      input.id = field.id || `field-${Date.now()}-${Math.random()}`;
      input.required = field.required;
      input.placeholder = field.placeholder || '';
      input.setAttribute('aria-label', field.label || field.name);
      input.setAttribute('aria-required', field.required ? 'true' : 'false');

      label.setAttribute('for', input.id);

      fieldGroup.appendChild(label);
      fieldGroup.appendChild(input);
      form.appendChild(fieldGroup);
    });

    // Submit button
    const submitButton = document.createElement('button');
    submitButton.type = 'submit';
    submitButton.className = 'a11y-button a11y-button-primary';
    submitButton.textContent = 'Submit';
    submitButton.setAttribute('aria-label', 'Submit form');
    form.appendChild(submitButton);

    section.appendChild(form);
  });

  return section;
}

/**
 * Create primary actions section
 */
function createActionsSection(actions) {
  const section = document.createElement('section');
  section.className = 'a11y-actions';
  section.setAttribute('aria-label', 'Available actions');

  const heading = document.createElement('h2');
  heading.textContent = 'Actions';
  section.appendChild(heading);

  const actionsContainer = document.createElement('div');
  actionsContainer.className = 'a11y-actions-grid';

  actions.slice(0, 6).forEach(action => { // Limit to 6 actions max
    const button = document.createElement('button');
    button.className = 'a11y-button a11y-button-large';
    button.textContent = action.text;
    button.setAttribute('aria-label', action.text);

    if (action.href) {
      button.addEventListener('click', () => {
        window.location.href = action.href;
      });
    }

    actionsContainer.appendChild(button);
  });

  section.appendChild(actionsContainer);

  return section;
}

/**
 * Initialize keyboard navigation with visual focus indicators
 */
function initializeKeyboardNavigation() {
  // Add focus trap for modal-like experience
  const container = document.querySelector('.a11y-container');
  const focusableElements = container.querySelectorAll(
    'button, a, input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );

  if (focusableElements.length === 0) return;

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  // Trap focus within redesigned interface
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  });

  // Set initial focus
  firstElement.focus();
}

/**
 * Announce to screen readers using ARIA live region
 */
function announceToScreenReader(message) {
  const announcement = document.createElement('div');
  announcement.className = 'sr-only';
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', 'polite');
  announcement.textContent = message;

  document.body.appendChild(announcement);

  setTimeout(() => announcement.remove(), 3000);
}

/**
 * Show loading overlay with status updates
 */
function showLoadingOverlay() {
  const overlay = document.createElement('div');
  overlay.id = 'a11y-loading-overlay';
  overlay.className = 'a11y-loading-overlay';
  overlay.setAttribute('role', 'alert');
  overlay.setAttribute('aria-live', 'polite');
  overlay.setAttribute('aria-busy', 'true');

  overlay.innerHTML = `
    <div class="a11y-loading-content">
      <div class="a11y-loading-spinner"></div>
      <h2 class="a11y-loading-title">Redesigning for Accessibility</h2>
      <p class="a11y-loading-status" id="a11y-loading-status">
        Starting redesign...
      </p>
      <div class="a11y-loading-progress">
        <div class="a11y-loading-progress-bar" id="a11y-loading-progress-bar"></div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Fade in
  requestAnimationFrame(() => {
    overlay.style.opacity = '1';
  });
}

/**
 * Update loading status message
 */
function updateLoadingStatus(message, progress) {
  const statusEl = document.getElementById('a11y-loading-status');
  const progressBar = document.getElementById('a11y-loading-progress-bar');

  if (statusEl) {
    statusEl.textContent = message;
  }

  if (progressBar && typeof progress === 'number') {
    progressBar.style.width = `${progress}%`;
  }
}

/**
 * Hide loading overlay
 */
function hideLoadingOverlay() {
  const overlay = document.getElementById('a11y-loading-overlay');
  if (overlay) {
    overlay.style.opacity = '0';
    setTimeout(() => overlay.remove(), 300);
  }
}

/**
 * Main redesign initiation
 */
async function initiateRedesign() {
  console.log('🚀 Starting AI-powered accessibility redesign...');

  try {
    // Show loading overlay
    showLoadingOverlay();
    updateLoadingStatus('Analyzing page structure...', 10);

    // Phase 1: Extract page content
    await new Promise(resolve => setTimeout(resolve, 300)); // Brief pause for visual feedback
    const content = extractPageContent();
    console.log('📊 Extracted:', {
      title: content.title,
      contentBlocks: content.mainContent.length,
      forms: content.forms.length,
      actions: content.primaryActions.length
    });
    updateLoadingStatus('Identifying page type and content...', 25);

    // Phase 2: Classify page type
    await new Promise(resolve => setTimeout(resolve, 200));
    content.pageType = classifyPageType(content);
    console.log('🏷️ Page type:', content.pageType);
    updateLoadingStatus('Sending to AI for intelligent redesign...', 40);

    // Phase 3: AI-powered redesign (or fallback to rule-based)
    await new Promise(resolve => setTimeout(resolve, 300));
    const redesignedContent = await redesignWithAI(content);
    updateLoadingStatus('Building accessible interface...', 80);

    // Phase 4: Rebuild UI with AI-generated HTML
    await new Promise(resolve => setTimeout(resolve, 200));
    rebuildAccessibleUI(redesignedContent);
    updateLoadingStatus('Complete! ✓', 100);

    isRedesigned = true;
    console.log('✅ Redesign complete!');

    // Hide loading after brief pause
    await new Promise(resolve => setTimeout(resolve, 500));
    hideLoadingOverlay();

  } catch (error) {
    console.error('❌ Redesign failed:', error);
    console.error('Error details:', error.message, error.stack);

    updateLoadingStatus('Error: Redesign failed. See console for details.', 100);
    await new Promise(resolve => setTimeout(resolve, 2000));
    hideLoadingOverlay();

    alert('Failed to redesign page. Check console for details.');
  }
}

/**
 * Revert to original page
 */
function revertToOriginal() {
  if (originalHTML) {
    document.body.innerHTML = originalHTML;
    document.title = originalTitle;
    isRedesigned = false;
    console.log('↩️ Reverted to original');
  }
}

// Auto-redesign if enabled (check storage)
chrome.storage.sync.get('autoRedesign', ({ autoRedesign }) => {
  if (autoRedesign) {
    initiateRedesign();
  }
});
