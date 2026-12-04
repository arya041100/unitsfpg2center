import fs from 'fs';
import path from 'path';

function buildStaticSite() {
  const rootDir = process.cwd();
  const distDir = path.resolve(rootDir, 'dist');
  const outDir = path.resolve(rootDir, 'static-web');

  if (!fs.existsSync(distDir)) {
    console.error('Error: dist directory does not exist. Run "npm run build" first.');
    process.exit(1);
  }

  // Recreate static-web directory cleanly
  if (fs.existsSync(outDir)) {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
  fs.mkdirSync(outDir, { recursive: true });

  const assetsDir = path.join(distDir, 'assets');
  const assetFiles = fs.readdirSync(assetsDir);

  const cssFile =
    assetFiles.find((f) => f.startsWith('index-') && f.endsWith('.css')) ||
    assetFiles.find((f) => f.endsWith('.css'));
  const jsFile =
    assetFiles.find((f) => f.startsWith('index-') && f.endsWith('.js')) ||
    assetFiles.find((f) => f.endsWith('.js') && !f.startsWith('workbox-'));
  const workboxWindowFile = assetFiles.find(
    (f) => f.startsWith('workbox-window') && f.endsWith('.js')
  );

  if (!cssFile || !jsFile) {
    console.error('Error: CSS or JS bundle not found in dist/assets');
    process.exit(1);
  }

  // 1. Copy compiled CSS -> static-web/style.css and JS -> static-web/app.js
  fs.copyFileSync(path.join(assetsDir, cssFile), path.join(outDir, 'style.css'));
  fs.copyFileSync(path.join(assetsDir, jsFile), path.join(outDir, 'app.js'));

  // Copy workbox-window right beside app.js so relative import `./workbox-window...` resolves
  if (workboxWindowFile) {
    fs.copyFileSync(
      path.join(assetsDir, workboxWindowFile),
      path.join(outDir, workboxWindowFile)
    );
  }

  // 2. Rewrite dist/index.html -> static-web/index.html referencing ./style.css and ./app.js
  let html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
  html = html.replace(
    new RegExp(`<script[^>]+src="/assets/${jsFile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*></script>`, 'i'),
    '<script type="module" crossorigin src="./app.js"></script>'
  );
  html = html.replace(
    new RegExp(`<link[^>]+href="/assets/${cssFile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'i'),
    '<link rel="stylesheet" crossorigin href="./style.css">'
  );
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf-8');

  // 3. Copy top-level static assets (icons, logo, background, manifest)
  const skipFiles = new Set(['index.html', 'gas-index.html', 'sw.js', 'sf-pg2-website-html-css-js.zip', 'sf-pg2-source-github.zip']);
  for (const entry of fs.readdirSync(distDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      continue;
    }
    if (skipFiles.has(entry.name)) continue;
    fs.copyFileSync(path.join(distDir, entry.name), path.join(outDir, entry.name));
  }

  // 4. Update sw.js precache references so they match style.css, app.js, and workbox-window
  const distSwPath = path.join(distDir, 'sw.js');
  if (fs.existsSync(distSwPath)) {
    let swContent = fs.readFileSync(distSwPath, 'utf-8');
    swContent = swContent.replaceAll(`assets/${cssFile}`, 'style.css');
    swContent = swContent.replaceAll(`assets/${jsFile}`, 'app.js');
    if (workboxWindowFile) {
      swContent = swContent.replaceAll(`assets/${workboxWindowFile}`, workboxWindowFile);
    }
    fs.writeFileSync(path.join(outDir, 'sw.js'), swContent, 'utf-8');
  }

  // 5. Add vercel.json for direct static folder deployment to Vercel
  const staticVercelJson = {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    rewrites: [{ source: '/(.*)', destination: '/index.html' }],
    headers: [
      {
        source: '/index.html',
        headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
      },
      {
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
      },
      {
        source: '/manifest.webmanifest',
        headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
      },
    ],
  };
  fs.writeFileSync(
    path.join(outDir, 'vercel.json'),
    JSON.stringify(staticVercelJson, null, 2) + '\n',
    'utf-8'
  );

  console.log('✅ Static HTML/CSS/JS site generated in /static-web:');
  console.log('   - static-web/index.html');
  console.log('   - static-web/style.css');
  console.log('   - static-web/app.js');
}

buildStaticSite();
