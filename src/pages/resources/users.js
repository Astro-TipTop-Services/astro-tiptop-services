import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';

export default function UsersPage() {
  return (
    <Layout title="TipTop Users" description="Meet the users of TipTop">
      <div className="container margin-vert--lg">
        <div className="row">
          {/* Sidebar */}
          <div className="col col--3">
            <nav style={{ position: 'sticky', top: '4rem' }}>
              <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                <li style={{ marginBottom: '0.3rem' }}>
                  <Link to="/resources/about_us">🪪 About us</Link></li>
                <li style={{ marginBottom: '0.3rem' }}>
                  <Link to="/resources/references">📘 Key Publications & References</Link></li>
                <li style={{ marginBottom: '0.3rem' }}>
                  <Link to="/resources/users">👥 Users Area</Link></li>
                <li style={{ marginBottom: '0.3rem' }}>
                  <Link to="/resources/contributors">🔑 Contributors Area</Link></li>
                <li style={{ marginBottom: '0.3rem' }}>
                  <Link to="/resources/wishlist">✨ Wish list</Link></li>
                <li style={{ marginBottom: '0.3rem' }}>
                    <Link to="/resources/AO_school">🔭 AO school</Link></li>
                <li style={{ marginBottom: '0.3rem' }}>
                    <Link to="/resources/internship_opportunities">💼 Internship Opportunities</Link></li>
                <li style={{ marginBottom: '1rem' }}>
                  <Link to="/resources/contact">📬 Contact Support</Link></li>
              </ul>
            </nav>
          </div>

          {/* Main Content */}
          <div className="col col--7">
            <h1 style={{ textAlign: 'center' }}>👥 Community of TipTop Users</h1>
            <p style={{ textAlign: 'center', maxWidth: '700px', margin: '0 auto 2rem' }}>
              If you’re using TipTop, let us know! Fill out the form to appear here and connect with other users.
            </p>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <a
                href="https://docs.google.com/forms/d/e/1FAIpQLSeRn5udKjKIuE5S-k25HLJ5H_Eupp6dgpPiDABOi9O5Jk1f3w/viewform?usp=header"
                target="_blank"
                rel="noopener noreferrer"
                className="tt-btn"
              >
                Fill the Form
              </a>
            </div>
            <section>
              <h2>Current Users</h2>
              <ul>
                Coming soon...
                {/* <li>🔭 Dr. X, University of X – Uses TipTop for X</li>
                <li>🛰️ Dr. Y, Observatory Y – Uses TipTop for Y</li> */}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
}