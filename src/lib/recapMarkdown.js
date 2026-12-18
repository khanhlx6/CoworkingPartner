/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
// Formatting helpers and Markdown recap export.

import { sanitizeHttpUrl } from './grounding.js';

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationMinutes(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  if (safe < 60) return '< 1 min';
  const mins = Math.round(safe / 60);
  return `${mins} min`;
}

export function formatRecapMeta(focusLabel, durationSec, pinCount) {
  const pinsText = pinCount === 1 ? '1 snapshot' : `${pinCount} snapshots`;
  return `${focusLabel} · ${formatDurationMinutes(durationSec)} · ${pinsText}`;
}

export function buildRecapMarkdown({ focusLabel, durationSec, takeaways, sources, pins }) {
  const safeTakeaways = Array.isArray(takeaways) ? takeaways.filter((t) => typeof t === 'string' && t.trim()) : [];
  const safeSources = Array.isArray(sources) ? sources : [];
  const safePins = Array.isArray(pins) ? pins : [];

  const lines = [
    '# Session recap',
    '',
    formatRecapMeta(focusLabel || 'Design', durationSec || 0, safePins.length),
    '',
    '## Takeaways',
    '',
  ];

  if (safeTakeaways.length > 0) {
    for (const item of safeTakeaways) {
      lines.push(`- ${item.trim()}`);
    }
  } else {
    lines.push('No takeaways captured this session.');
  }

  lines.push('', '## Sources', '');
  if (safeSources.length > 0) {
    for (const src of safeSources) {
      const safeUrl = sanitizeHttpUrl(src.uri);
      if (!safeUrl) continue;
      const label = (src.domain || src.title || safeUrl).replace(/[\[\]]/g, '');
      const queryPart = src.query ? ` ("${src.query.trim()}")` : '';
      lines.push(`- [${label}](${safeUrl})${queryPart}`);
    }
  } else {
    lines.push('No searches this session.');
  }

  lines.push('', '## Saved snapshots', '');
  if (safePins.length > 0) {
    safePins.forEach((pin, idx) => {
      const stamp = formatClock(pin.timestampSec || 0);
      lines.push(`### Snapshot ${idx + 1} (${stamp})`);
      const captions = Array.isArray(pin.captions) ? pin.captions : [];
      if (captions.length > 0) {
        for (const cap of captions) {
          const speaker = cap.speaker === 'gemini' ? 'Gemini' : 'You';
          lines.push(`- **${speaker}:** ${String(cap.text || '').trim()}`);
        }
      } else {
        lines.push('- Snapshot saved without captions.');
      }
      lines.push('');
    });
  } else {
    lines.push('No screen snapshots saved this session.');
    lines.push('');
  }

  return `${lines.join('\n').trimEnd()}\n`;
}
