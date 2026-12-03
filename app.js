/* ==========================================================================
   GLOBAL HITSS - BACK OFFICE PLANTILLEITOR ORCHESTRATOR (app.js)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // Override hashtags to only keep #MANTENIMIENTO+CAMBIO A DOCSIS 3.1
    if (typeof BO_DATASET !== 'undefined') {
        BO_DATASET.hashtags = [
            { tag: '#MANTENIMIENTO+CAMBIO A DOCSIS 3.1', description: 'Mantenimiento + Cambio a DOCSIS 3.1' }
        ];
    }

    // 1. Estado Centralizado de la Aplicación
    const state = {
        theme: localStorage.getItem('bo_theme') || 'dark',
        selectedHashtags: new Set(),
        selectedHashtags2: new Set(),
        customTemplates: JSON.parse(localStorage.getItem('bo_custom_templates') || '[]'),
        customRemedyViews: JSON.parse(localStorage.getItem('bo_custom_remedy_views') || '[]'),
        history: JSON.parse(localStorage.getItem('bo_history') || '[]'),
        fieldHistory: JSON.parse(localStorage.getItem('bo_field_history') || '{\"descartes\":[],\"soluciones\":[],\"problemas\":[],\"telefonos\":[],\"sots\":[]}'),
        learnedPhrases: JSON.parse(localStorage.getItem('bo_learned_phrases') || '{"descartes":[],"soluciones":[],"problemas":[]}'),
        activeTab: 'tab-generator',
        siacTemplateMode: localStorage.getItem('bo_siac_template_mode') || 'wsp',
        cicloOverride: null,
        callIds: new Set(),
        chatIds: new Set()
    };

    // Auto-limpieza y corrección ortográfica de frases aprendidas en localStorage
    const PROBLEM_FRAGMENT_REGEX = /^(\b(deco|ping|acce|cali|corr|cana|lenti|lentitu|lentitud|cober|sin|sin se|sin fic|sin ip|sin ser|sin servi|no lleg|llega a|repeti|repetidor|repetidor sin|problema|acceso|problema de acceso a|problema con puerto)\b|\w{1,5})$/i;

    function sanitizeLearnedPhrases(phrasesObj) {
        if (!phrasesObj || typeof phrasesObj !== 'object') return false;
        let changed = false;

        ['descartes', 'soluciones', 'problemas'].forEach(cat => {
            if (!Array.isArray(phrasesObj[cat])) {
                phrasesObj[cat] = [];
                changed = true;
            }
            const prev = phrasesObj[cat].slice();

            const cleanedList = phrasesObj[cat]
                .map(p => {
                    if (typeof p !== 'string') return '';
                    let s = p.replace(/^(INT|TEL|IPTV|CABLE)\s*-\s*/i, '').replace(/\s+/g, ' ').trim();
                    if (!s) return '';

                    if (cat === 'problemas') {
                        s = s.replace(/[\}\]\;]+$/, '').trim().toUpperCase();
                        if (
                            s.length < 6 ||
                            PROBLEM_FRAGMENT_REGEX.test(s) ||
                            s.endsWith(' V') ||
                            s.endsWith(' A') ||
                            s.endsWith(' COBERTU') ||
                            s.endsWith(' INTE')
                        ) {
                            return '';
                        }
                        return s;
                    }

                    s = s.replace(/^Sse\b/i, 'Se').trim();
                    s = s.replace(/^Er\s+intento\b/i, '1er intento');
                    s = s.replace(/^Do\s+intento\b/i, '2do intento');
                    s = s.replace(/^33er\s+intento\b/i, '3er intento');
                    if (/^sse\s+/i.test(s) || s.length < 6) return '';

                    if (typeof window.autoCorrectText === 'function') {
                        s = window.autoCorrectText(s, false).trim();
                    }
                    return s;
                })
                .filter(Boolean);

            const seen = new Set();
            const baseList = cat === 'problemas'
                ? Object.values(BO_DATASET?.problemsByService || {}).flat()
                : ((BO_DATASET?.predictiveCorpus && BO_DATASET.predictiveCorpus[cat]) || []);
            const baseNormSet = new Set(
                baseList.map(b => String(b).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim())
            );

            phrasesObj[cat] = cleanedList.filter(p => {
                const norm = p.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
                if (seen.has(norm) || baseNormSet.has(norm)) return false;
                seen.add(norm);
                return true;
            });

            if (JSON.stringify(prev) !== JSON.stringify(phrasesObj[cat])) {
                changed = true;
            }
        });

        return changed;
    }

    window.sanitizeLearnedPhrases = sanitizeLearnedPhrases;

    if (sanitizeLearnedPhrases(state.learnedPhrases)) {
        try {
            localStorage.setItem('bo_learned_phrases', JSON.stringify(state.learnedPhrases));
        } catch (e) { }
    }

    // Plantillas personalizadas por defecto si está vacío
    if (state.customTemplates.length === 0) {
        state.customTemplates = [];
    }

    const defaultTemplates = [
        {
            id: 'tmpl_wsp_1',
            title: 'CLIENTE CONTESTA WHATSAPP',
            category: 'LIVE CHAT',
            content: `¡Perfecto! 👍 Lo estaremos llamando en estos momentos 📞, por favor conteste la llamada. 😉✨`
        },
        {
            id: 'tmpl_wsp_2',
            title: 'CLIENTE NO CONTESTA LLAMADA',
            category: 'LIVE CHAT',
            content: `Estimado cliente 👋, estuvimos llamando a su número celular 📱, pero no tuvimos respuesta. Procedemos a finalizar esta conversación. Lo estaremos llamando en el transcurso del día o mañana. 🕒📞 ¡Que tenga un excelente día! 😊`
        },
        {
            id: 'tmpl_visita_sot',
            title: 'CONFIRMACIÓN VISITA TÉCNICA (SOT)',
            category: 'LIVE CHAT',
            content: `Estimado(a) cliente 👋, le confirmamos que se ha generado la visita técnica con el Codigo: {sot} La atención se realizará en un plazo máximo de 48 horas 👨🔧🏠. El técnico se comunicará previamente con usted para coordinar el ingreso. ¡Muchas gracias por su tiempo y preferencia! 😊👍`
        }
    ];

    let templatesUpdated = false;
    const initialCount = state.customTemplates.length;
    state.customTemplates = state.customTemplates.filter(t => t.id !== 'tmpl_default_1' && t.id !== 'tmpl_default_2');
    if (state.customTemplates.length !== initialCount) {
        templatesUpdated = true;
    }

    defaultTemplates.forEach(defTmpl => {
        const existing = state.customTemplates.find(t => t.id === defTmpl.id);
        if (!existing) {
            state.customTemplates.push(defTmpl);
            templatesUpdated = true;
        } else {
            // Si cambiaste la categoría, título o contenido en el código, actualizarlo automáticamente en el navegador
            if (existing.category !== defTmpl.category || existing.title !== defTmpl.title || existing.content !== defTmpl.content) {
                existing.category = defTmpl.category;
                existing.title = defTmpl.title;
                existing.content = defTmpl.content;
                templatesUpdated = true;
            }
        }
    });

    if (templatesUpdated) {
        localStorage.setItem('bo_custom_templates', JSON.stringify(state.customTemplates));
    }

    // 2. Aplicar Tema (Oscuro / Claro)
    document.documentElement.setAttribute('data-theme', state.theme);

    // 3. Mapeo Centralizado de Elementos DOM
    const elements = {
        themeBtn: document.getElementById('themeToggleBtn'),

        // Tab 1: Generador
        genServicio: document.getElementById('genServicio'),
        genProblema: document.getElementById('genProblema'),
        genTelefono: document.getElementById('genTelefono'),
        genSot: document.getElementById('genSot'),
        genContactId: document.getElementById('genContactId'),
        genSolucion: document.getElementById('genSolucion'),
        genSolucionDetalle: document.getElementById('genSolucionDetalle'),
        quickSolutionsContainer: document.getElementById('quickSolutionsContainer'),
        genDescartes: document.getElementById('genDescartes'),
        quickDescartesContainer: document.getElementById('quickDescartesContainer'),
        hashtagsContainer: document.getElementById('hashtagsContainer'),
        genCatResolucion: document.getElementById('genCatResolucion'),
        btnPredictCategory: document.getElementById('btnPredictCategory'),
        titleSiacCard: document.getElementById('titleSiacCard'),
        btnToggleSiacMode: document.getElementById('btnToggleSiacMode'),
        labelSiacMode: document.getElementById('labelSiacMode'),
        btnToggleCiclo: document.getElementById('btnToggleCiclo'),
        labelCicloToggle: document.getElementById('labelCicloToggle'),
        previewSiac: document.getElementById('previewSiac'),
        previewManto: document.getElementById('previewManto'),
        btnCopySiac: document.getElementById('btnCopySiac'),
        btnCopyManto: document.getElementById('btnCopyManto'),

        // Tab 2: Tracker (Ayuda y Seguimiento)
        trackerCaseInput: document.getElementById('trackerCaseInput'),
        btnTrackerAdd: document.getElementById('btnTrackerAdd'),
        trackerTimeline: document.getElementById('trackerTimeline'),
        btnClearTracker: document.getElementById('btnClearTracker'),
        trackerCount: document.getElementById('trackerCount'),
        navTrackerCount: document.getElementById('navTrackerCount'),

        // Tab 3: Plantillas Personalizadas
        customTemplatesList: document.getElementById('customTemplatesList'),
        customSearch: document.getElementById('customSearch'),
        btnNewTemplate: document.getElementById('btnNewTemplate'),
        templateModal: document.getElementById('templateModal'),
        modalClose: document.getElementById('modalClose'),
        modalCancel: document.getElementById('modalCancel'),
        modalSave: document.getElementById('modalSave'),
        modalTitle: document.getElementById('modalTitle'),
        templateIdInput: document.getElementById('templateIdInput'),
        tmplTitleInput: document.getElementById('tmplTitleInput'),
        tmplCategoryInput: document.getElementById('tmplCategoryInput'),
        tmplContentInput: document.getElementById('tmplContentInput'),
        customFillContainer: document.getElementById('customFillContainer'),
        previewCustom: document.getElementById('previewCustom'),
        btnCopyCustom: document.getElementById('btnCopyCustom'),

        // Tab 4: Historial y Respaldos
        historyTableBody: document.getElementById('historyTableBody'),
        btnClearHistory: document.getElementById('btnClearHistory'),
        btnExportJson: document.getElementById('btnExportJson'),
        importJsonInput: document.getElementById('importJsonInput'),

        // Validador de Niveles (HFC / FTTH)
        btnTechHfc: document.getElementById('btnTechHfc'),
        btnTechFtth: document.getElementById('btnTechFtth'),
        hygeiaHfcPanel: document.getElementById('hygeiaHfcPanel'),
        hygeiaFtthPanel: document.getElementById('hygeiaFtthPanel'),
        btnClearHygeia: document.getElementById('btnClearHygeia'),
        incSmartPaste: document.getElementById('incSmartPaste'),
        btnSmartPasteClip: document.getElementById('btnSmartPasteClip'),
        smartPasteStatus: document.getElementById('smartPasteStatus'),
        hfcManualFields: document.getElementById('hfcManualFields'),
        btnToggleHfcManual: document.getElementById('btnToggleHfcManual'),
        toggleManualArrow: document.getElementById('toggleManualArrow'),
        incInputDwsPot: document.getElementById('incInputDwsPot'),
        incInputUsPot: document.getElementById('incInputUsPot'),
        incInputDwsSnr: document.getElementById('incInputDwsSnr'),
        incInputUsSnr: document.getElementById('incInputUsSnr'),
        incognitoResults: document.getElementById('incognitoResults'),
        incGlobalBadge: document.getElementById('incGlobalBadge'),
        incResultDwsSnr: document.getElementById('incResultDwsSnr'),
        incResultDwsPot: document.getElementById('incResultDwsPot'),
        incResultUsSnr: document.getElementById('incResultUsSnr'),
        incResultUsPot: document.getElementById('incResultUsPot'),
        ftthSmartPaste: document.getElementById('ftthSmartPaste'),
        btnFtthSmartPasteClip: document.getElementById('btnFtthSmartPasteClip'),
        ftthSmartPasteStatus: document.getElementById('ftthSmartPasteStatus'),
        ftthManualFields: document.getElementById('ftthManualFields'),
        btnToggleFtthManual: document.getElementById('btnToggleFtthManual'),
        toggleFtthManualArrow: document.getElementById('toggleFtthManualArrow'),
        ftthGlobalBadge: document.getElementById('ftthGlobalBadge'),
        ftthInputTx: document.getElementById('ftthInputTx'),
        ftthInputRx: document.getElementById('ftthInputRx'),
        ftthResultTx: document.getElementById('ftthResultTx'),
        ftthResultRx: document.getElementById('ftthResultRx'),

        // Identificador de Equipos
        eqSearchInput: document.getElementById('eqSearchInput'),
        eqQuickChips: document.getElementById('eqQuickChips'),
        eqResultContainer: document.getElementById('eqResultContainer'),
        eqImageBox: document.getElementById('eqImageBox'),
        eqImage: document.getElementById('eqImage'),
        eqImagePlaceholder: document.getElementById('eqImagePlaceholder'),
        eqZoomHint: document.getElementById('eqZoomHint'),
        btnCardPrevImg: document.getElementById('btnCardPrevImg'),
        btnCardNextImg: document.getElementById('btnCardNextImg'),
        eqCardImgCounter: document.getElementById('eqCardImgCounter'),
        eqCardImgCounterText: document.getElementById('eqCardImgCounterText'),
        eqName: document.getElementById('eqName'),
        eqType: document.getElementById('eqType'),
        eqVersion: document.getElementById('eqVersion'),
        eqRed: document.getElementById('eqRed'),
        eqRepetidor: document.getElementById('eqRepetidor'),
        eqSpeed: document.getElementById('eqSpeed'),
        eqStatus: document.getElementById('eqStatus'),
        eqFirmware: document.getElementById('eqFirmware'),
        eqPlataformas: document.getElementById('eqPlataformas'),
        eqDesc: document.getElementById('eqDesc'),
        eqNota: document.getElementById('eqNota'),
        eqCredentials: document.getElementById('eqCredentials'),

        // Modal Equipos
        eqModalViewer: document.getElementById('eqModalViewer'),
        eqModalClose: document.getElementById('eqModalClose'),
        eqModalTitle: document.getElementById('eqModalTitle'),
        eqModalSubtitle: document.getElementById('eqModalSubtitle'),
        eqModalHomologadoBadge: document.getElementById('eqModalHomologadoBadge'),
        eqModalRedBadge: document.getElementById('eqModalRedBadge'),
        eqModalWifiBadge: document.getElementById('eqModalWifiBadge'),
        eqModalRepetidorBadge: document.getElementById('eqModalRepetidorBadge'),
        eqModalViewport: document.getElementById('eqModalViewport'),
        eqModalImage: document.getElementById('eqModalImage'),
        eqModalZoomBadge: document.getElementById('eqModalZoomBadge'),
        eqModalZoomText: document.getElementById('eqModalZoomText'),
        eqModalAngleBadge: document.getElementById('eqModalAngleBadge'),
        eqModalAngleText: document.getElementById('eqModalAngleText'),
        btnEqModalPrev: document.getElementById('btnEqModalPrev'),
        btnEqModalNext: document.getElementById('btnEqModalNext'),
        eqModalAngleDesc: document.getElementById('eqModalAngleDesc'),
        eqModalThumbnails: document.getElementById('eqModalThumbnails'),
        eqModalFw: document.getElementById('eqModalFw'),
        eqModalPlat: document.getElementById('eqModalPlat'),
        eqModalSpeed: document.getElementById('eqModalSpeed'),
        eqActionsBox: document.getElementById('eqActionsBox'),
        btnEqClavesTechnician: document.getElementById('btnEqClavesTechnician'),
        eqModalActionsBox: document.getElementById('eqModalActionsBox'),
        btnEqModalClavesTechnician: document.getElementById('btnEqModalClavesTechnician'),
        arrisKeysModal: document.getElementById('arrisKeysModal'),
        btnArrisKeysModalClose: document.getElementById('btnArrisKeysModalClose'),
        btnArrisKeysModalCloseBottom: document.getElementById('btnArrisKeysModalCloseBottom'),
        btnCopyArrisUser: document.getElementById('btnCopyArrisUser'),
        btnCopyArrisTodayPass: document.getElementById('btnCopyArrisTodayPass'),
        arrisKeysDateText: document.getElementById('arrisKeysDateText'),
        arrisKeysTodayPassword: document.getElementById('arrisKeysTodayPassword'),
        arrisKeysDateInput: document.getElementById('arrisKeysDateInput'),
        btnArrisDateToday: document.getElementById('btnArrisDateToday'),

        // Toast Container
        toastContainer: document.getElementById('toastContainer')
    };

    // 4. Alternancia de Tema (Modo Claro / Oscuro)
    if (elements.themeBtn) {
        elements.themeBtn.addEventListener('click', () => {
            state.theme = state.theme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', state.theme);
            localStorage.setItem('bo_theme', state.theme);
            elements.themeBtn.innerHTML = state.theme === 'dark' ? '🌙' : '☀️';
        });
        elements.themeBtn.innerHTML = state.theme === 'dark' ? '🌙' : '☀️';
    }

    // 5. Navegación entre Pestañas Principales
    function switchTab(targetId) {
        document.querySelectorAll('.nav-tab-btn').forEach(b => {
            if (b.getAttribute('data-tab') === targetId) {
                b.classList.add('active');
            } else {
                b.classList.remove('active');
            }
        });
        document.querySelectorAll('.tab-pane').forEach(p => {
            if (p.id === targetId) {
                p.classList.add('active');
            } else {
                p.classList.remove('active');
            }
        });
        state.activeTab = targetId;

        if (targetId === 'tab-custom' && window.renderCustomTemplates) window.renderCustomTemplates();
        if (targetId === 'tab-history') {
            if (window.renderHistoryTable) window.renderHistoryTable();
            if (window.renderLatestFullCases) window.renderLatestFullCases();
            if (window.renderFieldHistoryView) window.renderFieldHistoryView();
        }
    }
    window.switchTab = switchTab;

    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-tab');
            switchTab(targetId);
        });
    });

    // Enrutamiento directo vía Hash (#tab-tracker, #niveles, etc.)
    function handleHashRoute() {
        const hash = (window.location.hash || '').toLowerCase();
        if (hash === '#tab-tracker' || hash === '#tracker' || hash === '#niveles' || hash === '#hfc' || hash === '#ftth') {
            switchTab('tab-tracker');
            if (hash === '#niveles' || hash === '#hfc' || hash === '#ftth') {
                const el = document.getElementById('cardValidadorNiveles') || document.getElementById('btnTechHfc');
                if (el) {
                    setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
                }
                if (hash === '#ftth' && elements.btnTechFtth) {
                    elements.btnTechFtth.click();
                } else if (hash === '#hfc' && elements.btnTechHfc) {
                    elements.btnTechHfc.click();
                }
            }
        } else if (hash === '#tab-custom' || hash === '#custom') {
            switchTab('tab-custom');
        } else if (hash === '#tab-history' || hash === '#history') {
            switchTab('tab-history');
        } else if (hash === '#tab-generator' || hash === '#generator') {
            switchTab('tab-generator');
        }
    }
    window.addEventListener('hashchange', handleHashRoute);
    handleHashRoute();

    // 6. Modal de Novedades / Changelog
    const btnChangelog = document.getElementById('btnChangelog');
    const changelogModal = document.getElementById('changelogModal');
    const changelogModalClose = document.getElementById('changelogModalClose');
    const APP_VERSION = '2.9.2';

    if (btnChangelog && changelogModal) {
        btnChangelog.addEventListener('click', () => {
            changelogModal.classList.add('active');
        });
    }
    if (changelogModalClose && changelogModal) {
        changelogModalClose.addEventListener('click', () => {
            changelogModal.classList.remove('active');
        });
    }
    if (changelogModal) {
        changelogModal.addEventListener('click', (e) => {
            if (e.target === changelogModal) {
                changelogModal.classList.remove('active');
            }
        });

        try {
            const seenVersion = localStorage.getItem('bo_seen_changelog_version');
            if (seenVersion !== APP_VERSION) {
                setTimeout(() => {
                    changelogModal.classList.add('active');
                    localStorage.setItem('bo_seen_changelog_version', APP_VERSION);
                }, 600);
            }
        } catch (e) {
            console.warn('No se pudo acceder a localStorage para changelog version', e);
        }
    }

    // ==========================================================================
    // 7. ARRANQUE MODULAR AUTOMÁTICO (INICIALIZACIÓN DE MÓDULOS)
    // ==========================================================================
    if (window.BO_MODULES) {
        // Motores (Engines)
        if (window.BO_MODULES.autocorrect?.init) window.BO_MODULES.autocorrect.init(state, elements);
        if (window.BO_MODULES.predictive?.init) window.BO_MODULES.predictive.init(state, elements);
        if (window.BO_MODULES.caseParser?.init) window.BO_MODULES.caseParser.init(state, elements);
        if (window.BO_MODULES.categoryPredictor?.init) window.BO_MODULES.categoryPredictor.init(state, elements);
        if (window.BO_MODULES.sidebars?.init) window.BO_MODULES.sidebars.init(state, elements);

        // Pestañas (Tabs)
        if (window.BO_MODULES.generator?.init) window.BO_MODULES.generator.init(state, elements);
        if (window.BO_MODULES.tracker?.init) window.BO_MODULES.tracker.init(state, elements);
        if (window.BO_MODULES.niveles?.init) window.BO_MODULES.niveles.init(state, elements);
        if (window.BO_MODULES.equipos?.init) window.BO_MODULES.equipos.init(state, elements);
        if (window.BO_MODULES.plantillasCustom?.init) window.BO_MODULES.plantillasCustom.init(state, elements);
        if (window.BO_MODULES.remedy?.init) window.BO_MODULES.remedy.init(state, elements);
        if (window.BO_MODULES.historial?.init) window.BO_MODULES.historial.init(state, elements);
    }

    
});
