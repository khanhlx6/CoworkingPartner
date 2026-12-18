/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { LANGUAGES, type AppLanguage, type TranslationCatalog } from '../lib/i18n.ts';

interface LanguageToggleProps {
  language: AppLanguage;
  onChange: (lang: AppLanguage) => void;
  t: TranslationCatalog;
  compact?: boolean;
}

export function LanguageToggle({ language, onChange, t, compact = false }: LanguageToggleProps) {
  return (
    <nav className={`lang-toggle ${compact ? 'lang-toggle--compact' : ''}`} aria-label={t.languages}>
      {LANGUAGES.map((item) => {
        const active = language === item.id;
        return (
          <button
            key={item.id}
            type="button"
            lang={item.id}
            aria-pressed={active}
            title={item.label}
            className={`lang-toggle-btn ${active ? 'lang-toggle-btn--active' : ''}`}
            onClick={() => onChange(item.id)}
          >
            {compact ? item.short : item.label}
          </button>
        );
      })}
    </nav>
  );
}
