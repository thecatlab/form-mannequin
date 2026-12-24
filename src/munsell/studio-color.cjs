// Color calculations from thecatlab/shade-studio at 4415033.
const ShadeMunsell = require('./munsell.cjs');

const wrapHue = hue => ((hue % 360) + 360) % 360;
const hueDelta = (from, to) => wrapHue(to - from + 180) - 180;
const mix = (from, to, amount) => from + (to - from) * amount;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function smoothstep(start, end, value) {
  const t = clamp((value - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
}

function hueShift(hue, target, fraction, limit) {
  const delta = hueDelta(hue, target);
  // Fade the shift near the opposite hue, where the shortest direction flips.
  return clamp(delta * fraction, -limit, limit) * (1 - smoothstep(145, 180, Math.abs(delta)));
}

function normalizeHex(input) {
  const raw = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(raw)) return '#' + [...raw].map(char => char + char).join('').toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(raw)) return '#' + raw.toUpperCase();
  return null;
}

function hexToRgb(hex) {
  return [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16) / 255);
}

function rgbToHex(rgb) {
  return '#' + rgb.map(channel => Math.round(channel * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function rgbToHsv([r, g, b]) {
  const v = Math.max(r, g, b);
  const chroma = v - Math.min(r, g, b);
  if (!chroma) return { h: 0, s: 0, v };
  let sector;
  if (v === r) sector = (g - b) / chroma;
  else if (v === g) sector = 2 + (b - r) / chroma;
  else sector = 4 + (r - g) / chroma;
  return { h: wrapHue(sector * 60), s: chroma / v, v };
}

function hsvToRgb({ h, s, v }) {
  const hue = wrapHue(h) / 60;
  const chroma = v * s;
  const x = chroma * (1 - Math.abs(hue % 2 - 1));
  const sectors = [[chroma, x, 0], [x, chroma, 0], [0, chroma, x], [0, x, chroma], [x, 0, chroma], [chroma, 0, x]];
  return sectors[Math.floor(hue)].map(channel => channel + v - chroma);
}

const harmonyOffsets = {
  analogous: [-30, -15, 0, 15, 30],
  complementary: [0, 180],
  'split-complementary': [0, 150, 210],
  triadic: [0, 120, 240],
  tetradic: [0, 60, 180, 240],
  square: [0, 90, 180, 270]
};

function buildHarmony(midtone, mode) {
  const { h, s, v } = midtone;
  const colors = mode === 'monochromatic'
    ? [
        { h, s: s * 0.46, v: mix(v, 1, 0.63) },
        { h, s: s * 0.72, v: mix(v, 1, 0.34) },
        midtone,
        { h, s, v: v * 0.78 },
        { h, s, v: v * 0.54 }
      ]
    : harmonyOffsets[mode].map(offset => ({ h: h + offset, s, v }));
  return [...new Set(colors.map(color => rgbToHex(hsvToRgb(color))))];
}

function linearize(channel) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function encodeSrgb(channel) {
  return channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055;
}

function luminance(rgb) {
  const [r, g, b] = rgb.map(linearize);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function tintNeutral(hsv, tint, amount) {
  if (amount === 0) return hsv;
  const source = hsvToRgb({ ...hsv, v: 1 });
  const target = hsvToRgb({ ...tint, v: 1 });
  const blend = source.map((channel, index) => mix(channel, target[index], amount));
  return { ...rgbToHsv(blend), v: hsv.v };
}

function shadeWithinLuminance(hsv, ceiling) {
  const shade = rgbToHex(hsvToRgb(hsv));
  if (luminance(hexToRgb(shade)) <= ceiling) return shade;
  let low = 0;
  let high = hsv.v;
  for (let step = 0; step < 12; step++) {
    const value = (low + high) / 2;
    const sample = rgbToHex(hsvToRgb({ ...hsv, v: value }));
    if (luminance(hexToRgb(sample)) <= ceiling) low = value;
    else high = value;
  }
  return rgbToHex(hsvToRgb({ ...hsv, v: low }));
}

function liftHighlight(hsv, floor) {
  const rgb = hsvToRgb(hsv);
  const hex = rgbToHex(rgb);
  if (luminance(hexToRgb(hex)) >= floor) return hex;
  // Use the least white needed to preserve the visible light-to-dark order.
  let low = 0;
  let high = 1;
  for (let step = 0; step < 12; step++) {
    const amount = (low + high) / 2;
    const sample = rgbToHex(rgb.map(channel => mix(channel, 1, amount)));
    if (luminance(hexToRgb(sample)) < floor) low = amount;
    else high = amount;
  }
  return rgbToHex(rgb.map(channel => mix(channel, 1, high)));
}

function warmYellowWeight({ h, s, v }) {
  return (1 - smoothstep(10, 27, Math.abs(hueDelta(50, h))))
    * smoothstep(0.52, 0.78, v) * smoothstep(0.28, 0.65, s);
}

function buildRamp(midtone) {
  const mid = rgbToHex(hsvToRgb(midtone));
  const midLuminance = luminance(hexToRgb(mid));
  const { h, s, v } = midtone;
  const yellow = warmYellowWeight(midtone);
  const neutral = 1 - smoothstep(0.015, 0.17, s);

  const highlightHue = h + mix(hueShift(h, 52, 0.20, 17), hueDelta(h, 49) * 0.25, yellow);
  const highlightHsv = tintNeutral({
    h: highlightHue,
    s: s * mix(0.57, 0.37, yellow),
    v: mix(v, 1, mix(0.32, 0.55, yellow))
  }, { h: 43, s: 0.07 * (1 - v) }, neutral);
  const highlight = liftHighlight(highlightHsv, mix(midLuminance, 1, 0.16));

  const shadow = (deep, ceiling) => {
    const coolShift = hueShift(h, 255, deep ? 0.36 : 0.20, deep ? 38 : 25);
    const amberShift = hueDelta(h, deep ? 22 : 36) * (deep ? 0.95 : 0.86);
    const shadowHsv = tintNeutral({
      h: h + mix(coolShift, amberShift, yellow),
      s: Math.min(0.99, s + mix(deep ? 0.08 : 0.04, deep ? 0.12 : 0.10, yellow)),
      v: v * (deep ? 0.56 : 0.80)
    }, { h: 238, s: deep ? 0.18 : 0.09 }, neutral);
    return shadeWithinLuminance(shadowHsv, ceiling);
  };
  const light = shadow(false, midLuminance * 0.78);
  const dark = shadow(true, luminance(hexToRgb(light)) * 0.72);
  return { highlight, mid, light, dark };
}

function applySpacing(ramp, spacing, shades) {
  const showLight = shades >= 4;
  const showSoft = shades === 5;
  if (!showSoft && spacing.highlight === 1 && spacing.dark === 1 && (!showLight || spacing.light === 1)) return ramp;

  // Place the stops by lightness, then follow the original ramp through those stops.
  const stops = ['#FFFFFF', ramp.highlight, ramp.mid, ramp.light, ramp.dark, '#000000'].map(hex => {
    const rgb = hexToRgb(hex);
    const y = luminance(rgb);
    return { rgb, y, level: Math.cbrt(y), hex };
  });
  const [, baseHighlight, baseMid, baseLight, baseDark] = stops;
  const highlightGap = (baseHighlight.level - baseMid.level) / (showSoft ? 2 : 1);
  const softLevel = baseMid.level + (showSoft ? highlightGap * spacing.soft : 0);
  const highlightLevel = softLevel + highlightGap * spacing.highlight;
  const lightLevel = Math.max(0, baseMid.level - (baseMid.level - baseLight.level) * spacing.light);
  const darkAnchor = showLight ? lightLevel : baseMid.level;
  const darkGap = (showLight ? baseLight.level : baseMid.level) - baseDark.level;

  function sample(level) {
    const bounded = clamp(level, 0, 1);
    const index = stops.findIndex(stop => stop.level <= bounded);
    const lower = stops[index];
    if (lower.level === bounded) return lower.hex;
    const upper = stops[index - 1];
    const fraction = (bounded ** 3 - lower.y) / (upper.y - lower.y);
    const color = lower.rgb.map((channel, i) => encodeSrgb(mix(linearize(channel), linearize(upper.rgb[i]), fraction)));
    return rgbToHex(color);
  }

  function limitShadow(hex, lighterHex) {
    const ceiling = luminance(hexToRgb(lighterHex));
    if (luminance(hexToRgb(hex)) <= ceiling) return hex;
    return shadeWithinLuminance(rgbToHsv(hexToRgb(hex)), ceiling);
  }

  function limitHighlight(hex, darkerHex) {
    return luminance(hexToRgb(hex)) < luminance(hexToRgb(darkerHex)) ? darkerHex : hex;
  }

  const soft = showSoft && spacing.soft !== 0 ? limitHighlight(sample(softLevel), ramp.mid) : ramp.mid;
  const highlight = spacing.highlight === 0 ? soft : limitHighlight(sample(highlightLevel), soft);
  const light = spacing.light === 0 ? ramp.mid : limitShadow(sample(lightLevel), ramp.mid);
  const darkParent = showLight ? light : ramp.mid;
  const dark = spacing.dark === 0 ? darkParent
    : limitShadow(sample(darkAnchor - darkGap * spacing.dark), darkParent);
  return {
    ...ramp,
    highlight,
    soft,
    light,
    dark
  };
}

function readMunsell(hex, neutralHue = 25) {
  const [r, g, b] = hexToRgb(hex).map(channel => channel * 255);
  const hvc = ShadeMunsell.rgb255ToMhvc(r, g, b);
  return r === g && g === b ? [neutralHue, hvc[1], 0] : hvc;
}

function fitMunsell([h, v, c]) {
  if (v === 0 || v === 10) {
    return { hex: v === 0 ? '#000000' : '#FFFFFF', hvc: [h, v, 0], limited: c > 0 };
  }
  const inGamut = rgb => rgb.every(channel => channel >= -0.00015 && channel <= 1.00015);
  let rgb = ShadeMunsell.mhvcToLinearRgb(h, v, c);
  let effectiveChroma = c;
  const limited = !inGamut(rgb);
  if (limited) {
    let high = c;
    effectiveChroma = 0;
    for (let step = 0; step < 16; step++) {
      const candidate = (effectiveChroma + high) / 2;
      if (inGamut(ShadeMunsell.mhvcToLinearRgb(h, v, candidate))) effectiveChroma = candidate;
      else high = candidate;
    }
    rgb = ShadeMunsell.mhvcToLinearRgb(h, v, effectiveChroma);
  }
  return {
    hex: rgbToHex(rgb.map(channel => encodeSrgb(clamp(channel, 0, 1)))),
    hvc: [h, v, effectiveChroma],
    limited
  };
}

function munsellHueShift(from, to, fraction, max) {
  return hueShift(from * 3.6, to * 3.6, fraction, max * 3.6) / 3.6;
}

function buildMunsellRamp(midtone, base, gaps, count, edits, lockHue) {
  const [h, v, c] = base.hvc;
  const yellow = warmYellowWeight(midtone);
  const warmLight = munsellHueShift(h, 25, 0.20, 5);
  const lightShadow = mix(munsellHueShift(h, 75, 0.20, 7), munsellHueShift(h, 18, 0.86, 12), yellow);
  const darkShadow = mix(munsellHueShift(h, 75, 0.36, 10), munsellHueShift(h, 13, 0.95, 18), yellow);
  const colors = { mid: base.hex };
  const points = { mid: { hex: base.hex, hvc: base.hvc, target: base.hvc } };
  const valueLimits = [];

  function placeShades(stops, direction) {
    const total = stops.reduce((sum, [key, gap]) => sum + gap * gaps[key], 0);
    const room = 0.9 * (direction > 0 ? 10 - v : v);
    // Compress gaps together near the endpoints so automatic shades retain some color.
    const scale = total > room ? room / total : 1;
    let parent = points.mid;
    for (const [key, gap, drift, chroma] of stops) {
      const parentValue = parent.hvc[1];
      const edit = edits[key] ?? {};
      const requestedValue = edit.v ?? parentValue + direction * gap * gaps[key] * scale;
      const value = direction > 0 ? clamp(requestedValue, parentValue, 10) : clamp(requestedValue, 0, parentValue);
      if (edit.v != null && edit.v !== value) valueLimits.push(key);
      const hue = lockHue ? h : (edit.h ?? (h + drift + 100) % 100);
      const target = [hue, value, edit.c ?? c * chroma];
      const sameAsParent = gaps[key] === 0 && !Object.keys(edit).length;
      const fitted = sameAsParent ? { ...parent, limited: false } : fitMunsell(target);
      parent = points[key] = { ...fitted, target: sameAsParent ? fitted.hvc : target };
      colors[key] = fitted.hex;
    }
  }

  placeShades(count === 5
    ? [['soft', 0.75, warmLight * 0.55, 0.75], ['highlight', 0.75, warmLight, 0.5]]
    : [['highlight', 1.5, warmLight, 0.5]], 1);
  placeShades(count >= 4
    ? [['light', 1.25, lightShadow, mix(0.9, 1.05, yellow)], ['dark', 1.25, darkShadow, mix(0.65, 0.85, yellow)]]
    : [['dark', 2.5, darkShadow, mix(0.65, 0.85, yellow)]], -1);
  return { colors, points, valueLimits };
}

function munsellHue(hue) {
  return ShadeMunsell.mhvcToMunsell(hue, 5, 4, 2).split(' ')[0];
}

function munsellNotation([h, v, c]) {
  return c < 0.005 ? `N ${v.toFixed(2)}` : `${munsellHue(h)} ${v.toFixed(2)}/${c.toFixed(2)}`;
}

module.exports = {
  normalizeHex, hexToRgb, rgbToHex, rgbToHsv, mix, hueDelta, linearize, encodeSrgb,
  luminance, buildHarmony, harmonyOffsets, buildRamp, applySpacing, readMunsell,
  buildMunsellRamp, fitMunsell, munsellNotation
};
