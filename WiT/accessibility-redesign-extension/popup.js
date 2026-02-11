/**
 * ClearView - Accessibility Redesign Extension
 * Minimal monochrome UI - WCAG AAA compliant
 */

// DOM Elements
const toggleSwitch = document.getElementById('toggleSwitch');
const statusValue = document.getElementById('statusValue');
const statusDot = document.getElementById('statusDot');
const autoRedesignCheckbox = document.getElementById('autoRedesign');
const apiKeyInput = document.getElementById('apiKeyInput');
const saveApiKeyButton = document.getElementById('saveApiKey');
const loading = document.getElementById('loading');
const helpLink = document.getElementById('helpLink');
const shortcutsHeader = document.getElementById('shortcutsHeader');
const shortcutsContent = document.getElementById('shortcutsContent');
const shortcutsChevron = document.getElementById('shortcutsChevron');

// State
let isRedesigned = false;

/**
 * Initialize popup
 */
async function init() {
  console.log('Popup initialized');

  // Load saved settings
  await loadSettings();

  // Check current redesign status
  await checkRedesignStatus();

  // Set up event listeners
  setupEventListeners();
}

/**
 * Load saved settings from Chrome storage
 */
async function loadSettings() {
  try {
    const { autoRedesign, openaiApiKey } = await chrome.storage.sync.get([
      'autoRedesign',
      'openaiApiKey'
    ]);

    // Set auto-redesign checkbox
    autoRedesignCheckbox.checked = autoRedesign || false;

    // Show masked API key if exists
    if (openaiApiKey) {
      apiKeyInput.value = maskApiKey(openaiApiKey);
      apiKeyInput.placeholder = 'API key saved';
    }

  } catch (error) {
    console.error('Failed to load settings:', error);
  }
}

/**
 * Check if current page is redesigned
 */
async function checkRedesignStatus() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.id) {
      setStatus('No active tab', false);
      return;
    }

    // Check if we're on a restricted page
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      setStatus('Restricted page', false);
      return;
    }

    // Try to check status
    chrome.tabs.sendMessage(
      tab.id,
      { action: 'getStatus' },
      (response) => {
        if (chrome.runtime.lastError) {
          // Content script not loaded yet
          setStatus('Inactive', false);
          return;
        }

        if (response) {
          isRedesigned = response.isRedesigned;
          setStatus(
            isRedesigned ? 'Active & redesigned' : 'Inactive',
            isRedesigned
          );
          updateToggle(isRedesigned);
        }
      }
    );

  } catch (error) {
    console.error('Failed to check status:', error);
    setStatus('Error', false);
  }
}

/**
 * Update status display
 */
function setStatus(text, active) {
  statusValue.textContent = text;

  if (active) {
    statusDot.classList.add('active');
  } else {
    statusDot.classList.remove('active');
  }
}

/**
 * Update toggle switch appearance
 */
function updateToggle(isActive) {
  if (isActive) {
    toggleSwitch.classList.add('active');
    toggleSwitch.setAttribute('aria-checked', 'true');
  } else {
    toggleSwitch.classList.remove('active');
    toggleSwitch.setAttribute('aria-checked', 'false');
  }
}

/**
 * Inject content script if not already loaded
 */
async function ensureContentScriptLoaded(tabId) {
  try {
    // Try to ping the content script
    const response = await new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, { action: 'getStatus' }, (response) => {
        if (chrome.runtime.lastError) {
          resolve(null); // Not loaded
        } else {
          resolve(response); // Already loaded
        }
      });
    });

    if (response) {
      return true; // Already loaded
    }

    // Content script not loaded, inject it
    console.log('Injecting content script...');

    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['content.js']
    });

    await chrome.scripting.insertCSS({
      target: { tabId: tabId },
      files: ['styles.css']
    });

    console.log('Content script injected successfully');
    return true;

  } catch (error) {
    console.error('Failed to inject content script:', error);
    return false;
  }
}

/**
 * Toggle redesign
 */
async function toggleRedesign() {
  try {
    showLoading(true);

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.id) {
      alert('No active tab found');
      showLoading(false);
      return;
    }

    // Check if we're on a chrome:// or extension page
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      alert('Cannot redesign Chrome internal pages. Please try on a regular website.');
      showLoading(false);
      return;
    }

    // Ensure content script is loaded
    const loaded = await ensureContentScriptLoaded(tab.id);
    if (!loaded) {
      alert('Failed to load extension on this page. Please refresh the page and try again.');
      showLoading(false);
      return;
    }

    // Give content script a moment to initialize
    await new Promise(resolve => setTimeout(resolve, 100));

    // Send toggle message to content script
    chrome.tabs.sendMessage(
      tab.id,
      { action: 'toggleRedesign' },
      (response) => {
        showLoading(false);

        if (chrome.runtime.lastError) {
          console.error('Toggle failed:', chrome.runtime.lastError);
          alert('Failed to toggle redesign. Please refresh the page and try again.');
          return;
        }

        if (response?.success) {
          isRedesigned = response.isRedesigned;
          setStatus(
            isRedesigned ? 'Active & redesigned' : 'Inactive',
            isRedesigned
          );
          updateToggle(isRedesigned);
        }
      }
    );

  } catch (error) {
    console.error('Toggle error:', error);
    alert('An error occurred. Please try again.');
    showLoading(false);
  }
}

