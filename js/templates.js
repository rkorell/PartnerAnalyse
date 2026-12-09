/*
  Datei: js/templates.js
  Zweck: Zentrale Sammlung aller HTML-Templates (View-Komponenten)
  (c) - Dr. Ralf Korell, 2025/26
  
  # Created: 28.11.2025, 16:00 - AP 25: Extracted HTML templates from logic files
  # Modified: 29.11.2025, 12:00 - AP 31: Added Awareness display to score row
  # Modified: 29.11.2025, 14:30 - AP I.3: Added Diverging Bar Chart (DBC) and New Matrix Templates
  # Modified: 29.11.2025, 23:15 - AP 35: Redesigned Matrix SVG (Solid Cross, No Origin Label, Larger End Labels)
  # Modified: 29.11.2025, 23:45 - AP 36: Added getParticipantStructureHTML
  # Modified: 30.11.2025, 00:15 - AP 37: Changed manager color in conflict table to primary blue (neutral)
  # Modified: 30.11.2025, 09:54 - AP 37: Added introductory question text for performance criteria section
  # Modified: 30.11.2025, 09:59 - AP 37: Fixed legend - replaced bar colors with correct insight icons + tooltips
  # Modified: 30.11.2025, 10:04 - AP 38: Added NPS explanation link in partner header
  # Modified: 30.11.2025, 10:39 - AP 39: Matrix redesign - German labels, pastel colors, adjusted line weights, removed center display
  # Modified: 30.11.2025, 11:45 - AP 40: Moved info icon from filter section to result table header
  # Modified: 02.12.2025, 15:45 - AP 41: Changed info-trigger to help-beacon-header class
  # Modified: 2026-03-02 - AP 56: Area Distribution (vBar in row, hBar+legend in modal)
  # Modified: 2026-03-13 - AP 59: NPS-Donut (Promoter/Detractor/Passive), Awareness-Torte entfernt, Kachel-Design
  # Modified: 2026-03-14 - QS: Unbenutzte Variablen entfernt, detractorPct direkt verwendet
  # Modified: 2026-10-20 19:35 - getMiniRankingSVG (aus partner_report.js) und getAreaBarSVG für Bericht und Handzettel
  # Modified: 2026-10-22 10:20 - getAreaBarSVG: Legende nebeneinander unter dem Balken (wie in der Web-App), Umbruch nach Breite
  # Modified: 2026-10-22 10:40 - getAreaBarSVG: Legende immer einzeilig und breitenbestimmend, kein Umbruch mehr
  # Modified: 2026-10-22 10:55 - getAreaBarSVG: Breite aus der vollständigen Segmentliste, damit alle Blätter gleich skalieren
  # Modified: 2026-04-23 - AP 61: getMatrixDotHTML mit optionalem fillColor-Parameter
  # Modified: 2026-04-23 - AP 61: Score-Balken: kein roter Geister-Balken bei 0 Defizit, schmale Balken Label außerhalb
  # Modified: 2026-04-24 - Rang-Nummer vor Partnername in Ergebnistabelle entfernt
  # Modified: 2026-04-24 - IPA-Matrix: Quadranten-Labels vereinheitlicht (Handlungsbedarf/Stärke/Nebensache/Bonus)
  # Modified: 2026-04-24 - NPS-Tooltip: "Detractor" → "Kritisch"
  # Modified: 2026-04-24 - Wording entschärft: Defizit→Potenzial, Wert→Kompetenz, Tooltips/Legende neutral, text-danger-bold entfernt
  # Modified: 2026-05-08 09:30 - getMatrixSVG_Standard: optionale crossX/crossY für Bias-Toggle
  # Modified: 2026-05-08 10:05 - getMatrixSVG_Standard: optionaler hideLowerLabels-Parameter (Nebensache/Bonus weg im Bias-Modus)
  # Modified: 2026-05-08 11:25 - getSpecificCommentsHTML + getActionTableHTML: imp/perf mit toFixed(1) (DB liefert jetzt ungerundet)
  # Modified: 2026-05-08 13:30 - getScoreTableStartHTML: sortable column headers (data-sort + sort-arrow)
  # Modified: 2026-05-08 14:50 - getScoreRowHTML_DBC: Saldo-Anzeige rechts vom Balken im RANKING_MODE
*/

