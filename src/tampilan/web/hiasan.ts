// Gambar hiasan layar depan, ruang tunggu, dan pemenang, diambil dari mockup-depan.html,
// mockup-ruang-tunggu.html, dan mockup-pemenang.html. Hanya SVG, tanpa berkas gambar dari luar.

/** Ikon kursi manusia dan kursi yang dimainkan komputer (8: gambar robot kecil tetap dipakai). */
export const IKON_ORANG = '<svg viewBox="0 0 24 24" fill="#1d2a2c" aria-hidden="true"><circle cx="12" cy="8" r="4.6"/><path d="M3.5 21q0-7.5 8.5-7.5t8.5 7.5z"/></svg>';
export const IKON_ROBOT = '<svg viewBox="0 0 24 24" fill="#1d2a2c" aria-hidden="true"><path d="M11 2h2v4h-2z"/><rect x="4" y="6" width="16" height="13" rx="4"/><circle cx="9" cy="12" r="1.9" fill="#fff"/><circle cx="15" cy="12" r="1.9" fill="#fff"/><path d="M9 15.5h6v1.4H9z" fill="#fff"/></svg>';

const PESAWAT = 'd="M216 34l34-8q8-1 8 3t-8 5l-12 3-14 14-5 1 7-13-12 3-5 6-4 1 3-10z" fill="#fff"';

/** Panorama kota senja di layar depan. */
export const PANORAMA_DEPAN = `<svg viewBox="0 0 400 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<rect width="400" height="330" fill="#f7b27a"/><circle cx="200" cy="176" r="86" fill="#ffe2b0"/>
<path d="M0 262l70-62 44 34 58-66 28 26 34-24 80 70 86-34v124H0z" fill="#e58d62"/>
<path d="M172 168l28 26-10 3-12-9-14 8-12-3z" fill="#ffe2b0"/>
<path transform="translate(64 66)" ${PESAWAT}/>
<g fill="#b8553f"><path d="M296 330V188h30v142zM330 330V150h30v180zM364 330V206h36v124z"/><path d="M330 150l15-28 15 28z"/></g>
<g fill="#ffe2b0"><path d="M303 200h6v9h-6zM314 200h6v9h-6zM303 218h6v9h-6zM336 164h7v10h-7zM348 164h7v10h-7zM336 184h7v10h-7zM348 204h7v10h-7zM373 220h7v9h-7zM386 220h7v9h-7z"/></g>
<g fill="#8e3a34"><path d="M22 330V196h38v134z"/><path d="M13 196q28-9 56 0l-9-17H22z"/><path d="M26 179q15-30 30 0z"/><path d="M39 150h4v14h-4z"/></g><circle cx="41" cy="216" r="13" fill="#ffe2b0"/><path d="M41 208v8l6 4" stroke="#8e3a34" stroke-width="2.8" fill="none"/>
<path d="M0 292q50-14 100 0t100 0 100 0 100 0v38H0z" fill="#5e8246"/>
</svg>`;

/** Panorama pendek di ruang tunggu. */
export const PANORAMA_TUNGGU = `<svg viewBox="0 0 400 172" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<rect width="400" height="172" fill="#f7b27a"/><circle cx="268" cy="96" r="34" fill="#ffe2b0"/>
<path d="M0 134l62-46 40 28 48-52 26 20 30-18 70 68z" fill="#e58d62"/><path d="M150 64l13 10 13-10-4 14h-18z" fill="#ffe2b0"/>
<g fill="#b8553f"><path d="M300 172V92h24v80zM328 172V70h26v102zM358 172v-64h28v64z"/><path d="M328 70l13-20 13 20z"/></g>
<g fill="#ffe2b0"><path d="M305 100h5v7h-5zM314 100h5v7h-5zM305 114h5v7h-5zM333 80h6v8h-6zM343 80h6v8h-6zM333 96h6v8h-6zM343 96h6v8h-6zM364 116h6v8h-6zM374 116h6v8h-6z"/></g>
<g fill="#8e3a34"><path d="M40 172V96h30v76z"/><path d="M34 96q21-6 42 0l-6-12H40z"/><path d="M44 84q11-22 22 0z"/><path d="M55 66v-10" stroke="#8e3a34" stroke-width="3"/></g><circle cx="55" cy="110" r="10" fill="#ffe2b0"/><path d="M55 104v6l5 3" stroke="#8e3a34" stroke-width="2.4" fill="none"/>
<g stroke="#8e3a34" fill="none"><path d="M96 146h180" stroke-width="7"/><path d="M130 146V98h12v48M230 146V98h12v48" stroke-width="6"/><path d="M96 144q22-10 40-44 50 62 100 0 18 34 40 44" stroke-width="3"/><path d="M160 122v22M186 130v14M212 122v22" stroke-width="2"/></g>
<path d="M0 154q50-10 100 0t100 0 100 0 100 0v18H0z" fill="#0d5059"/>
<path transform="translate(70 26)" ${PESAWAT}/>
</svg>`;

/** Guntingan kertas, hanya di layar pemenangnya (9). */
function guntingan(): string {
  const c = ['#d5352f', '#2546a8', '#2f9950', '#fff', '#e86aa6'];
  return Array.from({ length: 34 }, (_, i) => {
    const x = (i * 83) % 396;
    const y = 70 + ((i * 47) % 130);
    return `<g class="kt" style="animation-delay:${(i % 7) * 0.09}s"><rect x="${x}" y="${y}" width="7" height="12" rx="1.5" fill="${c[i % 5]}" transform="rotate(${i * 37} ${x} ${y})"/></g>`;
  }).join('');
}

/** Panorama layar pemenang, dengan guntingan kertas kalau kursi ini yang menang. */
export function panoramaPemenang(menang: boolean): string {
  return `<svg viewBox="0 0 400 264" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<rect width="400" height="264" fill="#f7b27a"/><circle cx="200" cy="150" r="74" fill="#ffe2b0"/>
<path d="M0 206l70-52 44 30 58-56 28 22 34-20 80 60 86-30v104H0z" fill="#e58d62"/>
<g fill="#b8553f"><path d="M286 264V132h28v132zM318 264V104h30v160zM352 264V150h34v114z"/><path d="M318 104l15-24 15 24z"/></g>
<g fill="#8e3a34"><path d="M28 264V140h34v124z"/><path d="M20 140q25-8 50 0l-8-15H28z"/><path d="M32 125q13-26 26 0z"/></g><circle cx="45" cy="158" r="12" fill="#ffe2b0"/><path d="M45 150v8l6 4" stroke="#8e3a34" stroke-width="2.6" fill="none"/>
<path d="M0 222q50-12 100 0t100 0 100 0 100 0v42H0z" fill="#0d5059"/>
${menang ? guntingan() : ''}
</svg>`;
}
