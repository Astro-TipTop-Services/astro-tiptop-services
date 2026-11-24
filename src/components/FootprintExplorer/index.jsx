import React, {useEffect, useMemo, useState} from 'react';
import clsx from 'clsx';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Link from '@docusaurus/Link';
import {parseIniText, numList} from '../FieldGeometryViewer/iniParser';
import {footprint, coverage} from './geometry';
import styles from './styles.module.css';

/*
 * Guide-star footprint explorer: how much of the turbulence seen by a science
 * direction is also seen by the guide stars, layer by layer (cone effect,
 * tomography, MCAO sensing volume). Pure geometry, see geometry.js.
 */

const PRESETS = [
  {file: 'MAVIS.ini', label: 'MAVIS — MCAO, 8 LGS'},
  {file: 'MORFEO.ini', label: 'MORFEO — MCAO, 6 LGS'},
  {file: 'HARMONI_MCAO.ini', label: 'HARMONI — MCAO, 6 LGS'},
  {file: 'GNAO_LTAO.ini', label: 'GNAO — LTAO, 4 LGS'},
  {file: 'MUSE_LTAO.ini', label: 'MUSE — LTAO, 4 LGS'},
  {file: 'ERIS_LGS.ini', label: 'ERIS — SCAO, 1 LGS'},
  {file: 'ERIS.ini', label: 'ERIS — SCAO, 1 NGS'},
];

const H_MAX = 20000; // m, altitude range of the plots

function fmt(v, d = 1) {
  if (v === undefined || v === null || Number.isNaN(v)) return '—';
  return Number(v.toFixed(d)).toString();
}

function readConfig(text) {
  const cfg = parseIniText(text);
  const D = (cfg.telescope && cfg.telescope.TelescopeDiameter) || 8;
  const ho = cfg.sources_HO || {};
  const zh = numList(ho.Zenith ?? [0]) || [0];
  const ah = numList(ho.Azimuth ?? [0]) || [0];
  const height = typeof ho.Height === 'number' ? ho.Height : 0;
  const gs = zh.slice(0, ah.length).map((z, i) => ({zen: z, az: ah[i]}));
  const sc = cfg.sources_science || {};
  const zs = numList(sc.Zenith ?? [0]) || [0];
  const as = numList(sc.Azimuth ?? [0]) || [0];
  const sci = zs.slice(0, as.length).map((z, i) => ({zen: z, az: as[i]}));
  const atm = cfg.atmosphere || {};
  const ch = numList(atm.Cn2Heights) || [];
  const cw = numList(atm.Cn2Weights) || [];
  const layers = ch.map((h, i) => ({h, w: cw[i] ?? 0}));
  return {D, gs, height, sci, layers};
}