import { escapeHtml } from './utils.js';
import { CONFIG } from './config.js';

// --- WIZARD TEMPLATES ---

export function getSliderHTML(domId, type, min, max, value, options = {}) {
    const {
        rawId = null,
        extraInputClass = '',
        displayValue = '',
        showMinMaxLabels = false,
        valueLabelClass = 'slider-value',
        iconHTML = ''
    } = options;

    const critAttr = rawId ? `data-crit-id="${rawId}"` : '';
    
    const wrapperHTML = `<div class="slider-wrapper"><input type="range" id="${domId}" ${critAttr} class="fancy-slider ${extraInputClass}" min="${min}" max="${max}" value="${value}" data-type="${type}"><div class="slider-tooltip" id="tooltip_${domId}">${displayValue}</div></div>`;

    const leftLabel = showMinMaxLabels ? `<span class="slider-label">${min}</span>` : '';
    const rightLabel = showMinMaxLabels ? `<span class="slider-label">${max}</span>` : '';

    return `<div class="slider-container">${leftLabel}${wrapperHTML}${rightLabel}<span class="slider-value ${valueLabelClass}" id="value_${domId}">${displayValue}</span>${iconHTML}</div>`;
}

export function getCommentBoxHTML(domId, placeholder, initialValue = '', isHidden = true) {
    const style = isHidden ? 'style="display:none;"' : 'style="display:block;"';
    return `<div id="comment_container_${domId}" class="comment-container" ${style}><textarea id="comment_${domId}" class="comment-textarea" placeholder="${escapeHtml(placeholder)}">${escapeHtml(initialValue)}</textarea></div>`;
}

export function getPartnerHeaderHTML(partnerName, freqHTML, npsHTML, initialComment, partnerId) {
    return `
        <h3>Allgemeines für: ${escapeHtml(partnerName)}</h3><BR>
        <div class="partner-header-box">
            <div class="form-row">
                <div class="form-group">
                    <label>Wie häufig arbeitest Du mit ${escapeHtml(partnerName)} zusammen? *</label>
                    ${freqHTML}
                </div>
                <div class="form-group">
                    <label>Generelles Feedback (optional):</label>
                    <textarea id="gen_comment_${partnerId}" class="comment-textarea-large" placeholder="[FREIWILLIG: Dein generelles Feedback]">${escapeHtml(initialComment)}</textarea>
                </div>
            </div>
            <div class="form-row" style="margin-top:20px;">
                <div class="form-group" style="width:100%;">
                    <label>Würdest Du ${escapeHtml(partnerName)} weiterempfehlen? <a href="#" style="color: #3498db;" onclick="window.openInfoModal('nps-explanation'); return false;">(NPS)</a> *</label>
                    ${npsHTML}
                </div>
            </div>
        </div>
        <hr style="margin-bottom:30px; border:0; border-top:1px solid #eee;">
        <p style="font-size: 1.1em; margin-bottom: 20px; color: #555;">Hier bitte die Kriterien, die Du vorab gewichtet hast, für die Partner Deiner Wahl bewerten:<BR><BR>
            Wie erfüllt aus Deiner Sicht der Partner <strong>${escapeHtml(partnerName)}</strong> die folgenden Kriterien?<BR>
            (Auf der Skala 1-5 entspricht die 1 "erfüllt das Kriterium GAR nicht" und am anderen Ende entspricht die 5 "erfüllt dieses Kriterium sehr, sehr GUT")<BR>
            Wenn Du einen dieser Endpunkte (1 oder 5) der Bewertungsskala auswählst, erscheint am Balken ein "Kommentar"-Icon. Wenn Du darauf klickst, erscheint ein an dieses Kriterium "angehangenes" Kommentarfeld. Dieses ist genauso freiwillig auszufüllen, wie das Kommentarfeld oben rechts im Header<BR>
            Wenn Du eines der Kriterien nicht bewerten kannst, lass es auf "N/A" stehen - das ist dann ausdrücklich "Keine Aussage".<BR>
        </p>
        <div id="performance-criteria-container-${partnerId}">`;
}

