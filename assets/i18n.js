/* Traduction français / anglais.
   - Dans le HTML : le texte français est écrit dans la page, la version anglaise dans data-en
     (et data-en-placeholder, data-en-aria-label, data-en-title pour les attributs).
   - Dans le code : L('texte français', 'English text').
   - Les valeurs des données (pays, produits, statuts…) sont traduites par v(). */
(function () {
  'use strict';
  const CLE = 'qat-langue';

  // Valeurs des données : traduction du français vers l'anglais
  const V = {
    // Pays
    'Afrique du Sud': 'South Africa', 'Bénin': 'Benin', 'Cambodge': 'Cambodia', 'Cameroun': 'Cameroon', 'Chine': 'China',
    "Côte d'Ivoire": "Côte d'Ivoire", 'Haïti': 'Haiti', 'Inde': 'India', 'Indonésie': 'Indonesia', 'Laos': 'Lao PDR',
    'Ouganda': 'Uganda', 'Papouasie-Nouvelle-Guinée': 'Papua New Guinea', 'RD Congo': 'DR Congo', 'République dominicaine': 'Dominican Republic',
    'Sénégal': 'Senegal', 'Tanzanie': 'Tanzania', 'Viêt Nam': 'Vietnam', 'Zambie': 'Zambia', 'Éthiopie': 'Ethiopia',
    // Régions et langues
    'Afrique': 'Africa', 'Amérique latine et Caraïbes': 'Latin America and the Caribbean', 'Asie-Pacifique': 'Asia Pacific',
    'Anglais': 'English', 'Espagnol': 'Spanish', 'Français': 'French', 'Portugais': 'Portuguese',
    // Usage de QAT et intégration
    'Non utilisé': 'Not in use', 'Pilote': 'Pilot', 'Utilisé': 'In use',
    'Planification': 'Supply planning', 'Prévision + planification': 'Forecasting + supply planning',
    'Aucune': 'None', 'Connecté': 'Connected', 'En test': 'Testing', 'Prévu': 'Planned', 'LMIS national': 'National LMIS',
    // Produits
    'Artésunate inj. 60 mg': 'Artesunate inj. 60 mg', 'MILDA': 'LLIN', 'SP+AQ (CPS)': 'SP+AQ (SMC)', 'TDR paludisme': 'Malaria RDT',
    // Expéditions
    'Commandée': 'Ordered', 'Expédiée': 'Shipped', 'Planifiée': 'Planned', 'Retardée': 'Delayed',
    'Fonds mondial': 'Global Fund', 'Gouvernement': 'Government',
    // Helpdesk
    'Connexion et mot de passe': 'Login and password', 'Import de données': 'Data import', 'Mode hors ligne': 'Offline mode',
    'Prévision': 'Forecasting', 'Rapports': 'Reports', 'Revue du plan': 'Plan review',
    // Demandes d'évolution
    'Alertes automatiques sous le minimum': 'Automatic below-minimum alerts', 'Campagnes MILDA dans les prévisions': 'LLIN campaigns in forecasts',
    'Connecteur DHIS2 standard': 'Standard DHIS2 connector', 'Export des rapports en Excel': 'Export reports to Excel',
    'Mode hors ligne : synchronisation plus rapide': 'Offline mode: faster sync', 'Modèle de saisonnalité paludisme (CPS)': 'Malaria seasonality model (SMC)',
    'Suivi de la précision des prévisions (MAPE)': 'Forecast accuracy tracking (MAPE)', 'Tableau de bord multi-pays': 'Multi-country dashboard',
    "Tableau des indicateurs d'usage pour le QMT": 'Usage indicators dashboard for the QMT', "Traduction complète de l'aide en français": 'Full French translation of the help',
    'Analyse': 'Analytics', 'Formation': 'Training', 'Intégration': 'Integration', 'Plateforme': 'Platform', 'Pérennité': 'Sustainability',
    'En développement': 'In development', 'Livrée': 'Delivered', 'Priorisée': 'Prioritized', 'Proposée': 'Proposed',
    // Plan 90 jours
    'Bloqué': 'Blocked', 'En cours': 'In progress', 'Terminé': 'Done', 'À venir': 'To do',
    'Basse': 'Low', 'Haute': 'High', 'Moyenne': 'Medium',
    'Classer les tickets récurrents': 'Categorize recurring tickets', 'Former les nouveaux utilisateurs francophones': 'Train new French-speaking users',
    'Lancer le tableau de bord paludisme multi-pays': 'Launch the multi-country malaria dashboard', 'Mettre en place les alertes sous le minimum': 'Set up below-minimum alerts',
    'Proposer au QMT une feuille de route DHIS2': 'Propose a DHIS2 roadmap to the QMT', "Publier les indicateurs d'usage trimestriels": 'Publish quarterly usage indicators',
    'Publier une FAQ en français et en anglais': 'Publish a FAQ in French and English', 'Écouter les utilisateurs et auditer le helpdesk': 'Listen to users and audit the helpdesk',
    'Développeurs QAT': 'QAT developers', 'Programme Paludisme CHAI': 'CHAI Malaria Program', 'Équipe données CHAI': 'CHAI data team', 'Équipe helpdesk QMT': 'QMT helpdesk team',
    '20 entretiens utilisateurs': '20 user interviews', '30 % de tickets en moins': '30% fewer tickets', '40 utilisateurs certifiés': '40 certified users',
    '5 pays couverts': '5 countries covered', 'Alerte 3 mois avant rupture': 'Alert 3 months before stockout', 'Note validée par le QMT': 'Note approved by the QMT',
    'Rapport aux bailleurs': 'Report to donors', 'Top 10 des problèmes': 'Top 10 issues',
    'Synthèse des 20 entretiens partagée avec le QMT.': 'Summary of the 20 interviews shared with the QMT.',
    'Connexion, mode hors ligne et import de données représentent 68 % des tickets.': 'Login, offline mode and data import account for 68% of tickets.',
    "18 fiches rédigées sur 30. Relecture des fiches en français par l'équipe Sénégal.": '18 of 30 articles written. The Senegal team is reviewing the French articles.',
    "Publication prévue sur le portail d'aide QAT.": 'Publication planned on the QAT help portal.',
    'Kenya et Ouganda connectés ; Ghana, Rwanda et Sénégal en cours.': 'Kenya and Uganda connected; Ghana, Rwanda and Senegal in progress.',
    "Bloqué : en attente de la décision du QMT sur l'hébergement du connecteur.": 'Blocked: waiting for the QMT decision on hosting the connector.',
    'Exemple': 'Example',
    // Alertes
    'Paludisme': 'Malaria', 'VIH': 'HIV', 'Planification familiale': 'Family planning', 'Laboratoire': 'Laboratory',
    'TLD 30 cp': 'TLD 30 tabs', 'Autotest VIH': 'HIV self-test', 'Implant 2 tiges': 'Two-rod implant', 'DMPA-SC': 'DMPA-SC', 'Cartouches GeneXpert': 'GeneXpert cartridges',
    'Rupture projetée': 'Projected stockout', 'Sous le minimum': 'Below minimum', 'Expédition en retard': 'Delayed shipment', 'Plan non téléversé': 'Plan not uploaded',
    'Consommation manquante (3 mois)': 'Missing consumption (3 months)', 'Inventaire manquant (3 mois)': 'Missing inventory (3 months)',
    'Critique': 'Critical', 'Nouvelle': 'New', 'Assignée': 'Assigned', 'Résolue': 'Resolved', 'Équipe pays CHAI': 'CHAI country team',
    // Évolutions proposées (écarts avec QAT)
    'Résumé hebdomadaire des alertes par e-mail': 'Weekly email digest of alerts', 'Connecteur DHIS2 standard et réutilisable': 'Standard, reusable DHIS2 connector',
    "Statistiques d'usage de la plateforme": 'Platform usage statistics', 'Vue portefeuille CHAI multi-domaines': 'Multi-area CHAI portfolio view',
    'Base de connaissances bilingue issue des tickets': 'Bilingual knowledge base built from tickets', "Priorisation publique des demandes d'évolution": 'Public ranking of change requests',
    'Liste des problèmes QAT (API)': 'QAT problem list (API)', 'API et export JSON de QAT': 'QAT API and JSON export', 'Comptes et versions des plans': 'Accounts and plan versions',
    'Rapports globaux et tableau de score': 'Global reports and scorecard', 'Helpdesk QAT': 'QAT helpdesk', "Tickets de demandes d'évolution": 'Change request tickets',
    // Plan 90 jours (nouvelles actions)
    'Obtenir un accès « Viewer - Reports » global et former les équipes CHAI aux rapports globaux': 'Get global “Viewer - Reports” access and train CHAI teams on global reports',
    'Lancer le résumé hebdomadaire des alertes pour les équipes pays': 'Launch the weekly alert digest for country teams',
    'Équipes de 5 pays formées': 'Teams in 5 countries trained', 'Alertes critiques envoyées chaque lundi': 'Critical alerts sent every Monday',
    "Demande d'accès global envoyée au QMT ; équipes du Kenya et de l'Ouganda formées.": 'Global access request sent to the QMT; Kenya and Uganda teams trained.',
  };

  const MOIS = {
    fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  };
  const MOIS_AXE = {fr: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'], en: MOIS.en};

  let lang = 'fr';
  try {
    const s = localStorage.getItem(CLE);
    lang = s === 'en' || s === 'fr' ? s : ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
  } catch (e) { lang = (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'; }

  const abonnes = [];
  const I = {
    get lang() { return lang; },
    L: (fr, en) => lang === 'en' ? en : fr,
    v: (x) => lang === 'en' && x != null && Object.prototype.hasOwnProperty.call(V, x) ? V[x] : x,
    mois: () => MOIS[lang],
    moisAxe: () => MOIS_AXE[lang],
    // Nombres : virgule décimale en français, point en anglais ; séparateur de milliers adapté
    dec: (x) => lang === 'en' ? String(x) : String(x).replace('.', ','),
    entier: (x) => lang === 'en' ? d3.format(',')(x) : d3.format(',')(x).replace(/,/g, '\u202f'),
    pct: (x) => lang === 'en' ? x + '%' : x + '\u202f%',
    locale: () => lang === 'en' ? 'en-GB' : 'fr-FR',
    pluriel: (n, fr, frP, en, enP) => n + ' ' + (lang === 'en' ? (n === 1 ? en : enP) : (n > 1 ? frP : fr)),
    surChangement: (f) => abonnes.push(f),
    appliquer,
    choisir(l) {
      if (l !== 'fr' && l !== 'en') return;
      lang = l;
      try { localStorage.setItem(CLE, l); } catch (e) { /* rien */ }
      appliquer();
      for (const f of abonnes) { try { f(l); } catch (e) { console.error(e); } }
    }
  };

  const ATTRS = ['placeholder', 'aria-label', 'title', 'content'];
  function appliquer() {
    document.documentElement.lang = lang;
    for (const el of document.querySelectorAll('[data-en]')) {
      if (el.dataset.fr === undefined) el.dataset.fr = el.textContent;
      el.textContent = lang === 'en' ? el.dataset.en : el.dataset.fr;
    }
    for (const a of ATTRS) {
      const cleEn = 'data-en-' + a, cleFr = 'data-fr-' + a;
      for (const el of document.querySelectorAll('[' + cleEn + ']')) {
        if (!el.hasAttribute(cleFr)) el.setAttribute(cleFr, el.getAttribute(a) || '');
        el.setAttribute(a, lang === 'en' ? el.getAttribute(cleEn) : el.getAttribute(cleFr));
      }
    }
    for (const b of document.querySelectorAll('.btn-langue')) b.setAttribute('aria-pressed', String(b.dataset.langue === lang));
  }

  window.QAT_I18N = I;
  document.addEventListener('DOMContentLoaded', () => {
    for (const b of document.querySelectorAll('.btn-langue')) b.addEventListener('click', () => I.choisir(b.dataset.langue));
    appliquer();
  });
  // Si le script est chargé en fin de page, le DOM est déjà prêt
  if (document.readyState !== 'loading') {
    for (const b of document.querySelectorAll('.btn-langue')) b.addEventListener('click', () => I.choisir(b.dataset.langue));
    appliquer();
  }
})();