export default function FootprintExplorer() {
  const [preset, setPreset] = useState('MAVIS.ini');
  const [conf, setConf] = useState(null);
  const [error, setError] = useState(null);
  const [h, setH] = useState(10000);
  const [sciIdx, setSciIdx] = useState(0);
  const [lgsH, setLgsH] = useState(90000);
  const base = useBaseUrl('/configs/');

  useEffect(() => {
    let off = false;
    setError(null);
    fetch(base + preset)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
      .then((t) => {
        if (off) return;
        const c = readConfig(t);
        setConf(c);
        setLgsH(c.height > 0 ? c.height : 90000);
        // start on the science direction farthest from the axis: the most telling case
        let best = 0;
        c.sci.forEach((s, i) => { if (s.zen > c.sci[best].zen) best = i; });
        setSciIdx(best);
      })
      .catch((e) => { if (!off) setError(`Could not load ${preset} (${e.message}).`); });
    return () => { off = true; };
  }, [preset, base]);

  const isLgs = conf ? conf.height > 0 : false;
  const gs = useMemo(() => (conf ? conf.gs.map((g) => ({...g, height: isLgs ? lgsH : 0})) : []), [conf, isLgs, lgsH]);
  const sci = conf && conf.sci.length ? conf.sci[Math.min(sciIdx, conf.sci.length - 1)] : {zen: 0, az: 0};
  const D = conf ? conf.D : 8;

  const cov = useMemo(() => (conf ? coverage(sci, gs, h, D, 120) : 0), [conf, sci, gs, h, D]);
  const curve = useMemo(() => {
    if (!conf) return [];
    const pts = [];
    for (let k = 0; k <= 80; k++) {
      const hh = (k / 80) * H_MAX;
      pts.push({h: hh, c: coverage(sci, gs, hh, D, 48)});
    }
    return pts;
  }, [conf, sci, gs, D]);

  if (error) return <p className={styles.error}>{error}</p>;
  if (!conf) return <p>Loading…</p>;

  // ---------- top view at altitude h ----------
  const sFp = footprint({...sci, height: 0}, h, D);
  const gFps = gs.map((g) => footprint(g, h, D));
  const all = [sFp, ...gFps.filter(Boolean)];
  const ext = Math.max(...all.map((f) => Math.hypot(f.x, f.y) + f.r)) * 1.08;
  const T = 360, TC = T / 2, k = (TC - 10) / ext;
  const tx = (x) => TC + x * k, ty = (y) => TC - y * k;
  const sensedNone = gFps.every((f) => f === null);

  // ---------- coverage curve ----------
  const CW = 420, CH = 230, padL = 46, padR = 14, padT = 14, padB = 38;
  const cx = (hh) => padL + (hh / H_MAX) * (CW - padL - padR);
  const cy = (c) => padT + (1 - c) * (CH - padT - padB);
  const path = curve.map((p, i) => `${i ? 'L' : 'M'}${cx(p.h).toFixed(1)} ${cy(p.c).toFixed(1)}`).join(' ');
  const maxW = Math.max(0, ...conf.layers.map((l) => l.w));

  // ---------- side view (x-z projection) ----------
  const SW = 420, SH = 260, sPadB = 30, sPadT = 12;
  const beams = [{...sci, height: 0, kind: 'sci'}, ...gs.map((g) => ({...g, kind: 'gs'}))];
  const zTop = H_MAX;
  const edge = (b, z) => {
    const f = footprint(b, Math.min(z, b.height > 0 ? b.height - 1e-6 : z), D);
    return f ? [f.x - f.r, f.x + f.r] : null;
  };
  const xs = beams.flatMap((b) => [edge(b, 0), edge(b, Math.min(zTop, b.height > 0 ? b.height : zTop))].filter(Boolean).flat());
  const xMax = Math.max(...xs.map(Math.abs)) * 1.05;
  const sx = (x) => SW / 2 + (x / xMax) * (SW / 2 - 8);
  const sz = (z) => SH - sPadB - (z / zTop) * (SH - sPadB - sPadT);
  const beamPoly = (b) => {
    const zEnd = b.height > 0 ? Math.min(zTop, b.height) : zTop;
    const n = 12, left = [], right = [];
    for (let i = 0; i <= n; i++) {
      const z = (i / n) * zEnd;
      const e = edge(b, z);
      if (!e) break;
      left.push(`${sx(e[0]).toFixed(1)},${sz(z).toFixed(1)}`);
      right.unshift(`${sx(e[1]).toFixed(1)},${sz(z).toFixed(1)}`);
    }
    return [...left, ...right].join(' ');
  };

  return (
    <div className={styles.explorer}>
      <div className={styles.controls}>
        <label className={styles.field}>
          <span>Configuration</span>
          <select value={preset} onChange={(e) => setPreset(e.target.value)}>
            {PRESETS.map((p) => <option key={p.file} value={p.file}>{p.label}</option>)}
          </select>
        </label>

        <label className={styles.field}>
          <span>Science direction <em>[sources_science]</em></span>
          <select value={sciIdx} onChange={(e) => setSciIdx(Number(e.target.value))}>
            {conf.sci.map((s, i) => (
              <option key={i} value={i}>#{i + 1} — {fmt(s.zen)}″, {fmt(s.az)}°</option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span>Turbulent layer altitude: <strong>{fmt(h / 1000, 2)} km</strong></span>
          <input type="range" min="0" max={H_MAX} step="50" value={h} onChange={(e) => setH(Number(e.target.value))} />
        </label>

        {isLgs ? (
          <label className={styles.field}>
            <span>LGS altitude: <strong>{fmt(lgsH / 1000, 0)} km</strong>{lgsH !== conf.height && <em> (file: {fmt(conf.height / 1000, 0)} km)</em>}</span>
            <input type="range" min="5000" max="100000" step="1000" value={lgsH} onChange={(e) => setLgsH(Number(e.target.value))} />
            <span className={styles.hint}>Lower it to mimic a low-altitude (e.g. Rayleigh) LGS.</span>
          </label>
        ) : (
          <p className={styles.hint}>The HO guide star of this file is a natural guide star (Height = 0): its beam is a cylinder, with no cone effect.</p>
        )}
      </div>

      <div className={styles.views}>
        <figure className={styles.panel}>
          <figcaption>Footprints at {fmt(h / 1000, 2)} km (seen from above)</figcaption>
          <svg viewBox={`0 0 ${T} ${T}`} className={styles.svg} role="img" aria-label="Footprints of the guide stars and of the science direction at the selected altitude">
            <defs>
              <mask id="fp-uncovered">
                <rect x="0" y="0" width={T} height={T} fill="white" />
                {gFps.filter(Boolean).map((f, i) => <circle key={i} cx={tx(f.x)} cy={ty(f.y)} r={f.r * k} fill="black" />)}
              </mask>
            </defs>
            <line x1={TC} y1="6" x2={TC} y2={T - 6} className={styles.axis} />
            <line x1="6" y1={TC} x2={T - 6} y2={TC} className={styles.axis} />
            {gFps.map((f, i) => (f ? <circle key={i} cx={tx(f.x)} cy={ty(f.y)} r={f.r * k} className={styles.gsFp} /> : null))}
            <circle cx={tx(sFp.x)} cy={ty(sFp.y)} r={sFp.r * k} className={styles.uncovered} mask="url(#fp-uncovered)" />
            <circle cx={tx(sFp.x)} cy={ty(sFp.y)} r={sFp.r * k} className={styles.sciFp} />
            <text x={T - 8} y={T - 10} textAnchor="end" className={styles.scaleLabel}>{`width ${fmt((2 * ext), 1)} m`}</text>
          </svg>
          <div className={styles.legend}>
            <span><i className={clsx(styles.sw, styles.swGs)} />{isLgs ? 'LGS' : 'NGS'} footprints</span>
            <span><i className={clsx(styles.sw, styles.swSci)} />Science footprint</span>
            <span><i className={clsx(styles.sw, styles.swUn)} />Not seen by any guide star</span>
          </div>
          <div className={styles.stats}>
            <div className={styles.bigStat}>
              <span className={styles.bigValue}>{sensedNone ? '0' : fmt(cov * 100, 0)} %</span>
              <span className={styles.bigLabel}>of the science footprint seen by the guide stars at {fmt(h / 1000, 2)} km</span>
            </div>
            <dl className={styles.dl}>
              <dt>Telescope diameter</dt><dd>{fmt(D, 1)} m</dd>
              <dt>Guide-star footprint</dt>
              <dd>{sensedNone ? 'layer above the LGS: not sensed' : `${fmt(2 * gFps.find(Boolean).r, 2)} m`}</dd>
              <dt>Science footprint offset</dt><dd>{fmt(Math.hypot(sFp.x, sFp.y), 2)} m</dd>
            </dl>
            {sensedNone && (
              <p className={styles.warn}>
                This layer is above the LGS: it is not sensed at all and stays uncorrected
                (handled this way by P3 since v1.6.4).
              </p>
            )}
          </div>
        </figure>

        <figure className={styles.panel}>
          <figcaption>Coverage of the science footprint vs altitude</figcaption>
          <svg viewBox={`0 0 ${CW} ${CH}`} className={styles.svg} role="img" aria-label="Coverage of the science footprint as a function of altitude">
            {[0, 0.25, 0.5, 0.75, 1].map((c) => (
              <g key={c}>
                <line x1={padL} x2={CW - padR} y1={cy(c)} y2={cy(c)} className={styles.grid} />
                <text x={padL - 6} y={cy(c) + 4} textAnchor="end" className={styles.tick}>{c * 100}%</text>
              </g>
            ))}
            {[0, 5, 10, 15, 20].map((km) => (
              <text key={km} x={cx(km * 1000)} y={CH - padB + 16} textAnchor="middle" className={styles.tick}>{km}</text>
            ))}
            <text x={(padL + CW - padR) / 2} y={CH - 4} textAnchor="middle" className={styles.tick}>altitude (km)</text>
            {conf.layers.filter((l) => l.h <= H_MAX).map((l, i) => (
              <rect key={i} x={cx(l.h) - 2} width="4" y={CH - padB - (maxW ? (l.w / maxW) * 26 : 0)} height={maxW ? (l.w / maxW) * 26 : 0}
                className={styles.layerBar} onClick={() => setH(l.h)}>
                <title>{`Layer at ${fmt(l.h / 1000, 2)} km, Cn² weight ${fmt(l.w, 3)} — click to select`}</title>
              </rect>
            ))}
            {isLgs && lgsH <= H_MAX && (
              <g>
                <line x1={cx(lgsH)} x2={cx(lgsH)} y1={padT} y2={CH - padB} className={styles.lgsLine} />
                <text x={cx(lgsH) - 4} y={padT + 12} textAnchor="end" className={styles.lgsText}>LGS</text>
              </g>
            )}
            <path d={path} className={styles.curve} />
            <line x1={cx(h)} x2={cx(h)} y1={padT} y2={CH - padB} className={styles.cursor} />
            <circle cx={cx(h)} cy={cy(sensedNone ? 0 : cov)} r="4.5" className={styles.cursorDot} />
          </svg>
          <p className={styles.small}>Bars: turbulent layers of the file ([atmosphere] Cn2Heights, height ∝ Cn2Weights). Click a bar to move to that layer.</p>
        </figure>

        <figure className={styles.panel}>
          <figcaption>Beams in a vertical cut (projection on the x axis, not to scale)</figcaption>
          <svg viewBox={`0 0 ${SW} ${SH}`} className={styles.svg} role="img" aria-label="Side view of the guide-star and science beams">
            {beams.slice(1).map((b, i) => <polygon key={i} points={beamPoly(b)} className={styles.gsBeam} />)}
            <polygon points={beamPoly(beams[0])} className={styles.sciBeam} />
            <line x1="6" x2={SW - 6} y1={sz(h)} y2={sz(h)} className={styles.layerLine} />
            <text x={SW - 8} y={sz(h) - 6} textAnchor="end" className={styles.tick}>layer {fmt(h / 1000, 2)} km</text>
            <rect x={sx(-D / 2)} y={SH - sPadB} width={sx(D / 2) - sx(-D / 2)} height="8" rx="2" className={styles.pupil} />
            <text x={SW / 2} y={SH - 6} textAnchor="middle" className={styles.tick}>telescope pupil ({fmt(D, 1)} m)</text>
            {isLgs && lgsH > H_MAX && <text x={SW / 2} y={sPadT + 10} textAnchor="middle" className={styles.tick}>LGS at {fmt(lgsH / 1000, 0)} km ↑</text>}
          </svg>
        </figure>
      </div>

      <p className={styles.note}>
        Pure geometry: altitudes at zenith (the telescope <code>ZenithAngle</code> is not applied), central obstruction
        ignored. The uncovered part of the science footprint is turbulence that the guide stars cannot measure: this is the
        origin of the cone effect and of the reduced sensing volume in MCAO, which P3 models from the same footprint
        geometry. See <Link to="/docs/general/error_breakdown">Error terms coverage</Link>.
      </p>
    </div>
  );
}
