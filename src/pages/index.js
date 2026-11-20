import React, {useState} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {usePluginData} from '@docusaurus/useGlobalData';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './index.module.css';

const INSTALL_CMD = 'pip install astro-tiptop';

const AO_MODES = [
  {
    id: 'scao',
    name: 'SCAO',
    full: 'Single-Conjugate AO',
    text: 'One guide star (NGS or LGS) and one deformable mirror: best correction close to the guide star.',
  },
  {
    id: 'ltao',
    name: 'LTAO',
    full: 'Laser-Tomographic AO',
    text: 'Several laser guide stars and tomography to correct one direction, reducing the cone effect of a single LGS.',
  },
  {
    id: 'mcao',
    name: 'MCAO',
    full: 'Multi-Conjugate AO',
    text: 'Several guide stars and several deformable mirrors conjugated at different altitudes: uniform correction over a wide field.',
  },
  {
    id: 'glao',
    name: 'GLAO',
    full: 'Ground-Layer AO',
    text: 'Correction of the turbulence close to the ground: a moderate but uniform improvement over a very wide field.',
  },
];

// Instruments with a ready-to-use configuration (see "Available AO instruments")
const INSTRUMENTS = [
  {name: 'ERIS', anchor: 'eris', modes: ['SCAO']},
  {name: 'GNAO', anchor: 'gnao', modes: ['LTAO', 'GLAO']},
  {name: 'HARMONI', anchor: 'harmoni', modes: ['SCAO', 'MCAO']},
  {name: 'MAVIS', anchor: 'mavis', modes: ['MCAO']},
  {name: 'METIS', anchor: 'metis', modes: ['SCAO']},
  {name: 'MICADO', anchor: 'micado', modes: ['SCAO']},
  {name: 'MORFEO', anchor: 'morfeo', modes: ['MCAO']},
  {name: 'MUSE', anchor: 'muse', modes: ['LTAO', 'GLAO']},
  {name: 'SOUL', anchor: 'soul', modes: ['SCAO']},
  {name: 'SPHERE', anchor: 'sphere', modes: ['SCAO']},
];

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[m - 1]} ${d}, ${y}`;
}

function InstallBox() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_CMD);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      // clipboard not available (old browser, http): the command stays selectable
    }
  };
  return (
    <div className={styles.install}>
      <code className={styles.installCmd}>
        <span className={styles.prompt} aria-hidden="true">$</span> {INSTALL_CMD}
      </code>
      <button type="button" className={styles.copyBtn} onClick={copy} aria-label="Copy the install command">
        {copied ? 'Copied ✓' : 'Copy'}
      </button>
    </div>
  );
}

function HomepageHeader({release}) {
  return (
    <header className={clsx('hero hero--primary', styles.heroBanner)}>
      <div className="container">
        {release && (
          <Link to={release.permalink} className={styles.releaseBadge}>
            <span className={styles.releaseNew}>New</span>
            TipTop v{release.version} is out — see what changed →
          </Link>
        )}
        <Heading as="h1" className={clsx('hero__title', styles.heroTitle)}>
          Astro-TipTop Services
        </Heading>
        <p className={clsx('hero__subtitle', styles.heroSubtitle)}>
          Analytical AO PSF modelling, documentation, tutorials, and interactive services
        </p>
        <div className={styles.buttons}>
          <Link className="button button--secondary button--lg" to="/docs/general/installation">
            Get started
          </Link>
          <Link className="button button--secondary button--lg" to="/docs/orion/usage">
            Quickstart tutorial
          </Link>
          <Link className="button button--secondary button--lg" to="/docs/general/whatistiptop">
            What is TipTop?
          </Link>
        </div>
        <InstallBox />
      </div>
    </header>
  );
}

function Welcome() {
  return (
    <section className={styles.introSection}>
      <div className="container">
        <Heading as="h2" className={styles.introTitle}>
          Welcome to Astro-TipTop Services
        </Heading>
        <p className={styles.introText}>
          <strong>Astro-TipTop Services</strong> is the documentation and community platform
          for the <strong><a href="https://doi.org/10.48550/arXiv.2101.06486" target="_blank" rel="noopener noreferrer">TipTop</a></strong> ecosystem.
          TipTop is an analytical framework for adaptive-optics (AO) PSF modelling, originally
          developed for fast AO PSF prediction and now supporting a broader range of scientific
          and operational applications.
        </p>
        <div className="text--center">
          <img src={useBaseUrl('img/logo_astro_tiptop.png')} alt="Astro-TipTop logo" className={styles.introLogo} />
        </div>
        <p className={styles.introText}>
          The platform provides access to installation guides, tutorials, validated instrument
          configurations, interactive tools, and documentation for applications such as AO PSF
          simulation, guide-star selection, observation preparation, PSF reconstruction, and
          data analysis.
        </p>
      </div>
    </section>
  );
}

function Coverage() {
  return (
    <section className={styles.section}>
      <div className="container">
        <Heading as="h2" className={styles.sectionTitle}>What TipTop covers</Heading>
        <p className={styles.sectionLead}>
          All the main AO observing modes, with Shack–Hartmann or Pyramid wavefront sensors,
          natural or laser guide stars, and any number of deformable mirrors.
        </p>
        <div className={styles.modes}>
          {AO_MODES.map((m) => (
            <div key={m.id} className={clsx(styles.modeCard, styles[`mode_${m.id}`])}>
              <div className={styles.modeName}>{m.name}</div>
              <div className={styles.modeFull}>{m.full}</div>
              <p className={styles.modeText}>{m.text}</p>
            </div>
          ))}
        </div>
        <Heading as="h3" className={styles.instrTitle}>Ready-to-use instrument configurations</Heading>
        <div className={styles.instruments}>
          {INSTRUMENTS.map((i) => (
            <Link key={i.name} to={`/docs/orion/aoinstruments#${i.anchor}`} className={styles.instrument}>
              <span className={styles.instrName}>{i.name}</span>
              <span className={styles.instrModes}>
                {i.modes.map((m) => (
                  <span key={m} className={clsx(styles.modeChip, styles[`chip_${m.toLowerCase()}`])}>{m}</span>
                ))}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function LatestNews({posts}) {
  if (!posts || posts.length === 0) return null;
  return (
    <section className={styles.section}>
      <div className="container">
        <Heading as="h2" className={styles.sectionTitle}>Latest news</Heading>
        <div className={styles.news}>
          {posts.map((p) => (
            <Link key={p.permalink} to={p.permalink} className={styles.newsCard}>
              <span className={styles.newsDate}>{formatDate(p.date)}</span>
              <span className={styles.newsTitle}>{p.title}</span>
              <span className={styles.newsExcerpt}>{p.excerpt}</span>
            </Link>
          ))}
        </div>
        <div className={styles.newsMore}>
          <Link to="/blog">All news →</Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const {siteConfig} = useDocusaurusContext();
  const data = usePluginData('latest-posts') || {};
  return (
    <Layout
      title="Fast analytical AO PSF prediction"
      description="Astro-TipTop Services: documentation, tutorials and interactive tools for TipTop, the fast analytical adaptive-optics PSF simulator.">
      <HomepageHeader release={data.release} />
      <main>
        <Welcome />
        <Coverage />
        <section className={styles.section}>
          <div className="container">
            <Heading as="h2" className={styles.sectionTitle}>Explore {siteConfig.title}</Heading>
          </div>
          <HomepageFeatures />
        </section>
        <LatestNews posts={data.latest} />
      </main>
    </Layout>
  );
}
