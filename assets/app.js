/* Tableau de bord QAT pour la CHAI (maquette).
   Tous les indicateurs sont fictifs (voir scripts/generer_donnees.py).
   Palette : bleu marine #003E77, bleu-vert #117996, jaune #F5B718 (relevés sur clintonhealthaccess.org). */
(function () {
  'use strict';
  const I = window.QAT_I18N;
  const L = (fr, en) => I.L(fr, en);
  const v = (x) => I.v(x);

  // ---------- Couleurs (thème clair) ----------
  const COUL = {
    accent: '#117996', bleuvert: '#117996', marine: '#003E77', jaune: '#F5B718',
    rouge: '#D64532', gris: '#8A9BB0', texte: '#003E77', doux: '#5B6B7D',
    vert: '#2E9E7A', lilas: '#6C7FD8', fondArc: '#E3E9EF'
  };

  // ---------- Utilitaires ----------
  const dt = (s) => new Date(String(s).slice(0, 10) + 'T00:00:00Z');
  const moisCourt = (s) => { const d = dt(s); return I.mois()[d.getUTCMonth()] + ' ' + String(d.getUTCFullYear()).slice(2); };
  const moisAxe = (s) => I.moisAxe()[dt(s).getUTCMonth()];
  const dateLongue = (s) => { const d = dt(s); return d.getUTCDate() + ' ' + I.mois()[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  const dec = (x) => I.dec(x);
  const pct2 = (x) => dec((Math.round(x * 100) / 100).toFixed(2));
  const entier = (x) => I.entier(x);
  const TON = {'Nouvelle': 'alerte', 'Assignée': 'moyen', 'Résolue': 'bon', 'Retardée': 'alerte', 'Expédiée': 'bon', 'Livrée': 'bon', 'Terminé': 'bon', 'Connecté': 'bon', 'Utilisé': 'bon',
    'Commandée': 'moyen', 'En cours': 'moyen', 'En développement': 'moyen', 'En test': 'moyen', 'Priorisée': 'moyen', 'Pilote': 'moyen', 'Bloqué': 'alerte'};
  const tip = document.getElementById('tip');
  const largeur = (el, defaut) => el.clientWidth || defaut;

  const montrerTip = (e, texte) => {
    tip.textContent = texte; tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = e.clientX - w / 2, y = e.clientY - h - 14;
    x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    if (y < 8) y = e.clientY + 16;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  };
  const cacherTip = () => { tip.hidden = true; };
  // Pastille : la valeur (en français dans les données) sert pour la couleur, le texte est traduit
  const chip = (td, s) => { const span = document.createElement('span'); span.className = 'chip ton-' + (TON[s] || 'neutre'); span.textContent = v(s); td.appendChild(span); };
  const cellule = (tr, texte, classe) => { const td = tr.insertCell(); td.textContent = texte; if (classe) td.className = classe; return td; };

  // ---------- Composants visuels ----------
  function visageSvg(humeur, couleur) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '52'); svg.setAttribute('height', '52'); svg.setAttribute('viewBox', '0 0 52 52'); svg.setAttribute('aria-hidden', 'true');
    const s = d3.select(svg);
    s.append('circle').attr('cx', 26).attr('cy', 26).attr('r', 24).style('fill', couleur).style('stroke', d3.color(couleur).darker(0.6)).style('stroke-width', 2.5);
    const sombre = '#1B2A3A';
    if (humeur === 'triste') s.append('path').attr('d', 'M14 17 l7 3 M38 17 l-7 3').style('stroke', sombre).style('stroke-width', 3).style('stroke-linecap', 'round');
    s.append('circle').attr('cx', 18).attr('cy', 22).attr('r', 3.2).style('fill', sombre);
    s.append('circle').attr('cx', 34).attr('cy', 22).attr('r', 3.2).style('fill', sombre);
    const bouche = {content: 'M15 31 Q26 42 37 31', neutre: 'M16 35 L36 35', triste: 'M16 39 Q26 29 36 39', attente: 'M19 35 Q26 37 33 35'}[humeur];
    s.append('path').attr('d', bouche).style('fill', humeur === 'content' ? sombre : 'none').style('stroke', sombre).style('stroke-width', 3).style('stroke-linecap', 'round');
    return svg;
  }

  function visages(el, lignes) {
    el.replaceChildren();
    for (const l of lignes) {
      const div = document.createElement('div'); div.className = 'visage-ligne';
      const txt = document.createElement('div');
      const p = document.createElement('div'); p.className = 'visage-pct';
      p.textContent = pct2(l.pct); const sm = document.createElement('small'); sm.textContent = '%'; p.appendChild(sm);
      const lib = document.createElement('div'); lib.className = 'visage-lib'; lib.textContent = l.label + ' ';
      const n = document.createElement('span'); n.textContent = '(' + l.n + ')'; lib.appendChild(n);
      txt.append(p, lib);
      div.append(visageSvg(l.humeur, l.couleur), txt);
      el.appendChild(div);
    }
  }

  function jauge(el, valeur, min, max, opts) {
    el.replaceChildren();
    const W = Math.max(150, largeur(el, 260));
    const r = Math.max(40, Math.min(W / 2 - 28, 92)), cx = W / 2, cy = r + 14, H = cy + 48;
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', `${opts.aria} : ${dec(valeur)}${opts.suffixe || ''}`);
    const g = svg.append('g').attr('transform', `translate(${cx},${cy})`);
    const a = d3.scaleLinear([min, max], [-Math.PI / 2, Math.PI / 2]).clamp(true);
    const arc = d3.arc().innerRadius(r - 20).outerRadius(r);
    g.append('path').attr('d', arc({startAngle: -Math.PI / 2, endAngle: Math.PI / 2})).style('fill', COUL.fondArc);
    g.append('path').attr('d', arc({startAngle: -Math.PI / 2, endAngle: a(valeur)})).style('fill', opts.couleur || COUL.accent);
    const ang = a(valeur);
    g.append('line').attr('x1', 0).attr('y1', 0).attr('x2', Math.sin(ang) * (r + 4)).attr('y2', -Math.cos(ang) * (r + 4))
      .style('stroke', COUL.marine).style('stroke-width', 3).style('stroke-linecap', 'round');
    g.append('circle').attr('r', 15).style('fill', COUL.marine);
    g.append('circle').attr('r', 5).style('fill', '#fff');
    g.append('text').attr('x', -r + 10).attr('y', 18).attr('text-anchor', 'middle').text(dec(min));
    g.append('text').attr('x', r - 10).attr('y', 18).attr('text-anchor', 'middle').text(dec(max));
    svg.append('text').attr('class', 'jauge-val').attr('x', 4).attr('y', H - 4).style('font-size', W < 230 ? '20px' : null).text(dec(valeur) + (opts.suffixe || ''));
  }

  function anneau(el, items, centre) {
    el.replaceChildren();
    const total = d3.sum(items, (d) => d.value) || 1;
    const W = Math.max(200, largeur(el, 280));
    const cote = W >= 330, R = 60;
    const H = cote ? 150 : 2 * R + 20 + items.length * 22;
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', items.map((d) => `${d.label} ${d.value}`).join(', '));
    const g = svg.append('g').attr('transform', `translate(${cote ? R + 6 : W / 2},${cote ? H / 2 : R + 4})`);
    const pie = d3.pie().sort(null).value((d) => d.value)(items);
    g.selectAll('path').data(pie).join('path')
      .attr('d', d3.arc().innerRadius(R - 18).outerRadius(R).padAngle(0.02))
      .style('fill', (d) => d.data.color)
      .on('pointerenter pointermove', (e, d) => montrerTip(e, `${d.data.label} : ${d.data.value} (${Math.round(100 * d.data.value / total)} %)`))
      .on('pointerleave', cacherTip);
    g.append('text').attr('text-anchor', 'middle').attr('dy', '-0.1em').style('fill', COUL.texte).style('font-size', '22px').style('font-weight', 700).text(centre.val);
    g.append('text').attr('text-anchor', 'middle').attr('dy', '1.4em').style('font-size', '11px').text(centre.lib);
    const leg = cote
      ? svg.append('g').attr('transform', `translate(${2 * R + 26},${H / 2 - (items.length - 1) * 12})`)
      : svg.append('g').attr('transform', `translate(${Math.max(4, W / 2 - 70)},${2 * R + 28})`);
    const li = leg.selectAll('g').data(items).join('g').attr('transform', (d, i) => `translate(0,${i * (cote ? 24 : 22)})`);
    li.append('rect').attr('width', 11).attr('height', 11).attr('y', -9).attr('rx', 2).style('fill', (d) => d.color);
    li.append('text').attr('x', 17).style('fill', COUL.texte).style('font-weight', 700).style('font-size', '14px').text((d) => Math.round(100 * d.value / total) + '%');
    li.append('text').attr('x', 56).text((d) => d.label)
      .each(function () {
        // Raccourcit une étiquette trop longue pour la carte (le texte complet reste dans l'infobulle de l'anneau)
        const max = W - (cote ? 2 * R + 26 : Math.max(4, W / 2 - 70)) - 60;
        while (this.getComputedTextLength() > max && this.textContent.length > 4) this.textContent = this.textContent.slice(0, -2) + '…';
      });
  }

  // Barres empilées à 100 % ; categories = [{cle, label}]
  function empilees(el, categories, series, valeur, aria) {
    el.replaceChildren();
    const W = Math.max(260, largeur(el, 360)), legW = W < 380 ? 0 : 124;
    const m = {t: 10, r: 8 + legW, l: 40};
    const x = d3.scaleBand(categories.map((c) => c.label), [m.l, W - m.r]).padding(0.22);
    const tourne = x.bandwidth() < 50;
    m.b = tourne ? 60 : 30;
    const hP = 190, basPlot = m.t + hP + m.b;
    const H = basPlot + (legW ? 0 : 22 * Math.ceil(series.length / 2) + 4);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', aria);
    const y = d3.scaleLinear([0, 1], [m.t + hP, m.t]);
    svg.append('g').selectAll('line').data(y.ticks(5)).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y).style('stroke', 'var(--grid)');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(6).tickFormat((d) => Math.round(d * 100) + '%')).select('.domain').remove();
    const ax = svg.append('g').attr('transform', `translate(0,${m.t + hP})`).call(d3.axisBottom(x).tickSize(0).tickPadding(8));
    ax.select('.domain').remove();
    if (tourne) ax.selectAll('text').attr('transform', 'rotate(-35)').style('text-anchor', 'end').attr('dx', '-0.3em').attr('dy', '0.6em');
    for (const c of categories) {
      const tot = d3.sum(series, (s) => valeur(c.cle, s.key)) || 1;
      let cumul = 0;
      for (const s of series) {
        const part = valeur(c.cle, s.key) / tot;
        svg.append('rect').attr('x', x(c.label)).attr('width', x.bandwidth()).attr('y', y(cumul + part)).attr('height', Math.max(0, y(cumul) - y(cumul + part)))
          .style('fill', s.color)
          .on('pointerenter pointermove', (e) => montrerTip(e, `${c.label}, ${s.label} : ${Math.round(part * 100)} % (${valeur(c.cle, s.key)})`))
          .on('pointerleave', cacherTip);
        cumul += part;
      }
    }
    const leg = legW
      ? svg.append('g').attr('transform', `translate(${W - legW + 14},${m.t + hP / 2 - (series.length - 1) * 10})`)
      : svg.append('g').attr('transform', `translate(${m.l},${basPlot + 12})`);
    const li = leg.selectAll('g').data(series).join('g')
      .attr('transform', (d, i) => legW ? `translate(0,${i * 20})` : `translate(${(i % 2) * 130},${Math.floor(i / 2) * 22})`);
    li.append('rect').attr('width', 10).attr('height', 10).attr('y', -8).attr('rx', 5).style('fill', (d) => d.color);
    li.append('text').attr('x', 16).text((d) => d.label);
  }

  function serieMensuelle(el, rows, opts) {
    el.replaceChildren();
    const W = Math.max(260, largeur(el, 420)), H = 220, m = {t: opts.legende ? 26 : 12, r: 12, b: 26, l: 36};
    const x = d3.scalePoint(rows.map((r) => r.mois), [m.l, W - m.r]).padding(opts.aire ? 0 : 0.3);
    const y = d3.scaleLinear([0, opts.yMax || d3.max(rows, (r) => r.v) * 1.15], [H - m.b, m.t]).nice();
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', opts.aria);
    svg.append('g').selectAll('line').data(y.ticks(5)).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y).style('stroke', 'var(--grid)');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(6).tickFormat(opts.fmtY || ((d) => d))).select('.domain').remove();
    const pas = W < 400 ? 2 : 1;
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickSize(0).tickPadding(8).tickFormat((d, i) => i % pas === 0 ? moisAxe(d) : '')).select('.domain').remove();
    const coul = opts.couleur || COUL.accent;
    if (opts.aire) {
      svg.append('path').datum(rows).attr('d', d3.area().x((d) => x(d.mois)).y0(H - m.b).y1((d) => y(d.v))).style('fill', coul).style('opacity', .85);
    } else {
      svg.append('path').datum(rows).attr('d', d3.line().curve(d3.curveMonotoneX).x((d) => x(d.mois)).y((d) => y(d.v)))
        .style('fill', 'none').style('stroke', coul).style('stroke-width', 2.5);
    }
    if (opts.legende) {
      const lg = svg.append('g').attr('transform', `translate(${m.l + 8},10)`);
      if (opts.aire) lg.append('rect').attr('width', 12).attr('height', 10).attr('y', -8).style('fill', coul);
      else lg.append('line').attr('x1', 0).attr('x2', 18).attr('y1', -3).attr('y2', -3).style('stroke', coul).style('stroke-width', 2.5);
      lg.append('text').attr('x', opts.aire ? 18 : 24).style('fill', COUL.texte).text(opts.legende);
    }
    if (opts.extra) opts.extra(svg, x, y, W, H, m);
    const larg = x.step() || (W - m.l - m.r) / rows.length;
    svg.append('g').selectAll('rect').data(rows).join('rect')
      .attr('x', (d) => x(d.mois) - larg / 2).attr('width', larg).attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'transparent')
      .on('pointerenter pointermove', (e, d) => montrerTip(e, opts.tip(d))).on('pointerleave', cacherTip);
  }

  // Chiffres et écarts écrits dans la page
  function remplirChiffres() {
    const sources = {al: C.al, plat: C.plat, plan: C.plan, monde: C.monde};
    const format = (x) => typeof x !== 'number' ? x : Math.abs(x) >= 1000 ? entier(x) : dec(x);
    for (const el of document.querySelectorAll('[data-k]')) {
      const [g, ch] = el.dataset.k.split('.');
      const x = sources[g][ch];
      el.textContent = (el.hasAttribute('data-signe') && x > 0 ? '+' : '') + format(x);
    }
    for (const el of document.querySelectorAll('[data-delta]')) {
      const [g, ch] = el.dataset.delta.split('.');
      const x = sources[g][ch];
      const bon = x === 0 || (x > 0) === (el.dataset.bon === 'haut');
      el.classList.toggle('mauvais', !bon);
      el.querySelector('.delta-fleche').className = 'delta-fleche ' + (x >= 0 ? 'haut' : 'bas');
      const unite = I.lang === 'en' ? (el.dataset.uniteEn || '') : (el.dataset.unite || '');
      el.querySelector('.delta-val').textContent = (x > 0 ? '+' : x < 0 ? '-' : '') + format(Math.abs(x)) + unite;
    }
  }

  // ---------- Calculs ----------
  function calculs(D) {
    // Alertes consolidées
    const ouvertes = D.alertes.filter((a) => a.statut !== 'Résolue');
    const crit = D.alertes.filter((a) => a.criticite === 'Critique');
    const al = {
      total: D.alertes.length,
      ouvertes: ouvertes.length,
      critiques_avant: crit.filter((a) => a.detectee_le < '2026-12-01').length,
      critiques_maintenant: crit.filter((a) => a.detectee_le >= '2026-12-01').length,
      pays: new Set(ouvertes.map((a) => a.pays)).size,
      domaines: new Set(ouvertes.map((a) => a.domaine)).size,
      assignees_pct: Math.round(100 * ouvertes.filter((a) => a.statut !== 'Nouvelle').length / Math.max(1, ouvertes.length)),
      resolues_pct: Math.round(100 * D.alertes.filter((a) => a.statut === 'Résolue').length / Math.max(1, D.alertes.length)),
      critiques_assignees_pct: Math.round(100 * crit.filter((a) => a.statut !== 'Nouvelle').length / Math.max(1, crit.length)),
      parCriticite: ['Critique', 'Haute', 'Moyenne', 'Basse'].map((c) => [c, ouvertes.filter((a) => a.criticite === c).length]),
      parType: d3.rollups(ouvertes, (rs) => rs.length, (a) => a.type).sort((a, b) => b[1] - a[1])
    };
    al.critiques_delta = al.critiques_maintenant - al.critiques_avant;

    const parMois = (mo) => D.usage.filter((r) => r.mois === mo);
    const somme = (rs, c) => d3.sum(rs, (r) => +r[c]);
    const dec26 = parMois('2026-12-01'), juin26 = parMois('2026-06-01');
    const uDec = somme(dec26, 'utilisateurs_actifs'), uJuin = somme(juin26, 'utilisateurs_actifs');
    const fr = D.helpdesk.filter((r) => r.langue === 'Français'), en = D.helpdesk.filter((r) => r.langue !== 'Français');
    const dRev = (rs) => Math.round(d3.mean(rs, (r) => +r.delai_revue_jours));
    const plat = {
      utilisateurs_dec: uDec, utilisateurs_juin: uJuin,
      evolution_pct: Math.round(100 * (uDec - uJuin) / uJuin),
      plans_pct: Math.round(100 * somme(dec26, 'plans_a_jour') / somme(dec26, 'plans_total')),
      delai_revue_dec: dRev(dec26), delai_revue_juin: dRev(juin26), delai_delta: dRev(dec26) - dRev(juin26),
      tickets: D.helpdesk.length,
      faq_pct: Math.round(100 * D.helpdesk.filter((r) => r.evitable_par_faq === 'oui').length / D.helpdesk.length),
      tickets_fr: fr.length, tickets_en: en.length,
      rapides: D.helpdesk.filter((r) => +r.delai_resolution_jours < 2).length,
      moyens: D.helpdesk.filter((r) => +r.delai_resolution_jours >= 2 && +r.delai_resolution_jours <= 5).length,
      lents: D.helpdesk.filter((r) => +r.delai_resolution_jours > 5).length
    };
    const usageMensuel = d3.rollups(D.usage, (rs) => somme(rs, 'utilisateurs_actifs'), (r) => r.mois).map(([mois, x]) => ({mois, v: x})).sort((a, b) => a.mois.localeCompare(b.mois));
    const plansMensuel = d3.rollups(D.usage, (rs) => Math.round(100 * somme(rs, 'plans_a_jour') / somme(rs, 'plans_total')), (r) => r.mois).map(([mois, x]) => ({mois, v: x})).sort((a, b) => a.mois.localeCompare(b.mois));
    const ticketsCat = d3.rollups(D.helpdesk, (rs) => ({faq: rs.filter((r) => r.evitable_par_faq === 'oui').length, acc: rs.filter((r) => r.evitable_par_faq !== 'oui').length}), (r) => r.categorie)
      .map(([categorie, x]) => ({categorie, ...x})).sort((a, b) => (b.faq + b.acc) - (a.faq + a.acc));
    const demandes = D.demandes.map((r) => ({...r, pays_concernes: +r.pays_concernes, impact: +r.impact, effort: +r.effort,
      score: Math.round(+r.impact * +r.pays_concernes / +r.effort)})).sort((a, b) => b.score - a.score);

    const plan = {total: D.plan.length};

    const qat = D.pays.filter((r) => r.statut_qat !== 'Non utilisé');
    const sommeQ = (c) => d3.sum(qat, (r) => +r[c]);
    const uM = sommeQ('utilisateurs_actifs'), uMJ = sommeQ('utilisateurs_juin');
    const monde = {
      pays: D.pays.length,
      utilise: D.pays.filter((r) => r.statut_qat === 'Utilisé').length,
      pilote: D.pays.filter((r) => r.statut_qat === 'Pilote').length,
      non: D.pays.filter((r) => r.statut_qat === 'Non utilisé').length,
      utilisateurs: uM, users_juin: uMJ, users_delta: uM - uMJ,
      plans_dec: Math.round(d3.mean(qat, (r) => +r.plans_a_jour_pct)),
      plans_juin: Math.round(d3.mean(qat, (r) => +r.plans_a_jour_juin_pct)),
      erreur: Math.round(d3.mean(qat, (r) => +r.erreur_prevision_pct)),
      avec_rupture: qat.filter((r) => +r.ruptures_projetees > 0).length,
      langues: d3.rollups(D.pays, (rs) => rs.length, (r) => r.langue).sort((a, b) => b[1] - a[1])
    };
    return {al, plat, usageMensuel, plansMensuel, ticketsCat, demandes, plan, monde};
  }

  // ---------- État et rendu ----------
  let D, C, MONDE;
  const nPays = (n) => I.pluriel(n, 'pays', 'pays', 'country', 'countries');

  // Onglet Pays
  const LANG_COUL = {Anglais: COUL.accent, 'Français': COUL.jaune, Portugais: COUL.vert, Espagnol: COUL.lilas};
  function dessinerPaysWidgets() {
    const M = C.monde, n = M.pays;
    visages(document.getElementById('visages-pays'), [
      {pct: 100 * M.utilise / n, n: nPays(M.utilise), label: L('Utilisent QAT', 'Use QAT'), humeur: 'content', couleur: COUL.accent},
      {pct: 100 * M.pilote / n, n: nPays(M.pilote), label: L('En phase pilote', 'Piloting'), humeur: 'neutre', couleur: COUL.jaune},
      {pct: 100 * M.non / n, n: nPays(M.non), label: L('Pas encore équipés', 'Not yet equipped'), humeur: 'triste', couleur: COUL.rouge}
    ]);
    anneau(document.getElementById('donut-langues'), M.langues.map(([l, x]) => ({label: v(l), value: x, color: LANG_COUL[l] || COUL.gris})), {val: n, lib: L('pays', 'countries')});
    jauge(document.getElementById('jauge-plans'), M.plans_dec, 0, 100, {suffixe: ' %', aria: L('Plans à jour, moyenne des pays', 'Plans up to date, country average'), couleur: COUL.accent});
    jauge(document.getElementById('jauge-erreur'), M.erreur, 0, 50, {suffixe: ' %', aria: L('Erreur de prévision moyenne', 'Average forecast error'), couleur: M.erreur <= 15 ? COUL.accent : M.erreur <= 25 ? COUL.jaune : COUL.rouge});
  }


  // Onglet Alertes
  const TON_CRIT = {Critique: 'alerte', Haute: 'moyen', Moyenne: 'bon', Basse: 'neutre'};
  const filtresAl = {criticite: '', domaine: '', statut: 'ouvertes', pays: ''};
  function dessinerAlertesWidgets() {
    const A = C.al, n = Math.max(1, A.ouvertes);
    const nb = (k) => I.pluriel(k, 'alerte', 'alertes', 'alert', 'alerts');
    const c = Object.fromEntries(A.parCriticite);
    visages(document.getElementById('visages-alertes'), [
      {pct: 100 * (c.Moyenne + c.Basse) / n, n: nb(c.Moyenne + c.Basse), label: L('Moyennes ou basses', 'Medium or low'), humeur: 'content', couleur: COUL.accent},
      {pct: 100 * c.Haute / n, n: nb(c.Haute), label: L('Hautes', 'High'), humeur: 'neutre', couleur: COUL.jaune},
      {pct: 100 * c.Critique / n, n: nb(c.Critique), label: L('Critiques', 'Critical'), humeur: 'triste', couleur: COUL.rouge}
    ]);
    const palette = [COUL.rouge, COUL.jaune, COUL.accent, COUL.lilas, COUL.vert, COUL.gris];
    anneau(document.getElementById('donut-alertes'), A.parType.map(([t, k], i) => ({label: v(t), value: k, color: palette[i % palette.length]})), {val: A.ouvertes, lib: L('ouvertes', 'open')});
    jauge(document.getElementById('jauge-resolues'), A.resolues_pct, 0, 100, {suffixe: ' %', aria: L('Part des alertes résolues', 'Share of alerts resolved'), couleur: COUL.accent});
    jauge(document.getElementById('jauge-critiques'), A.critiques_assignees_pct, 0, 100, {suffixe: ' %', aria: L('Part des alertes critiques assignées', 'Share of critical alerts assigned'), couleur: A.critiques_assignees_pct >= 80 ? COUL.accent : COUL.jaune});
  }
  let filtresPrets = false;
  function remplirFiltresAlertes() {
    const remplir = (id, tous, liste, val) => { const s = document.getElementById(id); s.replaceChildren(new Option(tous, ''), ...liste.map((x) => new Option(v(x[1] || x), x[0] || x))); s.value = val; };
    remplir('filtre-criticite', L('Toutes les criticités', 'All severities'), ['Critique', 'Haute', 'Moyenne', 'Basse'], filtresAl.criticite);
    remplir('filtre-domaine', L('Tous les domaines', 'All health areas'), [...new Set(D.alertes.map((a) => a.domaine))], filtresAl.domaine);
    const st = document.getElementById('filtre-statut-al');
    st.replaceChildren(new Option(L('Alertes ouvertes', 'Open alerts'), 'ouvertes'), new Option(L('Toutes les alertes', 'All alerts'), ''), ...['Nouvelle', 'Assignée', 'En cours', 'Résolue'].map((x) => new Option(v(x), x)));
    st.value = filtresAl.statut;
    const pays = [...new Set(D.alertes.map((a) => a.pays))].sort((a, b) => v(a).localeCompare(v(b), I.lang));
    remplir('filtre-pays-al', L('Tous les pays', 'All countries'), pays, filtresAl.pays);
    if (filtresPrets) return;
    filtresPrets = true;
    const lier = (id, cle) => document.getElementById(id).addEventListener('change', (e) => { filtresAl[cle] = e.target.value; tableauAlertes(); });
    lier('filtre-criticite', 'criticite'); lier('filtre-domaine', 'domaine'); lier('filtre-statut-al', 'statut'); lier('filtre-pays-al', 'pays');
  }
  const ORDRE_CRIT = {Critique: 0, Haute: 1, Moyenne: 2, Basse: 3};
  function tableauAlertes() {
    const tb = document.getElementById('t-alertes'); tb.replaceChildren();
    const f = filtresAl;
    const liste = D.alertes.filter((a) => (!f.criticite || a.criticite === f.criticite) && (!f.domaine || a.domaine === f.domaine) && (!f.pays || a.pays === f.pays) &&
      (f.statut === 'ouvertes' ? a.statut !== 'Résolue' : (!f.statut || a.statut === f.statut)))
      .sort((a, b) => ORDRE_CRIT[a.criticite] - ORDRE_CRIT[b.criticite] || b.detectee_le.localeCompare(a.detectee_le));
    for (const a of liste) {
      const tr = tb.insertRow();
      cellule(tr, a.id_alerte);
      const c = tr.insertCell(); const s = document.createElement('span'); s.className = 'chip ton-' + TON_CRIT[a.criticite]; s.textContent = v(a.criticite); c.appendChild(s);
      cellule(tr, v(a.pays)); cellule(tr, v(a.domaine)); cellule(tr, a.produit ? v(a.produit) : L('Plan entier', 'Whole plan')); cellule(tr, v(a.type), 'large'); cellule(tr, dateLongue(a.detectee_le));
      chip(tr.insertCell(), a.statut);
    }
    if (!liste.length) { const c = tb.insertRow().insertCell(); c.colSpan = 8; c.textContent = L('Aucune alerte ne correspond aux filtres.', 'No alert matches the filters.'); }
  }
  function resumeMail() {
    const crit = D.alertes.filter((a) => a.criticite === 'Critique' && a.statut !== 'Résolue').sort((a, b) => b.detectee_le.localeCompare(a.detectee_le));
    document.getElementById('mail-objet').textContent = L(`QAT : ${crit.length} alertes critiques dans ${new Set(crit.map((a) => a.pays)).size} pays`, `QAT: ${crit.length} critical alerts in ${new Set(crit.map((a) => a.pays)).size} countries`);
    const ul = document.getElementById('mail-liste'); ul.replaceChildren();
    for (const a of crit.slice(0, 6)) {
      const li = document.createElement('li');
      const b = document.createElement('b'); b.textContent = v(a.pays);
      li.append(b, ` : ${a.produit ? v(a.produit) + ', ' : ''}${v(a.type).toLowerCase()} (${a.statut === 'Nouvelle' ? L('sans point focal', 'no focal point') : v(a.statut).toLowerCase()})`);
      ul.appendChild(li);
    }
    if (crit.length > 6) { const li = document.createElement('li'); li.textContent = L(`et ${crit.length - 6} autres dans le tableau de bord`, `and ${crit.length - 6} more in the dashboard`); ul.appendChild(li); }
  }

  // Onglet Plateforme
  function dessinerPlatWidgets() {
    const P = C.plat, n = P.tickets;
    const nT = (k) => I.pluriel(k, 'ticket', 'tickets', 'ticket', 'tickets');
    visages(document.getElementById('visages-tickets'), [
      {pct: 100 * P.rapides / n, n: nT(P.rapides), label: L('Résolus en moins de 2 jours', 'Solved in under 2 days'), humeur: 'content', couleur: COUL.accent},
      {pct: 100 * P.moyens / n, n: nT(P.moyens), label: L('Résolus en 2 à 5 jours', 'Solved in 2 to 5 days'), humeur: 'neutre', couleur: COUL.jaune},
      {pct: 100 * P.lents / n, n: nT(P.lents), label: L('Plus de 5 jours', 'Over 5 days'), humeur: 'triste', couleur: COUL.rouge}
    ]);
    anneau(document.getElementById('donut-tickets'), [
      {label: v('Anglais'), value: P.tickets_en, color: COUL.accent}, {label: v('Français'), value: P.tickets_fr, color: COUL.jaune}
    ], {val: n, lib: 'tickets'});
    jauge(document.getElementById('jauge-plans-plat'), P.plans_pct, 0, 100, {suffixe: ' %', aria: L('Plans à jour en décembre 2026', 'Plans up to date in December 2026'), couleur: COUL.accent});
    jauge(document.getElementById('jauge-faq'), P.faq_pct, 0, 100, {suffixe: ' %', aria: L('Part des tickets évitables avec une FAQ', 'Share of tickets a FAQ could solve'), couleur: COUL.jaune});
    const court = {'Connexion et mot de passe': L('Connexion', 'Login'), 'Import de données': L('Import', 'Import')};
    empilees(document.getElementById('empile-tickets'), C.ticketsCat.map((d) => ({cle: d.categorie, label: court[d.categorie] || v(d.categorie)})), [
      {key: 'faq', label: L('Évitable (FAQ)', 'Avoidable (FAQ)'), color: COUL.jaune}, {key: 'acc', label: L('Accompagnement', 'Needs support'), color: COUL.accent}
    ], (c, k) => { const d = C.ticketsCat.find((t) => t.categorie === c); return d ? d[k] : 0; }, L('Tickets par sujet, part évitable avec une FAQ', 'Tickets by topic, share a FAQ could solve'));
    serieMensuelle(document.getElementById('usage'), C.usageMensuel, {
      legende: L('Utilisateurs actifs', 'Active users'), aria: L('Utilisateurs actifs de QAT par mois en 2026', 'Active QAT users by month in 2026'),
      tip: (d) => `${moisCourt(d.mois)} : ${d.v} ${L('utilisateurs actifs', 'active users')}`
    });
    serieMensuelle(document.getElementById('aire-plans'), C.plansMensuel, {
      aire: true, yMax: 100, legende: L('Plans à jour', 'Plans up to date'), fmtY: (d) => d + '%',
      aria: L('Part des plans à jour par mois en 2026', 'Share of plans up to date by month in 2026'),
      tip: (d) => `${moisCourt(d.mois)} : ${d.v} % ${L('des plans à jour', 'of plans up to date')}`
    });
  }

  function dessinerPlanWidgets() { if (window.QAT_SUIVI) window.QAT_SUIVI.dessiner(); }

  function tableaux() {
    const td = document.getElementById('t-demandes'); td.replaceChildren();
    for (const r of C.demandes) {
      const tr = td.insertRow();
      cellule(tr, r.id_demande); cellule(tr, v(r.titre), 'large'); cellule(tr, v(r.axe)); cellule(tr, v(r.base_qat), 'large');
      for (const c of ['pays_concernes', 'impact', 'effort', 'score']) cellule(tr, String(r[c]), 'num');
    }
    const ti = document.getElementById('t-integrations'); ti.replaceChildren();
    for (const r of D.integrations) {
      const tr = ti.insertRow();
      cellule(tr, v(r.pays)); cellule(tr, v(r.systeme_source)); chip(tr.insertCell(), r.statut_integration);
      cellule(tr, r.heures_saisie_manuelle_mois, 'num');
    }
  }

  // Composants partagés avec l'outil de suivi
  window.QAT_UI = {anneau, visages, COUL, montrerTip, cacherTip, chip};

  // ---------- Carte du monde ----------
  const SANS = '#C9D3DD';
  const INDIC = {
    statut_qat: {nom: () => L('Usage de QAT', 'QAT use'), type: 'cat', couleurs: {'Utilisé': COUL.accent, 'Pilote': COUL.jaune, 'Non utilisé': COUL.gris}},
    integration: {nom: () => L('Intégration', 'Integration'), type: 'cat', couleurs: {'Connecté': COUL.accent, 'En test': COUL.jaune, 'Prévu': COUL.lilas, 'Aucune': COUL.gris}},
    langue: {nom: () => L('Langue de travail', 'Working language'), type: 'cat', couleurs: LANG_COUL},
    utilisateurs_actifs: {nom: () => L('Utilisateurs actifs', 'Active users'), type: 'num', sens: 'haut', unite: () => ''},
    plans_a_jour_pct: {nom: () => L('Plans à jour', 'Plans up to date'), type: 'num', sens: 'haut', unite: () => ' %'},
    ruptures_projetees: {nom: () => L('Produits en rupture projetée', 'Products with projected stockout'), type: 'num', sens: 'bas', unite: () => ''},
    erreur_prevision_pct: {nom: () => L('Erreur de prévision', 'Forecast error'), type: 'num', sens: 'bas', unite: () => ' %'},
    delai_revue_jours: {nom: () => L('Délai de revue', 'Review time'), type: 'num', sens: 'bas', unite: () => L(' jours', ' days')}
  };
  const carteEtat = {indic: 'statut_qat', region: '', pays: 'Kenya', tri: 'region', sens: 1};

  function echelle(cle) {
    const ind = INDIC[cle];
    if (ind.type === 'cat') return (r) => ind.couleurs[r[cle]] || SANS;
    const vals = D.pays.map((r) => r[cle]).filter((x) => x !== '').map(Number);
    const interp = ind.sens === 'haut'
      ? d3.interpolateRgbBasis(['#BFE3EB', COUL.accent, COUL.marine])
      : d3.interpolateRgbBasis(['#BFE3EB', COUL.jaune, COUL.rouge]);
    const sc = d3.scaleLinear([d3.min(vals), d3.max(vals)], [0, 1]).clamp(true);
    const f = (r) => r[cle] === '' ? SANS : interp(sc(+r[cle]));
    f.domaine = sc.domain(); f.interp = interp;
    return f;
  }
  const valeurTexte = (r, cle) => (r[cle] === '' || r[cle] == null) ? L('n.d.', 'n/a') : (INDIC[cle].type === 'num' ? r[cle] + INDIC[cle].unite() : v(r[cle]));

  function legendeCarte(couleur) {
    const el = document.getElementById('legende-carte'); el.replaceChildren();
    const ind = INDIC[carteEtat.indic];
    const item = (fond, texte) => { const s = document.createElement('span'); const i = document.createElement('i'); i.style.background = fond; s.append(i, texte); el.appendChild(s); };
    if (ind.type === 'cat') { for (const [k, c] of Object.entries(ind.couleurs)) item(c, v(k)); return; }
    const s = document.createElement('span'); const g = document.createElement('i'); g.className = 'legende-degrade';
    g.style.background = `linear-gradient(90deg, ${couleur.interp(0)}, ${couleur.interp(0.5)}, ${couleur.interp(1)})`;
    s.append(String(couleur.domaine[0]) + ind.unite() + ' ', g, ' ' + couleur.domaine[1] + ind.unite());
    el.appendChild(s); item(SANS, L('QAT non utilisé', 'QAT not in use'));
  }

  function dessinerCarte() {
    const el = document.getElementById('carte-monde');
    if (!MONDE) return;
    el.replaceChildren();
    const W = Math.max(280, largeur(el, 900)), H = Math.round(Math.max(240, W * 0.5));
    const parIso = new Map(D.pays.map((r) => [r.iso, r]));
    const chai = MONDE.features.filter((f) => parIso.has(f.id));
    const cadre = chai.filter((f) => !carteEtat.region || parIso.get(f.id).region === carteEtat.region);
    const proj = d3.geoNaturalEarth1().fitExtent([[8, 8], [W - 8, H - 8]], {type: 'FeatureCollection', features: cadre});
    const chemin = d3.geoPath(proj);
    const couleur = echelle(carteEtat.indic);
    const nom = INDIC[carteEtat.indic].nom();
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H)
      .attr('role', 'img').attr('aria-label', L('Carte des pays de la CHAI colorés selon : ', 'Map of CHAI countries colored by: ') + nom);
    svg.append('g').selectAll('path').data(MONDE.features.filter((f) => !parIso.has(f.id))).join('path').attr('class', 'pays-fond').attr('d', chemin);
    const survol = (e, f) => { const r = parIso.get(f.id); montrerTip(e, `${v(r.pays)}, ${nom} : ${valeurTexte(r, carteEtat.indic)}`); };
    const choisir = (e, f) => { carteEtat.pays = parIso.get(f.id).pays; majPays(); };
    svg.append('g').selectAll('path').data(chai).join('path')
      .attr('class', (f) => 'pays-chai' + (parIso.get(f.id).pays === carteEtat.pays ? ' actif' : ''))
      .attr('d', chemin).style('fill', (f) => couleur(parIso.get(f.id)))
      .on('pointerenter pointermove', survol).on('pointerleave', cacherTip).on('click', choisir);
    const petits = chai.filter((f) => chemin.area(f) < 60);
    svg.append('g').selectAll('circle').data(petits).join('circle')
      .attr('class', (f) => 'point' + (parIso.get(f.id).pays === carteEtat.pays ? ' actif' : ''))
      .attr('cx', (f) => chemin.centroid(f)[0]).attr('cy', (f) => chemin.centroid(f)[1]).attr('r', W < 500 ? 5 : 6)
      .style('fill', (f) => couleur(parIso.get(f.id)))
      .on('pointerenter pointermove', survol).on('pointerleave', cacherTip).on('click', choisir);
    legendeCarte(couleur);
  }

  function ficheBloc(dl, titre, valeur) {
    const div = document.createElement('div'); const a = document.createElement('dt'); a.textContent = titre;
    const b = document.createElement('dd'); b.textContent = valeur; div.append(a, b); dl.appendChild(div);
  }
  function dessinerFiche() {
    const r = D.pays.find((x) => x.pays === carteEtat.pays) || D.pays[0];
    document.getElementById('fiche-titre').textContent = v(r.pays);
    const sous = document.getElementById('fiche-sous');
    sous.replaceChildren(`${v(r.region)}, ${v(r.langue)}. QAT : ${v(r.statut_qat)}${r.modules ? ' (' + v(r.modules) + ')' : ''}`);
    const nAl = D.alertes.filter((a) => a.pays === r.pays && a.statut !== 'Résolue').length;
    if (nAl) {
      const a = document.createElement('a'); a.href = '#alertes'; a.textContent = L('Voir ses alertes', 'See its alerts') + ' (' + nAl + ')';
      a.addEventListener('click', (e) => { e.preventDefault(); filtresAl.pays = r.pays; filtresAl.statut = 'ouvertes'; ouvrir('alertes', true); remplirFiltresAlertes(); tableauAlertes(); window.scrollTo({top: 0}); });
      sous.append('. ', a);
    }
    const dl = document.getElementById('fiche-grille'); dl.replaceChildren();
    if (r.statut_qat === 'Non utilisé') { ficheBloc(dl, L('Statut', 'Status'), L('QAT pas encore déployé', 'QAT not yet deployed')); return; }
    ficheBloc(dl, L('Utilisateurs actifs', 'Active users'), valeurTexte(r, 'utilisateurs_actifs'));
    ficheBloc(dl, L('Plans à jour', 'Plans up to date'), valeurTexte(r, 'plans_a_jour_pct'));
    ficheBloc(dl, L('Ruptures projetées', 'Projected stockouts'), valeurTexte(r, 'ruptures_projetees'));
    ficheBloc(dl, L('Erreur de prévision', 'Forecast error'), valeurTexte(r, 'erreur_prevision_pct'));
    ficheBloc(dl, L('Délai de revue', 'Review time'), valeurTexte(r, 'delai_revue_jours'));
    ficheBloc(dl, L('Intégration', 'Integration'), v(r.integration));
  }

  function tableauPays() {
    const tb = document.getElementById('t-pays');
    const cle = carteEtat.tri, sens = carteEtat.sens, num = INDIC[cle] && INDIC[cle].type === 'num';
    const loc = I.lang === 'en' ? 'en' : 'fr';
    const nomP = (r) => v(r.pays);
    const lignes = D.pays.filter((r) => !carteEtat.region || r.region === carteEtat.region).sort((a, b) => {
      if (num) {
        if (a[cle] === '' && b[cle] === '') return nomP(a).localeCompare(nomP(b), loc);
        if (a[cle] === '') return 1; if (b[cle] === '') return -1;
        return sens * (+a[cle] - +b[cle]);
      }
      return sens * String(v(a[cle])).localeCompare(String(v(b[cle])), loc) || nomP(a).localeCompare(nomP(b), loc);
    });
    tb.replaceChildren();
    for (const r of lignes) {
      const tr = tb.insertRow(); if (r.pays === carteEtat.pays) tr.className = 'actif';
      cellule(tr, v(r.pays)); cellule(tr, v(r.region)); chip(tr.insertCell(), r.statut_qat);
      for (const c of ['utilisateurs_actifs', 'plans_a_jour_pct', 'ruptures_projetees', 'erreur_prevision_pct']) cellule(tr, valeurTexte(r, c), 'num');
      chip(tr.insertCell(), r.integration);
      tr.addEventListener('click', () => { carteEtat.pays = r.pays; majPays(); document.getElementById('fiche-pays').scrollIntoView({behavior: 'smooth', block: 'center'}); });
    }
    for (const th of document.querySelectorAll('.table-pays th[data-tri]')) th.setAttribute('aria-sort', th.dataset.tri === cle ? (sens > 0 ? 'ascending' : 'descending') : 'none');
  }
  function majPays() { dessinerCarte(); dessinerFiche(); tableauPays(); }
  function initCarte() {
    document.getElementById('choix-indicateur').addEventListener('change', (e) => { carteEtat.indic = e.target.value; dessinerCarte(); });
    document.getElementById('choix-region').addEventListener('change', (e) => {
      carteEtat.region = e.target.value;
      const r = D.pays.find((x) => x.pays === carteEtat.pays);
      if (carteEtat.region && r.region !== carteEtat.region) carteEtat.pays = D.pays.find((x) => x.region === carteEtat.region).pays;
      majPays();
    });
    for (const th of document.querySelectorAll('.table-pays th[data-tri]')) {
      th.addEventListener('click', () => {
        const cle = th.dataset.tri;
        if (carteEtat.tri === cle) carteEtat.sens *= -1;
        else { carteEtat.tri = cle; carteEtat.sens = INDIC[cle] && INDIC[cle].type === 'num' ? -1 : 1; }
        tableauPays();
      });
    }
  }

  // ---------- Onglets ----------
  const ONGLETS = ['carte', 'alertes', 'plateforme', 'plan', 'ecarts'];
  let ongletActif = 'carte';
  function dessinerGraphiques() {
    if (!C) return;
    const tout = ongletActif === '*';
    if (tout || ongletActif === 'carte') { dessinerPaysWidgets(); dessinerCarte(); }
    if (tout || ongletActif === 'alertes') dessinerAlertesWidgets();
    if (tout || ongletActif === 'plateforme') dessinerPlatWidgets();
    if (tout || ongletActif === 'plan') dessinerPlanWidgets();
  }
  function ouvrir(id, maj) {
    if (!ONGLETS.includes(id)) id = 'carte';
    ongletActif = id;
    for (const s of document.querySelectorAll('.page')) s.hidden = s.id !== id;
    for (const b of document.querySelectorAll('.onglet')) {
      const actif = b.dataset.onglet === id;
      b.setAttribute('aria-selected', String(actif));
      if (actif) b.scrollIntoView({block: 'nearest', inline: 'nearest'});
    }
    if (maj) { try { history.replaceState(null, '', '#' + id); } catch (e) { /* aperçu sans historique */ } }
    dessinerGraphiques();
  }
  for (const b of document.querySelectorAll('.onglet')) b.addEventListener('click', () => ouvrir(b.dataset.onglet, true));
  window.addEventListener('hashchange', () => ouvrir(location.hash.slice(1), false));
  window.addEventListener('beforeprint', () => { for (const s of document.querySelectorAll('.page')) s.hidden = false; ongletActif = '*'; dessinerGraphiques(); });
  window.addEventListener('afterprint', () => ouvrir(location.hash.slice(1), false));
  // Redessine une fois la police chargée, pour que les largeurs de texte soient justes
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { dessinerGraphiques(); if (window.QAT_SUIVI) window.QAT_SUIVI.dessiner(); });
  let attente;
  window.addEventListener('resize', () => { clearTimeout(attente); attente = setTimeout(dessinerGraphiques, 150); });

  // ---------- Auteur ----------
  function auteur() {
    const cfg = window.QAT_CONFIG || {};
    const liens = [['LinkedIn', cfg.linkedin], ['GitHub', cfg.github], ['CV', cfg.cv], ['E-mail', cfg.email ? 'mailto:' + cfg.email : '']]
      .filter(([, url]) => url && /^(https?:|mailto:)/.test(url));
    const aNom = cfg.nom && cfg.nom !== 'Votre Nom';
    if (!aNom && !liens.length) return;
    const role = (I.lang === 'en' && cfg.role_en) ? cfg.role_en : (cfg.role || '');
    const ligne = document.getElementById('auteur-ligne');
    ligne.textContent = L(aNom && /^[aeiouyhàâéèêîôû]/i.test(cfg.nom) ? 'Proposition d\'' : 'Proposition de ', 'Proposal by ') + (aNom ? cfg.nom : '') + (role ? (aNom ? ', ' : '') + role : '');
    if (cfg.linkedin && /^https:/.test(cfg.linkedin)) {
      const a = document.createElement('a'); a.href = cfg.linkedin; a.target = '_blank'; a.rel = 'noopener';
      a.className = 'lien-linkedin'; a.textContent = L('Voir mon profil LinkedIn', 'See my LinkedIn profile');
      ligne.append('. ', a);
    }
    ligne.hidden = false;
    document.getElementById('auteur-nom').textContent = aNom ? cfg.nom : '';
    document.getElementById('auteur-role').textContent = role;
    const ul = document.getElementById('auteur-liens'); ul.replaceChildren();
    for (const [nom, url] of liens) {
      const li = document.createElement('li'); const a = document.createElement('a'); a.href = url; a.textContent = nom;
      if (!url.startsWith('mailto:')) { a.target = '_blank'; a.rel = 'noopener'; }
      li.appendChild(a); ul.appendChild(li);
    }
    document.getElementById('auteur-bloc').hidden = false;
  }

  // ---------- Changement de langue ----------
  I.surChangement(() => {
    auteur();
    if (!C) return;
    remplirChiffres(); tableaux(); remplirFiltresAlertes(); tableauAlertes(); resumeMail(); dessinerFiche(); tableauPays();
    dessinerGraphiques();
  });

  // ---------- Chargement ----------
  const FICHIERS = {
    alertes: 'alertes.csv', usage: 'usage_qat.csv', helpdesk: 'helpdesk_qat.csv', demandes: 'demandes_evolution.csv',
    integrations: 'integrations.csv', plan: 'plan_90_jours.csv', pays: 'pays_chai.csv'
  };
  auteur();
  const INTEGRE = window.QAT_DONNEES; // version autonome en un seul fichier
  // Lecture CSV sans d3.csvParse, qui utilise new Function (bloqué par la politique de sécurité du site)
  const versObjets = (texte) => {
    const lignes = d3.csvParseRows(texte.replace(/^\ufeff/, ''));
    const entetes = lignes.shift() || [];
    return lignes.filter((l) => l.length > 1 || l[0]).map((l) => Object.fromEntries(entetes.map((h, i) => [h, l[i] ?? ''])));
  };
  const lireCsv = (f) => INTEGRE ? Promise.resolve(versObjets(INTEGRE[f])) : d3.text('data/' + f).then(versObjets);
  const lireJson = (f) => INTEGRE ? Promise.resolve(INTEGRE[f]) : d3.json('data/' + f);
  Promise.all([
    ...Object.entries(FICHIERS).map(([k, f]) => lireCsv(f).then((rows) => [k, rows])),
    lireJson('monde-110m.json').then((t) => ['monde', t])
  ])
    .then((paires) => {
      D = Object.fromEntries(paires);
      MONDE = topojson.feature(D.monde, D.monde.objects.countries);
      C = calculs(D);
      remplirChiffres();
      tableaux();
      initCarte();
      remplirFiltresAlertes(); tableauAlertes(); resumeMail();
      dessinerFiche(); tableauPays();
      if (window.QAT_SUIVI) window.QAT_SUIVI.init(D.plan);
      ouvrir(location.hash.slice(1), false);
    })
    .catch((err) => {
      console.error(err);
      const msg = document.createElement('p');
      msg.className = 'erreur';
      msg.textContent = L('Les données n\'ont pas pu être chargées. Ouvrez le site via un serveur web (voir le README), pas en double-cliquant sur index.html.',
        'The data could not be loaded. Open the site through a web server (see the README), not by double-clicking index.html.');
      document.querySelector('.entete').after(msg);
    });
})();
