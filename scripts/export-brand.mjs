import { copyFile, mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const pack = "brand-pack";
const web = "public/brand";
const plum = "#17132b";
const violet = "#b7a4ff";
const white = "#f4f0ff";
const cutout = "M65 48a1.5 1.5 0 0 1 2.3-1.3l12 7.5a1.5 1.5 0 0 1 0 2.6l-12 7.5a1.5 1.5 0 0 1-2.3-1.3Z";
const markPath = "M19 72V33a4 4 0 0 1 6.6-3.1L50 50l25.4-20.2A4 4 0 0 1 82 33v39a4 4 0 0 1-4 4H62a4 4 0 0 1-4-4V59l-5.7 4.8a3.5 3.5 0 0 1-4.5 0L31 50v22a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4Z";

function mark(ink, tile) {
  return `<defs><mask id="play" maskUnits="userSpaceOnUse" x="16" y="24" width="71" height="56"><path fill="white" d="M16 24h71v56H16z"/><path fill="black" d="${cutout}"/></mask></defs>
${tile ? `<rect x="4" y="4" width="96" height="96" rx="24" fill="${tile}"/>` : ""}
<path d="${markPath}" fill="${ink}" mask="url(#play)"/>`;
}

function wordmark(ink, accent, transform) {
  return `<g transform="${transform}" fill="none" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round">
<path stroke="${ink}" d="M3 32V3l12 14L27 3v29M38 12v20m0-29h.01M49 2v30m30-10a10 10 0 1 0-20 0 10 10 0 1 0 20 0"/>
<path stroke="${accent}" d="M111 7c-3-3-6-4-10-4-9 0-14 6-14 14.5S92 32 101 32c4 0 7-1 10-4m10-16v20m0-29h.01m11 9v20m0-12c1-11 17-11 17 0v12m10-9h18c0-15-19-15-19-1 0 9 10 13 18 7m10-17v20m0-12c0-10 14-11 14 0v12m0-12c0-10 14-11 14 0v12m10-17c4-4 17-5 17 5v12m0-10c-10-3-19 0-17 6 1 6 12 5 17 0"/>
</g>`;
}

function svg(width, height, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img"><title>MiloCinema</title>${content}</svg>`;
}

const variants = {
  "horizontal-dark": [440, 104, mark(violet, plum) + wordmark(white, violet, "translate(119 30) scale(1.28)")],
  "horizontal-light": [440, 104, mark(violet, plum) + wordmark(plum, "#573d9c", "translate(119 30) scale(1.28)")],
  "stacked-dark": [270, 166, `<g transform="translate(83 3)">${mark(violet, plum)}</g>` + wordmark(white, violet, "translate(13 121)")],
  "stacked-light": [270, 166, `<g transform="translate(83 3)">${mark(violet, plum)}</g>` + wordmark(plum, "#573d9c", "translate(13 121)")],
  "mark-color": [104, 104, mark(violet, plum)],
  "mark-white": [104, 104, mark("#ffffff")],
  "mark-black": [104, 104, mark("#000000")],
};

await Promise.all([mkdir(pack, { recursive: true }), mkdir(web, { recursive: true })]);
for (const [name, [width, height, content]] of Object.entries(variants)) {
  const master = svg(width, height, content);
  await writeFile(`${pack}/${name}.svg`, master);
  for (const scale of [1, 2]) {
    await sharp(Buffer.from(master)).resize(width * scale, height * scale).png().toFile(`${pack}/${name}@${scale}x.png`);
  }
}

const icon = svg(104, 104, mark(violet, plum));
await writeFile(`${pack}/favicon.svg`, icon);
const icoFrames = await Promise.all([16, 32, 48].map(size => sharp(Buffer.from(icon)).resize(size).png().toBuffer()));
const icoDirectory = Buffer.alloc(6 + icoFrames.length * 16);
icoDirectory.writeUInt16LE(1, 2);
icoDirectory.writeUInt16LE(icoFrames.length, 4);
let icoOffset = icoDirectory.length;
for (const [index, frame] of icoFrames.entries()) {
  const entry = 6 + index * 16;
  const size = [16, 32, 48][index];
  icoDirectory[entry] = icoDirectory[entry + 1] = size;
  icoDirectory.writeUInt16LE(1, entry + 4);
  icoDirectory.writeUInt16LE(32, entry + 6);
  icoDirectory.writeUInt32LE(frame.length, entry + 8);
  icoDirectory.writeUInt32LE(icoOffset, entry + 12);
  icoOffset += frame.length;
}
await writeFile(`${pack}/favicon.ico`, Buffer.concat([icoDirectory, ...icoFrames]));
for (const [name, size] of [["apple-touch-icon", 180], ["app-icon-192", 192], ["app-icon-512", 512]]) {
  const appIcon = svg(104, 104, `<path fill="${plum}" d="M0 0h104v104H0z"/>${mark(violet)}`);
  await sharp(Buffer.from(appIcon)).resize(size).png().toFile(`${pack}/${name}.png`);
}

const social = svg(1200, 630, `
<defs><radialGradient id="light" cx=".78" cy=".18" r=".84"><stop stop-color="#513d75"/><stop offset="1" stop-color="#100e18"/></radialGradient></defs>
<path fill="url(#light)" d="M0 0h1200v630H0z"/>
<g fill="none" stroke="#b7a4ff" stroke-opacity=".2">
<circle cx="1050" cy="120" r="230"/><circle cx="1050" cy="120" r="340"/><circle cx="1050" cy="120" r="450"/>
<rect x="36" y="36" width="1128" height="558" rx="28"/>
</g>
<g transform="translate(102 245) scale(1.3)">${variants["horizontal-dark"][2]}</g>
<text x="110" y="436" fill="#d9d0eb" font-family="Segoe UI,sans-serif" font-size="27">Find your next film</text>`);
await sharp(Buffer.from(social)).png().toFile(`${pack}/social-preview.png`);

await writeFile(`${pack}/Usage.md`, `# MiloCinema logo usage

Use the horizontal dark lockup on midnight-plum backgrounds and the horizontal light lockup on white or near-white. Use the stacked lockup when the space is narrow. Use the mark by itself as the app icon or avatar. Use the single-ink mark for monochrome reproduction.

| Color | Hex |
| --- | --- |
| Midnight | #100E18 |
| Plum | #17132B |
| Violet | #B7A4FF |
| Warm white | #F4F0FF |
| Deep violet for light backgrounds | #573D9C |

Keep clear space equal to at least one quarter of the square mark around each lockup. Set the horizontal lockup at 132 px wide or larger, the stacked lockup at 96 px wide or larger, and the mark at 24 px or larger. The supplied favicon is intended for 16 px browser chrome. Use the SVG master for resizing and the transparent PNGs for tools that require raster images. Keep the proportions and play cutout intact.
`);

for (const name of ["horizontal-dark.svg", "favicon.svg", "favicon.ico", "apple-touch-icon.png", "app-icon-192.png", "app-icon-512.png", "social-preview.png"]) {
  await copyFile(`${pack}/${name}`, `${web}/${name}`);
}
await writeFile(`${web}/site.webmanifest`, JSON.stringify({
  name: "MiloCinema",
  short_name: "MiloCinema",
  start_url: "/",
  display: "standalone",
  background_color: "#100e18",
  theme_color: "#100e18",
  icons: [192, 512].map(size => ({ src: `/brand/app-icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
}, null, 2));
