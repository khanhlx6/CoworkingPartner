/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
// Setup stage: studio cutting-mat canvas with yellow monospace wordmark,
// muted pine segmented controls & search toggle inside the deep forest stage.

import React, { useRef } from 'react';
import { RECAP_MODEL_LABEL } from '../lib/recap.js';
import { FOCUS_MODES, type FocusId } from '../lib/voices.js';
import { CoWorkingIcon, KeyIcon } from './Icons.tsx';

export interface SetupStageProps {
  focus: FocusId;
  onFocusChange: (focus: FocusId) => void;
  enableSearch: boolean;
  onEnableSearchChange: (enabled: boolean) => void;
  isAiStudioHost: boolean;
  hasKey: boolean | null;
  keyError: string | null;
  micBlocked: boolean;
  screenShareSupported: boolean;
  pickerCancelled: boolean;
  starting: boolean;
  startingMode?: 'screen' | 'mic' | null;
  startingStep?: 'screen' | 'mic' | null;
  onSelectApiKey: () => void;
  onChangeApiKey: () => void;
  onOpenKeyModal: () => void;
  onShareScreenAndStart: () => void;
  onStartMicOnly: () => void;
}

export function SetupStage({
  focus,
  onFocusChange,
  enableSearch,
  onEnableSearchChange,
  isAiStudioHost,
  hasKey,
  keyError,
  micBlocked,
  screenShareSupported,
  pickerCancelled,
  starting,
  startingMode = null,
  startingStep = null,
  onSelectApiKey,
  onChangeApiKey,
  onOpenKeyModal,
  onShareScreenAndStart,
  onStartMicOnly,
}: SetupStageProps) {
  const missingKey = hasKey === false;
  // Keep Start CTAs enabled when unlinked so clicking opens the API key modal cleanly.
  const ctaDisabled = starting;
  const startingLabel =
    startingStep === 'screen'
      ? 'Select a screen…'
      : startingStep === 'mic'
        ? 'Allow mic…'
        : 'Starting…';

  const radioRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleRadioKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIdx = (index + 1) % FOCUS_MODES.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIdx = (index - 1 + FOCUS_MODES.length) % FOCUS_MODES.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = FOCUS_MODES.length - 1;
    }
    if (nextIdx !== null) {
      event.preventDefault();
      onFocusChange(FOCUS_MODES[nextIdx].id);
      radioRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section className="stage-column stage-setup" aria-label="Session setup">
      <header className="setup-header">
        <div className="setup-brand-block">
          <div className="setup-title-row">
            <CoWorkingIcon size={34} className="setup-brand-icon" />
            <h1 className="setup-heading">Co-working partner</h1>
          </div>
          <p className="setup-subtitle">
            Share a window for real-time voice feedback,
            <br />
            search-grounded answers, and a takeaway recap.
          </p>
        </div>

        <button
          type="button"
          className={`header-key-btn header-key-btn--setup ${missingKey ? 'header-key-btn--missing' : ''}`}
          onClick={onOpenKeyModal}
        >
          {missingKey ? (
            <>
              <KeyIcon size={16} />
              <span>Add API key</span>
            </>
          ) : (
            <>
              <span className="header-key-dot" aria-hidden="true" />
              <span>API key</span>
            </>
          )}
        </button>
      </header>

      <div className="setup-stage-card">
        <div className="setup-toolbar">
          <div className="setup-toolbar-spacer" aria-hidden="true" />

          <div className="segmented-group" role="radiogroup" aria-label="Workspace focus">
            {FOCUS_MODES.map((mode, idx) => {
              const selected = focus === mode.id;
              return (
                <button
                  key={mode.id}
                  ref={(el) => {
                    radioRefs.current[idx] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  className={`segmented-option ${selected ? 'segmented-option--selected' : ''}`}
                  onClick={() => onFocusChange(mode.id)}
                  onKeyDown={(e) => handleRadioKeyDown(e, idx)}
                >
                  {selected && <span className="segmented-dot" aria-hidden="true" />}
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          <div className="toolbar-search-group">
            <span id="search-switch-label" className="toolbar-label">
              Ground with Google Search
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={enableSearch}
              aria-labelledby="search-switch-label"
              className={`toggle-switch ${enableSearch ? 'toggle-switch--on' : ''}`}
              onClick={() => onEnableSearchChange(!enableSearch)}
            >
              <span className="toggle-switch-knob" />
            </button>
          </div>
        </div>

        <div className="empty-artboard">
          {keyError && (
            <div className="inline-banner inline-banner--picker" role="alert">
              <span>{keyError}</span>
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={isAiStudioHost ? onChangeApiKey : onOpenKeyModal}
              >
                {isAiStudioHost ? 'Change API key' : 'API key'}
              </button>
            </div>
          )}

          {!keyError && micBlocked && (
            <div className="inline-banner" role="alert">
              Microphone is blocked. Allow it in your browser, then try again.
            </div>
          )}

          <div className="setup-cta-stack">
            {!screenShareSupported ? (
              <>
                <p className="artboard-note">Screen sharing needs a desktop browser.</p>
                <button
                  type="button"
                  className="btn-primary setup-cta-btn"
                  disabled={ctaDisabled}
                  onClick={onStartMicOnly}
                >
                  {starting ? startingLabel : 'Share mic only'}
                </button>
              </>
            ) : pickerCancelled ? (
              <>
                <p className="artboard-note">No screen shared.</p>
                <button
                  type="button"
                  className="btn-primary setup-cta-btn"
                  disabled={ctaDisabled}
                  onClick={onShareScreenAndStart}
                >
                  {starting && startingMode === 'screen' ? startingLabel : 'Choose a screen'}
                </button>
                <button
                  type="button"
                  className="btn-outline setup-cta-btn"
                  disabled={ctaDisabled}
                  onClick={onStartMicOnly}
                >
                  {starting && startingMode === 'mic' ? startingLabel : 'Share mic only'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-primary setup-cta-btn"
                  disabled={ctaDisabled}
                  onClick={onShareScreenAndStart}
                >
                  {starting && startingMode === 'screen' ? startingLabel : 'Share screen'}
                </button>
                <button
                  type="button"
                  className="btn-outline setup-cta-btn"
                  disabled={ctaDisabled}
                  onClick={onStartMicOnly}
                >
                  {starting && startingMode === 'mic' ? startingLabel : 'Share mic only'}
                </button>
              </>
            )}
            <p className="setup-disclaimer">Do not share personal or sensitive information.</p>
          </div>
        </div>

        <p className="model-caption setup-model-caption">
          Session takeaways generated by {RECAP_MODEL_LABEL}
        </p>
      </div>
    </section>
  );
}