export function getCriteriaGroupStartHTML(groupName) {
    return `<div class="criteria-group"><div class="criteria-group-title">${escapeHtml(groupName)}</div><div class="criteria-table">`;
}

export function getCriteriaRowHTML(name, description, contentHTML) {
    return `
    <div class="criteria-row">
        <div class="criteria-info">
            <div class="criteria-name">${escapeHtml(name)}</div>
            <div class="criteria-description">${escapeHtml(description)}</div>
        </div>
        <div class="criteria-content">${contentHTML}</div>
    </div>`;
}

export function getCommentIconHTML(domId, isVisible) {
    const visibility = isVisible ? 'visible' : 'hidden';
    return `<span class="comment-icon" id="icon_${domId}" style="visibility:${visibility}; cursor:pointer; font-size:1.2em; margin-left:10px;" title="Kommentar hinzufügen">📝</span>`;
}

// --- SCORE ANALYSE TEMPLATES (V2.1) ---

// AP 41: Changed to help-beacon-header class
export function getScoreTableStartHTML(title) {
    return `
    <div class="criteria-group-title" style="position: relative;">
        ${escapeHtml(title)}
        <span class="help-beacon-header" onclick="window.openInfoModal('analytic-mask')" title="Lesehilfe & Methodik">i</span>
    </div>
    <div class="criteria-table">
        <div class="criteria-row score-table-header">
            <div class="criteria-content col-partner"><span class="column-header-tile sortable" data-sort="partner">Partner<span class="sort-arrow"></span></span></div>
            <div class="criteria-content col-score-graph" style="text-align:center;"><span class="column-header-tile sortable" data-sort="kompetenz">Partner-Profil (Potenzial · Kompetenz)<span class="sort-arrow"></span></span></div>
            <div class="criteria-content col-count"><span class="column-header-tile sortable" data-sort="answers">Antworten<span class="sort-arrow"></span></span></div>
            <div class="criteria-content col-insights text-center"><span class="column-header-tile sortable" data-sort="nps">Insights<span class="sort-arrow"></span></span></div>
        </div>`;
}


