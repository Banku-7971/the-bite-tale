// One-off: convert the 120 exploded-burger PNG frames to WebP in public/frames/.
// Run with: node scripts/convert-frames.mjs
// Reads public/ezgif-frame-NNN.png -> public/frames/frame-NNN.webp
import { readdir, mkdir, writeFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "public");
const OUT = path.join(ROOT, "public", "frames");
const W = 1280;
const H = 720;

async function main() {
  if (!existsSync(path.join(SRC, "ezgif-frame-001.png"))) {
    console.error("Source frames not found in public/");
    process.exit(1);
  }
  await mkdir(OUT, { recursive: true });

  const files = (await readdir(SRC))
    .filter((f) => /^ezgif-frame-\d+\.png$/.test(f))
    .sort();

  console.log(`Converting ${files.length} frames...`);

  let totalIn = 0;
  let totalOut = 0;

  for (const f of files) {
    const n = f.match(/(\d+)/)[1].padStart(3, "0");
    const srcPath = path.join(SRC, f);
    const outPath = path.join(OUT, `frame-${n}.webp`);

    const buf = await sharp(srcPath)
      .resize(W, H, { fit: "cover" })
      .webp({ quality: 80, effort: 4 })
      .toBuffer();

    await writeFile(outPath, buf);
    totalIn += (await stat(srcPath)).size;
    totalOut += buf.length;
    process.stdout.write(`\r${n}/${files.length}`);
  }

  console.log(`\nDone.`);
  console.log(`  in : ${(totalIn / 1024 / 1024).toFixed(1)} MB (PNG)`);
  console.log(`  out: ${(totalOut / 1024 / 1024).toFixed(1)} MB (WebP, ${files.length} files)`);
  console.log(`  avg per frame: ${(totalOut / files.length / 1024).toFixed(0)} KB`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
