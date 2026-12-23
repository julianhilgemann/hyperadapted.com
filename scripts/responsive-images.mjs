/**
 * Smaller copies of the project images, so a phone does not download (and
 * decode) a 3840 px cover for a 324 px card.
 *
 *   npm run images
 *
 * Reads every public/assets/projects/*.webp and writes
 *   public/assets/projects/r/<name>-<width>.webp   the copies
 *   src/data/image-sizes.mjs                       each image's size and copies,
 *                                                  read by src/lib/images.mjs
 * Run it after adding or replacing an image and commit the results. A copy is
 * only made where it is clearly smaller than its source, and the originals
 * stay untouched (link previews use them). Needs only `npm install`: sharp comes with Astro.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const WIDTHS = [640, 1024, 1920];
const QUALITY = 82;

const root = new URL("../", import.meta.url);
const source = new URL("public/assets/projects/", root);
const copies = new URL("r/", source);

rmSync(copies, { recursive: true, force: true });
mkdirSync(copies, { recursive: true });

const sizes = {};
for (const file of readdirSync(source).filter((f) => f.endsWith(".webp")).sort()) {
    const image = new URL(file, source).pathname;
    const { width, height } = await sharp(decodeURIComponent(image)).metadata();
    const widths = WIDTHS.filter((w) => w < width * 0.9);
    for (const w of widths) {
        await sharp(decodeURIComponent(image))
            .resize(w)
            .webp({ quality: QUALITY, effort: 6, smartSubsample: true })
            .toFile(decodeURIComponent(new URL(file.replace(/\.webp$/, `-${w}.webp`), copies).pathname));
    }
    sizes[`/assets/projects/${file}`] = { width, height, widths };
}

const rows = Object.entries(sizes).map(
    ([path, { width, height, widths }]) =>
        `    "${path}": { width: ${width}, height: ${height}, widths: [${widths.join(", ")}] },`,
);
writeFileSync(
    new URL("src/data/image-sizes.mjs", root),
    `// Written by scripts/responsive-images.mjs (npm run images). Do not edit.\nexport default {\n${rows.join("\n")}\n};\n`,
);
console.log(`${rows.length} images, copies in public/assets/projects/r/`);
