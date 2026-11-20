import React from 'react';
import Layout from '@theme/Layout';
import ServiceCards from '@site/src/components/ServiceCards';

const APPLICATIONS = [
  {
    icon: '🔭',
    title: 'AO PSF Simulation',
    text: 'The core functionality of TipTop. Compute long-exposure AO PSFs and performance metrics (Strehl ratio, FWHM, encircled energy, etc.) for a broad range of AO systems and observing conditions.',
    to: '/docs/orion/overview',
    cta: 'Documentation',
  },
  {
    icon: '⭐',
    title: 'Asterism Selection',
    text: 'Explore and rank guide-star configurations for SCAO, LTAO and MCAO systems using analytical AO performance predictions.',
    to: '/docs/aquila/overview',
    cta: 'Documentation',
  },
  {
    icon: '📐',
    title: 'Click & Fit',
    text: 'Calibrate the analytical PSF model directly from science observations when suitable stars are available in the field.',
    to: '/docs/lyra/overview',
    cta: 'Documentation',
    soon: true,
  },
  {
    icon: '🔁',
    title: 'PSF Reconstruction',
    text: 'Recover the PSF associated with an observation using a compact analytical model and observational constraints.',
    to: '/docs/phoenix/overview',
    cta: 'Documentation',
    soon: true,
  },
];

export default function AstroTipTopModules() {
  return (
    <Layout title="Astro-TipTop Applications">
      <main className="container margin-vert--xl">
        <h1>Astro-TipTop Applications</h1>
        <p>
          <strong>Astro-TipTop Services</strong> brings together the different
          scientific and operational applications built around the
          <strong> TipTop</strong> analytical framework. While all these
          applications rely on the same Fourier-based AO PSF model, they target
          different stages of the observational workflow.
        </p>
        <p>Select the application you would like to explore:</p>
        <ServiceCards items={APPLICATIONS} />
      </main>
    </Layout>
  );
}