export function getScoreRowHTML_DBC(row, slots, scaling) {
    const {
        posWidth, negWidth,
        posCount, negCount,
        posScore, negScore
    } = scaling;

    const areaVBarHTML = row.areaDistribution ? getAreaVBarHTML(row.areaDistribution, row.areaColors) : '';

    // Balkentext: Ranking-Modus zeigt Score(Anzahl), neutral nur Anzahl
    const isRanking = CONFIG.DISPLAY.RANKING_MODE;
    const negLabel = isRanking ? `${negScore} (${negCount})` : `${negCount}`;
    const posLabel = isRanking ? `${posScore} (${posCount})` : `${posCount}`;

    // Saldo-Anzeige rechts neben dem Balken (nur RANKING_MODE)
    const saldo = posScore - negScore;
    const saldoHTML = isRanking
        ? `<span class="score-saldo">${saldo > 0 ? '+' : ''}${saldo}</span>`
        : '';

    // Schmale Balken: Text außerhalb darstellen (Schwelle: 8% der Balkenfläche)
    const negNarrow = negWidth > 0 && negWidth < 8;
    const posNarrow = posWidth > 0 && posWidth < 8;
    const txtNegInside = negWidth > 0 && !negNarrow ? negLabel : '';
    const txtPosInside = posWidth > 0 && !posNarrow ? posLabel : '';
    const txtNegOutside = negNarrow ? `<span class="dbc-label-outside dbc-label-neg">${negLabel}</span>` : '';
    const txtPosOutside = posNarrow ? `<span class="dbc-label-outside dbc-label-pos">${posLabel}</span>` : '';

    // Kein roter Balken wenn negWidth = 0
    const negBarHTML = negWidth > 0
        ? `${txtNegOutside}<div class="dbc-bar-left" style="width: ${negWidth}%;" title="Potenzial: ${negScore} (${negCount} Themen)">${txtNegInside}</div>`
        : '';
    const posBarHTML = posWidth > 0
        ? `<div class="dbc-bar-right" style="width: ${posWidth}%;" title="Kompetenz: +${posScore} (${posCount} Themen)">${txtPosInside}</div>${txtPosOutside}`
        : '';

    return `
    <div class="criteria-row partner-row-clickable score-table-row" data-partner-id="${row.partnerId}">
        <div class="criteria-content col-partner col-partner-link">${escapeHtml(row.partnerName)} ↗</div>

        <div class="criteria-content col-score-graph">
            <div class="dbc-container">
                <div class="dbc-zero-line"></div>

                <div class="dbc-bar-left-wrapper">
                    ${negBarHTML}
                </div>

                <div class="dbc-bar-right-wrapper">
                    ${posBarHTML}
                </div>
            </div>
            ${saldoHTML}
        </div>

        <div class="criteria-content col-count" style="display:flex; align-items:flex-end; justify-content:center;">
            <div class="count-area-tile">
                ${areaVBarHTML}
                <div style="font-weight:bold; font-size:1.1em;">${row.totalAnswers}</div>
            </div>
        </div>

        <div class="criteria-content col-insights">
            <div class="insight-slot-nps">${slots.slot1}</div>
            <div class="insight-slot-icon">${slots.slot2}</div>
            <div class="insight-slot-mini">${slots.slot3}</div>
            <div class="insight-slot-mini">${slots.slot4}</div>
        </div>
    </div>`;
}

export function getAreaVBarHTML(areaDistribution, colors) {
    if (!areaDistribution || areaDistribution.length === 0) return '';
    const total = areaDistribution.reduce((sum, a) => sum + a.count, 0);
    if (total === 0) return '';

    // Farbe per Original-Index (nicht gefiltertem Index), damit Farbe = Segment-Zuordnung stabil bleibt
    const visible = areaDistribution
        .map((a, origIdx) => ({ ...a, color: colors[origIdx % colors.length] }))
        .filter(a => a.count > 0);

    const segments = visible
        .map(a => `<div class="area-vbar-segment" style="flex:${a.count}; background:${a.color};"></div>`)
        .join('');

    const tooltipLines = visible
        .map(a => `${a.segmentName}: ${a.count} (${(a.count / total * 100).toFixed(0)}%)`)
        .join('\n');

    return `<div class="area-vbar" title="${escapeHtml(tooltipLines)}">${segments}</div>`;
}

export function getAreaHBarHTML(areaDistribution, colors) {
    if (!areaDistribution || areaDistribution.length === 0) return '';
    const total = areaDistribution.reduce((sum, a) => sum + a.count, 0);
    if (total === 0) return '';

    // Farbe per Original-Index zuordnen, dann filtern
    const enriched = areaDistribution
        .map((a, origIdx) => ({ ...a, color: colors[origIdx % colors.length] }));

    const barSegments = enriched
        .filter(a => a.count > 0)
        .map(a => {
            const pct = (a.count / total * 100).toFixed(1);
            return `<div class="area-hbar-segment" style="flex:${a.count}; background:${a.color};" title="${escapeHtml(a.segmentName)}: ${a.count} (${pct}%)"></div>`;
        })
        .join('');

    const legendItems = enriched
        .filter(a => a.count > 0)
        .map(a => {
            const pct = (a.count / total * 100).toFixed(1);
            return `<span class="area-legend-item"><span class="area-legend-swatch" style="background:${a.color};"></span>${escapeHtml(a.segmentName)}: ${a.count} (${pct}%)</span>`;
        })
        .join('');

    return `
        <div style="margin-bottom:16px;">
            <div style="font-size:0.9em; color:#555; margin-bottom:6px; font-weight:600;">Bereichsverteilung (${total} Teilnehmer)</div>
            <div class="area-hbar">${barSegments}</div>
            <div class="area-legend">${legendItems}</div>
        </div>`;
}


