// Pantallas del jefe del Mundo 1 (maqueta, spec 010): revisión de las cinco piezas y resumen.
// No deciden nada: avisan con callbacks. Todo texto entra como texto plano.

import { h, button, screen } from './dom.js';
import { TRAIT_OF_ZONE, TRAIT_KEYS, nicheOf, audienceOf, needsMore } from './boss-summary-math.js';

/**
 * Revisión: las cinco piezas, cada una sólida o con aviso. Un aviso se decide con "Corregir" o "Seguir así"; nada bloquea
 * el cierre más allá de decidir (003/FR-019, FR-020).
 * @param {{ pieceId: string, status: 'solid' | 'warn', text: string }[]} options.review
 * @param {Record<string, string>} options.pieceNames
 * @param {(pieceId: string) => void} options.onFix
 * @param {() => void} options.onContinue
 */
export function openBossReview({ container, texts, review, pieceNames, onFix, onContinue }) {
  const t = texts.boss.review;
  const decided = new Map(); // pieceId → 'kept' | 'fixing'
  const rows = new Map();
  const next = button(t.nextWait, () => { if (!next.disabled) onContinue(); }, 'primary');
  const note = h('p', { class: 'hint boss-fix-note', hidden: true, text: t.fixNote, attrs: { role: 'status' } });

  function paint() {
    const open = review.some((r) => r.status === 'warn' && !decided.has(r.pieceId));
    next.disabled = open;
    next.textContent = open ? t.nextWait : t.next;
    for (const [pieceId, row] of rows) {
      const state = decided.get(pieceId);
      row.actions?.toggleAttribute('hidden', Boolean(state));
      if (row.status) row.status.hidden = !state;
      if (row.status && state) row.status.textContent = state === 'kept' ? t.kept : t.fixed;
    }
  }

  const items = review.map((r) => {
    const warn = r.status === 'warn';
    const mark = h('span', { class: `boss-mark ${warn ? 'warn' : 'solid'}`, text: warn ? t.warn : t.solid });
    const status = h('p', { class: 'hint boss-decided', hidden: true });
    const actions = warn ? h('div', { class: 'boss-row-actions' }, [
      button(t.fix, () => { decided.set(r.pieceId, 'fixing'); note.hidden = false; onFix(r.pieceId); paint(); }, ''),
      button(t.keep, () => { decided.set(r.pieceId, 'kept'); paint(); }, ''),
    ]) : null;
    rows.set(r.pieceId, { actions, status });
    return h('li', { class: `boss-row ${warn ? 'is-warn' : 'is-solid'}` }, [
      h('div', { class: 'boss-row-head' }, [h('b', { text: pieceNames[r.pieceId] ?? r.pieceId }), mark]),
      h('p', { text: r.text }),
      actions, status,
    ]);
  });

  const root = screen(t.label, [
    h('h2', { text: t.title }),
    h('p', { class: 'lead', text: t.lead }),
    h('ul', { class: 'boss-list' }, items),
    note,
    h('div', { class: 'actions' }, [next]),
  ], 'boss-screen');
  container.append(root);
  paint();
  return { close: () => root.remove(), element: root, decided: () => new Map(decided) };
}

/**
 * Resumen del Mundo 1 (estilo "Tu influencer"): una tarjetita por pieza con el color de su rasgo de luz, los textos largos
 * recortados con "Ver más" y el botón de aprobar fijo abajo. El mundo se cierra solo con ese botón, y una sola vez.
 */
