import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

const FeatureList = [
  {
    title: 'AO PSF Simulation',
    to: '/docs/orion/overview',
    img: 'img/tiptop.jpg',
    description:
      'Run fast analytical AO PSF simulations for a broad range of observing modes, atmospheric conditions, telescope geometries and instruments.',
    cta: 'Read the documentation',
  },
  {
    title: 'Applications',
    to: '/docs/general/whatcanitbeusedfor',
    img: 'img/applications.jpg',
    description:
      'AO design, exposure-time calculation, observation preparation, asterism selection, sky coverage, quality control and PSF reconstruction.',
    cta: 'See what TipTop is used for',
  },
  {
    title: 'Interactive Services',
    to: '/interactive_tools',
    img: 'img/geom_ex.jpg',
    description:
      'Generate input files online, explore instrument configurations, and run dedicated services such as the HARMONI MCAO launcher and sky-coverage tool.',
    cta: 'Open the services',
  },
];

function Feature({title, to, img, description, cta}) {
  return (
    <div className={clsx('col col--4', styles.featureCol)}>
      <Link to={to} className={styles.card}>
        <div className={styles.imageWrap}>
          <img src={useBaseUrl(img)} alt="" className={styles.featureImage} loading="lazy" />
        </div>
        <div className={styles.cardBody}>
          <Heading as="h3" className={styles.featureTitle}>{title}</Heading>
          <p className={styles.featureText}>{description}</p>
          <span className={styles.cta}>{cta} →</span>
        </div>
      </Link>
    </div>
  );
}

export default function HomepageFeatures() {
  return (
    <div className="container">
      <div className="row">
        {FeatureList.map((props) => (
          <Feature key={props.title} {...props} />
        ))}
      </div>
    </div>
  );
}
