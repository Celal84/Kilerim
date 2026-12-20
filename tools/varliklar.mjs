// Tarih okuma (OCR) dosyalarını public/tess klasörüne kopyalar.
// Böylece uygulama internet olmadan da tarih okuyabilir (iOS paketine gömülür).
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const hedef = 'public/tess';
mkdirSync(hedef, { recursive: true });

const tess = dirname(require.resolve('tesseract.js/package.json'));
const core = dirname(require.resolve('tesseract.js-core/package.json'));
const eng = dirname(require.resolve('@tesseract.js-data/eng/package.json'));

const dosyalar = [
  [join(tess, 'dist/worker.min.js'), 'worker.min.js'],
  [join(core, 'tesseract-core-simd-lstm.wasm.js'), 'tesseract-core-simd-lstm.wasm.js'],
  [join(core, 'tesseract-core-lstm.wasm.js'), 'tesseract-core-lstm.wasm.js'],
  [join(core, 'tesseract-core-relaxedsimd-lstm.wasm.js'), 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  [join(eng, '4.0.0_best_int/eng.traineddata.gz'), 'eng.traineddata.gz'],
];
for (const [kaynak, ad] of dosyalar) {
  const h = join(hedef, ad);
  if (!existsSync(h)) copyFileSync(kaynak, h);
}
console.log('OCR dosyaları hazır:', hedef);