export function openBossSummary({ container, texts, pieces, pieceNames, accepted, onApprove }) {
  const t = texts.boss.summary;
  let done = false;
  const content = (id) => pieces.find((p) => p.pieceId === id)?.content ?? '';

  /** Texto recortado a `lines` líneas con "Ver más / Ver menos" (solo si es largo). */
  const clamped = (text, className, limit, lines = 2) => {
    const p = h('p', { class: `${className} bsum-clamp`, text });
    p.style.setProperty('--lines', String(lines));
    if (!needsMore(text, limit)) return [p];
    const more = h('button', { type: 'button', class: 'bsum-more', text: t.more, attrs: { 'aria-expanded': 'false' } });
    more.addEventListener('click', () => {
      const open = p.classList.toggle('open');
      more.textContent = open ? t.less : t.more;
      more.setAttribute('aria-expanded', String(open));
    });
    return [p, more];
  };
  const chips = (list, className = '') => h('ul', { class: `bsum-chips ${className}`.trim() }, list.filter(Boolean).map((c) => h('li', { text: c })));
  const card = (zoneId, body) => {
    const trait = TRAIT_OF_ZONE[zoneId];
    return h('li', { class: `bsum-card trait-${trait}` }, [
      h('span', { class: 'bsum-icon', attrs: { 'aria-hidden': 'true' } }),
      h('div', { class: 'bsum-body' }, [h('span', { class: 'bsum-label', text: pieceNames[zoneId] ?? zoneId }), ...body]),
    ]);
  };

  const niche = nicheOf(content('niche'));
  const aud = audienceOf(content('audience'));
  const who = [aud.name, aud.age && `${aud.age}`, aud.country].filter(Boolean);
  function audienceBody() {
    const lines = [[t.problem, aud.problem], [t.desire, aud.desire]].filter(([, v]) => v)
      .map(([label, v]) => h('p', { class: 'bsum-line' }, [h('b', { text: label }), ` ${v}`]));
    const body = [h('p', { class: 'bsum-value bsum-big', text: who.join(' · ') }), ...lines];
    if (needsMore(aud.problem, 70) || needsMore(aud.desire, 70)) {
      const more = h('button', { type: 'button', class: 'bsum-more', text: t.more, attrs: { 'aria-expanded': 'false' } });
      more.addEventListener('click', () => {
        const open = !lines[0]?.classList.contains('open');
        lines.forEach((l) => l.classList.toggle('open', open));
        more.textContent = open ? t.less : t.more;
        more.setAttribute('aria-expanded', String(open));
      });
      body.push(more);
    }
    body.push(chips([aud.interests, aud.spending && `${t.spending}: ${aud.spending}`], 'bsum-mini'));
    return body;
  }
  const cards = {
    incomeSource: card('incomeSource', clamped(content('incomeSource'), 'bsum-value', 60)),
    niche: card('niche', [
      ...clamped(niche.main, 'bsum-value bsum-big', 110, 3),
      niche.path ? h('p', { class: 'bsum-path', text: niche.path }) : null,
    ]),
    audience: card('audience', audienceBody()),
    timeAvailable: card('timeAvailable', clamped(content('timeAvailable'), 'bsum-value', 60)),
    goal90Days: card('goal90Days', clamped(content('goal90Days'), 'bsum-value', 60)),
  };

  const list = h('ul', { class: 'bsum-cards' }, [
    ...TRAIT_KEYS.map((key) => cards[Object.keys(TRAIT_OF_ZONE).find((z) => TRAIT_OF_ZONE[z] === key)]),
    h('li', { class: 'bsum-card bsum-markets' }, [
      h('div', { class: 'bsum-body' }, [
        h('span', { class: 'bsum-label', text: t.markets }),
        chips(t.marketChips), chips(t.platformChips, 'alt'),
      ]),
    ]),
    accepted.length > 0 ? h('li', { class: 'bsum-card bsum-accepted' }, [
      h('div', { class: 'bsum-body' }, [h('span', { class: 'bsum-label', text: t.accepted }), chips(accepted.map((id) => pieceNames[id] ?? id), 'warn')]),
    ]) : null,
  ]);

  const root = h('section', { class: 'screen boss-summary-screen', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': t.label } }, [
    h('div', { class: 'bsum' }, [
      h('header', { class: 'bsum-head' }, [h('h2', { text: t.title }), h('p', { text: t.lead })]),
      h('div', { class: 'bsum-scroll' }, [list]),
      h('footer', { class: 'bsum-foot' }, [button(t.approve, () => { if (done) return; done = true; onApprove(); }, 'primary')]),
    ]),
  ]);
  container.append(root);
  return { close: () => root.remove(), element: root };
}
