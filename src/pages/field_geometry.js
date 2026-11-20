import React from 'react';
import Layout from '@theme/Layout';
import BrowserOnly from '@docusaurus/BrowserOnly';
import FieldGeometryViewer from '@site/src/components/FieldGeometryViewer';

export default function FieldGeometry() {
  return (
    <Layout
      title="Field Geometry Viewer"
      description="Visualise the science directions, guide stars and optimisation directions of a TipTop parameter file.">
      <main className="container margin-vert--xl">
        <h1>Field Geometry Viewer</h1>
        <p>
          Check the geometry of a <strong>TipTop</strong> parameter file at a glance: science directions,
          high-order and low-order guide stars, focus stars, optimisation directions and technical field of view,
          plotted on the sky with the <code>Zenith</code> / <code>Azimuth</code> convention used by TipTop.
          Pick an official instrument configuration, or open your own <code>.ini</code> file to check it before
          running a simulation.
        </p>
        <BrowserOnly fallback={<p>Loading the viewer…</p>}>
          {() => <FieldGeometryViewer />}
        </BrowserOnly>
      </main>
    </Layout>
  );
}
