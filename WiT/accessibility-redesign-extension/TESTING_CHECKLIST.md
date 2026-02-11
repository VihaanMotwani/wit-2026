# ✅ Testing Checklist

Use this checklist to verify the extension meets accessibility standards and functions correctly.

## 🔧 Installation Testing

- [ ] Extension loads in Chrome without errors
- [ ] Extension icon appears in toolbar
- [ ] Popup opens when icon is clicked
- [ ] No console errors on `chrome://extensions/`

## 🎨 Visual Design Testing (WCAG 2.2)

### Typography
- [ ] Base text is at least 20px
- [ ] Headings are at least 32px
- [ ] Line height is at least 1.5
- [ ] Max line length is ~70 characters
- [ ] Text can zoom to 200% without breaking layout

### Color Contrast
- [ ] Text on background: 4.5:1 minimum (use WebAIM Contrast Checker)
- [ ] Large text (24px+): 3:1 minimum
- [ ] Interactive elements have visible states (hover, focus, active)
- [ ] Color is not the only way to convey information

### Layout
- [ ] Single-column layout on all pages
- [ ] No horizontal scrolling (except very wide content)
- [ ] Adequate spacing between elements (16px minimum)
- [ ] No overlapping elements

## 🖱️ Motor Accessibility Testing

### Touch Targets
- [ ] All buttons are at least 44x44px
- [ ] Primary buttons are at least 60x60px
- [ ] Spacing between clickable elements: 8px minimum
- [ ] No precision-based actions required

### Mouse/Touch Interaction
- [ ] All actions work with single click/tap
- [ ] No hover-only content
- [ ] No drag-and-drop required
- [ ] Gestures have alternatives

## ⌨️ Keyboard Navigation Testing

### Tab Order
- [ ] Tab key moves through all interactive elements
- [ ] Tab order matches visual order
- [ ] Shift+Tab moves backwards correctly
- [ ] Focus never gets trapped

### Focus Indicators
- [ ] Visible focus indicator on ALL interactive elements
- [ ] Focus outline is at least 3px thick
- [ ] Focus outline has sufficient contrast (3:1)
- [ ] Focus indicator is not obscured

### Keyboard Controls
- [ ] Enter key activates buttons and links
- [ ] Space key toggles checkboxes
- [ ] Escape key closes modals (if any)
- [ ] Arrow keys work in form controls

## 🧑‍🦯 Screen Reader Testing

Test with at least one screen reader:
- **Mac**: VoiceOver (Cmd+F5)
- **Windows**: NVDA (free) or JAWS
- **Chrome**: ChromeVox extension

### Structure
- [ ] Page title is announced
- [ ] Headings are announced with level (h1, h2, etc.)
- [ ] Landmarks are identified (main, nav, form)
- [ ] Lists are announced as lists

### Forms
- [ ] All form fields have labels
- [ ] Labels are announced before inputs
- [ ] Required fields are indicated
- [ ] Error messages are announced
- [ ] Form submission feedback is provided

### Interactive Elements
- [ ] Buttons are announced as "button"
- [ ] Links are announced as "link"
- [ ] Button/link purpose is clear from label
- [ ] Images have alt text (if any)

### Live Regions
- [ ] Redesign activation is announced
- [ ] Form errors are announced dynamically
- [ ] Status changes are announced

## 📝 Form Testing

### Form Preservation
- [ ] Forms still submit to correct endpoints
- [ ] All input types are preserved (text, email, tel, etc.)
- [ ] Validation still works
- [ ] Submit buttons trigger submission

### Form Accessibility
- [ ] Every input has a visible label
- [ ] Labels are programmatically associated (for attribute)
- [ ] Required fields are marked (visually and programmatically)
- [ ] Placeholder text is NOT used instead of labels
- [ ] Error messages are clear and actionable

### Test Forms
Test the extension on these form types:
- [ ] Login form
- [ ] Registration form
- [ ] Contact form
- [ ] Multi-step form
- [ ] Checkout form

## 🧠 Cognitive Accessibility Testing

### Content Simplification
- [ ] Long paragraphs are broken up
- [ ] Bullet points used for lists
- [ ] Headings clearly describe sections
- [ ] Instructions are clear and concise
- [ ] Technical jargon is avoided or explained

### Navigation
- [ ] Clear "Return to Original" option
- [ ] No unexpected page changes
- [ ] Consistent layout across page types
- [ ] Progress indicators (if multi-step)

### Cognitive Load
- [ ] One main task per page section
- [ ] Limited choices (6 or fewer primary actions)
- [ ] Clear visual hierarchy
- [ ] No time limits on interactions

## 🔊 AI Simplification Testing (if API key configured)

- [ ] Complex text is rewritten in plain language
- [ ] Sentences are short (20 words or less)
- [ ] Active voice is used
- [ ] Technical terms are explained
- [ ] Content is structured with headings

## 🌐 Page Type Testing

Test on various page types:

### Article/Content Page
- [ ] Main content is extracted
- [ ] Ads and sidebars are removed
- [ ] Reading flow is linear
- [ ] Images have alt text (if preserved)

### Form-Based Page
- [ ] Form is identified correctly
- [ ] All fields are accessible
- [ ] Submission works
- [ ] Error handling works

### Checkout/Transaction
- [ ] Steps are clear
- [ ] Total/price is visible
- [ ] Payment fields work
- [ ] Confirmation is provided

### Navigation/Landing
- [ ] Main links are preserved
- [ ] Link purpose is clear
- [ ] Links are organized logically
- [ ] External links are indicated

## 📱 Responsive Testing

### Mobile (resize browser to 375px wide)
- [ ] Text is readable without zoom
- [ ] Buttons are large enough for fingers
- [ ] No horizontal scrolling
- [ ] Layout stacks vertically

### Tablet (768px)
- [ ] Layout adjusts appropriately
- [ ] Touch targets are adequate
- [ ] Text remains readable

### Desktop (1200px+)
- [ ] Content is centered (max-width)
- [ ] Line length is optimal
- [ ] No wasted white space

## 🎯 Browser Testing

Test on multiple browsers:
- [ ] Chrome (primary)
- [ ] Edge
- [ ] Brave
- [ ] Other Chromium browsers

## 🧪 Functionality Testing

### Core Features
- [ ] Toggle on/off works
- [ ] "Return to Original" button works
- [ ] Page refreshes correctly
- [ ] Multiple toggles in a row work

### Settings
- [ ] Auto-redesign setting saves
- [ ] Auto-redesign activates on page load
- [ ] API key saves securely
- [ ] API key masking works

### Edge Cases
- [ ] Works on HTTPS sites
- [ ] Works on HTTP sites
- [ ] Handles pages with no forms
- [ ] Handles pages with multiple forms
- [ ] Handles pages with iframes
- [ ] Handles single-page apps (React, Vue)

## 🐛 Error Handling

- [ ] Graceful degradation if API fails
- [ ] Clear error messages
- [ ] No broken layouts
- [ ] Console errors are logged appropriately

## 🏆 Standards Compliance

### WCAG 2.2 Level AA
Review against official success criteria:
- [ ] 1.3.1 Info and Relationships
- [ ] 1.4.3 Contrast (Minimum)
- [ ] 2.1.1 Keyboard
- [ ] 2.4.7 Focus Visible
- [ ] 3.2.4 Consistent Identification
- [ ] 4.1.2 Name, Role, Value

Use these tools:
- **WAVE**: https://wave.webaim.org/extension/
- **axe DevTools**: Chrome extension
- **Lighthouse**: Built into Chrome DevTools

### Target Size (WCAG 2.5.5)
- [ ] All targets are at least 44x44px
- [ ] Spacing between targets is adequate
- [ ] Exceptions are justified

### Cognitive Accessibility (COGA)
Review against patterns:
- [ ] Clear purpose
- [ ] Help available
- [ ] Error prevention
- [ ] Simple and clear language

## 📊 Performance Testing

- [ ] Page redesign completes in < 2 seconds
- [ ] No memory leaks (check Task Manager)
- [ ] Smooth interactions (no lag)
- [ ] Reasonable API usage (if using OpenAI)

## 🎬 Demo Preparation

Before your hackathon presentation:

- [ ] Test on 3 different websites
- [ ] Prepare before/after screenshots
- [ ] Practice toggle demo
- [ ] Test keyboard navigation demo
- [ ] Verify form submission demo
- [ ] Test with screen reader briefly

## 📝 Test Reports

Document your findings:

### Bugs Found
| Issue | Severity | Page | Steps to Reproduce |
|-------|----------|------|-------------------|
|       |          |      |                   |

### Accessibility Violations
| WCAG Criterion | Issue | Fix |
|----------------|-------|-----|
|                |       |     |

### Browser Compatibility
| Browser | Version | Works? | Issues |
|---------|---------|--------|--------|
| Chrome  |         | ✅     |        |
| Edge    |         |        |        |

---

## 🎯 Minimum Pass Criteria

To consider the extension "working," you must check ALL of these:

- ✅ Extension loads without errors
- ✅ Toggle on/off works
- ✅ Text is at least 20px
- ✅ Buttons are at least 44x44px
- ✅ Contrast ratio is 4.5:1 minimum
- ✅ Keyboard navigation works
- ✅ Focus indicators are visible
- ✅ Forms still submit correctly
- ✅ Screen reader announces content
- ✅ "Return to Original" works

**If all minimum criteria pass, you're ready for the hackathon!** 🎉

---

**Testing Tools Quick Reference:**

- Contrast Checker: https://webaim.org/resources/contrastchecker/
- WAVE Extension: https://wave.webaim.org/extension/
- axe DevTools: https://www.deque.com/axe/devtools/
- Color Blindness Simulator: https://www.toptal.com/designers/colorfilter/
- Screen Reader: VoiceOver (Mac) or NVDA (Windows)