export function getLegendHTML() {
    return `
    <div class="icon-legend-box">
        <strong class="legend-label">Insights - Symbolerklärung:</strong>
        <span class="legend-item" title="Net Promoter Score - Weiterempfehlungsbereitschaft">📣 NPS</span>
        <span class="legend-item" title="Allgemeine oder spezifische Kommentare vorhanden">💬 Kommentar(e) verfügbar</span>
        <span class="legend-item" title="Kriterien mit Entwicklungspotenzial">⚠️ Potenzial</span>
        <span class="legend-item" title="Unterschiedliche Wahrnehmung zwischen Führungskräften und Team">⚡ Wahrnehmungsunterschied</span>
    </div>`;
}

export function getInsightNpsHTML(nps, color, promoterPct = 0, passivePct = 0, detractorPct = 0) {
    const sign = nps > 0 ? '+' : '';
    const pD = promoterPct + detractorPct;
    const pieStyle = `background: conic-gradient(from 180deg, #2ecc71 0% ${promoterPct}%, #e74c3c ${promoterPct}% ${pD}%, #f1c40f ${pD}% 100%);`;
    const pieTitle = `Promoter: ${promoterPct}% · Kritisch: ${detractorPct}% · Passive: ${passivePct}%`;
    return `<div class="nps-with-pie">
        <span class="nps-display" title="NPS Score: ${nps}">📣 <span class="nps-value" style="color:${color};">${sign}${nps}</span></span>
        <div class="nps-pie" style="${pieStyle}" title="${pieTitle}"></div>
    </div>`;
}

export function getInsightIconHTML(action, id, title, content) {
    return `<span class="insight-icon action-icon" data-action="${action}" data-id="${id}" title="${escapeHtml(title)}">${content}</span>`;
}

// --- MODAL & MATRIX TEMPLATES ---

export function getParticipantStructureHTML(stats) {
    if (!stats || stats.length === 0) return '';

    let rows = '';
    stats.forEach(s => {
        const style = s.role.includes('Gesamt') ? 'font-weight:bold; background:#f1f2f6;' : '';
        rows += `<tr style="${style}">
            <td>${escapeHtml(s.role)}</td>
            <td style="text-align:center;">${s.headcount}</td>
            <td style="text-align:center;">${s.avg_score}</td>
            <td style="text-align:center;">${s.avg_freq}</td>
        </tr>`;
    });

    return `
    <div style="margin-bottom: 20px; border: 1px solid #eee; border-radius: 8px; overflow: hidden;">
        <table style="width: 100%; border-collapse: collapse; font-size: 0.9em;">
            <thead style="background: #3498db; color: white;">
                <tr>
                    <th style="padding: 8px; text-align: left;">Gruppe</th>
                    <th style="padding: 8px; text-align: center;">Anzahl</th>
                    <th style="padding: 8px; text-align: center;">Ø Wert</th>
                    <th style="padding: 8px; text-align: center;">Ø Frequenz (1-4)</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        <div style="padding: 5px 10px; font-size: 0.8em; color: #7f8c8d; background: #f9f9f9;">
            * Hinweis: 'Gesamt' ist gewichtet nach Frequenz. (Skala 1-5).
        </div>
    </div>`;
}

export function getModalContentHTML(title, content) {
    return `<h2 class="modal-headline">${escapeHtml(title)}</h2>${content}`;
}

