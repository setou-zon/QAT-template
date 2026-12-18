# QAT pour la CHAI : maquette de tableau de bord

Maquette d'un tableau de bord pour le **Quantification Analytics Tool (QAT)**, l'outil open source de prévision et de planification des approvisionnements en produits de santé. Elle montre ce que QAT pourrait offrir aux équipes de la Clinton Health Access Initiative (CHAI) et au QAT Management Team, en suivant un plan d'amélioration sur 90 jours.

> ⚠️ **Tous les indicateurs sont fictifs.** Seule la liste des 37 pays de la CHAI est réelle (publiée sur clintonhealthaccess.org/where-we-work, consultée en décembre 2026). Les données sont générées par `scripts/generer_donnees.py`. Elles ne proviennent ni de QAT, ni d'un pays, ni de la CHAI. Ce projet est indépendant et n'a aucun lien officiel avec la CHAI, le QAT Management Team ou le Fonds mondial.

## Ce que montre le tableau de bord

| Onglet | Contenu | Axe du plan |
|---|---|---|
| **Pays de la CHAI** | Carte des 37 pays de la CHAI colorée selon l'indicateur choisi (usage de QAT, utilisateurs, plans à jour, ruptures, erreur de prévision, délai de revue, intégration, langue), filtre par région, fiche pays et tableau triable | Toutes |
| **Alertes** | Vue consolidée des alertes de tous les pays de la CHAI (tirées de la liste des problèmes QAT), filtres et aperçu du résumé hebdomadaire par e-mail | Analyse |
| **Plateforme QAT** | Utilisateurs actifs, plans à jour, délai de revue, tickets du helpdesk (part évitable avec une FAQ, écart français/anglais), évolutions proposées (uniquement ce que QAT ne fait pas encore), intégrations DHIS2 et LMIS | Formation, intégration, pérennité |
| **QAT et propositions** | Tableau « déjà dans QAT / ce que nous ajoutons » et liste de ce qui a été retiré | Toutes |
| **Plan 90 jours** | Outil de suivi du plan : vues Kanban (glisser-déposer), tableau et chronologie, fiche de chaque action (responsable, dates, priorité, avancement, cible), commentaires et historique automatique, alertes de retard, filtres, export CSV et sauvegarde JSON | Toutes |

## Ce qui existe déjà dans QAT

Les propositions ont été comparées au guide utilisateur et à la documentation de QAT (décembre 2026). Tout ce que QAT fait déjà a été retiré : matrice de statut des stocks, rapport de plan d'approvisionnement, erreur de prévision (WAPE), saisonnalité et modèles de prévision, détection sous le minimum et suggestions d'expédition, exports PDF/CSV, hors ligne, interface en français, revue des plans, péremptions et coûts. L'onglet **QAT et propositions** détaille ce qui reste : vue portefeuille CHAI, résumé hebdomadaire des alertes, connecteur DHIS2, statistiques d'usage, base de connaissances bilingue et priorisation publique des demandes d'évolution.

## Design, langues et données ouvertes

