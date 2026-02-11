# Generate ClearView Icons

The extension needs PNG icons at these sizes:
- 16x16 (toolbar)
- 32x32 (toolbar retina)
- 48x48 (extension management)
- 128x128 (Chrome Web Store)

## Option 1: Online Tool (Easiest)

1. Go to: https://cloudconvert.com/svg-to-png
2. Upload `icon.svg`
3. Set dimensions to 128x128
4. Download as `icon128.png`
5. Repeat for 48x48, 32x32, 16x16

## Option 2: Using ImageMagick (Command Line)

If you have ImageMagick installed:

```bash
cd icons
convert icon.svg -resize 16x16 icon16.png
convert icon.svg -resize 32x32 icon32.png
convert icon.svg -resize 48x48 icon48.png
convert icon.svg -resize 128x128 icon128.png
```

## Option 3: Using Inkscape (Command Line)

If you have Inkscape installed:

```bash
cd icons
inkscape icon.svg --export-type=png --export-filename=icon16.png -w 16 -h 16
inkscape icon.svg --export-type=png --export-filename=icon32.png -w 32 -h 32
inkscape icon.svg --export-type=png --export-filename=icon48.png -w 48 -h 48
inkscape icon.svg --export-type=png --export-filename=icon128.png -w 128 -h 128
```

## Option 4: Using Figma/Sketch/Photoshop

1. Open `icon.svg` in your design tool
2. Export as PNG at each size
3. Save in the `icons/` folder with correct names

---

## Icon Design

The icon is a minimal eye symbol representing "ClearView":
- **Monochrome**: Black on white background
- **Simple geometric shapes**: Clean lines, minimal detail
- **WCAG compliant**: High contrast (21:1)
- **Matches UI aesthetic**: Fits the minimal, monochrome popup design
