/*
 * Pure geometry of the guide-star beams (no AO model):
 *   - a source at angle (zenith z [arcsec], azimuth a [deg]) crosses a layer at
 *     altitude h [m] at the centre  h * z * (cos a, sin a)  [m];
 *   - an NGS (height 0 = infinity) footprint is the full pupil: diameter D;
 *   - an LGS at altitude H has a cone: diameter D * (1 - h/H) for h < H, and the
 *     layers at or above H are not seen by that LGS at all.
 * Altitudes are taken at zenith; the central obstruction is ignored.
 */
export const ARCSEC = Math.PI / 180 / 3600;

export function footprint(src, h, D) {
  const H = src.height || 0;
  if (H > 0 && h >= H) return null; // layer above the LGS: not sensed
  const t = (src.az * Math.PI) / 180;
  const off = h * src.zen * ARCSEC;
  return {x: off * Math.cos(t), y: off * Math.sin(t), r: (D / 2) * (H > 0 ? 1 - h / H : 1)};
}

// Fraction of the science footprint seen by at least one guide-star footprint,
// estimated on an n x n grid of points inside the science disk.
export function coverage(sci, gsList, h, D, n = 64) {
  const s = footprint({...sci, height: 0}, h, D);
  const fps = gsList.map((g) => footprint(g, h, D)).filter(Boolean);
  if (!fps.length) return 0;
  let inside = 0, seen = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const u = ((i + 0.5) / n) * 2 - 1, v = ((j + 0.5) / n) * 2 - 1;
      if (u * u + v * v > 1) continue;
      inside++;
      const px = s.x + u * s.r, py = s.y + v * s.r;
      if (fps.some((f) => (px - f.x) ** 2 + (py - f.y) ** 2 <= f.r * f.r)) seen++;
    }
  }
  return inside ? seen / inside : 0;
}
