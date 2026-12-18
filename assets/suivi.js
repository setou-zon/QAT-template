/* Outil de suivi du plan d'amélioration sur 90 jours.
   Les données sont enregistrées dans le navigateur (localStorage).
   Pour les partager : « Exporter la sauvegarde » puis « Importer une sauvegarde » sur un autre poste.
   Les statuts, axes et priorités sont stockés en français et affichés dans la langue choisie. */
(function () {
  'use strict';
  const I = window.QAT_I18N;
  const L = (fr, en) => I.L(fr, en);
  const v = (x) => I.v(x);

  const CLE = 'qat-suivi-plan-v1';
  const CLE_AUTEUR = 'qat-suivi-auteur';
  const STATUTS = ['À venir', 'En cours', 'Bloqué', 'Terminé'];
  const AXES = ['Analyse', 'Intégration', 'Formation', 'Pérennité'];
  const PRIO = ['Haute', 'Moyenne', 'Basse'];
  const $ = (id) => document.getElementById(id);

  let etat = null;          // {version, debut, actions[], activite[]}
  let vue = 'kanban';
  let brouillon = null;     // copie de l'action en cours d'édition
  let original = null;      // action telle qu'avant l'édition
  let estNouvelle = false;
  let glisseId = null;
  let derniereSauvegarde = null;
  let sauvegardeEchec = false;

  // ---------- Dates ----------
  const iso = (d) => d.toISOString().slice(0, 10);
  const aujourdHui = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
  const versDate = (s) => new Date(s + 'T00:00:00Z');
  const plusJours = (s, n) => { const d = versDate(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const ecartJours = (a, b) => Math.round((versDate(b) - versDate(a)) / 86400000);
  const dateCourte = (s) => { if (!s) return '-'; const d = versDate(s); return d.getUTCDate() + ' ' + I.mois()[d.getUTCMonth()]; };
  const horodatage = () => new Date().toISOString();
  const dateHeure = (s) => {
    const d = new Date(s);
    if (isNaN(d)) return '';
    return d.toLocaleDateString(I.locale(), {day: 'numeric', month: 'short'}) + L(' à ', ' at ') + d.toLocaleTimeString(I.locale(), {hour: '2-digit', minute: '2-digit'});
  };
  const nouvelId = () => 'c' + Math.random().toString(36).slice(2, 9);

  // ---------- Textes des notes automatiques et du journal ----------
  function texteNote(c) {
    if (!c.type) return v(c.texte);
    const p = c.p || {};
    switch (c.type) {
      case 'creee': return L('Action créée', 'Action created');
      case 'statut': return L('Statut passé de « ', 'Status changed from “') + v(p.de) + L(' » à « ', '” to “') + v(p.a) + L(' »', '”');
      case 'avancement': return L('Avancement passé de ', 'Progress changed from ') + p.de + L(' % à ', '% to ') + p.a + L(' %', '%');
      case 'echeance': return L('Échéance déplacée du ', 'Due date moved from ') + dateCourte(p.de) + L(' au ', ' to ') + dateCourte(p.a);
      case 'responsable': return L('Responsable changé : ', 'Owner changed: ') + (v(p.de) || L('aucun', 'none')) + L(' remplacé par ', ' replaced by ') + (v(p.a) || L('aucun', 'none'));
      default: return '';
    }
  }
  function texteActivite(x) {
    if (!x.type) return x.texte || '';
    const p = x.p || {};
    const titre = p.id + ' « ' + v(p.titre) + ' »';
    switch (x.type) {
      case 'charge': return L('Plan chargé avec 8 actions d\'exemple (données fictives).', 'Plan loaded with 8 example actions (synthetic data).');
      case 'statut': return titre + L(' passée de « ', ' moved from “') + v(p.de) + L(' » à « ', '” to “') + v(p.a) + L(' »', '”');
      case 'creee': return titre + ' ' + L('créée', 'created');
      case 'supprimee': return titre + ' ' + L('supprimée', 'deleted');
      case 'maj': {
        const ch = (p.notes || []).map(texteNote).join(' ; ');
        const n = p.comms || 0;
        return p.id + ' ' + L('mise à jour', 'updated') + (ch ? ' (' + ch + ')' : '') +
          (n > 0 ? ', ' + I.pluriel(n, 'commentaire ajouté', 'commentaires ajoutés', 'comment added', 'comments added') : '');
      }
      case 'import': return L('Sauvegarde importée depuis « ', 'Backup imported from “') + p.fichier + L(' »', '”');
      case 'debut': return L('Début du plan déplacé au ', 'Plan start moved to ') + dateCourte(p.date) + ' (' + (p.decalage > 0 ? '+' : '') + p.decalage + L(' jours', ' days') + ')';
      default: return '';
    }
  }

  // ---------- État ----------
  function etatDepuisCsv(rows) {
    const debut = plusJours(iso(aujourdHui()), -40);
    const ex = (jours, texte, auteur) => ({id: nouvelId(), date: new Date(Date.now() - jours * 86400000).toISOString(), auteur: auteur || 'Exemple', texte});
    const notes = {
      'P-01': [ex(22, 'Synthèse des 20 entretiens partagée avec le QMT.', 'Technical Advisor QAT')],
      'P-02': [ex(12, 'Connexion, mode hors ligne et import de données représentent 68 % des tickets.')],
      'P-03': [ex(6, "18 fiches rédigées sur 30. Relecture des fiches en français par l'équipe Sénégal."), ex(2, "Publication prévue sur le portail d'aide QAT.")],
      'P-04': [ex(3, "Demande d'accès global envoyée au QMT ; équipes du Kenya et de l'Ouganda formées.")],
      'P-07': [ex(4, "Bloqué : en attente de la décision du QMT sur l'hébergement du connecteur.", 'Technical Advisor QAT')]
    };
    return {
      version: 2,
      debut,
      actions: rows.map((r) => ({
        id: r.id_action, action: r.action, axe: r.axe, responsable: r.responsable,
        debut: plusJours(debut, +r.debut_jour - 1), fin: plusJours(debut, +r.fin_jour - 1),
        statut: r.statut, avancement: +r.avancement, priorite: r.priorite, cible: r.cible,
        commentaires: notes[r.id_action] || [], maj: horodatage()
      })),
      activite: [{date: horodatage(), type: 'charge'}]
    };
  }

  function valide(e) {
    return e && typeof e === 'object' && typeof e.debut === 'string' && Array.isArray(e.actions) &&
      e.actions.every((a) => a && typeof a.id === 'string' && typeof a.action === 'string');
  }
  function nettoyer(e) {
    const txt = (x, max) => String(x == null ? '' : x).slice(0, max || 500);
    const dateOk = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : iso(aujourdHui());
    const types = ['creee', 'statut', 'avancement', 'echeance', 'responsable'];
    const typesAct = ['charge', 'statut', 'creee', 'supprimee', 'maj', 'import', 'debut'];
    const params = (p) => {
      const o = {};
      if (p && typeof p === 'object') for (const [k, x] of Object.entries(p).slice(0, 10)) {
        if (k === 'notes' && Array.isArray(x)) o.notes = x.slice(0, 10).map((n) => ({type: types.includes(n && n.type) ? n.type : '', p: params(n && n.p)}));
        else if (typeof x === 'number') o[k] = x;
        else o[k] = txt(x, 200);
      }
      return o;
    };
    return {
      version: 2,
      debut: dateOk(e.debut),
      actions: e.actions.map((a) => ({
        id: txt(a.id, 20), action: txt(a.action, 160), axe: AXES.includes(a.axe) ? a.axe : AXES[0],
        responsable: txt(a.responsable, 80), debut: dateOk(a.debut), fin: dateOk(a.fin),
        statut: STATUTS.includes(a.statut) ? a.statut : STATUTS[0],
        avancement: Math.max(0, Math.min(100, Math.round(+a.avancement || 0))),
        priorite: PRIO.includes(a.priorite) ? a.priorite : 'Moyenne', cible: txt(a.cible, 160),
        commentaires: (Array.isArray(a.commentaires) ? a.commentaires : []).map((c) => {
          const o = {id: txt(c.id, 20), date: txt(c.date, 40), auteur: txt(c.auteur, 60), systeme: !!c.systeme};
          if (c.type && types.includes(c.type)) { o.type = c.type; o.p = params(c.p); } else o.texte = txt(c.texte, 2000);
          return o;
        }),
        maj: txt(a.maj, 40)
      })),
      activite: (Array.isArray(e.activite) ? e.activite : []).slice(0, 50).map((x) =>
        x && typesAct.includes(x.type) ? {date: txt(x.date, 40), type: x.type, p: params(x.p)} : {date: txt(x && x.date, 40), texte: txt(x && x.texte, 300)})
    };
  }

  function charger(rows) {
    try {
      const brut = localStorage.getItem(CLE);
      if (brut) { const e = JSON.parse(brut); if (valide(e)) return e; }
    } catch (err) { /* stockage indisponible */ }
    return etatDepuisCsv(rows);
  }

  function afficherSauvegarde() {
    const el = $('etat-sauvegarde');
    if (sauvegardeEchec) {
      el.textContent = L('Enregistrement automatique indisponible ici : exportez la sauvegarde pour ne pas perdre vos modifications.',
        'Automatic saving is not available here: export a backup so you do not lose your changes.');
      el.classList.add('alerte');
      return;
    }
    el.classList.remove('alerte');
    const h = derniereSauvegarde ? derniereSauvegarde.toLocaleTimeString(I.locale(), {hour: '2-digit', minute: '2-digit'}) : '-';
    el.textContent = L('Enregistré dans ce navigateur à ' + h + '. Exportez la sauvegarde pour la partager.',
      'Saved in this browser at ' + h + '. Export a backup to share it.');
  }
  function enregistrer() {
    try { localStorage.setItem(CLE, JSON.stringify(etat)); sauvegardeEchec = false; derniereSauvegarde = new Date(); }
    catch (err) { sauvegardeEchec = true; }
    afficherSauvegarde();
  }
  function journal(type, p) {
    etat.activite.unshift({date: horodatage(), type, p: p || {}});
    etat.activite = etat.activite.slice(0, 50);
  }

  // ---------- Indicateurs ----------
  const jourDuPlan = () => Math.max(0, Math.min(90, ecartJours(etat.debut, iso(aujourdHui())) + 1));
  const enRetard = (a) => a.statut !== 'Terminé' && a.fin < iso(aujourdHui());
  const bientot = (a) => a.statut !== 'Terminé' && !enRetard(a) && ecartJours(iso(aujourdHui()), a.fin) <= 7;
  const nbAct = (n) => I.pluriel(n, 'action', 'actions', 'action', 'actions');

  function filtrees() {
    const t = $('filtre-texte').value.trim().toLowerCase();
    const axe = $('filtre-axe').value, resp = $('filtre-resp').value;
    return etat.actions.filter((a) =>
      (!axe || a.axe === axe) && (!resp || a.responsable === resp) &&
      (!t || [a.action, v(a.action), a.cible, v(a.cible), a.responsable, v(a.responsable), a.id, ...a.commentaires.map((c) => c.texte ? c.texte + ' ' + v(c.texte) : '')]
        .join(' ').toLowerCase().includes(t)));
  }

  function dessinerEntete() {
    const UI = window.QAT_UI;
    const j = jourDuPlan();
    $('plan-jour').textContent = j;
    $('plan-temps').style.width = (100 * j / 90) + '%';
    $('plan-debut').value = etat.debut;
    const A = etat.actions, n = A.length || 1;
    const moy = A.length ? Math.round(d3.mean(A, (a) => a.avancement)) : 0;
    const c = (s) => A.filter((a) => a.statut === s).length;
    if (!UI) return;
    UI.anneau($('donut-plan'), [
      {label: v('Terminé'), value: c('Terminé'), color: UI.COUL.accent},
      {label: v('En cours'), value: c('En cours'), color: UI.COUL.jaune},
      {label: v('Bloqué'), value: c('Bloqué'), color: UI.COUL.rouge},
      {label: v('À venir'), value: c('À venir'), color: UI.COUL.gris}
    ].filter((d) => d.value > 0), {val: moy + '%', lib: L('avancement', 'progress')});
    const retard = A.filter((a) => enRetard(a) || a.statut === 'Bloqué').length;
    const fini = c('Terminé');
    const reste = A.length - fini - retard;
    UI.visages($('visages-plan'), [
      {pct: 100 * fini / n, n: nbAct(fini), label: L('Terminées', 'Done'), humeur: 'content', couleur: UI.COUL.accent},
      {pct: 100 * reste / n, n: nbAct(reste), label: L('Dans les délais', 'On track'), humeur: 'neutre', couleur: UI.COUL.jaune},
      {pct: 100 * retard / n, n: nbAct(retard), label: L('En retard ou bloquées', 'Late or blocked'), humeur: 'triste', couleur: UI.COUL.rouge}
    ]);
  }

  function remplirSelectsFiche() {
    const remplir = (sel, liste) => { const val = sel.value; sel.replaceChildren(...liste.map((x) => new Option(v(x), x))); if (val) sel.value = val; };
    remplir($('fa-axe'), AXES); remplir($('fa-statut'), STATUTS); remplir($('fa-priorite'), PRIO);
  }
  function remplirFiltres() {
    const fa = $('filtre-axe'), fr = $('filtre-resp');
    const va = fa.value, vr = fr.value;
    fa.replaceChildren(new Option(L('Tous les axes', 'All areas'), ''), ...AXES.map((a) => new Option(v(a), a)));
    const resp = [...new Set(etat.actions.map((a) => a.responsable).filter(Boolean))].sort((a, b) => v(a).localeCompare(v(b), I.lang));
    fr.replaceChildren(new Option(L('Tous les responsables', 'All owners'), ''), ...resp.map((r) => new Option(v(r), r)));
    fa.value = va; fr.value = resp.includes(vr) ? vr : '';
    $('liste-resp').replaceChildren(...resp.map((r) => { const o = document.createElement('option'); o.value = v(r); return o; }));
  }

  // ---------- Vues ----------
  const tonStatut = {'À venir': 'neutre', 'En cours': 'moyen', 'Bloqué': 'alerte', 'Terminé': 'bon'};
  function puce(texte, classe) { const s = document.createElement('span'); s.className = 'chip ' + classe; s.textContent = texte; return s; }
  function barre(av) { const b = document.createElement('div'); b.className = 'progres'; const i = document.createElement('div'); i.style.width = av + '%'; b.appendChild(i); return b; }
  const nbComms = (a) => a.commentaires.filter((x) => !x.systeme).length;

  function carteAction(a) {
    const c = document.createElement('article');
    c.className = 'k-carte prio-' + a.priorite.toLowerCase();
    c.draggable = true; c.tabIndex = 0; c.dataset.id = a.id;
    c.setAttribute('aria-label', `${a.id} ${v(a.action)}, ${v(a.statut)}, ${a.avancement} %`);
    const haut = document.createElement('div'); haut.className = 'k-haut';
    const id = document.createElement('span'); id.className = 'k-id'; id.textContent = a.id + ', ' + L('priorité ', 'priority ') + v(a.priorite).toLowerCase();
    haut.append(id, puce(v(a.axe), 'ton-neutre'));
    const t = document.createElement('div'); t.className = 'k-titre'; t.textContent = v(a.action);
    const meta = document.createElement('div'); meta.className = 'k-meta';
    const resp = document.createElement('span'); resp.textContent = v(a.responsable) || L('Sans responsable', 'No owner');
    const ech = document.createElement('span');
    ech.className = enRetard(a) ? 'retard' : bientot(a) ? 'bientot' : '';
    ech.textContent = (enRetard(a) ? L('En retard, ', 'Late, ') : '') + L('échéance le ', 'due ') + dateCourte(a.fin);
    meta.append(resp, ech);
    const bas = document.createElement('div'); bas.className = 'k-bas';
    const pct = document.createElement('span'); pct.textContent = a.avancement + ' %';
    const com = document.createElement('span');
    com.textContent = I.pluriel(nbComms(a), 'comm.', 'comm.', 'comment', 'comments');
    com.setAttribute('aria-label', I.pluriel(nbComms(a), 'commentaire', 'commentaires', 'comment', 'comments'));
    bas.append(barre(a.avancement), pct, com);
    c.append(haut, t, meta, bas);
    c.addEventListener('click', () => ouvrirFiche(a.id));
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter') ouvrirFiche(a.id); });
    c.addEventListener('dragstart', (e) => { glisseId = a.id; try { e.dataTransfer.setData('text/plain', a.id); e.dataTransfer.effectAllowed = 'move'; } catch (err) { /* rien */ } c.classList.add('glisse'); });
    c.addEventListener('dragend', () => { c.classList.remove('glisse'); glisseId = null; });
    return c;
  }

  function dessinerKanban(liste) {
    const el = $('vue-kanban'); el.replaceChildren();
    for (const s of STATUTS) {
      const col = document.createElement('section'); col.className = 'k-col'; col.dataset.statut = s;
      const h = document.createElement('div'); h.className = 'k-col-titre';
      const items = liste.filter((a) => a.statut === s);
      h.append(puce(v(s), 'ton-' + tonStatut[s]), document.createTextNode(' ' + items.length));
      const zone = document.createElement('div'); zone.className = 'k-zone';
      for (const a of items.sort((x, y) => x.fin.localeCompare(y.fin))) zone.appendChild(carteAction(a));
      if (!items.length) { const p = document.createElement('p'); p.className = 'k-vide'; p.textContent = L('Glissez une action ici', 'Drag an action here'); zone.appendChild(p); }
      col.append(h, zone);
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('survol'); });
      col.addEventListener('dragleave', () => col.classList.remove('survol'));
      col.addEventListener('drop', (e) => {
        e.preventDefault(); col.classList.remove('survol');
        let id = glisseId; try { id = e.dataTransfer.getData('text/plain') || glisseId; } catch (err) { /* rien */ }
        if (id) changerStatut(id, s);
      });
      el.appendChild(col);
    }
  }

  function dessinerTableau(liste) {
    const tb = $('t-suivi'); tb.replaceChildren();
    for (const a of [...liste].sort((x, y) => x.fin.localeCompare(y.fin))) {
      const tr = tb.insertRow(); tr.tabIndex = 0;
      const td = (t, cl) => { const c = tr.insertCell(); c.textContent = t; if (cl) c.className = cl; return c; };
      td(a.id); td(v(a.action), 'large'); td(v(a.axe)); td(v(a.responsable) || '-');
      const e = td(dateCourte(a.fin)); if (enRetard(a)) { e.className = 'retard'; e.textContent += L(', en retard', ', late'); }
      td(v(a.priorite));
      const cs = tr.insertCell();
      const sel = document.createElement('select'); sel.className = 'select select-mini'; sel.setAttribute('aria-label', L('Statut de ', 'Status of ') + a.id);
      sel.append(...STATUTS.map((s) => new Option(v(s), s))); sel.value = a.statut;
      sel.addEventListener('click', (ev) => ev.stopPropagation());
      sel.addEventListener('change', () => changerStatut(a.id, sel.value));
      cs.appendChild(sel);
      const cp = tr.insertCell(); cp.className = 'num cellule-progres'; cp.append(barre(a.avancement), document.createTextNode(' ' + a.avancement + ' %'));
      td(String(nbComms(a)), 'num');
      tr.addEventListener('click', () => ouvrirFiche(a.id));
      tr.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') ouvrirFiche(a.id); });
    }
    if (!liste.length) { const c = tb.insertRow().insertCell(); c.colSpan = 9; c.textContent = L('Aucune action ne correspond aux filtres.', 'No action matches the filters.'); }
  }

  function dessinerChrono(liste) {
    const el = $('vue-chrono'); el.replaceChildren();
    const UI = window.QAT_UI;
    const rows = [...liste].sort((x, y) => x.debut.localeCompare(y.debut));
    const W = Math.max(320, el.clientWidth || 900);
    const lab = Math.min(260, W * 0.38), hL = 30, m = {t: 26, r: 10, b: 22};
    const H = m.t + rows.length * hL + m.b;
    const fin = plusJours(etat.debut, 89);
    const x = d3.scaleUtc([versDate(etat.debut), versDate(plusJours(fin, 1))], [lab, W - m.r]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', L('Chronologie des actions du plan sur 90 jours', 'Timeline of the 90-day plan actions'));
    for (let mo = 0; mo < 3; mo++) {
      const d0 = plusJours(etat.debut, mo * 30), x0 = x(versDate(d0)), x1 = x(versDate(plusJours(d0, 30)));
      svg.append('rect').attr('x', x0).attr('y', m.t - 4).attr('width', x1 - x0).attr('height', H - m.t - m.b + 4).style('fill', mo % 2 ? 'transparent' : '#F3F6F9');
      svg.append('text').attr('x', (x0 + x1) / 2).attr('y', 14).attr('text-anchor', 'middle').text(L('Mois ', 'Month ') + (mo + 1));
    }
    const coul = {'Terminé': UI.COUL.accent, 'En cours': UI.COUL.jaune, 'Bloqué': UI.COUL.rouge, 'À venir': UI.COUL.gris};
    rows.forEach((a, i) => {
      const y = m.t + i * hL;
      const g = svg.append('g').style('cursor', 'pointer').on('click', () => ouvrirFiche(a.id))
        .on('pointerenter pointermove', (e) => UI.montrerTip(e, `${a.id} : ${L('du', 'from')} ${dateCourte(a.debut)} ${L('au', 'to')} ${dateCourte(a.fin)}, ${v(a.statut).toLowerCase()}, ${a.avancement} %`))
        .on('pointerleave', UI.cacherTip);
      const t = g.append('text').attr('x', 0).attr('y', y + hL / 2).attr('dy', '0.35em').style('fill', enRetard(a) ? '#B23423' : '#1B2A3A').text(a.id + ' ' + v(a.action));
      const node = t.node();
      while (node.getComputedTextLength() > lab - 12 && node.textContent.length > 6) node.textContent = node.textContent.slice(0, -2) + '…';
      const x0 = x(versDate(a.debut)), x1 = Math.max(x0 + 4, x(versDate(plusJours(a.fin, 1))));
      g.append('rect').attr('x', x0).attr('y', y + 6).attr('width', x1 - x0).attr('height', hL - 12).attr('rx', 3).style('fill', coul[a.statut]).style('opacity', .3);
      g.append('rect').attr('x', x0).attr('y', y + 6).attr('width', (x1 - x0) * a.avancement / 100).attr('height', hL - 12).attr('rx', 3).style('fill', coul[a.statut]);
    });
    const auj = x(aujourdHui());
    if (auj >= lab && auj <= W - m.r) {
      svg.append('line').attr('x1', auj).attr('x2', auj).attr('y1', m.t - 6).attr('y2', H - 16).style('stroke', UI.COUL.marine).style('stroke-width', 2).style('stroke-dasharray', '4 3');
      svg.append('text').attr('x', auj).attr('y', H - 4).attr('text-anchor', auj > W - 80 ? 'end' : 'middle').style('fill', UI.COUL.marine).style('font-weight', 700).text(L("Aujourd'hui", 'Today'));
    }
  }

  function dessinerActivite() {
    const ul = $('activite'); ul.replaceChildren();
    for (const x of etat.activite.slice(0, 12)) {
      const li = document.createElement('li');
      const d = document.createElement('span'); d.className = 'act-date'; d.textContent = dateHeure(x.date);
      li.append(d, document.createTextNode(' ' + texteActivite(x)));
      ul.appendChild(li);
    }
  }

  function dessiner() {
    if (!etat) return;
    dessinerEntete();
    const liste = filtrees();
    $('vue-kanban').hidden = vue !== 'kanban';
    $('vue-tableau').hidden = vue !== 'tableau';
    $('vue-chrono').hidden = vue !== 'chrono';
    for (const b of document.querySelectorAll('.btn-vue')) b.setAttribute('aria-pressed', String(b.dataset.vue === vue));
    if (vue === 'kanban') dessinerKanban(liste);
    if (vue === 'tableau') dessinerTableau(liste);
    if (vue === 'chrono') dessinerChrono(liste);
    dessinerActivite();
    afficherSauvegarde();
  }

  // ---------- Modifications ----------
  function nomAuteur() {
    const saisi = ($('fa-auteur').value || '').trim();
    if (saisi) return saisi;
    try { return localStorage.getItem(CLE_AUTEUR) || L('Anonyme', 'Anonymous'); } catch (e) { return L('Anonyme', 'Anonymous'); }
  }
  function noteSysteme(a, type, p) {
    a.commentaires.push({id: nouvelId(), date: horodatage(), auteur: nomAuteur(), systeme: true, type, p: p || {}});
  }

  function changerStatut(id, statut) {
    const a = etat.actions.find((x) => x.id === id);
    if (!a || a.statut === statut) return;
    noteSysteme(a, 'statut', {de: a.statut, a: statut});
    journal('statut', {id: a.id, titre: a.action, de: a.statut, a: statut});
    a.statut = statut;
    if (statut === 'Terminé') a.avancement = 100;
    if (statut === 'En cours' && a.avancement === 0) a.avancement = 10;
    a.maj = horodatage();
    enregistrer(); remplirFiltres(); dessiner();
  }

  function prochainId() {
    const n = d3.max(etat.actions, (a) => +(a.id.match(/\d+/) || [0])[0]) || 0;
    return 'P-' + String(n + 1).padStart(2, '0');
  }

  function ouvrirFiche(id) {
    estNouvelle = !id;
    const src = id ? etat.actions.find((a) => a.id === id) : {
      id: prochainId(), action: '', axe: 'Analyse', responsable: '', debut: iso(aujourdHui()), fin: plusJours(iso(aujourdHui()), 14),
      statut: 'À venir', avancement: 0, priorite: 'Moyenne', cible: '', commentaires: [], maj: horodatage()
    };
    if (!src) return;
    original = src;
    brouillon = JSON.parse(JSON.stringify(src));
    remplirSelectsFiche();
    $('fa-id').textContent = brouillon.id + (estNouvelle ? L(', NOUVELLE ACTION', ', NEW ACTION') : '');
    $('fa-titre').textContent = estNouvelle ? L('Nouvelle action', 'New action') : L('Fiche de l\'action', 'Action details');
    $('fa-action').value = v(brouillon.action);
    $('fa-axe').value = brouillon.axe;
    $('fa-resp').value = v(brouillon.responsable);
    $('fa-statut').value = brouillon.statut;
    $('fa-priorite').value = brouillon.priorite;
    $('fa-debut').value = brouillon.debut;
    $('fa-fin').value = brouillon.fin;
    $('fa-avancement').value = brouillon.avancement;
    $('fa-av-val').textContent = brouillon.avancement + ' %';
    $('fa-cible').value = v(brouillon.cible);
    $('fa-comm').value = '';
    try { $('fa-auteur').value = localStorage.getItem(CLE_AUTEUR) || ''; } catch (e) { /* rien */ }
    const sup = $('fa-supprimer'); sup.hidden = estNouvelle; sup.dataset.confirmer = ''; sup.textContent = L('Supprimer l\'action', 'Delete action');
    dessinerComms();
    const dlg = $('fiche-action');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    setTimeout(() => $('fa-action').focus(), 30);
  }

  function dessinerComms() {
    const ul = $('fa-comms'); ul.replaceChildren();
    const liste = [...brouillon.commentaires].sort((a, b) => b.date.localeCompare(a.date));
    if (!liste.length) { const li = document.createElement('li'); li.className = 'comm-vide'; li.textContent = L('Aucun commentaire pour l\'instant.', 'No comments yet.'); ul.appendChild(li); }
    for (const c of liste) {
      const li = document.createElement('li'); li.className = c.systeme ? 'comm systeme' : 'comm';
      const h = document.createElement('div'); h.className = 'comm-entete';
      const qui = document.createElement('b'); qui.textContent = v(c.auteur) || L('Anonyme', 'Anonymous');
      const quand = document.createElement('span'); quand.textContent = dateHeure(c.date);
      h.append(qui, quand);
      if (!c.systeme) {
        const x = document.createElement('button'); x.type = 'button'; x.className = 'comm-suppr'; x.textContent = L('Supprimer', 'Delete');
        x.setAttribute('aria-label', L('Supprimer ce commentaire', 'Delete this comment'));
        x.addEventListener('click', () => { brouillon.commentaires = brouillon.commentaires.filter((y) => y.id !== c.id); dessinerComms(); });
        h.appendChild(x);
      }
      const p = document.createElement('p'); p.textContent = texteNote(c);
      li.append(h, p); ul.appendChild(li);
    }
  }

  function ajouterCommentaire() {
    const texte = $('fa-comm').value.trim();
    if (!texte) { $('fa-comm').focus(); return; }
    const qui = ($('fa-auteur').value || '').trim() || L('Anonyme', 'Anonymous');
    try { localStorage.setItem(CLE_AUTEUR, qui); } catch (e) { /* rien */ }
    brouillon.commentaires.push({id: nouvelId(), date: horodatage(), auteur: qui, texte: texte.slice(0, 2000)});
    $('fa-comm').value = '';
    dessinerComms();
  }

  function fermerFiche() {
    const dlg = $('fiche-action');
    if (typeof dlg.close === 'function' && dlg.open) dlg.close(); else dlg.removeAttribute('open');
    brouillon = null; original = null;
  }

  // Un texte resté identique à sa traduction affichée garde sa valeur d'origine
  const garder = (saisi, orig) => (saisi === v(orig) ? orig : saisi);

  function enregistrerFiche(e) {
    e.preventDefault();
    const intitule = $('fa-action').value.trim();
    if (!intitule) { $('fa-action').focus(); if ($('fa-action').reportValidity) $('fa-action').reportValidity(); return; }
    if ($('fa-comm').value.trim()) ajouterCommentaire();
    let debut = $('fa-debut').value || iso(aujourdHui()), fin = $('fa-fin').value || debut;
    if (fin < debut) [debut, fin] = [fin, debut];
    const nouv = {
      ...brouillon,
      action: garder(intitule, original.action).slice(0, 160), axe: $('fa-axe').value,
      responsable: garder($('fa-resp').value.trim(), original.responsable).slice(0, 80),
      statut: $('fa-statut').value, priorite: $('fa-priorite').value, debut, fin,
      avancement: +$('fa-avancement').value, cible: garder($('fa-cible').value.trim(), original.cible).slice(0, 160), maj: horodatage()
    };
    if (nouv.statut === 'Terminé') nouv.avancement = 100;
    const ancien = etat.actions.find((a) => a.id === nouv.id);
    if (ancien) {
      const notes = [];
      if (ancien.statut !== nouv.statut) notes.push({type: 'statut', p: {de: ancien.statut, a: nouv.statut}});
      if (ancien.avancement !== nouv.avancement) notes.push({type: 'avancement', p: {de: ancien.avancement, a: nouv.avancement}});
      if (ancien.fin !== nouv.fin) notes.push({type: 'echeance', p: {de: ancien.fin, a: nouv.fin}});
      if (ancien.responsable !== nouv.responsable) notes.push({type: 'responsable', p: {de: ancien.responsable, a: nouv.responsable}});
      for (const n of notes) noteSysteme(nouv, n.type, n.p);
      const comms = nbComms(nouv) - nbComms(ancien);
      journal('maj', {id: nouv.id, notes, comms});
      etat.actions = etat.actions.map((a) => a.id === nouv.id ? nouv : a);
    } else {
      noteSysteme(nouv, 'creee');
      journal('creee', {id: nouv.id, titre: nouv.action});
      etat.actions.push(nouv);
    }
    enregistrer(); fermerFiche(); remplirFiltres(); dessiner();
  }

  function supprimerAction() {
    const b = $('fa-supprimer');
    if (!b.dataset.confirmer) { b.dataset.confirmer = '1'; b.textContent = L('Confirmer la suppression', 'Confirm deletion'); return; }
    etat.actions = etat.actions.filter((a) => a.id !== brouillon.id);
    journal('supprimee', {id: brouillon.id, titre: original.action});
    enregistrer(); fermerFiche(); remplirFiltres(); dessiner();
  }

  // ---------- Export / import ----------
  function telecharger(nom, contenu, type) {
    const url = URL.createObjectURL(new Blob([contenu], {type}));
    const a = document.createElement('a'); a.href = url; a.download = nom;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const cellCsv = (x) => { const s = String(x == null ? '' : x); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function exporterCsv() {
    const tete = I.lang === 'en'
      ? ['No.', 'Action', 'Area', 'Owner', 'Start', 'Due date', 'Priority', 'Status', 'Progress (%)', 'Target', 'Late', 'Comments']
      : ['N°', 'Action', 'Axe', 'Responsable', 'Début', 'Échéance', 'Priorité', 'Statut', 'Avancement (%)', 'Cible', 'En retard', 'Commentaires'];
    const lignes = etat.actions.map((a) => [a.id, v(a.action), v(a.axe), v(a.responsable), a.debut, a.fin, v(a.priorite), v(a.statut), a.avancement, v(a.cible),
      enRetard(a) ? L('oui', 'yes') : L('non', 'no'),
      a.commentaires.map((c) => `[${c.date.slice(0, 10)} ${v(c.auteur)}] ${texteNote(c)}`).join(' | ')]);
    const csv = '\ufeff' + [tete, ...lignes].map((l) => l.map(cellCsv).join(';')).join('\n');
    telecharger(L('suivi-plan-90-jours-', '90-day-plan-tracking-') + iso(aujourdHui()) + '.csv', csv, 'text/csv;charset=utf-8');
  }
  function exporterJson() {
    telecharger(L('sauvegarde-plan-90-jours-', '90-day-plan-backup-') + iso(aujourdHui()) + '.json', JSON.stringify(etat, null, 2), 'application/json');
  }
  function importerJson(fichier) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const e = JSON.parse(r.result);
        if (!valide(e)) throw new Error('format');
        etat = nettoyer(e);
        journal('import', {fichier: fichier.name.slice(0, 80)});
        enregistrer(); remplirFiltres(); dessiner();
      } catch (err) {
        const el = $('etat-sauvegarde');
        el.textContent = L('Ce fichier n\'est pas une sauvegarde valide du plan.', 'This file is not a valid plan backup.');
        el.classList.add('alerte');
      }
    };
    r.readAsText(fichier);
  }
  let rowsInitiales = [];
  function reinitialiser() {
    const b = $('btn-reinit');
    if (!b.dataset.confirmer) {
      b.dataset.confirmer = '1'; b.textContent = L('Confirmer : tout effacer ?', 'Confirm: erase everything?');
      setTimeout(() => { b.dataset.confirmer = ''; b.textContent = L('Réinitialiser', 'Reset'); }, 5000);
      return;
    }
    b.dataset.confirmer = ''; b.textContent = L('Réinitialiser', 'Reset');
    etat = etatDepuisCsv(rowsInitiales);
    enregistrer(); remplirFiltres(); dessiner();
  }

  // ---------- Initialisation ----------
  function init(rows) {
    rowsInitiales = rows;
    etat = nettoyer(charger(rows));
    remplirFiltres(); remplirSelectsFiche();
    $('btn-nouvelle').addEventListener('click', () => ouvrirFiche(null));
    for (const b of document.querySelectorAll('.btn-vue')) b.addEventListener('click', () => { vue = b.dataset.vue; dessiner(); });
    for (const id of ['filtre-texte', 'filtre-axe', 'filtre-resp']) $(id).addEventListener('input', dessiner);
    $('plan-debut').addEventListener('change', (e) => {
      const d0 = e.target.value; if (!d0) return;
      const d = ecartJours(etat.debut, d0);
      if (!d) return;
      for (const a of etat.actions) { a.debut = plusJours(a.debut, d); a.fin = plusJours(a.fin, d); }
      journal('debut', {date: d0, decalage: d});
      etat.debut = d0; enregistrer(); dessiner();
    });
    $('fa-avancement').addEventListener('input', (e) => { $('fa-av-val').textContent = e.target.value + ' %'; });
    $('fa-ajout-comm').addEventListener('click', ajouterCommentaire);
    $('fa-comm').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ajouterCommentaire(); } });
    $('fa-form').addEventListener('submit', enregistrerFiche);
    $('fa-fermer').addEventListener('click', fermerFiche);
    $('fa-annuler').addEventListener('click', fermerFiche);
    $('fiche-action').addEventListener('cancel', () => { brouillon = null; original = null; });
    $('fa-supprimer').addEventListener('click', supprimerAction);
    $('btn-export-csv').addEventListener('click', exporterCsv);
    $('btn-export-json').addEventListener('click', exporterJson);
    $('import-json').addEventListener('change', (e) => { if (e.target.files[0]) importerJson(e.target.files[0]); e.target.value = ''; });
    $('btn-reinit').addEventListener('click', reinitialiser);
    I.surChangement(() => {
      remplirFiltres(); remplirSelectsFiche(); dessiner();
      if (brouillon) {
        $('fa-id').textContent = brouillon.id + (estNouvelle ? L(', NOUVELLE ACTION', ', NEW ACTION') : '');
        $('fa-titre').textContent = estNouvelle ? L('Nouvelle action', 'New action') : L('Fiche de l\'action', 'Action details');
        const sup = $('fa-supprimer'); sup.textContent = sup.dataset.confirmer ? L('Confirmer la suppression', 'Confirm deletion') : L('Supprimer l\'action', 'Delete action');
        dessinerComms();
      }
      const b = $('btn-reinit'); if (!b.dataset.confirmer) b.textContent = L('Réinitialiser', 'Reset');
    });
    enregistrer();
    dessiner();
  }

  window.QAT_SUIVI = {init, dessiner};
})();
