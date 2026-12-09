/*
  Datei: /var/www/html/js/score_analyse.js
  Zweck: JS-Logik für Partner Score Analyse
  (c) - Dr. Ralf Korell, 2025/26

  # Modified: 27.11.2025, 15:30 - Layout Clean-Up: Removed Rank Column, Aligned Score Bar & Value horizontally
  # Modified: 27.11.2025, 13:00 - Added XSS protection (escapeHtml) for user inputs
  # Modified: 27.11.2025, 14:30 - Centralized configuration via config.js (AP 6)
  # Modified: 27.11.2025, 14:45 - FIX: Memory Leaks & Race Condition via Event Delegation (AP 7)
  # Modified: 27.11.2025, 15:15 - FIX: Analysis failure (AP 8 regression). Converted to ES6 module import.
  # Modified: 27.11.2025, 17:00 - Performance Optimization (AP 12): Implemented Lazy Loading for details. 
  # Modified: 27.11.2025, 18:00 - CSS Cleanup (AP 14): Replaced inline styles with CSS classes.
  # Modified: 27.11.2025, 18:35 - Code Quality: Converted snake_case DB fields to camelCase in frontend logic (AP 16).
  # Modified: 28.11.2025, 12:45 - CSS Cleanup (AP 19): Replaced remaining inline styles with utility classes.
  # Modified: 28.11.2025, 12:46 - FIX (AP 20): Use visibility instead of display for Matrix tooltip to prevent layout jumping.
  # Modified: 28.11.2025, 13:00 - AP 21: CamelCase consolidation for matrixDetails and generalComments
  # Modified: 28.11.2025, 15:45 - AP 24 FIX: Use central CONFIG/utils AND restored missing exportToCSV function
  # Modified: 28.11.2025, 16:00 - AP 25: Extracted HTML generation to templates.js
  # Modified: 28.11.2025, 20:15 - AP 29.3: Implement proactive login gatekeeper
  # Modified: 29.11.2025, 12:00 - AP 31: Map awarenessPct to frontend
  # Modified: 29.11.2025, 16:00 - CRITICAL FIX: Restored missing Tree-View logic & Implemented DBC Visuals (AP I.3)
  # Modified: 29.11.2025, 20:30 - AP 32: Implemented soft filter initialization (set min only, keep html default value)
  # Modified: 29.11.2025, 23:15 - AP 35: Added Jitter logic to Matrix generation to solve overplotting
  # Modified: 29.11.2025, 23:45 - AP 36: Integration of Structure Table and new DB-based data loading
  # Modified: 30.11.2025, 10:39 - AP 39: Matrix redesign - coordinate mapping with padding buffer to prevent clipping
  # Modified: 02.12.2025, 17:30 - AP 43: Replaced all Magic Numbers with CONFIG references
  # Modified: 2026-02-14 - AP 50: Fraud-Detection Panel (parallel fetch + UI)
  # Modified: 2026-02-14 - AP 50: Fix: Fraud-Panel bleibt nach Ausschluss bedienbar (Option C)
  # Modified: 2026-02-14 - Teilnehmerzahlen im Abteilungsbaum (per Survey, via MagicMirrorModuleStats)
  # Modified: 2026-02-14 - AP 50: Fraud-Panel IP-Clustering + Sortierung (Severity DESC, Score 5 vor 1)
  # Modified: 2026-02-14 - AP 50: Info-Sticker (i) im Fraud-Panel-Header mit Hilfetext aus app_texts
  # Modified: 2026-03-02 - AP 56: Area Distribution (camelCase Mapping, vBar in row, hBar in modal)
  # Modified: 2026-03-02 - AP 57: Report-Button + openPartnerReport()
  # Modified: 2026-03-10 - AP 58: Partner-Filter Panel (Checkbox-Grid, Suche, Sortierung, getFilteredData)
  # Modified: 2026-03-13 - AP 59: NPS-Verteilung (Promoter/Passive/Detractor) Mapping, Awareness-Logik entfernt
  # Modified: 2026-03-14 - AP 60: CSV-Export über Server-Funktion (denormalisierte Rohdaten)
  # Modified: 2026-04-10 - AP 61: Fraud-Panel Abteilungs-Zählung in Klammern bei Clustern
  # Modified: 2026-04-23 - AP 61: Blitz-Indikator erweitert um systematischen Manager/Team-Bias (V2a)
  # Modified: 2026-04-23 - AP 61: Action-Item Popup Fix (gerundete Importance), Matrix-Dots lila bei Handlungsbedarf
  # Modified: 2026-04-24 - Ergebnistabelle alphabetisch sortiert, Rang-Nummer entfernt
  # Modified: 2026-04-24 - "Partner Score Ranking" → "Partner Score Übersicht"
  # Modified: 2026-04-24 - "Manager/Team-Abweichungen" → "Unterschiede in der Wahrnehmung"
  # Modified: 2026-04-24 - Fraud-Detection: Severity 4 "Systematischer Bias" (Negativbias über alle Partner)
  # Modified: 2026-05-08 09:17 - Bias-Toggle für IPA-Matrix (Quadranten-Zoom: Origin auf (mean_perf, 3))
  # Modified: 2026-05-08 09:32 - Bias-Toggle korrigiert: Plot [3,max]², Bias-Schwelle als vertikale Linie bei mean_perf
  # Modified: 2026-05-08 09:42 - Bias-Toggle: rechte X-Grenze = max(perf) + 0.1 statt valueMax (Auto-Fit)
  # Modified: 2026-05-08 09:50 - Bias-Toggle: Jitter proportional zur Plot-Range (vorher visuell verkipptes Ranking)
  # Modified: 2026-05-08 10:05 - Bias-Toggle: Switch-UI rechts unten, Beschriftung "Ansicht ohne Bias", Quadranten-Labels Nebensache/Bonus im Zoom verborgen
  # Modified: 2026-05-08 10:15 - Bias-Toggle: Semantik invertiert (AN=Bias drin=Standard, AUS=Zoom), Label "Bias"
  # Modified: 2026-05-08 11:25 - Matrix nutzt ungerundete imp/perf, Pixel-Jitter ±2px, Action-Item-Filter konsistent gerundet
  # Modified: 2026-05-08 11:50 - Tabellen-Balken: Anzeige-Schwelle auf count > 0 (vorher unterdrückt count_negative=1 bei score<0.5)
  # Modified: 2026-05-08 13:30 - Sortierbare Tabellenspalten (Partner / Kompetenz-Anzahl / Antworten / NPS) mit asc/desc-Toggle
  # Modified: 2026-05-08 13:50 - Sortier-Defaults pro Spalte: Partner asc, numerische Spalten desc beim ersten Klick
  # Modified: 2026-05-08 14:30 - Balken im neutralen Modus count-basiert (score-bereinigt); RANKING_MODE bleibt score-basiert
  # Modified: 2026-05-08 14:35 - Sortier-Achse "Partner-Profil" im RANKING_MODE = Score-Saldo, neutral = count_positive
  # Modified: 2026-10-09 14:27 - Login-Request sendet source='analyse' (Grundlage für Telegram-Ping, NOTIFY_ON_LOGIN)
  # Modified: 2026-10-20 18:50 - Handzettel: Button, Optionsdialog, Top-Listen, Rasterung der Punktgrafik, DOCX-Download
  # Modified: 2026-10-20 19:10 - Handzettel: Potenzial = relativ schwächste Kriterien hoher Wichtigkeit, Kommentare ergänzt
  # Modified: 2026-10-20 19:40 - Handzettel: Bereichsverteilung, Mini-Vergleichsgrafik, die drei Berichts-Anhänge
  # Modified: 2026-10-20 20:20 - Handzettel: Abschnitte abwählbar, Bias-Schalter folgt der Punktgrafik-Auswahl
  # Modified: 2026-10-20 20:10 - Handzettel: Hinweis zur gezoomten Punktgrafik ohne Aussage zur Vergleichbarkeit
  # Modified: 2026-10-22 09:50 - Handzettel: Bias-Auswahl, Umsätze-Abschnitt, NPS und K-Nummern in der Punktgrafik entfernt
  # Modified: 2026-10-22 10:05 - Handzettel-Deckblatt: Umfragename als Titel, "Handzettel" als Untertitel
  # Modified: 2026-10-22 11:15 - Handzettel: Terminkopf, Botschaften und Wrap-up als abwählbare Abschnitte
  # Modified: 2026-10-22 11:30 - Handzettel: Vergleichsgrafik gegen alle ausgewerteten Partner, nicht nur die gedruckten
*/

import { CONFIG } from './config.js';
import { escapeHtml, toggleGlobalLoader, interpolateColor } from './utils.js';
import * as Tpl from './templates.js';

