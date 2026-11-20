import React, {useEffect, useMemo, useRef, useState} from 'react';
import clsx from 'clsx';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Link from '@docusaurus/Link';
import {parseIniText, numList} from './iniParser';
import styles from './styles.module.css';

/*
 * Field geometry viewer: plots the directions of a TipTop parameter file on the sky
 * with the same convention as tiptop.tiptopUtils.plot_directions:
 *   Zenith  = distance from the pointing direction [arcsec]  -> radius
 *   Azimuth = angle from the x axis, counter-clockwise [deg] -> polar angle
 * The file is read in the browser only: nothing is uploaded.
 */

// Official configurations served by the site (static/configs)
const PRESETS = [
  {file: 'ERIS.ini', label: 'ERIS — SCAO NGS'},
  {file: 'ERIS_LGS.ini', label: 'ERIS — SCAO LGS'},
  {file: 'GNAO_LTAO.ini', label: 'GNAO — LTAO'},
  {file: 'HARMONI_SCAO.ini', label: 'HARMONI — SCAO'},
  {file: 'HARMONI_MCAO.ini', label: 'HARMONI — MCAO'},
  {file: 'MAVIS.ini', label: 'MAVIS — MCAO'},
  {file: 'METIS.ini', label: 'METIS — SCAO'},
  {file: 'MICADO_SCAO.ini', label: 'MICADO — SCAO'},
  {file: 'MORFEO.ini', label: 'MORFEO — MCAO'},
  {file: 'MUSE_LTAO.ini', label: 'MUSE — LTAO'},
  {file: 'SOUL.ini', label: 'SOUL — SCAO'},
  {file: 'SPHERE.ini', label: 'SPHERE — SCAO'},
];

const LAYERS = [
  {id: 'opt', label: 'Optimisation directions', section: '[DM] Optimization…'},
  {id: 'ho', label: 'HO guide stars', section: '[sources_HO]'},
  {id: 'focus', label: 'Focus guide stars', section: '[sources_Focus]'},
  {id: 'lo', label: 'LO guide stars (NGS)', section: '[sources_LO]'},
  {id: 'sci', label: 'Science directions', section: '[sources_science]'},
];

const SIZE = 560;            // svg viewBox side
const C = SIZE / 2;          // centre
const R = C - 46;            // plot radius in px (room for angle labels)

function fmt(v, d = 2) {
  if (v === undefined || v === null || Number.isNaN(v)) return '—';
  return Number(v.toFixed(d)).toString();
}

function niceStep(max) {
  const target = max / 4;
  const p = 10 ** Math.floor(Math.log10(target));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= target) return m * p;
  return 10 * p;
}

