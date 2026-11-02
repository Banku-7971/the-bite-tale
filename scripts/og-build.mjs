import sharp from "sharp";
import fs from "fs";

const logoB64 = fs.readFileSync("public/logo.jpg").toString("base64");

const W = 1200;
const H = 630;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1d140c"/>
      <stop offset="0.5" stop-color="#211710"/>
      <stop offset="1" stop-color="#191109"/>
    </linearGradient>
    <radialGradient id="goldGlow" cx="0.79" cy="0.44" r="0.52">
      <stop offset="0" stop-color="#d4a843" stop-opacity="0.17"/>
      <stop offset="0.45" stop-color="#d4a843" stop-opacity="0.05"/>
      <stop offset="1" stop-color="#d4a843" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="brownGlow" cx="0.06" cy="1.05" r="0.6">
      <stop offset="0" stop-color="#5a3414" stop-opacity="0.5"/>
      <stop offset="1" stop-color="#5a3414" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="logoHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.55" stop-color="#d4a843" stop-opacity="0.20"/>
      <stop offset="1" stop-color="#d4a843" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="logoShadow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.5" stop-color="#000000" stop-opacity="0.5"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="logoClip"><circle cx="952" cy="315" r="150"/></clipPath>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#goldGlow)"/>
  <rect width="${W}" height="${H}" fill="url(#brownGlow)"/>

  <rect x="22" y="22" width="1156" height="586" rx="18" fill="none" stroke="#d4a843" stroke-opacity="0.30" stroke-width="1"/>
  <rect x="30" y="30" width="1140" height="570" rx="12" fill="none" stroke="#d4a843" stroke-opacity="0.12" stroke-width="1"/>

  <!-- Left: typography -->
  <line x1="100" y1="161" x2="142" y2="161" stroke="#d4a843" stroke-width="2"/>
  <text x="158" y="166" font-family="Segoe UI, Arial, sans-serif" font-size="13.5" font-weight="700" letter-spacing="5" fill="#d4a843">BEADON STREET · KOLKATA</text>

  <text x="100" y="272" font-family="Georgia, Times New Roman, serif" font-size="88" font-weight="bold" letter-spacing="-1" fill="#faf3e6">The Bite Tale</text>

  <text x="100" y="320" font-family="Georgia, Times New Roman, serif" font-size="26" font-style="italic" fill="#cbb98f">Every bite has a story.</text>

  <line x1="100" y1="356" x2="178" y2="356" stroke="#d4a843" stroke-width="2"/>

  <text x="100" y="396" font-family="Segoe UI, Arial, sans-serif" font-size="14.5" font-weight="600" letter-spacing="3.4" fill="#b3a48b">BOWLS <tspan fill="#d4a843">·</tspan> SANDWICHES <tspan fill="#d4a843">·</tspan> PASTA <tspan fill="#d4a843">·</tspan> MAGGIE</text>

  <!-- CTA pill -->
  <rect x="100" y="420" width="382" height="52" rx="26" fill="#d4a843"/>
  <g transform="translate(124,433) scale(0.72)" fill="none" stroke="#221809" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="9" cy="21" r="1.6"/>
    <circle cx="19" cy="21" r="1.6"/>
    <path d="M2.5 3h2l2.6 12.5a2 2 0 0 0 2 1.6h9.2a2 2 0 0 0 2-1.6L22 7H6"/>
  </g>
  <text x="153" y="452" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="700" fill="#221809">Order online — the-bite-tale.vercel.app</text>

  <!-- Right: logo medallion -->
  <circle cx="952" cy="315" r="200" fill="url(#logoHalo)"/>
  <circle cx="952" cy="326" r="158" fill="url(#logoShadow)"/>
  <circle cx="952" cy="315" r="164" fill="none" stroke="#d4a843" stroke-opacity="0.45" stroke-width="1"/>
  <circle cx="952" cy="315" r="156" fill="none" stroke="#d4a843" stroke-opacity="0.22" stroke-width="1"/>
  <image x="802" y="165" width="300" height="300" clip-path="url(#logoClip)" xlink:href="data:image/jpeg;base64,${logoB64}"/>
</svg>`;

await sharp(Buffer.from(svg, "utf8"))
  .png({ compressionLevel: 9 })
  .toFile("public/og-social.png");

const st = fs.statSync("public/og-social.png");
console.log("done, bytes:", st.size);
