import React, { useState } from 'react';
import clsx from 'clsx';
import IniGenerator from '@site/src/components/IniGenerator';
import IniGenerator_MCAO from '@site/src/components/IniGenerator_MCAO';
import styles from './InteractiveToolsSelector.module.css';

const CHOICES = [
  {
    id: 'scao',
    mode: 'SCAO',
    title: 'SCAO Parameter File Generator',
    hint: 'Single-Conjugate AO',
  },
  {
    id: 'mcao',
    mode: 'MCAO',
    title: 'MCAO Parameter File Generator',
    hint: 'Multi-Conjugate AO',
  },
];

export default function InteractiveToolsSelector() {
  const [activeComponent, setActiveComponent] = useState(null);

  return (
    <>
      <div className={styles.choices} role="group" aria-label="Choose the AO mode">
        {CHOICES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={clsx(styles.choice, styles[c.id], activeComponent === c.id && styles.active)}
            aria-pressed={activeComponent === c.id}
            onClick={() => setActiveComponent(c.id)}
          >
            <span className={styles.mode}>{c.mode}</span>
            <span className={styles.text}>
              <span className={styles.title}>{c.title}</span>
              <span className={styles.hint}>{c.hint}</span>
            </span>
            <span className={styles.check} aria-hidden="true">
              {activeComponent === c.id ? '✓' : '→'}
            </span>
          </button>
        ))}
      </div>

      {activeComponent && (
        <div className={styles.panel}>
          {activeComponent === 'scao' && <IniGenerator />}
          {activeComponent === 'mcao' && <IniGenerator_MCAO />}
        </div>
      )}
    </>
  );
}