// Builds the points and the consistency checks from a parsed file
function analyse(cfg) {
  const checks = [];
  const pts = [];
  const tel = cfg.telescope || {};
  const fov = typeof tel.TechnicalFoV === 'number' ? tel.TechnicalFoV : null;

  const addSection = (sec, layer, extra = () => ({})) => {
    const s = cfg[sec];
    if (!s) return 0;
    const z = s.Zenith === undefined ? [0] : numList(s.Zenith);
    const a = s.Azimuth === undefined ? [0] : numList(s.Azimuth);
    if (!z || !a) {
      checks.push({level: 'error', text: `[${sec}] Zenith / Azimuth are not lists of numbers.`});
      return 0;
    }
    if (z.length !== a.length) {
      checks.push({level: 'error', text: `[${sec}] Zenith has ${z.length} value(s) but Azimuth has ${a.length}: they must have the same length.`});
    }
    const n = Math.min(z.length, a.length);
    for (let i = 0; i < n; i++) pts.push({layer, sec, i, zen: z[i], az: a[i], ...extra(i)});
    return n;
  };

  if (!cfg.sources_science) checks.push({level: 'error', text: 'The [sources_science] section is missing (required by TipTop).'});
  if (!cfg.telescope) checks.push({level: 'error', text: 'The [telescope] section is missing (required by TipTop).'});

  const nSci = addSection('sources_science', 'sci');
  const height = cfg.sources_HO ? cfg.sources_HO.Height : undefined;
  const isLgs = typeof height === 'number' && height > 0;
  const nHo = addSection('sources_HO', 'ho', () => ({lgs: isLgs, height}));

  const photons = cfg.sensor_LO ? numList(cfg.sensor_LO.NumberPhotons) : null;
  const nLo = addSection('sources_LO', 'lo', (i) => ({photons: photons ? photons[i] : undefined}));
  const nFocus = addSection('sources_Focus', 'focus');

  if (cfg.sensor_LO && !cfg.sources_LO) {
    checks.push({level: 'error', text: '[sensor_LO] is present but [sources_LO] is missing: TipTop requires both for the LO loop.'});
  }
  if (cfg.sensor_LO && photons && nLo && photons.length !== nLo) {
    checks.push({level: 'warning', text: `[sensor_LO] NumberPhotons has ${photons.length} value(s) for ${nLo} LO star(s): one value per star is expected.`});
  }

  const dm = cfg.DM || {};
  if (dm.OptimizationZenith !== undefined || dm.OptimizationAzimuth !== undefined) {
    const oz = numList(dm.OptimizationZenith ?? [0]);
    const oa = numList(dm.OptimizationAzimuth ?? [0]);
    const ow = dm.OptimizationWeight === undefined ? null : numList(dm.OptimizationWeight);
    if (!oz || !oa) {
      checks.push({level: 'error', text: '[DM] OptimizationZenith / OptimizationAzimuth are not lists of numbers.'});
    } else {
      if (oz.length !== oa.length || (ow && ow.length !== oz.length)) {
        checks.push({level: 'error', text: `[DM] OptimizationZenith (${oz.length}), OptimizationAzimuth (${oa.length})${ow ? ` and OptimizationWeight (${ow.length})` : ''} must have the same length.`});
      }
      const n = Math.min(oz.length, oa.length);
      for (let i = 0; i < n; i++) pts.push({layer: 'opt', sec: 'DM', i, zen: oz[i], az: oa[i], weight: ow ? ow[i] : undefined});
    }
  }

  if (fov !== null) {
    const out = pts.filter((p) => (p.layer === 'lo' || p.layer === 'focus') && p.zen > fov / 2 + 1e-9);
    if (out.length) {
      checks.push({level: 'info', text: `${out.length} LO/Focus star(s) lie outside the technical field of view (TechnicalFoV = ${fmt(fov)}″, radius ${fmt(fov / 2)}″).`});
    }
  }

  return {
    pts, checks, fov,
    counts: {sci: nSci, ho: nHo, lo: nLo, focus: nFocus, opt: pts.filter((p) => p.layer === 'opt').length},
    isLgs, height,
  };
}

function Marker({p, x, y, active}) {
  const cls = clsx(styles.marker, styles[`m_${p.layer}`], active && styles.markerActive);
  if (p.layer === 'sci') {
    const r = 9, ri = 3.8;
    const pts = Array.from({length: 10}, (_, k) => {
      const ang = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? ri : r;
      return `${x + rr * Math.cos(ang)},${y + rr * Math.sin(ang)}`;
    }).join(' ');
    return <polygon points={pts} className={cls} />;
  }
  if (p.layer === 'ho') {
    const s = 10;
    return <polygon points={`${x},${y - s} ${x + s},${y} ${x},${y + s} ${x - s},${y}`} className={clsx(cls, !p.lgs && styles.hoNgs)} />;
  }
  if (p.layer === 'lo') {
    const s = 9;
    return <polygon points={`${x},${y - s} ${x + s * 0.95},${y + s * 0.7} ${x - s * 0.95},${y + s * 0.7}`} className={cls} />;
  }
  if (p.layer === 'focus') return <rect x={x - 6} y={y - 6} width="12" height="12" className={cls} />;
  // optimisation direction: cross, size grows with the weight
  const s = 4 + Math.min(4, (p.wScaled || 0) * 4);
  return (
    <g className={cls}>
      <line x1={x - s} y1={y} x2={x + s} y2={y} />
      <line x1={x} y1={y - s} x2={x} y2={y + s} />
    </g>
  );
}

