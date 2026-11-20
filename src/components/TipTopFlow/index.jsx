import React, {useState} from 'react';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import styles from './styles.module.css';

/*
 * Interactive diagram: how a TipTop simulation flows from the parameter file
 * to the final PSF. Hover, click or tab onto a block to see what it does.
 * The two modes show when the Low-Order part (MASTSEL) is used.
 */

const SECTIONS = [
  'telescope', 'atmosphere', 'sources_science', 'sources_HO', 'sources_LO',
  'sources_Focus', 'sensor_science', 'sensor_HO', 'sensor_LO', 'sensor_Focus',
  'DM', 'RTC', 'COMPUTATION',
];

const BLOCKS = {
  ini: {
    title: 'Parameter file (.ini or .yml)',
    tag: 'Input',
    role: 'Describes the telescope, the atmosphere, the guide stars, the wavefront sensors, the deformable mirrors and the real-time controller. One file is enough to run a simulation.',
    reads: SECTIONS,
    computes: [
      'Official files are provided for ERIS, HARMONI, MAVIS, MORFEO, METIS, MICADO, SPHERE, SOUL, MUSE and GNAO',
      'Can be generated with the online Input File Generator',
    ],
    link: {to: '/docs/orion/parameterfiles', label: 'Parameter files reference'},
  },
  p3: {
    title: 'P3 — High-Order model',
    tag: 'Fourier domain',
    role: 'Computes the power spectral density (PSD) of the residual phase after AO correction, error term by error term, and turns it into the long-exposure High-Order PSF.',
    reads: ['telescope', 'atmosphere', 'sources_science', 'sources_HO', 'sensor_science', 'sensor_HO', 'DM', 'RTC', 'COMPUTATION'],
    computes: [
      'Fitting, aliasing and noise errors',
      'Spatio-temporal error: servo-lag, tomography, anisoplanatism, LGS cone effect',
      'Chromatism and differential refraction',
    ],
    link: {to: '/docs/general/error_breakdown', label: 'Error terms coverage'},
  },
  mastsel: {
    title: 'MASTSEL — Low-Order model',
    tag: 'Tip-tilt & focus',
    role: 'Computes the residual tip-tilt (and optionally global focus) left by the natural guide stars, and turns it into a jitter kernel. Used only when a [sensor_LO] section is present.',
    reads: ['telescope', 'atmosphere', 'sources_LO', 'sources_Focus', 'sensor_LO', 'sensor_Focus', 'RTC', 'COMPUTATION'],
    computes: [
      'Windshake and vibrations (from a PSD file)',
      'LO tomography / tip-tilt anisoplanatism',
      'NGS measurement noise, using the HO PSFs at the NGS positions',
    ],
    link: {to: '/docs/general/error_breakdown', label: 'Error terms coverage'},
  },
  combine: {
    title: 'TipTop — final PSF',
    tag: 'Orchestration',
    role: 'Runs P3 and MASTSEL, then convolves the High-Order PSF of each science direction with its Low-Order jitter kernel. With NGS-only SCAO, the High-Order PSF is the final PSF.',
    reads: ['sensor_science', 'telescope', 'COMPUTATION'],
    computes: [
      'HO PSF ⊗ LO jitter kernel, for every direction and wavelength',
      'Optional extra jitter, detector pixel response, perfect coronagraph',
    ],
    link: {to: '/docs/general/howdoestiptopwork', label: 'How does TipTop work?'},
  },
  out: {
    title: 'Outputs',
    tag: 'Results',
    role: 'The PSF cube and its metrics, saved to a FITS file or returned in memory for parameter sweeps and services.',
    reads: [],
    computes: [
      'PSF cube for every science direction and wavelength',
      'Strehl ratio, FWHM, encircled or ensquared energy',
      'Radial profiles, PSDs and HO error breakdown (optional)',
    ],
    link: {to: '/docs/orion/howtosetuplaunchfile#simulation_output', label: 'Simulation output'},
  },
};