export function getCommentsListHTML(title, items) {
    let html = `<h4>${escapeHtml(title)}</h4><ul>`;
    items.forEach(c => html += `<li>${escapeHtml(c)}</li>`);
    html += `</ul>`;
    return html;
}

export function getSpecificCommentsHTML(items) {
    let html = `<h4>Spezifisches Feedback</h4>`;
    items.forEach(d => {
        html += `<strong>${escapeHtml(d.name)}</strong> (I:${parseFloat(d.imp).toFixed(1)}/P:${parseFloat(d.perf).toFixed(1)})<ul>`;
        d.comments.forEach(c => html += `<li>${escapeHtml(c)}</li>`);
        html += `</ul>`;
    });
    return html;
}

export function getActionTableHTML(items) {
    let html = `<table class="modal-table"><tr><th>Kriterium</th><th>Wichtigkeit</th><th>Performance</th></tr>`;
    items.forEach(i => {
        html += `<tr><td>${escapeHtml(i.name)}</td><td>${parseFloat(i.imp).toFixed(1)}</td><td>${parseFloat(i.perf).toFixed(1)}</td></tr>`;
    });
    html += `</table>`;
    return html;
}

export function getConflictTableHTML(conflicts) {
    let html = `<table class="modal-table"><tr><th>Kriterium</th><th>Manager Ø</th><th>Team Ø</th><th>Delta</th></tr>`;
    conflicts.forEach(c => {
        const mgr = parseFloat(c.perf_mgr || 0);
        const team = parseFloat(c.perf_team || 0);
        const delta = Math.abs(mgr - team).toFixed(1);
        html += `<tr>
            <td>${escapeHtml(c.name)}</td>
            <td class="text-primary-bold">${mgr.toFixed(1)}</td>
            <td class="text-primary-bold">${team.toFixed(1)}</td>
            <td>${delta}</td>
        </tr>`;
    });
    html += `</table>`;
    return html;
}

// AP 39: Matrix Redesign - German labels, pastel colors, adjusted line weights
export function getMatrixSVG_Standard(dotsHTML, size, padding, plotSize, crossX, crossY, hideLowerLabels) {
    const mid = padding + (plotSize / 2);
    const cx = (typeof crossX === 'number') ? crossX : mid;
    const cy = (typeof crossY === 'number') ? crossY : mid;
    const mode = CONFIG.DISPLAY.RANKING_MODE ? 'ranking' : 'neutral';
    const labelColors = CONFIG.DISPLAY.MATRIX_LABEL_COLORS[mode];

    const lowerLabels = hideLowerLabels ? '' : `
        <text x="${padding + 10}" y="${padding + plotSize - 10}" fill="#bdc3c7" font-size="12">Nebensache</text>
        <text x="${padding + plotSize - 10}" y="${padding + plotSize - 10}" fill="#bdc3c7" font-size="12" text-anchor="end">Bonus</text>`;

    return `<svg viewBox="0 0 ${size} ${size}" class="matrix-svg">
        <!-- Koordinatenkreuz (prominent, 1.2px solid) -->
        <line x1="${padding}" y1="${cy}" x2="${padding + plotSize}" y2="${cy}" stroke="#95a5a6" stroke-width="1.2" />
        <line x1="${cx}" y1="${padding}" x2="${cx}" y2="${padding + plotSize}" stroke="#95a5a6" stroke-width="1.2" />

        <!-- Achsen (dezent, 1px) -->
        <line x1="${padding}" y1="${padding}" x2="${padding}" y2="${padding + plotSize}" stroke="#bdc3c7" stroke-width="1" />
        <line x1="${padding}" y1="${padding + plotSize}" x2="${padding + plotSize}" y2="${padding + plotSize}" stroke="#bdc3c7" stroke-width="1" />
        <line x1="${padding + plotSize}" y1="${padding}" x2="${padding + plotSize}" y2="${padding + plotSize}" stroke="#bdc3c7" stroke-width="1" />
        <line x1="${padding}" y1="${padding}" x2="${padding + plotSize}" y2="${padding}" stroke="#bdc3c7" stroke-width="1" />

        <!-- Achsenbeschriftung -->
        <text x="${padding - 25}" y="${mid}" fill="#7f8c8d" font-size="11" text-anchor="middle" transform="rotate(-90 ${padding - 25},${mid})">Wichtigkeit</text>
        <text x="${mid}" y="${padding + plotSize + 25}" fill="#7f8c8d" font-size="11" text-anchor="middle">Leistung</text>

        <!-- Quadranten-Texte -->
        <text x="${padding + 10}" y="${padding + 20}" fill="${labelColors.potential}" font-size="12" font-weight="bold">Potenzial</text>
        <text x="${padding + plotSize - 10}" y="${padding + 20}" fill="${labelColors.competence}" font-size="12" font-weight="bold" text-anchor="end">Kompetenz</text>
        ${lowerLabels}

        <!-- Datenpunkte -->
        ${dotsHTML}
    </svg>`;
}