export default function FieldGeometryViewer() {
  const [source, setSource] = useState('preset');      // 'preset' | 'custom'
  const [preset, setPreset] = useState('MAVIS.ini');
  const [presetText, setPresetText] = useState('');
  const [customText, setCustomText] = useState('');
  const [loadError, setLoadError] = useState(null);
  const [visible, setVisible] = useState({sci: true, ho: true, lo: true, focus: true, opt: true});
  const [showFov, setShowFov] = useState(true);
  const [hover, setHover] = useState(null);
  const svgRef = useRef(null);
  const configsBase = useBaseUrl('/configs/');

  useEffect(() => {
    if (source !== 'preset') return;
    let cancelled = false;
    setLoadError(null);
    fetch(configsBase + preset)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
      .then((t) => { if (!cancelled) setPresetText(t); })
      .catch((e) => { if (!cancelled) { setPresetText(''); setLoadError(`Could not load ${preset} (${e.message}).`); } });
    return () => { cancelled = true; };
  }, [preset, source, configsBase]);

  const text = source === 'preset' ? presetText : customText;
  const result = useMemo(() => (text.trim() ? analyse(parseIniText(text)) : null), [text]);

  const onFile = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => { setCustomText(String(reader.result)); setSource('custom'); };
    reader.readAsText(f);
    e.target.value = '';
  };

  // scale
  const shown = result ? result.pts.filter((p) => visible[p.layer]) : [];
  let maxR = Math.max(0, ...shown.map((p) => p.zen));
  if (result && showFov && result.fov) maxR = Math.max(maxR, result.fov / 2);
  if (maxR <= 0) maxR = 5;
  const step = niceStep(maxR * 1.08);
  const rMax = Math.ceil((maxR * 1.08) / step) * step;
  const k = R / rMax;
  const toXY = (zen, az) => {
    const t = (az * Math.PI) / 180;
    return [C + zen * k * Math.cos(t), C - zen * k * Math.sin(t)];
  };

  const maxW = result ? Math.max(0, ...result.pts.filter((p) => p.layer === 'opt' && p.weight !== undefined).map((p) => p.weight)) : 0;
  const drawOrder = ['opt', 'ho', 'focus', 'lo', 'sci'];
  const ordered = shown
    .map((p) => ({...p, wScaled: maxW > 0 && p.weight !== undefined ? p.weight / maxW : 0}))
    .sort((a, b) => drawOrder.indexOf(a.layer) - drawOrder.indexOf(b.layer));

  // hover: every point within 12 px of the cursor (several sources can share a position)
  const onMove = (e) => {
    if (!svgRef.current || !result) return;
    const box = svgRef.current.getBoundingClientRect();
    const sx = ((e.clientX - box.left) / box.width) * SIZE;
    const sy = ((e.clientY - box.top) / box.height) * SIZE;
    const near = ordered.filter((p) => {
      const [x, y] = toXY(p.zen, p.az);
      return Math.hypot(x - sx, y - sy) < 12;
    });
    setHover(near.length ? {pts: near, x: sx, y: sy} : null);
  };

  const rings = [];
  for (let r = step; r <= rMax + 1e-9; r += step) rings.push(r);
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315];

  const layerLabel = (id) => {
    if (id === 'ho' && result) return result.counts.ho ? (result.isLgs ? `HO guide stars — LGS (${fmt(result.height / 1000, 1)} km)` : 'HO guide stars — NGS') : 'HO guide stars';
    return LAYERS.find((l) => l.id === id).label;
  };

  return (
    <div className={styles.viewer}>
      <div className={styles.controls}>
        <div className={styles.sourceTabs} role="tablist" aria-label="Parameter file">
          <button type="button" role="tab" aria-selected={source === 'preset'} className={clsx(styles.tab, source === 'preset' && styles.tabActive)} onClick={() => setSource('preset')}>
            Official instrument
          </button>
          <button type="button" role="tab" aria-selected={source === 'custom'} className={clsx(styles.tab, source === 'custom' && styles.tabActive)} onClick={() => setSource('custom')}>
            Your own .ini file
          </button>
        </div>

        {source === 'preset' ? (
          <label className={styles.field}>
            <span>Configuration</span>
            <select value={preset} onChange={(e) => setPreset(e.target.value)}>
              {PRESETS.map((p) => <option key={p.file} value={p.file}>{p.label}</option>)}
            </select>
          </label>
        ) : (
          <div className={styles.custom}>
            <label className={styles.fileBtn}>
              <input type="file" accept=".ini,.txt" onChange={onFile} />
              Open a .ini file…
            </label>
            <span className={styles.or}>or paste its content:</span>
            <textarea
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder={'[sources_science]\nZenith = [0.0, 10.0]\nAzimuth = [0.0, 45.0]\n...'}
              spellCheck={false}
              rows={7}
            />
            <span className={styles.privacy}>Your file is read in your browser only: it is not uploaded anywhere.</span>
          </div>
        )}

        <fieldset className={styles.legend}>
          <legend>Show</legend>
          {LAYERS.slice().reverse().map((l) => {
            const n = result ? result.counts[l.id] : 0;
            return (
              <label key={l.id} className={clsx(styles.legendItem, !n && styles.legendEmpty)}>
                <input type="checkbox" checked={visible[l.id]} disabled={!n} onChange={() => setVisible({...visible, [l.id]: !visible[l.id]})} />
                <svg width="22" height="22" viewBox="-11 -11 22 22" aria-hidden="true">
                  <Marker p={{layer: l.id, lgs: result ? result.isLgs : true, wScaled: 0.6}} x={0} y={0} />
                </svg>
                <span className={styles.legendText}>
                  {layerLabel(l.id)}
                  <span className={styles.legendMeta}>{l.section} · {n}</span>
                </span>
              </label>
            );
          })}
          <label className={clsx(styles.legendItem, !(result && result.fov) && styles.legendEmpty)}>
            <input type="checkbox" checked={showFov} disabled={!(result && result.fov)} onChange={() => setShowFov(!showFov)} />
            <svg width="22" height="22" viewBox="-11 -11 22 22" aria-hidden="true"><circle r="8" className={styles.fovIcon} /></svg>
            <span className={styles.legendText}>
              Technical field of view
              <span className={styles.legendMeta}>[telescope] TechnicalFoV · {result && result.fov ? `${fmt(result.fov)}″` : '—'}</span>
            </span>
          </label>
        </fieldset>
      </div>

      <div className={styles.plotCol}>
        {loadError && <p className={styles.error}>{loadError}</p>}
        <div className={styles.plotWrap}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className={styles.plot}
            role="img"
            aria-label="Polar plot of the directions defined in the parameter file"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}>
            <circle cx={C} cy={C} r={R} className={styles.disk} />
            {showFov && result && result.fov ? <circle cx={C} cy={C} r={(result.fov / 2) * k} className={styles.fov} /> : null}
            {rings.map((r) => <circle key={r} cx={C} cy={C} r={r * k} className={styles.ring} />)}
            {spokes.map((a) => {
              const [x, y] = toXY(rMax, a);
              const [lx, ly] = toXY(rMax * 1.11, a);
              return (
                <g key={a}>
                  <line x1={C} y1={C} x2={x} y2={y} className={styles.spoke} />
                  <text x={lx} y={ly + 4} textAnchor="middle" className={styles.angleLabel}>{a}°</text>
                </g>
              );
            })}
            {rings.map((r) => {
              const [x, y] = toXY(r, 0);
              return <text key={`l${r}`} x={x - 3} y={y + 14} textAnchor="end" className={styles.ringLabel}>{fmt(r, 1)}″</text>;
            })}
            {ordered.map((p) => {
              const [x, y] = toXY(p.zen, p.az);
              const active = hover && hover.pts.some((h) => h.layer === p.layer && h.i === p.i);
              return <Marker key={`${p.layer}${p.i}`} p={p} x={x} y={y} active={active} />;
            })}
          </svg>

          {hover && (
            <div
              className={styles.tooltip}
              style={{left: `${(hover.x / SIZE) * 100}%`, top: `${(hover.y / SIZE) * 100}%`}}>
              {hover.pts.map((p) => {
                const t = (p.az * Math.PI) / 180;
                return (
                  <div key={`${p.layer}${p.i}`} className={styles.tipRow}>
                    <strong>{p.layer === 'opt' ? 'Optimisation' : layerLabel(p.layer).split(' —')[0].replace(' directions', '')} #{p.i + 1}</strong>
                    <span>Zenith {fmt(p.zen)}″ · Azimuth {fmt(p.az)}°</span>
                    <span className={styles.tipMeta}>
                      x = {fmt(p.zen * Math.cos(t))}″, y = {fmt(p.zen * Math.sin(t))}″
                      {p.photons !== undefined ? ` · ${fmt(p.photons, 1)} ph/frame/subap.` : ''}
                      {p.weight !== undefined ? ` · weight ${fmt(p.weight)}` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <p className={styles.caption}>
          Radius: <code>Zenith</code> in arcsec. Angle: <code>Azimuth</code> in degrees, from the x axis, counter-clockwise
          (same convention as <code>tiptopUtils.plot_directions</code>). See{' '}
          <Link to="/docs/orion/parameterfiles#ZA_schemes">Zenith and Azimuth explained</Link>.
          {result && result.fov ? ' Untick the technical field of view to zoom on the directions.' : ''}
        </p>

        {result && (
          <div className={styles.checks}>
            <h3 className={styles.checksTitle}>File checks</h3>
            {result.checks.length === 0 ? (
              <p className={clsx(styles.check, styles.check_ok)}>No inconsistency found in the directions of this file.</p>
            ) : (
              result.checks.map((c, i) => (
                <p key={i} className={clsx(styles.check, styles[`check_${c.level}`])}>{c.text}</p>
              ))
            )}
          </div>
        )}

      </div>
    </div>
  );
}
