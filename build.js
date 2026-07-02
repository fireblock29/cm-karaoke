import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

// Fonction pour copier un dossier récursivement
function copyDir(src, dest) {
  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true });
  }

  const entries = readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

// Dossier de sortie pour le build
const distDir = path.join(__dirname, 'dist');

// Créer le dossier dist s'il n'existe pas
if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

console.log('🔨 Building with bun...');

try {
  // Compiler le serveur en exe
  execSync('bun build server.js --compile --target=bun-windows-x64 --outfile dist/karaoke-app.exe', {
    stdio: 'inherit',
    cwd: __dirname
  });

  console.log('✅ Executable created');

  // Copier le dossier public
  console.log('📁 Copying public folder...');
  copyDir(path.join(__dirname, 'public'), path.join(distDir, 'public'));

  // Copier le dossier songs
  console.log('📁 Copying songs folder...');
  copyDir(path.join(__dirname, 'songs'), path.join(distDir, 'songs'));

  console.log('✅ Build complete! Check the dist/ folder.');
  console.log('📦 Run: ./dist/karaoke-app.exe');
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}
