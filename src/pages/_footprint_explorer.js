import React from 'react';
import Layout from '@theme/Layout';
import BrowserOnly from '@docusaurus/BrowserOnly';
import FootprintExplorer from '@site/src/components/FootprintExplorer';

export default function FootprintExplorerPage() {
  return (
    <Layout
      title="Guide-Star Footprint Explorer"
      description="Visualise the cone effect and the tomographic sensing volume: which part of the turbulence seen by a science direction is also seen by the guide stars.">
      <main className="container margin-vert--xl">
        <h1>Guide-Star Footprint Explorer</h1>
        <p>
          At each altitude, a guide star only measures the turbulence inside its beam footprint. A laser guide star
          sits at a finite altitude, so its beam is a <strong>cone</strong> that shrinks with altitude, and the beams of
          off-axis stars move apart. Move the turbulent layer up and down to see which part of the turbulence crossed
          by a science direction is still measured by the guide stars: this is what limits laser-tomographic and
          multi-conjugate AO (cone effect, tomographic error, reduced sensing volume).
        </p>
        <BrowserOnly fallback={<p>Loading the explorer…</p>}>
          {() => <FootprintExplorer />}
        </BrowserOnly>
      </main>
    </Layout>
  );
}