export function getMatrixDotHTML(cx, cy, name, imp, perf, fillColor = '#3498db') {
    return `<circle cx="${cx}" cy="${cy}" r="6" fill="${fillColor}" stroke="#fff" stroke-width="1"
            class="matrix-dot"
            data-name="${escapeHtml(name)}" data-imp="${imp}" data-perf="${perf}" />`;
}

// Mini-Vergleichsgrafik: alle Partner als Lollipop-Reihe, der eigene hervorgehoben.
// Liefert SVG samt Maßen, damit Aufrufer es einbetten oder rastern können.
// Fremde Partner bleiben namenlos (graue Striche).
export function getMiniRankingSVG(allPartners, currentPartner) {
    if (!allPartners || allPartners.length === 0 || !currentPartner) return null;

    const sorted = [...allPartners].sort((a, b) => b.score - a.score);
    const maxAbs = Math.max(...sorted.map(p => Math.abs(p.score)), 1);
    const mode = CONFIG.DISPLAY.RANKING_MODE ? 'ranking' : 'neutral';
    const colors = CONFIG.DISPLAY.BAR_COLORS[mode];

    const rowH = 10;
    const currentRowH = 18;
    const nameW = 160;
    const barAreaW = 200;
    const midX = nameW + barAreaW / 2;
    const maxBarHalf = barAreaW / 2 - 5;
    const scoreW = 50;
    const totalW = nameW + barAreaW + scoreW;

    let totalH = 20;
    sorted.forEach(p => {
        totalH += (p.partnerId === currentPartner.partnerId) ? currentRowH : rowH;
    });
    totalH += 5;

    let rows = '';
    let yPos = 20;

    sorted.forEach(p => {
        const score = p.score;
        const isCurrent = p.partnerId === currentPartner.partnerId;
        const barLen = (Math.abs(score) / maxAbs) * maxBarHalf;
        const h = isCurrent ? currentRowH : rowH;
        const barH = isCurrent ? 12 : 3;
        const barY = yPos + (h - barH) / 2;

        if (isCurrent) {
            const color = score >= 0 ? colors.right : colors.left;
            const scoreStr = score >= 0 ? `+${Math.round(score)}` : `${Math.round(score)}`;

            rows += `<rect x="0" y="${yPos}" width="${totalW}" height="${h}" fill="#f0f7ff" rx="3"/>`;
            rows += `<text x="${nameW - 8}" y="${yPos + h/2 + 4}" text-anchor="end" font-size="11" font-weight="bold" fill="#333">${escapeHtml(p.partnerName)}</text>`;

            if (score >= 0) {
                rows += `<rect x="${midX}" y="${barY}" width="${barLen}" height="${barH}" fill="${color}" rx="2"/>`;
            } else {
                rows += `<rect x="${midX - barLen}" y="${barY}" width="${barLen}" height="${barH}" fill="${color}" rx="2"/>`;
            }

            rows += `<text x="${nameW + barAreaW + 5}" y="${yPos + h/2 + 4}" font-size="11" font-weight="bold" fill="${color}">${scoreStr}</text>`;
        } else {
            const color = '#bdc3c7';
            if (score >= 0) {
                rows += `<rect x="${midX}" y="${barY}" width="${barLen}" height="${barH}" fill="${color}" rx="1"/>`;
            } else {
                rows += `<rect x="${midX - barLen}" y="${barY}" width="${barLen}" height="${barH}" fill="${color}" rx="1"/>`;
            }
        }

        yPos += h;
    });

    const lineHTML = `<line x1="${midX}" y1="15" x2="${midX}" y2="${totalH - 5}" stroke="#e0e0e0" stroke-width="1"/>`;

    const svg = `<svg viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg">
        ${lineHTML}
        ${rows}
    </svg>`;

    return { svg, width: totalW, height: totalH, anzahl: sorted.length };
}

