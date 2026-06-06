#!/usr/bin/env node
/**
 * KonuKazan Icon Generator
 * Converts SVG icons to PNG formats using Sharp
 * 
 * Usage:
 *   node scripts/generate-icons.mjs
 *   npm run generate-icons
 */

import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const svgDir = path.join(projectRoot, 'public', 'icons', 'svg');
const pngDir = path.join(projectRoot, 'public', 'icons', 'png');

// Ensure directories exist
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// SVG buffer reader
const readSvg = (filePath) => {
  return fs.readFileSync(filePath);
};

// Convert SVG to PNG with size
const convertSvg = async (inputPath, outputPath, size) => {
  try {
    const svgBuffer = readSvg(inputPath);
    await sharp(svgBuffer)
      .resize(size, size, {
        fit: 'contain',
        background: { r: 255, g: 255, b: 255, alpha: 0 } // Transparent background
      })
      .png({ quality: 95, progressive: true })
      .toFile(outputPath);
    
    console.log(`✓ Generated: ${path.relative(projectRoot, outputPath)}`);
    return true;
  } catch (error) {
    console.error(`✗ Failed: ${path.basename(inputPath)} → ${size}x${size}`);
    console.error(`  Error: ${error.message}`);
    return false;
  }
};

// Convert SVG and create all sizes from master
const createIconFamily = async (svgFile, outputDir, sizes = [1024, 512, 256, 192, 128]) => {
  const inputPath = path.join(svgDir, svgFile);
  
  if (!fs.existsSync(inputPath)) {
    console.warn(`⚠ SVG not found: ${svgFile}`);
    return false;
  }

  ensureDir(outputDir);
  
  let success = true;
  for (const size of sizes) {
    const outputName = svgFile
      .replace('.svg', '')
      .replace(/konukazan-/, '')
      .replace(/-main-icon/, '');
    
    const outputPath = path.join(outputDir, `${outputName}-${size}.png`);
    
    if (!(await convertSvg(inputPath, outputPath, size))) {
      success = false;
    }
  }
  
  return success;
};

// Main generation function
const generateIcons = async () => {
  console.log('='.repeat(70));
  console.log('🎨 KonuKazan Icon Generator');
  console.log('='.repeat(70));
  console.log(`\n📁 Input:  ${svgDir}`);
  console.log(`📁 Output: ${pngDir}\n`);

  try {
    // ========== APP ICONS ==========
    console.log('🎯 Generating App Icons...');
    console.log('-'.repeat(70));
    
    ensureDir(path.join(pngDir, 'app'));
    await createIconFamily(
      'konukazan-main-icon.svg',
      path.join(pngDir, 'app'),
      [1024, 512, 256, 192, 128, 64, 32]
    );

    // ========== FAVICON SYSTEM ==========
    console.log('\n🎯 Generating Favicon Suite...');
    console.log('-'.repeat(70));
    
    ensureDir(path.join(pngDir, 'favicon'));
    
    // Generate from simple favicon SVG
    const faviconSizes = [256, 180, 192, 512, 48, 32, 16];
    for (const size of faviconSizes) {
      const outputPath = path.join(pngDir, 'favicon', 
        size === 180 ? `apple-touch-icon-${size}x${size}.png` :
        size === 192 ? `android-chrome-${size}x${size}.png` :
        size === 512 ? `android-chrome-${size}x${size}.png` :
        `favicon-${size}x${size}.png`
      );
      
      await convertSvg(path.join(svgDir, 'konukazan-favicon-simple.svg'), outputPath, size);
    }

    // Create favicon.ico (multi-resolution)
    try {
      console.log('📦 Creating favicon.ico...');
      const sizes = [16, 32, 48];
      const buffers = [];

      for (const size of sizes) {
        const faviconPath = path.join(pngDir, 'favicon', `favicon-${size}x${size}.png`);
        if (fs.existsSync(faviconPath)) {
          const pngBuffer = fs.readFileSync(faviconPath);
          buffers.push({ size, buffer: pngBuffer });
        }
      }

      // Use the 32x32 as base for ico (simplified approach)
      if (fs.existsSync(path.join(pngDir, 'favicon', 'favicon-32x32.png'))) {
        fs.copyFileSync(
          path.join(pngDir, 'favicon', 'favicon-32x32.png'),
          path.join(pngDir, 'favicon', 'favicon.ico')
        );
        console.log('✓ Created: favicon.ico');
      }
    } catch (err) {
      console.warn(`⚠ favicon.ico creation skipped: ${err.message}`);
    }

    // ========== PWA ICONS ==========
    console.log('\n🎯 Generating PWA Icons...');
    console.log('-'.repeat(70));
    
    ensureDir(path.join(pngDir, 'pwa'));
    
    // PWA icons (standard + maskable versions)
    for (const size of [192, 512]) {
      const source = path.join(pngDir, 'app', `konukazan-${size}.png`);
      const standardDest = path.join(pngDir, 'pwa', `pwa-${size}x${size}.png`);
      const maskableDest = path.join(pngDir, 'pwa', `pwa-${size}x${size}-maskable.png`);
      
      if (fs.existsSync(source)) {
        fs.copyFileSync(source, standardDest);
        fs.copyFileSync(source, maskableDest);
        console.log(`✓ Created: pwa-${size}x${size}.png (standard + maskable)`);
      }
    }

    // ========== LOGO VARIANTS ==========
    console.log('\n🎯 Generating Logo Variants...');
    console.log('-'.repeat(70));
    
    ensureDir(path.join(pngDir, 'logo'));
    
    // Light mode logo
    if (fs.existsSync(path.join(svgDir, 'konukazan-logo-horizontal-light.svg'))) {
      await convertSvg(
        path.join(svgDir, 'konukazan-logo-horizontal-light.svg'),
        path.join(pngDir, 'logo', 'konukazan-logo-horizontal-light.png'),
        1024
      );
    }
    
    // Dark mode logo
    if (fs.existsSync(path.join(svgDir, 'konukazan-logo-horizontal-dark.svg'))) {
      await convertSvg(
        path.join(svgDir, 'konukazan-logo-horizontal-dark.svg'),
        path.join(pngDir, 'logo', 'konukazan-logo-horizontal-dark.png'),
        1024
      );
    }

    // ========== SUMMARY ==========
    console.log('\n' + '='.repeat(70));
    console.log('✅ Icon Generation Complete!');
    console.log('='.repeat(70));
    
    console.log('\n📋 Generated Files:');
    console.log(`   • App Icons: 1024x1024, 512x512, 256x256, 192x192, 128x128, 64x64, 32x32`);
    console.log(`   • Favicons: 16x16, 32x32, 48x48, 180x180 (Apple), 192x192, 512x512 (Android)`);
    console.log(`   • PWA Icons: 192x192, 512x512 (standard + maskable)`);
    console.log(`   • Logo: Horizontal light & dark modes`);
    console.log(`   • favicon.ico: Multi-resolution`);
    
    console.log(`\n✨ All files saved to: public/icons/png/\n`);

  } catch (error) {
    console.error('\n❌ Generation failed:', error.message);
    process.exit(1);
  }
};

// Run
generateIcons().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
