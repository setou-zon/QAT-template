/* Panneau « Télécharger les données » : chaque jeu de données en CSV, ou tout en un .zip.
   Fonctionne aussi dans la version autonome (données intégrées dans la page). */
(function () {
  'use strict';
  const I = window.QAT_I18N;
  const L = (fr, en) => I.L(fr, en);
  const $ = (id) => document.getElementById(id);

  const JEUX = [
    {f: 'pays_chai.csv', reel: 'liste', fr: ['Pays de la CHAI', '37 pays (liste réelle) et leurs indicateurs QAT fictifs : usage, utilisateurs, plans à jour, ruptures, erreur de prévision, intégration.'],
      en: ['CHAI countries', '37 countries (real list) with synthetic QAT indicators: use, users, plans up to date, stockouts, forecast error, integration.']},
    {f: 'alertes.csv', fr: ['Alertes consolidées', 'Alertes par pays, domaine, produit, type, criticité, date et statut (exemple de résumé tiré de la liste des problèmes QAT).'],
      en: ['Consolidated alerts', 'Alerts by country, health area, product, type, severity, date and status (example digest built from the QAT problem list).']},
    {f: 'usage_qat.csv', fr: ['Utilisation de QAT 2026', 'Utilisateurs actifs, plans à jour et délai de revue par pays et par mois.'],
      en: ['QAT use 2026', 'Active users, plans up to date and review time by country and month.']},
    {f: 'helpdesk_qat.csv', fr: ['Tickets du helpdesk 2026', 'Tickets par pays, langue, sujet et délai de résolution.'],
      en: ['Helpdesk tickets 2026', 'Tickets by country, language, topic and resolution time.']},
    {f: 'demandes_evolution.csv', fr: ['Évolutions proposées', "Évolutions absentes de QAT, avec ce sur quoi elles s'appuient, pays concernés, impact et effort."],
      en: ['Proposed changes', 'Changes not yet in QAT, with what they build on, countries concerned, impact and effort.']},
    {f: 'integrations.csv', fr: ['Intégrations nationales', 'Système source, statut et heures de saisie manuelle par pays.'],
      en: ['National integrations', 'Source system, status and manual entry hours by country.']},
    {f: 'plan_90_jours.csv', fr: ['Plan 90 jours (version de départ)', 'Les 8 actions de départ du plan. Vos modifications s\'exportent depuis l\'onglet du plan.'],
      en: ['90-day plan (starting version)', 'The 8 starting actions. Your edits are exported from the plan tab.']}
  ];

  const cache = {};
  function lire(f) {
    if (cache[f]) return Promise.resolve(cache[f]);
    const integre = window.QAT_DONNEES;
    const p = integre && typeof integre[f] === 'string' ? Promise.resolve(integre[f]) : fetch('data/' + f).then((r) => { if (!r.ok) throw new Error(f); return r.text(); });
    return p.then((t) => (cache[f] = t));
  }

  function telecharger(nom, contenu, type) {
    const url = URL.createObjectURL(contenu instanceof Blob ? contenu : new Blob([contenu], {type}));
    const a = document.createElement('a'); a.href = url; a.download = nom;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  // --- Petit créateur de .zip (sans compression), sans dépendance ---
  const TABLE_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TABLE_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(fichiers) {
    const enc = new TextEncoder(), parts = [], centre = [];
    let decal = 0;
    const d = new Date();
    const heure = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const jour = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const {nom, texte} of fichiers) {
      const n = enc.encode(nom), data = enc.encode(texte), crc = crc32(data);
      const loc = new DataView(new ArrayBuffer(30));
      loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
      loc.setUint16(10, heure, true); loc.setUint16(12, jour, true); loc.setUint32(14, crc, true);
      loc.setUint32(18, data.length, true); loc.setUint32(22, data.length, true); loc.setUint16(26, n.length, true); loc.setUint16(28, 0, true);
      parts.push(loc.buffer, n, data);
      const cen = new DataView(new ArrayBuffer(46));
      cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
      cen.setUint16(12, heure, true); cen.setUint16(14, jour, true); cen.setUint32(16, crc, true);
      cen.setUint32(20, data.length, true); cen.setUint32(24, data.length, true); cen.setUint16(28, n.length, true);
      cen.setUint32(42, decal, true);
      centre.push(cen.buffer, n);
      decal += 30 + n.length + data.length;
    }
    const tailleCentre = centre.reduce((s, p) => s + (p.byteLength || p.length), 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, fichiers.length, true); fin.setUint16(10, fichiers.length, true);
    fin.setUint32(12, tailleCentre, true); fin.setUint32(16, decal, true);
    return new Blob([...parts, ...centre, fin.buffer], {type: 'application/zip'});
  }

  function lisezmoi() {
    const date = new Date().toISOString().slice(0, 10);
    const lignes = [
      'QAT pour la CHAI : données de la maquette / QAT for CHAI: mock-up data',
      'Téléchargé le / Downloaded on: ' + date,
      '',
      'FRANÇAIS',
      'Seule la liste des 37 pays de la CHAI (pays_chai.csv, colonnes pays, region) est réelle :',
      'elle provient de clintonhealthaccess.org/where-we-work (décembre 2026).',
      'Tous les autres chiffres sont FICTIFS et générés par scripts/generer_donnees.py.',
      'Ils ne proviennent ni de QAT, ni d\'un pays, ni de la CHAI. Format : CSV UTF-8, séparateur virgule.',
      '',
      'ENGLISH',
      'Only the list of 37 CHAI countries (pays_chai.csv, columns pays, region) is real:',
      'it comes from clintonhealthaccess.org/where-we-work (December 2026).',
      'All other figures are SYNTHETIC and generated by scripts/generer_donnees.py.',
      'They do not come from QAT, any country or CHAI. Format: UTF-8 CSV, comma-separated.',
      '',
      'Fichiers / Files:'
    ];
    for (const j of JEUX) lignes.push('- ' + j.f + ' : ' + j.fr[0] + ' / ' + j.en[0]);
    return lignes.join('\r\n') + '\r\n';
  }

  function remplir() {
    const ul = $('pd-liste'); ul.replaceChildren();
    for (const j of JEUX) {
      const li = document.createElement('li');
      const txt = document.createElement('div');
      const nom = document.createElement('div'); nom.className = 'pd-nom'; nom.textContent = L(j.fr[0], j.en[0]);
      const badge = document.createElement('span'); badge.className = 'pd-reel ' + (j.reel ? 'oui' : 'non');
      badge.textContent = j.reel ? L('liste réelle, indicateurs fictifs', 'real list, synthetic indicators') : L('fictif', 'synthetic');
      nom.appendChild(badge);
      const desc = document.createElement('div'); desc.className = 'pd-desc';
      desc.textContent = L(j.fr[1], j.en[1]) + L(' Fichier : ', ' File: ') + j.f;
      const n = document.createElement('span'); desc.appendChild(n);
      lire(j.f).then((t) => { const lignes = t.trim().split('\n').length - 1; n.textContent = ', ' + I.entier(lignes) + ' ' + L('lignes', 'rows') + '.'; }).catch(() => {});
      txt.append(nom, desc);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = L('Télécharger le CSV', 'Download CSV');
      b.setAttribute('aria-label', L('Télécharger ', 'Download ') + j.f);
      b.addEventListener('click', () => lire(j.f).then((t) => telecharger(j.f, '\ufeff' + t, 'text/csv;charset=utf-8')));
      li.append(txt, b); ul.appendChild(li);
    }
  }

  function toutTelecharger() {
    const b = $('pd-zip');
    b.disabled = true;
    Promise.all(JEUX.map((j) => lire(j.f).then((t) => ({nom: 'qat-chai-donnees/' + j.f, texte: t}))))
      .then((fichiers) => {
        fichiers.unshift({nom: 'qat-chai-donnees/LISEZMOI-README.txt', texte: lisezmoi()});
        telecharger('qat-chai-donnees.zip', zip(fichiers));
      })
      .finally(() => { b.disabled = false; });
  }

  function ouvrir() {
    remplir();
    const dlg = $('panneau-donnees');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function fermer() {
    const dlg = $('panneau-donnees');
    if (typeof dlg.close === 'function' && dlg.open) dlg.close(); else dlg.removeAttribute('open');
  }

  function init() {
    $('btn-donnees').addEventListener('click', ouvrir);
    $('btn-donnees-pied').addEventListener('click', ouvrir);
    $('pd-fermer').addEventListener('click', fermer);
    $('pd-zip').addEventListener('click', toutTelecharger);
    $('panneau-donnees').addEventListener('click', (e) => { if (e.target.id === 'panneau-donnees') fermer(); });
    I.surChangement(() => { if ($('panneau-donnees').open) remplir(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.QAT_DONNEES_PANNEAU = {ouvrir, zip, crc32};
})();
