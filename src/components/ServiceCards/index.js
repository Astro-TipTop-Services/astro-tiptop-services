import React from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import styles from './styles.module.css';

/*
 * Grid of cards used by the "Applications" and "Interactive Services" pages.
 * items: [{icon, title, text, to, cta, soon}]
 */
export default function ServiceCards({items}) {
  return (
    <div className={clsx(styles.grid, items.length % 2 === 0 && items.length > 2 && styles.twoCols)}>
      {items.map((it) => (
        <Link key={it.title} to={it.to} className={clsx(styles.card, it.soon && styles.soon)}>
          <div className={styles.head}>
            <span className={styles.icon} aria-hidden="true">{it.icon}</span>
            <span className={styles.titleWrap}>
              <span className={styles.title}>{it.title}</span>
              {it.soon && <span className={styles.badge}>Coming soon</span>}
            </span>
          </div>
          <p className={styles.text}>{it.text}</p>
          <span className={styles.cta}>{it.cta} →</span>
        </Link>
      ))}
    </div>
  );
}