/**
 * Save API key to Chrome storage
 */
async function saveApiKey() {
  const apiKey = apiKeyInput.value.trim();

  if (!apiKey) {
    alert('Please enter an API key');
    return;
  }

  // Basic validation
  if (!apiKey.startsWith('sk-')) {
    alert('Invalid API key format. OpenAI keys start with "sk-"');
    return;
  }

  try {
    await chrome.storage.sync.set({ openaiApiKey: apiKey });
    alert('API key saved successfully');

    // Mask the key in input
    apiKeyInput.value = maskApiKey(apiKey);
    apiKeyInput.placeholder = 'API key saved';

  } catch (error) {
    console.error('Failed to save API key:', error);
    alert('Failed to save API key. Please try again.');
  }
}

/**
 * Save auto-redesign setting
 */
async function saveAutoRedesign() {
  const autoRedesign = autoRedesignCheckbox.checked;

  try {
    await chrome.storage.sync.set({ autoRedesign });
    console.log('Auto-redesign setting saved:', autoRedesign);

  } catch (error) {
    console.error('Failed to save auto-redesign setting:', error);
  }
}

/**
 * Mask API key for display
 */
function maskApiKey(key) {
  if (key.length <= 10) return '••••••••';
  return key.substring(0, 7) + '••••••••' + key.substring(key.length - 4);
}

/**
 * Show/hide loading spinner
 */
function showLoading(show) {
  if (show) {
    loading.style.display = 'block';
  } else {
    loading.style.display = 'none';
  }
}

/**
 * Toggle shortcuts section
 */
function toggleShortcuts() {
  shortcutsContent.classList.toggle('open');
  shortcutsChevron.classList.toggle('open');
}

/**
 * Set up event listeners
 */
function setupEventListeners() {
  // Toggle switch (click)
  toggleSwitch.addEventListener('click', toggleRedesign);

  // Toggle switch (keyboard)
  toggleSwitch.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleRedesign();
    }
  });

  // Save API key button
  saveApiKeyButton.addEventListener('click', saveApiKey);

  // Auto-redesign checkbox
  autoRedesignCheckbox.addEventListener('change', saveAutoRedesign);

  // API key input - allow clearing
  apiKeyInput.addEventListener('focus', function() {
    if (this.placeholder === 'API key saved') {
      this.value = '';
      this.type = 'text';
    }
  });

  apiKeyInput.addEventListener('blur', function() {
    this.type = 'password';
  });

  // Help link
  helpLink.addEventListener('click', (e) => {
    e.preventDefault();
    showHelpDialog();
  });

  // Shortcuts toggle
  shortcutsHeader.addEventListener('click', toggleShortcuts);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Alt+R to toggle redesign
    if (e.altKey && e.key === 'r') {
      e.preventDefault();
      toggleRedesign();
    }
  });
}

/**
 * Show help dialog
 */
function showHelpDialog() {
  const helpText = `
ClearView - Accessibility Redesign

WHAT IT DOES:
This extension redesigns websites to make them easier to use for:
- Elderly users
- People with motor disabilities
- People with cognitive disabilities
- People with low vision

HOW IT WORKS:
1. Click the toggle switch on any webpage
2. The extension extracts important content
3. Rebuilds the page with:
   - Larger text and buttons
   - High contrast colors
   - Simplified layout
   - Clear navigation
   - Keyboard-friendly controls

FEATURES:
✓ Large touch targets (48x48px minimum)
✓ High contrast (WCAG AAA: 7:1)
✓ Single-column layout
✓ Plain language content
✓ Full keyboard navigation
✓ Screen reader compatible

OPTIONAL: AI-POWERED SIMPLIFICATION
Add your OpenAI API key to enable AI-powered content simplification.

PRIVACY:
- No data is collected or sent to external servers (except OpenAI if you enable it)
- Your API key is stored locally in your browser
- All redesign happens in your browser

KEYBOARD SHORTCUT:
Alt+R = Toggle redesign

BASED ON:
- WCAG 2.2 Guidelines (Level AAA)
- W3C Cognitive Accessibility (COGA)
- Touch target research
- Inclusive design principles
  `;

  alert(helpText);
}

// Initialize popup when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