const MODES = {
  lgs: {label: 'LGS + NGS', hint: 'LGS SCAO, LTAO, MCAO, GLAO'},
  ngs: {label: 'NGS only', hint: 'SCAO with a natural guide star'},
};

function Block({id, x, y, w, h, title, subtitle, selected, dimmed, onSelect}) {
  return (
    <g
      className={clsx(styles.block, selected && styles.blockSelected, dimmed && styles.blockDimmed)}
      role="button"
      tabIndex={dimmed ? -1 : 0}
      aria-pressed={selected}
      aria-label={title}
      onMouseEnter={() => !dimmed && onSelect(id)}
      onFocus={() => onSelect(id)}
      onClick={() => !dimmed && onSelect(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(id); }
      }}>
      <rect x={x} y={y} width={w} height={h} rx="10" className={styles.blockRect} />
      <text x={x + w / 2} y={y + h / 2 - (subtitle ? 6 : -5)} textAnchor="middle" className={styles.blockTitle}>{title}</text>
      {subtitle && (
        <text x={x + w / 2} y={y + h / 2 + 16} textAnchor="middle" className={styles.blockSub}>{subtitle}</text>
      )}
    </g>
  );
}

export default function TipTopFlow({compact = false}) {
  const [selected, setSelected] = useState('p3');
  const [mode, setMode] = useState('lgs');
  const loOn = mode === 'lgs';
  const current = BLOCKS[selected === 'mastsel' && !loOn ? 'p3' : selected];
  const readSet = new Set(current.reads);

  const switchMode = (m) => {
    setMode(m);
    if (m === 'ngs' && selected === 'mastsel') setSelected('p3');
  };

  // geometry (viewBox 960 x 430)
  const iniX = 20, iniY = 20, iniW = 190, rowH = 26;
  const iniH = 44 + SECTIONS.length * rowH;
  const p3 = {x: 300, y: 55, w: 220, h: 72};
  const ms = {x: 300, y: 300, w: 220, h: 72};
  const cb = {x: 600, y: 178, w: 170, h: 72};
  const ot = {x: 820, y: 178, w: 120, h: 72};

  return (
    <div className={clsx(styles.wrapper, compact && styles.compact)}>
      <div className={styles.modeBar} role="group" aria-label="AO configuration">
        <span className={styles.modeLabel}>Guide stars:</span>
        {Object.entries(MODES).map(([k, m]) => (
          <button
            key={k}
            type="button"
            className={clsx(styles.modeBtn, mode === k && styles.modeBtnActive)}
            aria-pressed={mode === k}
            onClick={() => switchMode(k)}>
            {m.label}
            <span className={styles.modeHint}>{m.hint}</span>
          </button>
        ))}
      </div>

      <div className={styles.scroll}>
      <svg viewBox="0 0 960 430" className={styles.svg} role="img"
        aria-label="TipTop pipeline: the parameter file feeds P3 (High-Order PSD) and MASTSEL (Low-Order jitter); TipTop convolves them into the final PSF and its metrics.">
        <defs>
          <marker id="tt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" className={styles.arrowHead} />
          </marker>
        </defs>

        {/* connectors */}
        <g className={styles.edges}>
          <path d={`M${iniX + iniW} ${p3.y + p3.h / 2} H${p3.x}`} markerEnd="url(#tt-arrow)" />
          <path d={`M${iniX + iniW} ${ms.y + ms.h / 2} H${ms.x}`} markerEnd="url(#tt-arrow)"
            className={clsx(!loOn && styles.edgeOff)} />
          <path d={`M${p3.x + p3.w} ${p3.y + p3.h / 2} H${cb.x - 40} V${cb.y + 22} H${cb.x}`} markerEnd="url(#tt-arrow)" />
          <path d={`M${ms.x + ms.w} ${ms.y + ms.h / 2} H${cb.x - 40} V${cb.y + cb.h - 22} H${cb.x}`} markerEnd="url(#tt-arrow)"
            className={clsx(!loOn && styles.edgeOff)} />
          <path d={`M${p3.x + p3.w / 2} ${p3.y + p3.h} V${ms.y}`} markerEnd="url(#tt-arrow)"
            className={clsx(styles.edgeThin, !loOn && styles.edgeOff)} />
          <path d={`M${cb.x + cb.w} ${cb.y + cb.h / 2} H${ot.x}`} markerEnd="url(#tt-arrow)" />
        </g>

        {/* edge labels */}
        <text x={p3.x + p3.w + 8} y={p3.y + p3.h / 2 - 10} textAnchor="start" className={styles.edgeLabel}>HO PSF</text>
        <text x={ms.x + ms.w + 8} y={ms.y + ms.h / 2 + 20} textAnchor="start"
          className={clsx(styles.edgeLabel, !loOn && styles.labelOff)}>LO jitter kernel</text>
        <text x={p3.x + p3.w / 2 + 10} y={(p3.y + p3.h + ms.y) / 2 - 6} className={clsx(styles.edgeLabel, !loOn && styles.labelOff)}>HO PSFs at the</text>
        <text x={p3.x + p3.w / 2 + 10} y={(p3.y + p3.h + ms.y) / 2 + 10} className={clsx(styles.edgeLabel, !loOn && styles.labelOff)}>NGS positions</text>

        {/* parameter file */}
        <g
          className={clsx(styles.block, selected === 'ini' && styles.blockSelected)}
          role="button" tabIndex={0} aria-pressed={selected === 'ini'} aria-label="Parameter file"
          onMouseEnter={() => setSelected('ini')} onFocus={() => setSelected('ini')} onClick={() => setSelected('ini')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected('ini'); } }}>
          <rect x={iniX} y={iniY} width={iniW} height={iniH} rx="10" className={styles.blockRect} />
          <text x={iniX + 16} y={iniY + 28} className={styles.blockTitle} textAnchor="start">params.ini</text>
          {SECTIONS.map((s, i) => {
            const active = readSet.has(s);
            const unused = !loOn && /(_LO|_Focus)$/.test(s);
            return (
              <g key={s}>
                <rect x={iniX + 10} y={iniY + 42 + i * rowH} width={iniW - 20} height={rowH - 4} rx="4"
                  className={clsx(styles.sectionRow, active && selected !== 'ini' && styles.sectionRowActive)} />
                <text x={iniX + 18} y={iniY + 58 + i * rowH}
                  className={clsx(styles.sectionText, unused && styles.labelOff)}>[{s}]</text>
              </g>
            );
          })}
        </g>

        <Block id="p3" {...p3} title="P3" subtitle="High-Order PSD → PSF" selected={selected === 'p3'} onSelect={setSelected} />
        <Block id="mastsel" {...ms} title="MASTSEL" subtitle={loOn ? 'Low-Order jitter' : 'not used'} selected={selected === 'mastsel'} dimmed={!loOn} onSelect={setSelected} />
        <Block id="combine" {...cb} title="TipTop" subtitle={loOn ? 'HO ⊗ LO' : 'HO PSF'} selected={selected === 'combine'} onSelect={setSelected} />
        <Block id="out" {...ot} title="Outputs" subtitle="PSF + metrics" selected={selected === 'out'} onSelect={setSelected} />
      </svg>
      </div>

      <div className={styles.panel} aria-live="polite">
        <div className={styles.panelHead}>
          <h3 className={styles.panelTitle}>{current.title}</h3>
          <span className={styles.panelTag}>{current.tag}</span>
        </div>
        <p className={styles.panelRole}>{current.role}</p>
        <ul className={styles.panelList}>
          {current.computes.map((c) => <li key={c}>{c}</li>)}
        </ul>
        {current.reads.length > 0 && selected !== 'ini' && (
          <p className={styles.panelReads}>
            Reads: {current.reads.map((s) => <code key={s}>[{s}]</code>)}
          </p>
        )}
        <Link to={current.link.to} className={styles.panelLink}>{current.link.label} →</Link>
      </div>
      <p className={styles.help}>Hover or click a block to see what it does. On a small screen, scroll the diagram sideways.</p>
    </div>
  );
}