// Bereichsverteilung als SVG (Stapelbalken mit Legende) für Dokumente.
export function getAreaBarSVG(areaDistribution, colors) {
    if (!areaDistribution || areaDistribution.length === 0) return null;
    const gesamt = areaDistribution.reduce((summe, a) => summe + a.count, 0);
    if (gesamt === 0) return null;

    const alle = areaDistribution.map((a, idx) => ({ ...a, color: colors[idx % colors.length] }));
    const sichtbar = alle.filter(a => a.count > 0);
    if (sichtbar.length === 0) return null;

    const balkenH = 26;
    const zeilenH = 18;
    const schriftgroesse = 12;
    const swatch = 10;
    const swatchAbstand = 5;
    const itemAbstand = 16;
    const mindestBreite = 600;

    // Die Legende bleibt einzeilig und bestimmt die Breite der Grafik. SVG kennt keinen
    // Textumbruch, die Textbreite wird daher aus der Zeichenzahl geschätzt (Arial 12 px).
    const textbreite = (text) => swatch + swatchAbstand + text.length * schriftgroesse * 0.52;

    const eintraege = sichtbar.map(a => {
        const anteil = (a.count / gesamt * 100).toFixed(1);
        const text = `${a.segmentName}: ${a.count} (${anteil} %)`;
        return { color: a.color, text, breite: textbreite(text) };
    });

    // Die Breite richtet sich nach der vollständigen Segmentliste und einer Schablone für
    // die Zahlen, nicht nach den Werten dieses Partners. Dadurch ist sie auf jedem Blatt
    // gleich — und damit auch die Schriftgröße im Dokument.
    const schablonenBreite = alle.reduce((summe, a) => summe + textbreite(`${a.segmentName}: 99 (99,9 %)`), 0)
        + itemAbstand * Math.max(0, alle.length - 1);
    const breite = Math.ceil(Math.max(mindestBreite, schablonenBreite));

    let x = 0;
    let balken = '';
    sichtbar.forEach(a => {
        const w = (a.count / gesamt) * breite;
        balken += `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${balkenH}" fill="${a.color}"/>`;
        x += w;
    });

    let legende = '';
    let xPos = 0;
    const y = balkenH + 10;
    eintraege.forEach(eintrag => {
        legende += `<rect x="${xPos.toFixed(1)}" y="${y + 3}" width="${swatch}" height="${swatch}" fill="${eintrag.color}"/>`;
        legende += `<text x="${(xPos + swatch + swatchAbstand).toFixed(1)}" y="${y + 12}" font-size="${schriftgroesse}" fill="#2c3e50">${escapeHtml(eintrag.text)}</text>`;
        xPos += eintrag.breite + itemAbstand;
    });

    const hoehe = balkenH + 10 + zeilenH + 6;

    const svg = `<svg viewBox="0 0 ${breite} ${hoehe}" width="${breite}" height="${hoehe}" xmlns="http://www.w3.org/2000/svg">
        ${balken}
        ${legende}
    </svg>`;

    return { svg, width: breite, height: hoehe, gesamt };
}