document.addEventListener("DOMContentLoaded", function() {
    // Seitentitel aus Config
    const pageTitle = document.getElementById('page-title');
    if (pageTitle) pageTitle.textContent = CONFIG.BRANDING.CPQI_LONG;
    document.title = CONFIG.BRANDING.CPQI_LONG + ' - Partner Analyse';

    // Selektoren
    const surveySelect = document.getElementById('survey-filter');
    const departmentTreeContainer = document.getElementById('department-collapsing-tree');
    const minAnswersSlider = document.getElementById('min-answers-slider');
    const minAnswersValue = document.getElementById('min-answers-value');
    const filterForm = document.getElementById('analyse-filter-form');
    const resultSection = document.getElementById('result-section');
    const errorMessage = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    const closeErrorBtn = document.getElementById('close-error');
    const exportBtn = document.getElementById('export-btn');
    const reportBtn = document.getElementById('report-btn');
    const kriterienBtn = document.getElementById('kriterien-btn');
    const handzettelBtn = document.getElementById('handzettel-btn');
    const hzModal = document.getElementById('hz-modal');
    const hzCloseBtn = document.getElementById('hz-close');
    const hzStartBtn = document.getElementById('hz-start');
    const hzStatus = document.getElementById('hz-status');
    const partnerFilterSection = document.getElementById('partner-filter-section');

    const matrixModal = document.getElementById('matrix-modal');
    const closeMatrixBtn = document.getElementById('close-matrix');
    const matrixContainer = document.getElementById('matrix-container');
    const matrixTitle = document.getElementById('matrix-title');
    const matrixTooltip = document.getElementById('matrix-tooltip');
    
    const loginModal = document.getElementById('login-modal');
    const loginForm = document.getElementById('login-form');
    const loginPasswordInput = document.getElementById('login-password');
    const loginError = document.getElementById('login-error');
    
    const matrixControls = document.querySelector('.matrix-controls');
    
    let appTexts = {};
    const infoModal = document.getElementById('global-info-modal');
    const closeInfoBtn = document.getElementById('close-info-modal');

    const fraudSection = document.getElementById('fraud-section');

    let analysisData = [];
    let currentPartnerDetails = null;
    let currentFilterState = null;
    let _deptCounts = null;
    let selectedPartnerIds = null;  // null = alle, Set = Auswahl
    let surveyMap = {};             // id → Survey-Objekt (inkl. ranking_mode)
    let rankingMode = false;        // aktiver Darstellungsmodus
    let biasMode = false;           // Bias-Toggle: Quadranten-Zoom auf (mean_perf, 3)
    let sortColumn = null;          // 'partner' | 'kompetenz' | 'answers' | 'nps'  (null = Default)
    let sortDirection = 'asc';      // 'asc' | 'desc'

    function applyDisplayMode(isRanking) {
        rankingMode = isRanking;
        CONFIG.DISPLAY.RANKING_MODE = isRanking;
        const mode = isRanking ? 'ranking' : 'neutral';
        const root = document.documentElement;
        root.style.setProperty('--bar-left-color', CONFIG.DISPLAY.BAR_COLORS[mode].left);
        root.style.setProperty('--bar-right-color', CONFIG.DISPLAY.BAR_COLORS[mode].right);
        root.style.setProperty('--bar-left-gradient', CONFIG.DISPLAY.BAR_GRADIENTS[mode].left);
        root.style.setProperty('--bar-right-gradient', CONFIG.DISPLAY.BAR_GRADIENTS[mode].right);
    }

    function getRankingModeFromSelection() {
        const selected = Array.from(surveySelect.selectedOptions);
        // Wenn mindestens eine gewählte Survey ranking_mode hat → ranking
        return selected.some(opt => surveyMap[opt.value]?.ranking_mode);
    }

    // Initial Load
    initializeFilters();
    fetchSurveys();
    fetchDepartments();

    // Event Listeners
    minAnswersSlider.addEventListener('input', () => { minAnswersValue.textContent = minAnswersSlider.value; });
    closeErrorBtn.addEventListener('click', () => { errorMessage.style.display = 'none'; });
    
    closeMatrixBtn.addEventListener('click', () => { matrixModal.style.display = 'none'; });
    window.addEventListener('click', (e) => { if (e.target === matrixModal) matrixModal.style.display = 'none'; });

    const biasToggle = document.getElementById('bias-toggle');
    if (biasToggle) {
        biasToggle.addEventListener('change', () => {
            // Toggle AN = Bias drin = Standard-Ansicht; Toggle AUS = Bias raus = Zoom
            biasMode = !biasToggle.checked;
            if (currentPartnerDetails) renderMatrixSVG(currentPartnerDetails.matrixDetails);
        });
    }

    if(closeInfoBtn) closeInfoBtn.addEventListener('click', () => { infoModal.style.display = 'none'; });
    if(infoModal) infoModal.addEventListener('click', (e) => {
        if (e.target === infoModal) infoModal.style.display = 'none';
    });

    if(exportBtn) exportBtn.addEventListener('click', exportToCSV);
    if(reportBtn) reportBtn.addEventListener('click', openPartnerReport);
    if(kriterienBtn) kriterienBtn.addEventListener('click', openKriterienAnalyse);
    if(handzettelBtn) handzettelBtn.addEventListener('click', openHandzettelDialog);
    if(hzCloseBtn) hzCloseBtn.addEventListener('click', () => { hzModal.style.display = 'none'; });
    if(hzStartBtn) hzStartBtn.addEventListener('click', erzeugeHandzettel);
    window.addEventListener('click', (e) => { if (e.target === hzModal) hzModal.style.display = 'none'; });
    surveySelect.addEventListener('change', onSurveySelectionChange);

    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLogin(loginPasswordInput.value);
        });
    }

    window.openInfoModal = function(category) {
        const content = appTexts[category] || "<p>Information wird geladen oder ist nicht verfügbar.</p>";
        document.getElementById('info-modal-body').innerHTML = content;
        infoModal.style.display = 'flex';
    }
    
    filterForm.addEventListener('submit', function(e) {
        e.preventDefault();
        // Sortierung zurück auf Default beim erneuten Filtern
        sortColumn = null;
        sortDirection = 'asc';
        analyseScores();
    });

    // Event Delegation
    resultSection.addEventListener('click', function(e) {
        // Sortier-Header
        const sortHeader = e.target.closest('.column-header-tile.sortable');
        if (sortHeader) {
            const col = sortHeader.dataset.sort;
            const defaults = { partner: 'asc', kompetenz: 'desc', answers: 'desc', nps: 'desc' };
            if (sortColumn === col) {
                sortDirection = (sortDirection === 'asc') ? 'desc' : 'asc';
            } else {
                sortColumn = col;
                sortDirection = defaults[col] || 'asc';
            }
            renderResultTable(getFilteredData());
            return;
        }

        const insightIcon = e.target.closest('.insight-icon');
        if (insightIcon) {
            e.stopPropagation();
            handleInsightClickAsync(insightIcon.dataset.action, insightIcon.dataset.id);
            return;
        }

        const partnerRow = e.target.closest('.partner-row-clickable');
        if (partnerRow) {
            openMatrixAsync(partnerRow.getAttribute('data-partner-id'));
            return;
        }
    });
    
    matrixContainer.addEventListener('mouseenter', function(e) {
        const dot = e.target.closest('.matrix-dot');
        if (dot) {
            const name = dot.getAttribute('data-name');
            const i = dot.getAttribute('data-imp');
            const p = dot.getAttribute('data-perf');
            matrixTooltip.textContent = `${name} (I: ${i} / P: ${p})`;
            matrixTooltip.style.visibility = 'visible'; 
        }
    }, true);

    matrixContainer.addEventListener('mouseleave', function(e) {
        if (!e.relatedTarget || !e.relatedTarget.closest('.matrix-dot')) {
             matrixTooltip.style.visibility = 'hidden'; 
        }
    }, true);

    function initializeFilters() {
        if (CONFIG.ANALYSIS.MIN_ANSWERS_LIMIT) {
            minAnswersSlider.min = CONFIG.ANALYSIS.MIN_ANSWERS_LIMIT;
            minAnswersValue.textContent = minAnswersSlider.value;
        }
    }

    // Login Helper
    function showLoginModal() {
        if (loginModal) {
            loginModal.style.display = 'flex';
            if(loginPasswordInput) loginPasswordInput.focus();
        }
    }

    function handleLogin(password) {
        toggleGlobalLoader(true);
        if(loginError) loginError.style.display = 'none';

        fetch('php/login.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: password, source: 'analyse' })
        })
        .then(response => response.json())
        .then(data => {
            toggleGlobalLoader(false);
            if (data.success) {
                location.reload();
            } else {
                if(loginError) {
                    loginError.textContent = data.error || 'Login fehlgeschlagen';
                    loginError.style.display = 'block';
                }
            }
        })
        .catch(err => {
            toggleGlobalLoader(false);
            if(loginError) {
                loginError.textContent = 'Verbindungsfehler';
                loginError.style.display = 'block';
            }
        });
    }

    function showLoader() { if(loadingOverlay) { loadingOverlay._timeout = setTimeout(() => { loadingOverlay.style.display = 'flex'; }, 300); } }
    function hideLoader() { if(loadingOverlay) { clearTimeout(loadingOverlay._timeout); loadingOverlay.style.display = 'none'; } }
    function showError(msg) { if(errorText && errorMessage) { errorText.textContent = msg; errorMessage.style.display = 'flex'; } }

    function setExportButtonState(enabled) {
        if (!exportBtn) return;
        exportBtn.disabled = !enabled;
        if (enabled) {
            exportBtn.classList.replace('btn-secondary', 'btn-primary');
        } else {
            exportBtn.classList.replace('btn-primary', 'btn-secondary');
        }
        if (reportBtn) {
            reportBtn.disabled = !enabled;
            if (enabled) reportBtn.classList.replace('btn-secondary', 'btn-primary');
            else reportBtn.classList.replace('btn-primary', 'btn-secondary');
        }
        if (handzettelBtn) {
            handzettelBtn.disabled = !enabled;
            if (enabled) handzettelBtn.classList.replace('btn-secondary', 'btn-primary');
            else handzettelBtn.classList.replace('btn-primary', 'btn-secondary');
        }
        if (kriterienBtn) {
            const isRanking = getRankingModeFromSelection();
            kriterienBtn.style.display = (enabled && isRanking) ? '' : 'none';
            kriterienBtn.disabled = !enabled;
            if (enabled) kriterienBtn.classList.replace('btn-secondary', 'btn-primary');
            else kriterienBtn.classList.replace('btn-primary', 'btn-secondary');
        }
    }

    // --- Partner-Filter (AP 58) ---

    function getFilteredData() {
        if (!selectedPartnerIds) return analysisData;
        return analysisData.filter(p => selectedPartnerIds.has(p.partnerId));
    }

    function renderPartnerFilterPanel(data) {
        if (!partnerFilterSection) return;
        if (!data || data.length === 0) { partnerFilterSection.innerHTML = ''; return; }

        const total = data.length;
        let currentSort = 'alpha'; // 'alpha' oder 'grouped'

        // Sortgroup-Namen aus CONFIG oder Fallback
        const sortGroupNames = CONFIG.SORT_GROUP_NAMES || { 1: 'Gruppe 1', 2: 'Gruppe 2', 3: 'Gruppe 3' };

        function getSortedPartners(sortMode) {
            const sorted = [...data];
            if (sortMode === 'grouped') {
                sorted.sort((a, b) => (a.sortGroup || 99) - (b.sortGroup || 99) || a.partnerName.localeCompare(b.partnerName, 'de'));
            } else {
                sorted.sort((a, b) => a.partnerName.localeCompare(b.partnerName, 'de'));
            }
            return sorted;
        }

        function buildGrid(sortMode, searchTerm) {
            const sorted = getSortedPartners(sortMode);
            const lowerSearch = (searchTerm || '').toLowerCase().trim();
            let html = '';
            let lastGroup = null;

            for (const p of sorted) {
                const matchesSearch = !lowerSearch || p.partnerName.toLowerCase().includes(lowerSearch);
                const displayStyle = matchesSearch ? '' : ' style="display:none;"';
                const isSelected = !selectedPartnerIds || selectedPartnerIds.has(p.partnerId);
                const checkedAttr = isSelected ? ' checked' : '';
                const deselClass = isSelected ? '' : ' deselected';
                if (sortMode === 'grouped' && p.sortGroup !== lastGroup) {
                    lastGroup = p.sortGroup;
                    const groupName = sortGroupNames[lastGroup] || `Gruppe ${lastGroup || '?'}`;
                    html += `<div class="partner-filter-group-label"${displayStyle}>${escapeHtml(groupName)}</div>`;
                }

                html += `<label class="partner-filter-item${deselClass}"${displayStyle} data-partner-id="${p.partnerId}">
                    <input type="checkbox" value="${p.partnerId}"${checkedAttr}>
                    ${escapeHtml(p.partnerName)}
                </label>`;
            }
            return html;
        }

        function getHeaderText() {
            if (!selectedPartnerIds) return `Partner-Auswahl: Alle ${total} Partner`;
            const count = selectedPartnerIds.size;
            if (count === total) return `Partner-Auswahl: Alle ${total} Partner`;
            return `Partner-Auswahl: ${count} von ${total} Partner`;
        }

        function onSelectionChange() {
            // Header-Text aktualisieren
            const headerTextEl = partnerFilterSection.querySelector('.pf-header-text');
            if (headerTextEl) headerTextEl.textContent = getHeaderText();

            // Ergebnistabelle und Buttons aktualisieren
            renderResultTable(getFilteredData());
        }

        // Panel HTML aufbauen
        partnerFilterSection.innerHTML = `
            <div class="partner-filter-panel">
                <div class="partner-filter-header" id="pf-toggle">
                    <span class="chevron">&#9654;</span>
                    <span class="pf-header-text">${getHeaderText()}</span>
                </div>
                <div class="partner-filter-body" id="pf-body">
                    <div class="partner-filter-actions">
                        <button type="button" id="pf-select-all">Alle</button>
                        <button type="button" id="pf-select-none">Keine</button>
                        <input type="text" id="pf-search" placeholder="Suche...">
                        <div class="sort-radios">
                            <label><input type="radio" name="pf-sort" value="alpha" checked> Alphabetisch</label>
                            <label><input type="radio" name="pf-sort" value="grouped"> Gruppiert</label>
                        </div>
                    </div>
                    <div class="partner-filter-grid" id="pf-grid">
                        ${buildGrid('alpha', '')}
                    </div>
                </div>
            </div>`;

        // Toggle Accordion
        const header = partnerFilterSection.querySelector('#pf-toggle');
        const body = partnerFilterSection.querySelector('#pf-body');
        header.addEventListener('click', () => {
            header.classList.toggle('open');
            body.classList.toggle('open');
        });

        // Checkbox-Change (Event Delegation)
        const grid = partnerFilterSection.querySelector('#pf-grid');
        grid.addEventListener('change', (e) => {
            if (e.target.type !== 'checkbox') return;
            const id = parseInt(e.target.value);
            const item = e.target.closest('.partner-filter-item');

            if (e.target.checked) {
                if (selectedPartnerIds) {
                    selectedPartnerIds.add(id);
                    // Wenn alle wieder drin → null setzen
                    if (selectedPartnerIds.size === total) selectedPartnerIds = null;
                }
                if (item) item.classList.remove('deselected');
            } else {
                if (!selectedPartnerIds) {
                    // Erstes Abwählen: Set mit allen außer diesem erstellen
                    selectedPartnerIds = new Set(data.map(p => p.partnerId));
                }
                selectedPartnerIds.delete(id);
                if (item) item.classList.add('deselected');
            }
            onSelectionChange();
        });

        // Alle-Button
        partnerFilterSection.querySelector('#pf-select-all').addEventListener('click', () => {
            selectedPartnerIds = null;
            grid.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = true; });
            grid.querySelectorAll('.partner-filter-item').forEach(el => el.classList.remove('deselected'));
            onSelectionChange();
        });

        // Keine-Button
        partnerFilterSection.querySelector('#pf-select-none').addEventListener('click', () => {
            selectedPartnerIds = new Set();
            grid.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = false; });
            grid.querySelectorAll('.partner-filter-item').forEach(el => el.classList.add('deselected'));
            onSelectionChange();
        });

        // Suchfeld
        partnerFilterSection.querySelector('#pf-search').addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            grid.querySelectorAll('.partner-filter-item').forEach(el => {
                const name = el.textContent.toLowerCase();
                el.style.display = (!term || name.includes(term)) ? '' : 'none';
            });
            // Auch Gruppen-Labels ein-/ausblenden
            grid.querySelectorAll('.partner-filter-group-label').forEach(el => {
                const next = el.nextElementSibling;
                // Zeige Label wenn mindestens ein Item in der Gruppe sichtbar
                let hasVisible = false;
                let sib = el.nextElementSibling;
                while (sib && !sib.classList.contains('partner-filter-group-label')) {
                    if (sib.style.display !== 'none') hasVisible = true;
                    sib = sib.nextElementSibling;
                }
                el.style.display = hasVisible ? '' : 'none';
            });
        });

        // Sortierung
        partnerFilterSection.querySelectorAll('input[name="pf-sort"]').forEach(radio => {
            radio.addEventListener('change', () => {
                currentSort = radio.value;
                const searchTerm = partnerFilterSection.querySelector('#pf-search').value;
                grid.innerHTML = buildGrid(currentSort, searchTerm);
            });
        });
    }

    // --- DATA LOADING LOGIC (Surveys & Departments) ---

    function fetchSurveys() { 
        fetch('php/get_data.php')
            .then(response => response.json())
            .then(data => {
                if (data.auth_status && data.auth_status.enabled && !data.auth_status.logged_in) {
                    showLoginModal();
                    return;
                }

                if (data.app_texts) appTexts = data.app_texts;
                if (data && data.surveys) {
                    surveySelect.innerHTML = '';
                    surveyMap = {};
                    let anyActive = false;
                    data.surveys.forEach(survey => {
                        surveyMap[survey.id] = survey;
                        const opt = document.createElement('option');
                        opt.value = survey.id;
                        opt.textContent = survey.name;
                        if (survey.is_active) {
                            opt.selected = true;
                            anyActive = true;
                        }
                        surveySelect.appendChild(opt);
                    });
                    if (!anyActive && surveySelect.options.length) surveySelect.options[0].selected = true;
                    applyDisplayMode(getRankingModeFromSelection());
                }
                onSurveySelectionChange();
            });
    }

    function fetchDepartments() {
        fetch('php/get_data.php')
            .then(response => response.json())
            .then(data => {
                if (data.app_texts) appTexts = data.app_texts;
                if (data && data.departments && departmentTreeContainer) {
                    departmentTreeContainer.innerHTML = '';
                    const departments = data.departments.map(dep => ({
                        ...dep,
                        id: Number(dep.id),
                        parent_id: (dep.parent_id === null || dep.parent_id === undefined || dep.parent_id === "") ? null : Number(dep.parent_id),
                        display_order: dep.display_order !== null && dep.display_order !== undefined ? Number(dep.display_order) : null,
                        children: []
                    }));
                    const deptMap = {};
                    departments.forEach(dep => { deptMap[dep.id] = dep; });
                    const roots = [];
                    departments.forEach(dep => {
                        if (dep.parent_id === null) roots.push(dep);
                        else if (deptMap[dep.parent_id]) deptMap[dep.parent_id].children.push(dep);
                    });
                    
                    function renderNode(node) { 
                        const nodeDiv = document.createElement('div');
                        nodeDiv.className = 'tree-node';
                        const headerDiv = document.createElement('div');
                        headerDiv.className = 'tree-header';
                        const chevron = document.createElement('span');
                        chevron.className = 'chevron';
                        if (node.children.length > 0) {
                            chevron.textContent = node._expanded ? "▼" : "▶";
                            chevron.addEventListener('click', function(e) {
                                node._expanded = !node._expanded;
                                renderTree();
                                e.stopPropagation();
                            });
                        } else {
                            chevron.classList.add('chevron-leaf');
                            chevron.textContent = "▶";
                        }
                        const checkbox = document.createElement('input');
                        checkbox.type = "checkbox";
                        checkbox.value = node.id;
                        checkbox.checked = !!node._checked;
                        checkbox.indeterminate = !!node._indeterminate;
                        checkbox.addEventListener('change', function(e) {
                            setCheckState(node, checkbox.checked);
                            updateParentIndeterminate(node);
                            renderTree();
                            e.stopPropagation();
                        });
                        const label = document.createElement('label');
                        label.textContent = node.name;
                        label.addEventListener('click', function(e) {
                            checkbox.checked = !checkbox.checked;
                            checkbox.dispatchEvent(new Event('change'));
                            e.stopPropagation();
                        });
                        headerDiv.appendChild(chevron);
                        headerDiv.appendChild(checkbox);
                        headerDiv.appendChild(label);
                        const countSpan = document.createElement('span');
                        countSpan.className = 'dept-count';
                        countSpan.dataset.deptId = node.id;
                        if (_deptCounts && _deptCounts.hasOwnProperty(node.id)) {
                            const c = _deptCounts[node.id];
                            countSpan.textContent = ` (${c})`;
                            if (c === 0) countSpan.classList.add('zero');
                        }
                        label.appendChild(countSpan);
                        nodeDiv.appendChild(headerDiv);
                        if (node.children.length > 0 && node._expanded) {
                            const childrenDiv = document.createElement('div');
                            childrenDiv.className = 'tree-children'; 
                            node.children.sort((a, b) => {
                                // Knoten mit display_order zuerst, nach display_order sortiert
                                const aOrd = a.display_order !== null ? a.display_order : Infinity;
                                const bOrd = b.display_order !== null ? b.display_order : Infinity;
                                if (aOrd !== bOrd) return aOrd - bOrd;
                                return a.name.localeCompare(b.name);
                            }).forEach(child => {
                                childrenDiv.appendChild(renderNode(child));
                            });
                            nodeDiv.appendChild(childrenDiv);
                        }
                        return nodeDiv;
                    }
                    function setCheckState(node, checked) {
                        node._checked = checked;
                        node._indeterminate = false;
                        if (node.children) node.children.forEach(child => setCheckState(child, checked));
                    }
                    function updateParentIndeterminate(node) {
                        if (node.parent_id !== null && deptMap[node.parent_id]) {
                            const parent = deptMap[node.parent_id];
                            const total = parent.children.length;
                            const checked = parent.children.filter(c => c._checked).length;
                            const indet = parent.children.filter(c => c._indeterminate).length;
                            if (checked === total) { parent._checked = true; parent._indeterminate = false; } 
                            else if (checked === 0 && indet === 0) { parent._checked = false; parent._indeterminate = false; } 
                            else { parent._checked = false; parent._indeterminate = true; }
                            updateParentIndeterminate(parent);
                        }
                    }
                    function expandRoots(nodes) {
                        nodes.forEach(n => {
                            if (typeof n._expanded === "undefined") n._expanded = true;
                            if (n.children.length > 0) expandRoots(n.children);
                        });
                    }
                    expandRoots(roots);
                    function renderTree() {
                        departmentTreeContainer.innerHTML = '';
                        roots.sort((a, b) => a.name.localeCompare(b.name)).forEach(root => {
                            departmentTreeContainer.appendChild(renderNode(root));
                        });
                    }
                    renderTree();
                    onSurveySelectionChange();
                }
            });
    }

    // --- DEPARTMENT COUNTS (Teilnehmerzahlen im Abteilungsbaum) ---

    function onSurveySelectionChange() {
        const selected = Array.from(surveySelect.selectedOptions);
        applyDisplayMode(getRankingModeFromSelection());
        if (selected.length === 1) {
            updateDepartmentCounts(parseInt(selected[0].value));
        } else {
            clearDepartmentCounts();
        }
    }

    function updateDepartmentCounts(surveyId) {
        fetch(`php/MagicMirrorModuleStats.php?survey_id=${surveyId}`)
            .then(resp => resp.json())
            .then(data => {
                _deptCounts = {};
                function flatten(node) {
                    _deptCounts[node.id] = node.count;
                    if (node.children) node.children.forEach(flatten);
                }
                const roots = Array.isArray(data.root) ? data.root : [data.root];
                roots.forEach(flatten);

                departmentTreeContainer.querySelectorAll('.dept-count').forEach(span => {
                    const id = parseInt(span.dataset.deptId);
                    if (_deptCounts.hasOwnProperty(id)) {
                        const c = _deptCounts[id];
                        span.textContent = ` (${c})`;
                        span.className = c === 0 ? 'dept-count zero' : 'dept-count';
                    } else {
                        span.textContent = ' (0)';
                        span.className = 'dept-count zero';
                    }
                });
            })
            .catch(() => { clearDepartmentCounts(); });
    }

    function clearDepartmentCounts() {
        _deptCounts = null;
        departmentTreeContainer.querySelectorAll('.dept-count').forEach(span => {
            span.textContent = '';
        });
    }

    // --- CORE LOGIC (ANALYSE & VISUALISIERUNG V2.2) ---

    function analyseScores(keepExclusions = false) {
        const surveyIds = Array.from(surveySelect.selectedOptions).map(opt => parseInt(opt.value));
        const departmentCheckboxes = departmentTreeContainer.querySelectorAll('input[type="checkbox"]:checked');
        const departmentIds = Array.from(departmentCheckboxes).map(cb => parseInt(cb.value));
        let managerFilter = "alle";
        const mgrRadio = document.querySelector('input[name="manager-filter"]:checked');
        if(mgrRadio) managerFilter = mgrRadio.value;
        const minAnswers = parseInt(minAnswersSlider.value);

        if (!surveyIds.length || !departmentIds.length) {
            showError("Bitte mindestens einen Survey und eine Abteilung auswählen.");
            return;
        }

        currentFilterState = {
            survey_ids: surveyIds,
            manager_filter: managerFilter,
            department_ids: departmentIds
        };

        resultSection.innerHTML = "";
        if (!keepExclusions) {
            excludedParticipantIds = [];
            fraudSection.innerHTML = "";
        }
        setExportButtonState(false);
        toggleGlobalLoader(true);

        fetch('php/partner_score_analyse.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                ...currentFilterState,
                min_answers: minAnswers,
                exclude_ids: excludedParticipantIds
            })
        })
        .then(resp => {
            if (resp.status === 401) {
                showLoginModal();
                throw new Error("Login required");
            }
            return resp.json();
        })
        .then(data => {
            toggleGlobalLoader(false);
            if (Array.isArray(data) && data.length > 0) {
                analysisData = data.map(row => ({
                    partnerId: row.partner_id,
                    partnerName: row.partner_name,
                    score: row.score,
                    totalAnswers: row.total_answers,
                    globalParticipantCount: row.global_participant_count,
                    maxScore: parseInt(row.max_score || 0),

                    scorePositive: parseFloat(row.score_positive || 0),
                    scoreNegative: Math.abs(parseFloat(row.score_negative || 0)),
                    countPositive: parseInt(row.count_positive || 0),
                    countNegative: parseInt(row.count_negative || 0),

                    awarenessPct: parseInt(row.awareness_pct || 0),

                    npsScore: row.nps_score,
                    npsPromoterPct: parseInt(row.nps_promoter_pct || 0),
                    npsPassivePct: parseInt(row.nps_passive_pct || 0),
                    npsDetractorPct: parseInt(row.nps_detractor_pct || 0),
                    commentCount: row.comment_count,
                    maxDivergence: row.max_divergence,
                    bias: row.bias,
                    hasActionItem: row.has_action_item,
                    numAssessorsMgr: row.num_assessors_mgr,
                    numAssessorsTeam: row.num_assessors_team,
                    areaDistribution: (row.area_distribution || []).map(a => ({
                        segmentId: a.segment_id,
                        segmentName: a.segment_name,
                        displayOrder: a.display_order,
                        count: parseInt(a.participant_count)
                    })),
                    areaColors: CONFIG.COLORS.AREA_COLORS,
                    logoFile: row.logo_file || null,
                    sortGroup: parseInt(row.sortgroup || 0)
                }));

                selectedPartnerIds = null;
                renderResultTable(analysisData);
                renderPartnerFilterPanel(analysisData);
                setExportButtonState(true);

                // Fraud-Detection erst nach erfolgreicher Analyse laden
                if (!keepExclusions) {
                    fetchFraudData(currentFilterState);
                }
            } else if (data && data.message) {
                resultSection.innerHTML = `<div class="selection-info">${data.message}</div>`;
                analysisData = [];
                fraudSection.innerHTML = "";
                partnerFilterSection.innerHTML = "";
                setExportButtonState(false);
            } else if (data && data.error) {
                showError(data.error);
                analysisData = [];
                fraudSection.innerHTML = "";
                partnerFilterSection.innerHTML = "";
                setExportButtonState(false);
            } else {
                showError("Unbekanntes Antwortformat.");
                analysisData = [];
                partnerFilterSection.innerHTML = "";
                setExportButtonState(false);
            }
        })
        .catch(err => {
            toggleGlobalLoader(false);
            if (err.message !== "Login required") {
                showError("Analyse konnte nicht durchgeführt werden.");
            }
            analysisData = [];
            setExportButtonState(false);
        });
    }

    function renderResultTable(rows) {
        const globalCount = rows.length > 0 && rows[0].globalParticipantCount ? rows[0].globalParticipantCount : 0;

        let maxBarValue = 0;
        rows.forEach(r => {
            if (r.scorePositive > maxBarValue) maxBarValue = r.scorePositive;
            if (r.scoreNegative > maxBarValue) maxBarValue = r.scoreNegative;
        });
        if (maxBarValue === 0) maxBarValue = 1;

        // Bezugsgröße für count-basierte Balken im neutralen Modus: max Anzahl Kriterien je Partner
        let maxCriteria = 0;
        rows.forEach(r => {
            const t = (r.countPositive || 0) + (r.countNegative || 0);
            if (t > maxCriteria) maxCriteria = t;
        });
        if (maxCriteria === 0) maxCriteria = 1;

        const maxScore = rows.length > 0 && rows[0].maxScore ? rows[0].maxScore : 0;
        const titleText = rankingMode
            ? `Ergebnis: Partner Score Übersicht (Basierend auf ${globalCount} Teilnehmern, Maximal-Score: ${maxScore})`
            : `Ergebnis: Partner Übersicht (Basierend auf ${globalCount} Teilnehmern)`;
        let html = Tpl.getScoreTableStartHTML(titleText);

        const mode = rankingMode ? 'ranking' : 'neutral';

        // Sortierung: User-Override > Mode-Default
        const sortKeyFn = {
            partner:   r => r.partnerName,
            // Im RANKING_MODE: Score-Saldo (passt zur score-basierten Balkenlänge)
            // Im neutralen Modus: count_positive (passt zur count-basierten Balkenlänge)
            kompetenz: r => rankingMode
                ? (parseFloat(r.scorePositive || 0) - parseFloat(r.scoreNegative || 0))
                : parseInt(r.countPositive || 0),
            answers:   r => parseInt(r.totalAnswers || 0),
            nps:       r => (r.npsScore === null || r.npsScore === undefined) ? -Infinity : parseInt(r.npsScore)
        };

        if (sortColumn && sortKeyFn[sortColumn]) {
            const keyFn = sortKeyFn[sortColumn];
            const dir = sortDirection === 'asc' ? 1 : -1;
            rows = [...rows].sort((a, b) => {
                const av = keyFn(a), bv = keyFn(b);
                if (typeof av === 'string') return av.localeCompare(bv, 'de') * dir;
                return (av - bv) * dir;
            });
        } else if (rankingMode) {
            rows = [...rows].sort((a, b) => (b.scorePositive - b.scoreNegative) - (a.scorePositive - a.scoreNegative));
        } else {
            rows = [...rows].sort((a, b) => a.partnerName.localeCompare(b.partnerName, 'de'));
        }

        rows.forEach((row, idx) => {
            const posScore = Math.round(row.scorePositive);
            const negScore = Math.round(row.scoreNegative);
            // Anzeige-Schwelle: Balken/Count zeigen, sobald Kriterien gezählt wurden,
            // unabhängig vom gerundeten Score (sonst verschwinden Edge-Cases mit |Score| < 0.5)
            const showPos = row.countPositive > 0;
            const showNeg = row.countNegative > 0;
            // Balkenlänge: im RANKING_MODE score-basiert (zeigt Stärke), im neutralen Modus count-basiert (score-bereinigt)
            const posWidth = showPos
                ? (rankingMode ? (row.scorePositive / maxBarValue) * 100
                               : (row.countPositive  / maxCriteria) * 100)
                : 0;
            const negWidth = showNeg
                ? (rankingMode ? (row.scoreNegative / maxBarValue) * 100
                               : (row.countNegative  / maxCriteria) * 100)
                : 0;

            let slot1 = ''; 
            let slot2 = ''; 
            let slot3 = ''; 
            let slot4 = ''; 

            if (row.npsScore !== null && row.npsScore !== undefined) {
                const nps = parseInt(row.npsScore);
                let npsColor = CONFIG.COLORS.NPS_DETRACTOR; 
                if (nps >= 0 && nps <= CONFIG.ANALYSIS.NPS_THRESHOLDS.PASSIVE_LOW_MAX) {
                    npsColor = CONFIG.COLORS.NPS_PASSIVE_LOW;
                } else if (nps > CONFIG.ANALYSIS.NPS_THRESHOLDS.PASSIVE_LOW_MAX && nps <= CONFIG.ANALYSIS.NPS_THRESHOLDS.PASSIVE_HIGH_MAX) {
                    npsColor = CONFIG.COLORS.NPS_PASSIVE_HIGH;
                } else if (nps > CONFIG.ANALYSIS.NPS_THRESHOLDS.PASSIVE_HIGH_MAX) {
                    npsColor = CONFIG.COLORS.NPS_PROMOTER;
                }
                
                slot1 = Tpl.getInsightNpsHTML(nps, npsColor, row.npsPromoterPct, row.npsPassivePct, row.npsDetractorPct);
            }

            const commentCount = parseInt(row.commentCount || 0);
            if (commentCount > 0) {
                slot2 = Tpl.getInsightIconHTML('comments', row.partnerId, `${commentCount} Kommentare - Klick für Details`, `💬 <span class="action-count">${commentCount}</span>`);
            }

            if (parseInt(row.hasActionItem) === 1) {
                slot3 = Tpl.getInsightIconHTML('action', row.partnerId, 'Potenzial - Klick für Details', '⚠️');
            }

            const maxDiv = parseFloat(row.maxDivergence || 0);
            const cntMgr = parseInt(row.numAssessorsMgr || 0);
            const cntTeam = parseInt(row.numAssessorsTeam || 0);
            const bias = parseFloat(row.bias || 0);

            const hasV1 = cntMgr >= CONFIG.ANALYSIS.CONFLICT_MIN_ASSESSORS && cntTeam >= CONFIG.ANALYSIS.CONFLICT_MIN_ASSESSORS && maxDiv > CONFIG.ANALYSIS.CONFLICT_THRESHOLD;
            const hasV2 = cntMgr >= CONFIG.ANALYSIS.CONFLICT_MIN_ASSESSORS && cntTeam >= CONFIG.ANALYSIS.CONFLICT_MIN_ASSESSORS && Math.abs(bias) >= CONFIG.ANALYSIS.BIAS_THRESHOLD;

            if (hasV1 || hasV2) {
                const biasDir = bias > 0 ? 'Manager schätzt höher ein' : 'Team schätzt höher ein';
                const title = hasV1
                    ? `Maximale Divergenz: ${maxDiv.toFixed(1)} (Schwellenwert: ${CONFIG.ANALYSIS.CONFLICT_THRESHOLD})`
                    : `Systematischer Bias: Ø ${bias > 0 ? '+' : ''}${bias.toFixed(2)} (${biasDir})`;
                slot4 = Tpl.getInsightIconHTML('conflict', row.partnerId, title, '⚡');
            }

            html += Tpl.getScoreRowHTML_DBC(row, { slot1, slot2, slot3, slot4 }, {
                posWidth, negWidth,
                posCount: showPos ? row.countPositive : 0,
                negCount: showNeg ? row.countNegative : 0,
                posScore, negScore
            });
        });
        html += `</div>`;
        html += Tpl.getLegendHTML();
        resultSection.innerHTML = html;

        // Sort-Pfeil im aktiven Header setzen
        if (sortColumn) {
            const activeHeader = resultSection.querySelector(`.column-header-tile.sortable[data-sort="${sortColumn}"]`);
            if (activeHeader) {
                activeHeader.classList.add('active');
                const arrow = activeHeader.querySelector('.sort-arrow');
                if (arrow) arrow.textContent = sortDirection === 'asc' ? ' ▲' : ' ▼';
            }
        }
    }

    async function ensurePartnerDetails(partner, mitLoader = true) {
        if (partner.matrixDetails && partner.generalComments && partner.structureStats) {
            return partner; 
        }

        if (mitLoader) toggleGlobalLoader(true);
        try {
            const response = await fetch('php/get_partner_details.php', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    ...currentFilterState,
                    partner_id: partner.partnerId,
                    exclude_ids: excludedParticipantIds
                })
            });
            
            if (response.status === 401) {
                showLoginModal();
                throw new Error("Login required");
            }

            const details = await response.json();
            
            if (details.error) throw new Error(details.error);

            partner.matrixDetails = details.matrix_details;
            partner.generalComments = details.general_comments;
            partner.structureStats = details.structure_stats;
            
            return partner;
        } catch (e) {
            if (e.message !== "Login required") {
                alert("Fehler beim Laden der Details: " + e.message);
            }
            return null;
        } finally {
            if (mitLoader) toggleGlobalLoader(false);
        }
    }

    async function handleInsightClickAsync(action, partnerId) {
        let partner = analysisData.find(p => p.partnerId == partnerId);
        if (!partner) return;

        partner = await ensurePartnerDetails(partner);
        if (!partner) return;

        let title = "";
        let content = "";
        
        content += Tpl.getParticipantStructureHTML(partner.structureStats);
        content += "<hr style='margin: 15px 0; border: 0; border-top: 1px solid #eee;'>";

        if (action === 'comments') {
            title = `Kommentare zu ${escapeHtml(partner.partnerName)}`;
            if (partner.generalComments && partner.generalComments.length > 0) {
                content += Tpl.getCommentsListHTML('Allgemeines Feedback', partner.generalComments);
            }
            if (partner.matrixDetails) {
                const specific = partner.matrixDetails.filter(d => d.comments && d.comments.length > 0);
                if (specific.length > 0) {
                    content += Tpl.getSpecificCommentsHTML(specific);
                }
            }
        } 
        else if (action === 'action') {
            title = `Vorschlag für Handlungsfelder: ${escapeHtml(partner.partnerName)}`;
            if (partner.matrixDetails) {
                const items = partner.matrixDetails.filter(d =>
                    Math.round(parseFloat(d.imp) * 10) / 10 >= CONFIG.ANALYSIS.ACTION_ITEM.IMPORTANCE_MIN &&
                    parseFloat(d.perf) <= CONFIG.ANALYSIS.ACTION_ITEM.PERFORMANCE_MAX
                );
                if (items.length > 0) {
                    content += Tpl.getActionTableHTML(items);
                } else {
                    content += "<p>Keine spezifischen Handlungsfelder identifiziert.</p>";
                }
            }
        }
        else if (action === 'conflict') {
            title = `Unterschiede in der Wahrnehmung: ${escapeHtml(partner.partnerName)}`;
            if (partner.matrixDetails) {
                const details = partner.matrixDetails.filter(d => d.perf_mgr != null && d.perf_team != null);
                const conflicts = details.filter(d =>
                    Math.abs(parseFloat(d.perf_mgr) - parseFloat(d.perf_team)) > CONFIG.ANALYSIS.CONFLICT_THRESHOLD
                );

                // Bias berechnen
                const diffs = details.map(d => parseFloat(d.perf_mgr) - parseFloat(d.perf_team));
                const bias = diffs.length > 0 ? diffs.reduce((a, b) => a + b, 0) / diffs.length : 0;
                const mgrHigher = diffs.filter(d => d > 0).length;
                const teamHigher = diffs.filter(d => d < 0).length;
                const hasV1 = conflicts.length > 0;
                const hasV2 = Math.abs(bias) >= CONFIG.ANALYSIS.BIAS_THRESHOLD;

                const cntMgr = parseInt(partner.numAssessorsMgr || 0);
                const cntTeam = parseInt(partner.numAssessorsTeam || 0);

                if (cntMgr === 1 || cntTeam === 1) {
                    const wer = cntMgr === 1 ? 'Manager' : 'Team';
                    content += `<p style="color:#e67e22; font-weight:600; margin-bottom:10px;">Hinweis: Basiert auf einer einzelnen ${wer}-Bewertung.</p>`;
                }

                if (hasV1) {
                    // V1 (mit oder ohne V2): Kriterienliste
                    content += Tpl.getConflictTableHTML(conflicts);
                } else if (hasV2) {
                    // Nur V2: Bias-Darstellung
                    const biasDir = bias > 0 ? 'Manager' : 'Team';
                    const biasCount = bias > 0 ? mgrHigher : teamHigher;
                    content += `<p style="font-size:1.05em; margin-bottom:10px;"><strong>${biasDir}</strong> bewertet bei <strong>${biasCount} von ${details.length}</strong> Kriterien höher (Ø ${bias > 0 ? '+' : ''}${bias.toFixed(2)})</p>`;
                    content += `<p style="color:#666;">Keine einzelne große Abweichung, aber ein durchgängiges Muster.</p>`;
                }
            }
        }

        const modalBody = document.getElementById('info-modal-body');
        modalBody.innerHTML = Tpl.getModalContentHTML(title, content);
        document.getElementById('global-info-modal').style.display = 'flex';
    }

    // IPA Matrix Logic - AP 39/43: Coordinate mapping with padding buffer, CONFIG values
    function calculateStats(details) {
        const imps = details.map(d => parseFloat(d.imp));
        const perfs = details.map(d => parseFloat(d.perf));
        const sumImp = imps.reduce((a,b) => a+b, 0);
        const sumPerf = perfs.reduce((a,b) => a+b, 0);
        return { mean: { imp: sumImp / imps.length, perf: sumPerf / perfs.length } };
    }

    async function openMatrixAsync(partnerId) {
        let partner = analysisData.find(p => p.partnerId == partnerId);
        if (!partner) return;

        partner = await ensurePartnerDetails(partner);
        if (!partner || !partner.matrixDetails) return;

        currentPartnerDetails = partner;
        matrixTitle.textContent = "IPA Matrix: " + partner.partnerName;

        // AP 56: Area Distribution im Modal
        const areaContainer = document.getElementById('area-distribution-container');
        if (areaContainer) {
            areaContainer.innerHTML = Tpl.getAreaHBarHTML(partner.areaDistribution, partner.areaColors);
        }

        // Bias-Toggle bei jedem Öffnen zurücksetzen (Default: Standard-Ansicht = Bias drin)
        biasMode = false;
        if (biasToggle) biasToggle.checked = true;

        updateMatrixView('standard');
        matrixModal.style.display = 'flex';
    }

    function updateMatrixView(mode) {
        if (!currentPartnerDetails) return;
        renderMatrixSVG(currentPartnerDetails.matrixDetails);
    }

    // AP 43: Matrix rendering with CONFIG values
    function renderMatrixSVG(details) {
        matrixContainer.innerHTML = buildMatrixSVG(details);
    }

    // Liefert das Matrix-SVG als String. opts.bias uebersteuert den Toggle.
    function buildMatrixSVG(details, opts = {}) {
        const biasAktiv = (opts.bias !== undefined) ? opts.bias : biasMode;
        const size = CONFIG.UI.MATRIX_SIZE;
        const padding = CONFIG.UI.MATRIX_PADDING;
        const plotSize = size - (padding * 2);

        const valueMin = CONFIG.UI.MATRIX_VALUE_MIN;
        const valueMax = CONFIG.UI.MATRIX_VALUE_MAX;

        // Bias-Modus: Kompetenz-Quadrant [3, max(perf)] × [3, valueMax] auf vollen Plot aufgespannt.
        // Vertikale Hilfslinie wandert auf mean_perf (Bias-Schwelle).
        // Horizontale Hilfslinie liegt am unteren Plot-Rand (y=3, optisch verdeckt).
        let valueMinX = valueMin;
        let valueMinY = valueMin;
        let valueMaxX = valueMax;
        let valueMaxY = valueMax;
        let perfThreshold = -Infinity;
        let impThreshold  = -Infinity;
        let meanPerf = null;
        if (biasAktiv && details.length > 0) {
            const competence = details.filter(d => parseFloat(d.perf) >= 3 && parseFloat(d.imp) >= 3);
            if (competence.length > 0) {
                meanPerf = competence.reduce((s, d) => s + parseFloat(d.perf), 0) / competence.length;
                const maxPerf = competence.reduce((m, d) => Math.max(m, parseFloat(d.perf)), 0);
                valueMinX = 3;
                valueMinY = 3;
                valueMaxX = maxPerf + 0.1;  // kleines Padding rechts
                perfThreshold = 3;
                impThreshold  = 3;
            }
        }

        const rangeX = valueMaxX - valueMinX;
        const rangeY = valueMaxY - valueMinY;

        const scaleX = (val) => padding + ((val - valueMinX) / rangeX) * plotSize;
        const scaleY = (val) => padding + plotSize - ((val - valueMinY) / rangeY) * plotSize;

        // Pixel-Jitter (Mini-Sicherheitsnetz für theoretische identische Werte; sonst werden ungerundete Werte direkt verwendet)
        const PIX_JITTER = CONFIG.UI.MATRIX_PIXEL_JITTER;

        let dotsHTML = '';
        details.forEach(d => {
            const valImp = parseFloat(d.imp);
            const valPerf = parseFloat(d.perf);

            // Quadranten-Filter im Bias-Modus: nur Punkte rechts oben vom neuen Origin
            if (valPerf < perfThreshold || valImp < impThreshold) return;

            // Deterministischer Pixel-Jitter (Hash vom Namen)
            const hash = d.name.split('').reduce((h, c) => ((h << 5) - h) + c.charCodeAt(0), 0);
            const jPxX = ((hash % 100) / 100 - 0.5) * 2 * PIX_JITTER;
            const jPxY = (((hash >> 8) % 100) / 100 - 0.5) * 2 * PIX_JITTER;

            const cx = Math.max(padding, Math.min(padding + plotSize, scaleX(valPerf) + jPxX));
            const cy = Math.max(padding, Math.min(padding + plotSize, scaleY(valImp)  + jPxY));

            // Action-Item-Filter: 1-Dezimal-Round-Verhalten der alten DB-Skala bewahren
            const impRounded = Math.round(valImp * 10) / 10;
            const isAction = impRounded >= CONFIG.ANALYSIS.ACTION_ITEM.IMPORTANCE_MIN
                          && valPerf <= CONFIG.ANALYSIS.ACTION_ITEM.PERFORMANCE_MAX;
            const dotColor = isAction ? '#5C6BC0' : '#3498db';

            // data-Attribute mit gerundeten Werten für Tooltip-Anzeige
            dotsHTML += Tpl.getMatrixDotHTML(cx, cy, d.name, valImp.toFixed(1), valPerf.toFixed(1), dotColor);
        });

        let crossX, crossY;
        if (biasAktiv && meanPerf !== null) {
            crossX = scaleX(meanPerf);
            crossY = scaleY(3);  // unterer Plot-Rand → optisch verdeckt
        }

        return Tpl.getMatrixSVG_Standard(dotsHTML, size, padding, plotSize, crossX, crossY, biasAktiv);
    }

    // --- FRAUD DETECTION (AP 50) ---

    let fraudData = [];
    let excludedParticipantIds = [];

    function fetchFraudData(filterState) {
        fetch('php/get_fraud_data.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(filterState)
        })
        .then(resp => {
            if (resp.status === 401) return [];
            return resp.json();
        })
        .then(data => {
            if (Array.isArray(data) && data.length > 0) {
                fraudData = data;
                renderFraudPanel(data);
            } else {
                fraudData = [];
                renderFraudClean();
            }
        })
        .catch(() => {
            fraudData = [];
            fraudSection.innerHTML = '';
        });
    }

    function renderFraudClean() {
        fraudSection.innerHTML = `<div class="fraud-panel fraud-clean">
            <div class="fraud-header fraud-header-clean">
                Survey-Fraud-Detection: Keine Auffälligkeiten
            </div>
        </div>`;
    }

    function renderFraudPanel(rows) {
        // 1. IP-Gruppen bilden (Clustering)
        const ipGroups = {};
        const standalone = [];

        rows.forEach(r => {
            if (r.is_ip_duplicate && r.ip_hash) {
                if (!ipGroups[r.ip_hash]) ipGroups[r.ip_hash] = [];
                ipGroups[r.ip_hash].push(r);
            } else {
                standalone.push(r);
            }
        });

        // 2. Display-Items aufbauen
        const displayItems = [];

        Object.values(ipGroups).forEach(group => {
            const maxSev = Math.max(...group.map(r => r.severity));
            const straightliners = group.filter(r => r.is_straightliner);
            const slScores = [...new Set(straightliners.map(r => r.mode_score))];
            const pids = group.map(r => r.participant_id);
            const deptCounts = {};
            group.forEach(r => { deptCounts[r.department_name] = (deptCounts[r.department_name] || 0) + 1; });
            const depts = Object.entries(deptCounts).map(([name, count]) =>
                count > 1 ? `${name} (${count})` : name
            );

            displayItems.push({
                type: 'cluster',
                severity: maxSev,
                sortScore: slScores.length > 0 ? Math.max(...slScores) : null,
                participantIds: pids,
                count: group.length,
                slCount: straightliners.length,
                slScores,
                departments: depts
            });
        });

        standalone.forEach(r => {
            displayItems.push({
                type: 'single',
                severity: r.is_straightliner && r.mode_score === 3 ? 0 : r.severity,
                sortScore: r.is_straightliner ? r.mode_score : null,
                participantIds: [r.participant_id],
                entry: r
            });
        });

        // 3. Sortierung: Severity DESC, dann Score 5 vor 1 vor Rest
        displayItems.sort((a, b) => {
            if (a.severity !== b.severity) return b.severity - a.severity;
            const scoreOrd = (s) => s === 5 ? 0 : s === 1 ? 1 : s === null ? 3 : 2;
            return scoreOrd(a.sortScore) - scoreOrd(b.sortScore);
        });

        // 4. Render
        const totalParticipants = rows.length;
        const incidentCount = displayItems.length;
        const excludeInfo = excludedParticipantIds.length > 0
            ? ` (${excludedParticipantIds.length} Bewertungen ausgeschlossen)` : '';

        let bodyHTML = '';
        displayItems.forEach(item => {
            const pidsStr = item.participantIds.join(',');
            const isExcluded = item.participantIds.every(pid => excludedParticipantIds.includes(pid));

            if (item.type === 'cluster') {
                let sevClass, sevLabel;
                if (item.severity === 3) { sevClass = 'sev-3'; sevLabel = 'IP + Muster'; }
                else { sevClass = 'sev-2'; sevLabel = 'IP-Duplikat'; }

                let tags = `<span class="fraud-tag ip">${item.count}× gleiche IP</span>`;
                if (item.slCount > 0) {
                    const scoreStr = item.slScores.join('/');
                    tags += `<span class="fraud-tag pattern">${item.slCount}× Häufung identischer Bewertungen: Score ${scoreStr}</span>`;
                }

                const deptStr = item.departments.join(', ');

                bodyHTML += `<div class="fraud-row fraud-row-cluster${isExcluded ? ' fraud-row-excluded' : ''}" data-participant-ids="${pidsStr}">
                    <input type="checkbox" class="fraud-cb" value="${pidsStr}">
                    <span class="fraud-badge ${sevClass}">${sevLabel}</span>
                    <span>${tags}</span>
                    <span class="fraud-info">${escapeHtml(deptStr)}</span>
                </div>`;
            } else {
                const r = item.entry;
                const isHarmless = r.is_straightliner && r.mode_score === 3;
                let sevClass, sevLabel;
                if (r.is_bias) {
                    sevClass = 'sev-4';
                    sevLabel = 'Systematischer Bias';
                } else if (isHarmless) {
                    sevClass = 'sev-harmless';
                    sevLabel = 'Hinweis';
                } else {
                    sevClass = `sev-${r.severity}`;
                    sevLabel = r.severity >= 2 ? 'Auffällig' : 'Auffällig';
                }

                let tags = '';
                if (r.is_bias) {
                    tags += `<span class="fraud-tag bias">Ø ${r.avg_score.toFixed(1)} über ${r.bias_partner_count} Partner, ${r.bias_pct_high.toFixed(0)}% Scores ≥4</span>`;
                }
                if (r.is_straightliner) {
                    const tagClass = r.mode_score === 3 ? 'harmless' : 'pattern';
                    tags += `<span class="fraud-tag ${tagClass}">Häufung identischer Bewertungen: ${r.straightline_pct}% Score ${r.mode_score}</span>`;
                }

                const role = r.is_manager ? 'Manager' : 'Team';
                bodyHTML += `<div class="fraud-row${isExcluded ? ' fraud-row-excluded' : ''}" data-participant-ids="${r.participant_id}">
                    <input type="checkbox" class="fraud-cb" value="${r.participant_id}">
                    <span class="fraud-badge ${sevClass}">${escapeHtml(sevLabel)}</span>
                    <span>${tags}</span>
                    <span class="fraud-info">#${r.participant_id} · ${escapeHtml(r.department_name)} · ${role}</span>
                </div>`;
            }
        });

        fraudSection.innerHTML = `<div class="fraud-panel">
            <div class="fraud-header" id="fraud-toggle" style="position: relative;">
                <span class="chevron">▶</span>
                Survey-Fraud-Detection: ${incidentCount} Indikation${incidentCount === 1 ? '' : 'en'}, ${totalParticipants} Bewertungen${excludeInfo}
                <span class="help-beacon-header" onclick="event.stopPropagation(); window.openInfoModal('fraud-detection')" title="Was ist Fraud-Detection?">i</span>
            </div>
            <div class="fraud-body" id="fraud-body">
                <div class="fraud-actions">
                    <button type="button" id="fraud-select-all">Alle auswählen</button>
                    <button type="button" id="fraud-select-none">Auswahl aufheben</button>
                    <button type="button" id="fraud-exclude" class="btn-exclude" disabled>Markierte ausschließen</button>
                    <button type="button" id="fraud-reset" class="btn-reset" style="display:${excludedParticipantIds.length > 0 ? 'inline-block' : 'none'}">Alle Ausschlüsse zurücksetzen</button>
                </div>
                ${bodyHTML}
            </div>
        </div>`;

        bindFraudEvents();
    }

    function bindFraudEvents() {
        const toggle = document.getElementById('fraud-toggle');
        const body = document.getElementById('fraud-body');
        if (toggle && body) {
            toggle.addEventListener('click', function() {
                this.classList.toggle('open');
                body.classList.toggle('open');
            });
        }

        const selectAll = document.getElementById('fraud-select-all');
        const selectNone = document.getElementById('fraud-select-none');
        const excludeBtn = document.getElementById('fraud-exclude');

        if (selectAll) selectAll.addEventListener('click', () => {
            fraudSection.querySelectorAll('.fraud-row:not(.fraud-row-excluded) .fraud-cb').forEach(cb => { cb.checked = true; });
            updateFraudExcludeBtn();
        });

        if (selectNone) selectNone.addEventListener('click', () => {
            fraudSection.querySelectorAll('.fraud-row:not(.fraud-row-excluded) .fraud-cb').forEach(cb => { cb.checked = false; });
            updateFraudExcludeBtn();
        });

        fraudSection.addEventListener('change', (e) => {
            if (e.target.classList.contains('fraud-cb')) updateFraudExcludeBtn();
        });

        if (excludeBtn) excludeBtn.addEventListener('click', excludeSelectedFraud);

        const resetBtn = document.getElementById('fraud-reset');
        if (resetBtn) resetBtn.addEventListener('click', resetFraudExclusions);
    }

    function updateFraudExcludeBtn() {
        let totalPids = 0;
        fraudSection.querySelectorAll('.fraud-row:not(.fraud-row-excluded) .fraud-cb:checked').forEach(cb => {
            totalPids += cb.value.split(',').length;
        });
        const btn = document.getElementById('fraud-exclude');
        if (btn) {
            btn.disabled = totalPids === 0;
            btn.textContent = totalPids > 0 ? `${totalPids} Bewertungen ausschließen` : 'Markierte ausschließen';
        }
    }

    function excludeSelectedFraud() {
        const newExcludes = [];
        fraudSection.querySelectorAll('.fraud-cb:checked').forEach(cb => {
            if (cb.closest('.fraud-row').classList.contains('fraud-row-excluded')) return;
            cb.value.split(',').forEach(id => newExcludes.push(parseInt(id)));
        });
        if (newExcludes.length === 0) return;

        excludedParticipantIds = [...new Set([...excludedParticipantIds, ...newExcludes])];

        // Zeilen visuell als ausgeschlossen markieren
        fraudSection.querySelectorAll('.fraud-row:not(.fraud-row-excluded)').forEach(row => {
            const pids = row.dataset.participantIds.split(',').map(Number);
            if (pids.every(pid => excludedParticipantIds.includes(pid))) {
                row.classList.add('fraud-row-excluded');
                const cb = row.querySelector('.fraud-cb');
                if (cb) cb.checked = false;
            }
        });

        updateFraudHeader();
        updateFraudExcludeBtn();
        showFraudResetBtn(true);

        // Panel einklappen
        const toggle = document.getElementById('fraud-toggle');
        const body = document.getElementById('fraud-body');
        if (toggle) toggle.classList.remove('open');
        if (body) body.classList.remove('open');

        // Neuberechnung der Scores OHNE die ausgeschlossenen Teilnehmer
        analyseScores(true);
    }

    function resetFraudExclusions() {
        excludedParticipantIds = [];
        fraudSection.querySelectorAll('.fraud-row-excluded').forEach(row => {
            row.classList.remove('fraud-row-excluded');
        });
        updateFraudHeader();
        updateFraudExcludeBtn();
        showFraudResetBtn(false);

        // Komplette Neuberechnung ohne Ausschlüsse
        analyseScores(true);
    }

    function updateFraudHeader() {
        const toggle = document.getElementById('fraud-toggle');
        if (!toggle) return;
        const totalParticipants = fraudData.length;
        const incidentCount = fraudSection.querySelectorAll('.fraud-row').length;
        const excluded = excludedParticipantIds.length;
        const chevron = toggle.querySelector('.chevron');
        const chevronHTML = chevron ? chevron.outerHTML : '<span class="chevron">▶</span>';
        const excludeInfo = excluded > 0 ? ` (${excluded} Bewertungen ausgeschlossen)` : '';
        toggle.innerHTML = `${chevronHTML} Survey-Fraud-Detection: ${incidentCount} Indikation${incidentCount === 1 ? '' : 'en'}, ${totalParticipants} Bewertungen${excludeInfo}`;
    }

    function showFraudResetBtn(visible) {
        const btn = document.getElementById('fraud-reset');
        if (btn) btn.style.display = visible ? 'inline-block' : 'none';
    }

    function openPartnerReport() {
        if (!currentFilterState || !analysisData.length) return;
        const filterPayload = {
            survey_ids: currentFilterState.survey_ids,
            department_ids: currentFilterState.department_ids,
            manager_filter: currentFilterState.manager_filter,
            min_answers: parseInt(minAnswersSlider.value),
            exclude_ids: excludedParticipantIds,
            partner_ids: selectedPartnerIds ? [...selectedPartnerIds] : null
        };
        window.open('partner_report.html?filter=' + encodeURIComponent(btoa(JSON.stringify(filterPayload))), '_blank');
    }

    function openKriterienAnalyse() {
        if (!currentFilterState || !analysisData.length) return;
        const filterPayload = {
            survey_ids: currentFilterState.survey_ids,
            department_ids: currentFilterState.department_ids,
            manager_filter: currentFilterState.manager_filter,
            min_answers: parseInt(minAnswersSlider.value),
            exclude_ids: excludedParticipantIds,
            partner_ids: selectedPartnerIds ? [...selectedPartnerIds] : null
        };
        window.open('kriterien_strips.html?filter=' + encodeURIComponent(btoa(JSON.stringify(filterPayload))), '_blank');
    }

    // --- PARTNER-HANDZETTEL (ein Blatt je Partner als DOCX) ---

    function kriteriumNummer(name) {
        const treffer = String(name || '').match(/^(\d+)\./);
        return treffer ? parseInt(treffer[1]) : null;
    }

    function kriteriumKurz(name) {
        return String(name || '').replace(/^\d+\.\s*/, '');
    }

    function importanceFaktor(imp) {
        const stufe = Math.round(parseFloat(imp));
        return CONFIG.SCORING.IMPORTANCE_FACTORS[stufe] || 0;
    }

    // Beitrag eines Kriteriums zum Score: (Leistung - 3,0) x Importance-Faktor
    function kriteriumBeitrag(detail) {
        const perf = parseFloat(detail.perf);
        if (isNaN(perf)) return null;
        return (perf - 3.0) * importanceFaktor(detail.imp);
    }

    function dezimal(wert) {
        const zahl = parseFloat(wert);
        return isNaN(zahl) ? '' : zahl.toFixed(1).replace('.', ',');
    }

    function handzettelListen(details, anzahlStaerken, anzahlVerbesserungen) {
        const bewertet = (details || []).filter(d => !isNaN(parseFloat(d.perf)));

        const staerken = bewertet
            .map(d => ({ detail: d, wert: kriteriumBeitrag(d) }))
            .filter(x => x.wert !== null && x.wert > 0)
            .sort((a, b) => b.wert - a.wert)
            .slice(0, anzahlStaerken)
            .map(x => x.detail);

        // Verbesserungspunkte: unter den Kriterien hoher Wichtigkeit die mit der
        // geringsten Leistung — unabhängig davon, ob sie unter dem Skalenmittel liegen.
        // Ein Partner kann durchweg über 3,0 bewertet sein und trotzdem Themen haben,
        // die relativ zurückfallen (das zeigt im Dashboard der Bias-Zoom).
        const verbesserungen = bewertet
            .filter(d => (Math.round(parseFloat(d.imp) * 10) / 10) >= CONFIG.ANALYSIS.ACTION_ITEM.IMPORTANCE_MIN)
            .sort((a, b) => (parseFloat(a.perf) - parseFloat(b.perf)) || (parseFloat(b.imp) - parseFloat(a.imp)))
            .slice(0, anzahlVerbesserungen);

        return { staerken, verbesserungen };
    }

    function handzettelPosten(details) {
        return details.map(d => ({
            nr: kriteriumNummer(d.name),
            name: kriteriumKurz(d.name),
            imp: dezimal(d.imp),
            perf: dezimal(d.perf)
        }));
    }

    // Rastert ein SVG im Browser zu PNG (base64, ohne Datenkopf).
    function svgZuPngBase64(svgString, breitePx, hoehePx = null) {
        const zielBreite = Math.round(breitePx);
        const zielHoehe = Math.round(hoehePx === null ? breitePx : hoehePx);
        return new Promise((resolve, reject) => {
            // Kopf des svg-Tags vereinheitlichen: eigene Maße, xmlns nur wenn es fehlt
            // (die Dokumentgrafiken bringen es mit, die Matrix nicht), weiße Fläche darunter.
            let fertig = svgString.replace(/(<svg\b[^>]*)>/, (treffer, kopf) => {
                let neuerKopf = kopf
                    .replace(/\swidth="[^"]*"/, '')
                    .replace(/\sheight="[^"]*"/, '');
                if (!/xmlns=/.test(neuerKopf)) neuerKopf += ' xmlns="http://www.w3.org/2000/svg"';
                if (!/style=/.test(neuerKopf)) neuerKopf += ' style="font-family:Arial,Helvetica,sans-serif"';
                return `${neuerKopf} width="${zielBreite}" height="${zielHoehe}">`;
            });
            fertig = fertig.replace(/(<svg[^>]*>)/, '$1<rect width="100%" height="100%" fill="#ffffff"/>');
            const blob = new Blob([fertig], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const bild = new Image();
            bild.onload = () => {
                const leinwand = document.createElement('canvas');
                leinwand.width = zielBreite;
                leinwand.height = zielHoehe;
                const kontext = leinwand.getContext('2d');
                kontext.fillStyle = '#ffffff';
                kontext.fillRect(0, 0, zielBreite, zielHoehe);
                kontext.drawImage(bild, 0, 0, zielBreite, zielHoehe);
                URL.revokeObjectURL(url);
                resolve(leinwand.toDataURL('image/png').split(',')[1]);
            };
            bild.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error('Punktgrafik konnte nicht gerastert werden.'));
            };
            bild.src = url;
        });
    }

    // Die drei Anhänge des Partner-Berichts (AP 61) für das Dokumentende
    async function handzettelAnhaenge(abschnitte) {
        const willWichtigkeit = abschnitte.anhang_wichtigkeit;
        const willBenchmark = abschnitte.anhang_benchmark;
        const willKatalog = abschnitte.anhang_katalog;
        if (!willWichtigkeit && !willBenchmark && !willKatalog) return {};

        const rumpf = JSON.stringify({
            ...currentFilterState,
            min_answers: parseInt(minAnswersSlider.value) || 1,
            exclude_ids: excludedParticipantIds
        });
        const post = (url) => fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: rumpf
        }).then(r => r.json()).catch(() => []);

        const [wichtigkeit, benchmark, katalog] = await Promise.all([
            willWichtigkeit ? post('php/get_importance_distribution.php') : Promise.resolve([]),
            willBenchmark ? post('php/get_performance_benchmark.php') : Promise.resolve([]),
            willKatalog ? fetch('php/get_criteria_catalog.php').then(r => r.json()).catch(() => []) : Promise.resolve([])
        ]);

        const anhaenge = {};

        if (Array.isArray(wichtigkeit) && wichtigkeit.length > 0) {
            anhaenge.wichtigkeit = {
                n: wichtigkeit[0].n || 0,
                zeilen: wichtigkeit.map((d, i) => {
                    const pctWichtig = Math.round(100 * d.n_5 / d.n);
                    const pctUnwichtig = Math.round(100 * (d.n_1 + d.n_2) / d.n);
                    return {
                        rang: i + 1,
                        nr: kriteriumNummer(d.name),
                        name: kriteriumKurz(d.name),
                        avg: (d.avg_importance || 0).toFixed(2).replace('.', ','),
                        pct_wichtig: pctWichtig,
                        pct_neutral: 100 - pctWichtig - pctUnwichtig,
                        pct_unwichtig: pctUnwichtig
                    };
                })
            };
        }

        if (Array.isArray(benchmark) && benchmark.length > 0) {
            anhaenge.benchmark = {
                n_partner: benchmark[0].n_partners || 0,
                zeilen: benchmark.map(d => ({
                    nr: kriteriumNummer(d.name),
                    name: kriteriumKurz(d.name),
                    avg: (d.avg_performance || 0).toFixed(2).replace('.', ','),
                    stddev: (d.stddev_performance || 0).toFixed(2).replace('.', ',')
                }))
            };
        }

        if (Array.isArray(katalog) && katalog.length > 0) {
            const nachKategorie = [];
            const index = {};
            katalog.forEach(d => {
                const kategorie = d.category || 'Sonstige';
                if (!(kategorie in index)) {
                    index[kategorie] = nachKategorie.length;
                    nachKategorie.push({ kategorie, kriterien: [] });
                }
                nachKategorie[index[kategorie]].kriterien.push({
                    nr: kriteriumNummer(d.name),
                    name: kriteriumKurz(d.name),
                    beschreibung: d.description || ''
                });
            });
            anhaenge.katalog = nachKategorie;
        }

        return anhaenge;
    }

    // Abschnittswahl aus dem Dialog. Stärken und Potenzial sind nicht abwählbar.
    function handzettelAbschnitte() {
        const an = (id) => {
            const feld = document.getElementById(id);
            return feld ? feld.checked : true;
        };
        // Reihenfolge wie im Dialog und im Dokument
        return {
            termin: an('hz-ab-termin'),
            botschaften: an('hz-ab-botschaften'),
            bereiche: an('hz-ab-bereiche'),
            matrix: an('hz-ab-matrix'),
            vergleich: an('hz-ab-vergleich'),
            kommentare_allgemein: an('hz-ab-komm-allg'),
            kommentare_kriterien: an('hz-ab-komm-krit'),
            anmerkungen: an('hz-ab-anmerkungen'),
            wrapup: an('hz-ab-wrapup'),
            anhang_wichtigkeit: an('hz-ab-anhang1'),
            anhang_benchmark: an('hz-ab-anhang2'),
            anhang_katalog: an('hz-ab-anhang3')
        };
    }

    function handzettelReihenfolge(data) {
        const liste = [...data];
        if (rankingMode) {
            liste.sort((a, b) => (b.scorePositive - b.scoreNegative) - (a.scorePositive - a.scoreNegative));
        } else {
            liste.sort((a, b) => a.partnerName.localeCompare(b.partnerName, 'de'));
        }
        return liste;
    }

    function hzMeldung(text, istFehler = false) {
        if (!hzStatus) return;
        hzStatus.style.display = text ? 'block' : 'none';
        hzStatus.textContent = text || '';
        hzStatus.style.color = istFehler ? '#c0392b' : '#555';
    }

    function openHandzettelDialog() {
        if (!currentFilterState || !analysisData.length) return;
        const anzahlFeld = document.getElementById('hz-partner-count');
        if (anzahlFeld) anzahlFeld.textContent = getFilteredData().length;

        const staerkenFeld = document.getElementById('hz-top-staerken');
        const verbesserungFeld = document.getElementById('hz-top-verbesserungen');
        if (staerkenFeld) {
            staerkenFeld.max = CONFIG.HANDZETTEL.MAX_LISTENLAENGE;
            staerkenFeld.value = CONFIG.HANDZETTEL.TOP_STAERKEN;
        }
        if (verbesserungFeld) {
            verbesserungFeld.max = CONFIG.HANDZETTEL.MAX_LISTENLAENGE;
            verbesserungFeld.value = CONFIG.HANDZETTEL.TOP_VERBESSERUNGEN;
        }

        hzMeldung('');
        if (hzModal) hzModal.style.display = 'flex';
    }

    async function erzeugeHandzettel() {
        const data = handzettelReihenfolge(getFilteredData());
        if (!data.length) {
            hzMeldung('Keine Partner ausgewählt.', true);
            return;
        }

        const grenze = CONFIG.HANDZETTEL.MAX_LISTENLAENGE;
        const anzahlStaerken = Math.min(grenze, Math.max(1, parseInt(document.getElementById('hz-top-staerken').value) || CONFIG.HANDZETTEL.TOP_STAERKEN));
        const anzahlVerbesserungen = Math.min(grenze, Math.max(1, parseInt(document.getElementById('hz-top-verbesserungen').value) || CONFIG.HANDZETTEL.TOP_VERBESSERUNGEN));
        const abschnitte = handzettelAbschnitte();
        const kantePx = CONFIG.UI.MATRIX_SIZE * CONFIG.HANDZETTEL.GRAFIK_SKALIERUNG;

        if (hzStartBtn) hzStartBtn.disabled = true;

        try {
            const blaetter = [];
            for (let i = 0; i < data.length; i++) {
                const partner = data[i];
                hzMeldung(`Partner ${i + 1} von ${data.length}: ${partner.partnerName}`);

                const geladen = await ensurePartnerDetails(partner, false);
                if (!geladen || !geladen.matrixDetails) continue;

                const details = geladen.matrixDetails;
                const listen = handzettelListen(details, anzahlStaerken, anzahlVerbesserungen);

                let pngBase64 = null;
                if (abschnitte.matrix) {
                    // Normale Darstellung: volle Skala, kein Quadranten-Zoom
                    const svg = buildMatrixSVG(details, { bias: false });
                    try {
                        pngBase64 = await svgZuPngBase64(svg, kantePx, kantePx);
                    } catch (e) {
                        pngBase64 = null;
                    }
                }

                // Bereichsverteilung (aus welchen Bereichen die Bewertungen kommen)
                let bereichePng = null;
                let bereicheGesamt = 0;
                const bereiche = abschnitte.bereiche
                    ? Tpl.getAreaBarSVG(partner.areaDistribution, partner.areaColors)
                    : null;
                if (bereiche) {
                    bereicheGesamt = bereiche.gesamt;
                    try {
                        bereichePng = await svgZuPngBase64(bereiche.svg, bereiche.width * 2, bereiche.height * 2);
                    } catch (e) {
                        bereichePng = null;
                    }
                }

                // Mini-Vergleichsgrafik: Einordnung unter allen ausgewerteten Partnern,
                // nicht nur unter den gedruckten. Fremde Partner bleiben namenlos.
                let vergleichPng = null;
                const vergleich = abschnitte.vergleich ? Tpl.getMiniRankingSVG(analysisData, partner) : null;
                if (vergleich) {
                    try {
                        vergleichPng = await svgZuPngBase64(vergleich.svg, vergleich.width * 2, vergleich.height * 2);
                    } catch (e) {
                        vergleichPng = null;
                    }
                }

                // Liegen alle genannten Punkte über dem Skalenmittel, ist das im Gespräch
                // wichtig: es sind relative, keine absoluten Schwächen.
                const alleUeberMitte = listen.verbesserungen.length > 0
                    && listen.verbesserungen.every(d => parseFloat(d.perf) >= 3.0);

                const kommentareKriterien = details
                    .filter(d => Array.isArray(d.comments) && d.comments.length > 0)
                    .map(d => ({ kriterium: kriteriumKurz(d.name), texte: d.comments }));

                blaetter.push({
                    name: partner.partnerName,
                    logo_file: partner.logoFile || null,
                    antworten: partner.totalAnswers,
                    grafik_png_b64: pngBase64,
                    bereiche_png_b64: bereichePng,
                    bereiche_gesamt: bereicheGesamt,
                    vergleich_png_b64: vergleichPng,
                    vergleich_anzahl: vergleich ? vergleich.anzahl : 0,
                    staerken: handzettelPosten(listen.staerken),
                    verbesserungen: handzettelPosten(listen.verbesserungen),
                    verbesserungen_hinweis: alleUeberMitte
                        ? 'Alle genannten Werte liegen über dem Skalenmittel von 3,0 — es sind die Kriterien mit dem größten Entwicklungsspielraum.'
                        : null,
                    kommentare_allgemein: abschnitte.kommentare_allgemein ? (geladen.generalComments || []) : [],
                    kommentare_kriterien: abschnitte.kommentare_kriterien ? kommentareKriterien : []
                });
            }

            if (!blaetter.length) {
                hzMeldung('Für die Auswahl ließen sich keine Blätter aufbauen.', true);
                return;
            }

            const minAnswers = parseInt(minAnswersSlider.value) || 1;
            const gruppenText = {
                alle: 'alle Teilnehmer',
                nur_manager: 'nur Manager',
                nur_nicht_manager: 'nur Nicht-Manager'
            }[currentFilterState.manager_filter] || 'alle Teilnehmer';
            const surveyNamen = Array.from(surveySelect.selectedOptions).map(opt => opt.textContent.trim()).join(', ');
            const teilnehmer = data[0] && data[0].globalParticipantCount ? data[0].globalParticipantCount : 0;

            let anhaenge = {};
            if (abschnitte.anhang_wichtigkeit || abschnitte.anhang_benchmark || abschnitte.anhang_katalog) {
                hzMeldung('Anhänge werden geladen...');
                try {
                    anhaenge = await handzettelAnhaenge(abschnitte);
                } catch (e) {
                    anhaenge = {};
                }
            }

            hzMeldung('Word-Dokument wird erzeugt...');

            const antwort = await fetch('php/handzettel_docx.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    titel: surveyNamen,
                    untertitel: 'Handzettel',
                    organisation: `${gruppenText}, mindestens ${minAnswers} Bewerter je Partner`,
                    fusszeile: `${teilnehmer} Teilnehmer · Skala 1 bis 5 · mindestens ${minAnswers} Bewerter je Partner · Auswertung: ${gruppenText}`,
                    partner: blaetter,
                    anhaenge: anhaenge,
                    abschnitte: abschnitte
                })
            });

            if (!antwort.ok) {
                let meldung = `Fehler ${antwort.status}`;
                try {
                    const fehlerJson = await antwort.json();
                    if (fehlerJson && fehlerJson.error) meldung = fehlerJson.error;
                } catch (e) { /* Antwort war kein JSON */ }
                throw new Error(meldung);
            }

            const blob = await antwort.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.setAttribute('href', url);
            link.setAttribute('download', 'CPQI_Handzettel.docx');
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            hzMeldung(`${blaetter.length} Blätter erzeugt — der Download läuft.`);
        } catch (e) {
            hzMeldung('Handzettel konnte nicht erzeugt werden: ' + e.message, true);
        } finally {
            if (hzStartBtn) hzStartBtn.disabled = false;
        }
    }

    function exportToCSV() {
        const data = getFilteredData();
        if (!data || data.length === 0) return;

        // Partner-IDs für Server-Filter: nur ausgewählte Partner senden
        const partnerIds = selectedPartnerIds
            ? Array.from(selectedPartnerIds)
            : data.map(p => p.partnerId);

        const minAnswers = parseInt(minAnswersSlider.value) || 1;

        toggleGlobalLoader(true);

        fetch('php/export_data.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                ...currentFilterState,
                min_answers: minAnswers,
                exclude_ids: excludedParticipantIds,
                partner_ids: partnerIds
            })
        })
        .then(resp => {
            toggleGlobalLoader(false);
            if (resp.status === 401) {
                showLoginModal();
                throw new Error("Login required");
            }
            if (!resp.ok) throw new Error("Export fehlgeschlagen");
            return resp.blob();
        })
        .then(blob => {
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.setAttribute("href", url);
            link.setAttribute("download", `cpqi_rohdaten_export_${new Date().toISOString().slice(0,10)}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        })
        .catch(err => {
            toggleGlobalLoader(false);
            if (err.message !== "Login required") {
                showError("CSV-Export fehlgeschlagen: " + err.message);
            }
        });
    }
});