- **Thème clair** aux couleurs relevées sur clintonhealthaccess.org : bleu marine `#003E77` (bandeau, titres, onglet actif), bleu-vert `#117996` (bons indicateurs), jaune `#F5B718` (boutons d'action, points à surveiller), rouge `#D64532` pour les alertes. Les couleurs sont en haut de `assets/style.css` et de `assets/app.js`.
- **Police** : EB Garamond (version libre du Garamond, licence SIL Open Font), incluse dans `assets/polices/` : aucun service externe n'est appelé.
- **Français / anglais** : bouton FR | EN en haut à droite. La langue du navigateur est utilisée à la première visite, puis le choix est mémorisé. Les textes de la page portent leur version anglaise dans `data-en` ; les valeurs des données (pays, produits, statuts…) sont traduites dans `assets/i18n.js`.
- **Télécharger les données** : bouton jaune en haut et lien en bas de page. Chaque fichier en CSV, ou tout en un `.zip` avec un fichier LISEZMOI/README qui précise ce qui est réel et ce qui est fictif.

## Structure

```
index.html                  page unique
assets/style.css            mise en page (thème clair et sombre)
assets/i18n.js              traduction français / anglais
assets/donnees.js           panneau de téléchargement des données (CSV et .zip)
assets/app.js               calculs et graphiques
assets/suivi.js             outil de suivi du plan 90 jours
assets/config.js            VOS informations (nom, liens)
assets/d3.v7.min.js         bibliothèque D3 v7 (incluse, aucun CDN)
assets/polices/             police EB Garamond (woff2) et sa licence
assets/topojson-client.min.js  lecture du fond de carte
data/monde-110m.json        fond de carte (Natural Earth, via world-atlas)
data/pays_chai.csv          37 pays de la CHAI et leurs indicateurs fictifs
data/*.csv                  données fictives
scripts/generer_donnees.py  script qui génère les CSV
scripts/construire_autonome.py  crée dist/qat-dashboard-autonome.html (tout en un seul fichier)
_headers                    en-têtes de sécurité pour Cloudflare Pages
```

Aucune étape de build : c'est un site statique.

## Outil de suivi du plan 90 jours

- **Nouvelle action** : bouton jaune. Touchez une carte pour ouvrir sa fiche et tout modifier.
- **Commentaires** : dans la fiche, saisissez votre nom une fois puis vos commentaires (décisions, blocages, prochaines étapes). Chaque changement de statut, d'avancement, d'échéance ou de responsable est ajouté automatiquement à l'historique.
- **Kanban** : glissez une carte d'une colonne à l'autre pour changer son statut (sur ordinateur). Sur mobile, changez le statut dans la fiche.
- **Date de début** : la modifier décale toutes les dates du plan.
- **Enregistrement** : automatique, dans le navigateur utilisé (localStorage). Les données restent sur cet appareil.
- **Partager** : « Exporter la sauvegarde » crée un fichier JSON qu'un collègue peut charger avec « Importer une sauvegarde ». « Exporter en CSV » ouvre le suivi dans Excel.

> Pour un suivi partagé en temps réel entre plusieurs personnes, il faudra ajouter une petite base de données (par exemple Cloudflare D1 ou KV avec une fonction Pages). Ce n'est pas inclus dans cette maquette.

## 1. Personnaliser

Ouvrez `assets/config.js` et remplissez votre nom et vos liens (LinkedIn, GitHub, CV, e-mail). Ils s'affichent en haut et en bas de la page. Un champ vide est masqué.

## 2. Tester en local

Les données sont chargées par le navigateur, donc il faut un petit serveur web (un double-clic sur `index.html` ne suffit pas) :

```bash
python -m http.server 8000
# puis ouvrez http://localhost:8000
```

## 3. Publier sur GitHub

```bash
git init
git add .
git commit -m "Maquette de tableau de bord QAT"
git branch -M main
git remote add origin https://github.com/setou-zon/QAT-template.git
git push -u origin main
```

## 4. Déployer sur Cloudflare Pages

**Option A, reliée à GitHub (recommandée : chaque `git push` met le site à jour)**

1. Tableau de bord Cloudflare > **Workers & Pages** > **Create** > **Pages** > **Connect to Git**.
2. Choisissez le dépôt `qat-dashboard`.
3. Framework preset : **None**. Build command : *(vide)*. Build output directory : `/`.
4. **Save and Deploy**. Le site est en ligne sur `https://qat-dashboard.pages.dev` (ou un nom proche).

**Option B, envoi direct**

1. **Workers & Pages** > **Create** > **Pages** > **Upload assets**.
2. Glissez le dossier du projet, puis **Deploy**.

**Option C, en ligne de commande**

```bash
npx wrangler pages deploy . --project-name qat-dashboard
```

Pour un domaine personnalisé : projet Pages > **Custom domains** > **Set up a custom domain**.

## 5. Regénérer les données

```bash
python scripts/generer_donnees.py
```

Le script est déterministe (graine fixe) : il produit toujours les mêmes fichiers. Modifiez les pays, produits ou scénarios en haut du script pour créer d'autres cas.

## Pour votre CV

> **Maquette de tableau de bord QAT (projet personnel, 2026).** Conception d'un tableau de bord web bilingue (français/anglais) pour le Quantification Analytics Tool : carte interactive des 37 pays de la CHAI, outil de suivi du plan sur 90 jours (Kanban, commentaires, export), alertes consolidées pour tous les pays, analyse des écarts avec les fonctionnalités existantes de QAT, suivi de l'adoption de la plateforme et plan d'amélioration sur 90 jours. JavaScript, D3.js, Python, Cloudflare Pages. Démo : https://qat-template.azongo08.workers.dev, code : https://github.com/setou-zon/QAT-template

---

## English summary

A bilingual (French/English) mock dashboard for the **Quantification Analytics Tool (QAT)**, the open-source health commodity forecasting and supply planning tool. It shows the 37 CHAI countries on a map, consolidated alerts from the QAT problem list, platform adoption (active users, helpdesk, DHIS2 integration), a comparison with what QAT already does, and a 90-day improvement plan tracker. **All data is synthetic** and generated by `scripts/generer_donnees.py`. This is an independent project with no official link to CHAI, the QAT Management Team or the Global Fund. All the data can be downloaded from the page as CSV or a single .zip. Static site, no build step: serve the folder locally with `python -m http.server`, or deploy it as is to Cloudflare Pages.

## Licence

MIT pour le code de ce projet. D3.js et topojson-client sont sous licence ISC ; world-atlas est sous licence ISC et les données Natural Earth sont dans le domaine public.
