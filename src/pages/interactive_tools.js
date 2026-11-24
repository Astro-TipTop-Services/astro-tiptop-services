import React from 'react';
import Layout from '@theme/Layout';
import ServiceCards from '@site/src/components/ServiceCards';

const SERVICES = [
  {
    icon: '⚙️',
    title: 'Input File Generator',
    text: 'Generate TipTop configuration files through an interactive interface. This tool helps users create valid input files without manually editing .ini files and provides an easy starting point for new simulations.',
    to: '/docs/orion/interactivetools',
    cta: 'Open documentation',
  },
  {
    icon: '🎯',
    title: 'Field Geometry Viewer',
    text: 'Plot the science directions, guide stars, optimisation directions and technical field of a parameter file on the sky, and check its consistency before running TipTop.',
    to: '/field_geometry',
    cta: 'Open the viewer',
  },
  // Hidden for now (Guide-Star Footprint Explorer):
  // {
  //   icon: '🔦',
  //   title: 'Guide-Star Footprint Explorer',
  //   text: 'See, layer by layer, which part of the turbulence crossed by a science direction is measured by the guide stars: cone effect, tomography and MCAO sensing volume.',
  //   to: '/footprint_explorer',
  //   cta: 'Open the explorer',
  // },
  {
    icon: '🔭',
    title: 'HARMONI MCAO Launcher',
    text: 'Launch predefined HARMONI MCAO simulations using validated instrument configurations through a simple graphical interface.',
    to: '/HRM_MCAO_Launcher',
    cta: 'Open launcher',
  },
  {
    icon: '🌌',
    title: 'HARMONI Sky Coverage',
    text: 'Explore HARMONI MCAO sky coverage interactively and visualise the expected AO performance across different regions of the sky.',
    to: '/gui_SkyCov',
    cta: 'Open Sky Coverage tool',
  },
];

export default function InteractiveServices() {
  return (
    <Layout title="Interactive Services">
      <main className="container margin-vert--xl">
        <h1>Interactive Services</h1>
        <p>
          <strong>Astro-TipTop Services</strong> provides a growing collection of
          web-based tools built around the TipTop ecosystem. These interactive
          services simplify common tasks such as generating configuration files,
          launching predefined simulations, or exploring AO performance through
          dedicated graphical interfaces.
        </p>
        <p>Explore the currently available services:</p>
        <ServiceCards items={SERVICES} />
      </main>
    </Layout>
  );
}
