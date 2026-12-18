"""Génère les données FICTIVES de la maquette QAT.

Aucune de ces données ne provient de QAT ni d'un pays réel.
Usage : python scripts/generer_donnees.py  (écrit les CSV dans data/)
"""
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data"))

# --- Approvisionnement ---
import csv, random, math, json
random.seed(7)
pays=["Kenya","Rwanda","Sénégal","Ghana","Ouganda"]
produits=["AL 20/120 (6x4)","TDR paludisme","SP+AQ (CPS)","Artésunate inj. 60 mg","MILDA"]
mois=[f"2027-{m:02d}-01" for m in range(1,13)]
MIN,MAX=3,6
# stock projection: start level, monthly consumption 1 MOS, shipments add
rows=[]
scen={("Kenya","TDR paludisme"):"rupture",("Sénégal","SP+AQ (CPS)"):"saison",("Ghana","AL 20/120 (6x4)"):"sous",("Ouganda","Artésunate inj. 60 mg"):"rupture",("Rwanda","MILDA"):"sur",("Sénégal","AL 20/120 (6x4)"):"sous",("Ouganda","AL 20/120 (6x4)"):"sous"}
for p in pays:
  for pr in produits:
    s=scen.get((p,pr),"ok")
    mos=random.uniform(4,5.5)
    if s=="rupture": mos=2.6
    if s=="sous": mos=3.4
    if s=="sur": mos=9.5
    if s=="saison": mos=5.0
    ship={}
    if s=="ok":
      for k in range(0,12):
        pass
    for i,m in enumerate(mois):
      cons=1.0
      if s=="saison": cons= 2.2 if i in (5,6,7,8) else 0.4
      mos=mos-cons+(random.uniform(-0.15,0.15))
      # resupply rules
      if s=="ok" and mos<3.6: mos+=random.choice([2.5,3,3.5])
      if s=="rupture" and i==5: mos+=5
      if s=="sous" and i==3: mos+=3
      if s=="sous" and i==8: mos+=3
      if s=="sur" and i==6: mos+=4
      if s=="saison" and i==4: mos+=1.5
      if s=="saison" and i==9: mos+=4
      if s=="ok" and mos>6.5: mos=6.2
      mos=max(mos,0.0)
      rows.append({"pays":p,"produit":pr,"mois":m,"mois_de_stock":round(mos,1),"min":MIN,"max":MAX})
with open("projection_stock.csv","w",newline="",encoding="utf-8") as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
# shipments
bail=["Fonds mondial","PMI","Gouvernement"]
st=["Planifiée","Commandée","Expédiée","Retardée"]
ex=[];n=1
for p in pays:
  for pr in random.sample(produits,3):
    d=f"2027-{random.randint(1,9):02d}-{random.choice([5,12,15,20,28]):02d}"
    statut=random.choices(st,[4,4,3,2])[0]
    q=random.choice([50000,120000,250000,400000,800000]) if pr!="MILDA" else random.choice([300000,600000,1200000])
    ex.append({"id_expedition":f"EXP-{n:03d}","pays":p,"produit":pr,"date_prevue":d,"quantite":q,"statut":statut,"bailleur":random.choice(bail)});n+=1
# force a couple of delays on risky combos
ex.append({"id_expedition":f"EXP-{n:03d}","pays":"Kenya","produit":"TDR paludisme","date_prevue":"2027-02-15","quantite":800000,"statut":"Retardée","bailleur":"Fonds mondial"});n+=1
ex.append({"id_expedition":f"EXP-{n:03d}","pays":"Ouganda","produit":"Artésunate inj. 60 mg","date_prevue":"2027-03-20","quantite":120000,"statut":"Retardée","bailleur":"PMI"});n+=1
ex.sort(key=lambda r:r["date_prevue"])
with open("expeditions.csv","w",newline="",encoding="utf-8") as f:
  w=csv.DictWriter(f,fieldnames=list(ex[0]));w.writeheader();w.writerows(ex)
# forecast accuracy 2026
pa=[]
bias={"Kenya":0.12,"Rwanda":0.06,"Sénégal":0.22,"Ghana":0.09,"Ouganda":0.17}
for p in pays:
  for pr in produits:
    act=random.randint(200,2000)*1000
    err=bias[p]*random.choice([-1,1])*random.uniform(0.6,1.4)
    pa.append({"pays":p,"produit":pr,"annee":2026,"prevision":int(act*(1+err)),"consommation_reelle":act})
with open("precision_prevision.csv","w",newline="",encoding="utf-8") as f:
  w=csv.DictWriter(f,fieldnames=list(pa[0]));w.writeheader();w.writerows(pa)

# --- Plateforme et plan d'amélioration ---
import csv, random
random.seed(11)
pays=["Kenya","Rwanda","Sénégal","Ghana","Ouganda"]
langue={"Kenya":"Anglais","Rwanda":"Anglais","Sénégal":"Français","Ghana":"Anglais","Ouganda":"Anglais"}
def w(name,rows):
  with open(name,"w",newline="",encoding="utf-8") as f:
    d=csv.DictWriter(f,fieldnames=list(rows[0]));d.writeheader();d.writerows(rows)
# usage mensuel 2026
u=[];base={"Kenya":34,"Rwanda":18,"Sénégal":12,"Ghana":26,"Ouganda":29};plans={"Kenya":9,"Rwanda":6,"Sénégal":7,"Ghana":8,"Ouganda":8}
for p in pays:
  for m in range(1,13):
    growth=1+0.02*m+(0.05*m if p=="Sénégal" and m>=7 else 0)
    act=int(base[p]*growth+random.randint(-2,2))
    tot=plans[p]
    ajour=min(tot,max(2,int(tot*(0.55+0.025*m)+random.choice([-1,0,0,1]))))
    delai=max(5,int(30-1.2*m+random.randint(-3,3)+(6 if p=="Sénégal" else 0)))
    u.append({"mois":f"2026-{m:02d}-01","pays":p,"utilisateurs_actifs":act,"plans_total":tot,"plans_a_jour":ajour,"delai_revue_jours":delai})
w("usage_qat.csv",u)
# helpdesk
cats=["Connexion et mot de passe","Mode hors ligne","Import de données","Prévision","Rapports","Revue du plan"]
wcat=[4,3,3,2,2,1]
t=[]
for i in range(1,181):
  p=random.choices(pays,[3,2,3,2,3])[0]
  c=random.choices(cats,wcat)[0]
  m=random.randint(1,12); d=random.randint(1,28)
  faq = "oui" if c in ("Connexion et mot de passe","Mode hors ligne") and random.random()<0.75 else ("oui" if random.random()<0.25 else "non")
  delai=round(random.uniform(0.3,2.0) if faq=="oui" else random.uniform(1.5,9.0),1)
  if langue[p]=="Français": delai=round(delai*1.6,1)
  t.append({"id_ticket":f"T-{i:04d}","date":f"2026-{m:02d}-{d:02d}","pays":p,"langue":langue[p],"categorie":c,"evitable_par_faq":faq,"delai_resolution_jours":delai})
t.sort(key=lambda r:r["date"])
w("helpdesk_qat.csv",t)
# demandes d'evolution
# Seulement les évolutions qui n'existent pas déjà dans QAT (vérifié dans le guide utilisateur QAT)
dem=[
("DE-01","Résumé hebdomadaire des alertes par e-mail","Analyse",33,5,2,"Proposée","Liste des problèmes QAT (API)"),
("DE-02","Connecteur DHIS2 standard et réutilisable","Intégration",21,5,5,"Proposée","API et export JSON de QAT"),
("DE-03","Statistiques d'usage de la plateforme","Pérennité",37,4,2,"Proposée","Comptes et versions des plans"),
("DE-04","Vue portefeuille CHAI multi-domaines","Analyse",37,4,3,"Proposée","Rapports globaux et tableau de score"),
("DE-05","Base de connaissances bilingue issue des tickets","Formation",14,4,1,"Proposée","Helpdesk QAT"),
("DE-06","Priorisation publique des demandes d'évolution","Pérennité",37,3,1,"Proposée","Tickets de demandes d'évolution"),
]
w("demandes_evolution.csv",[dict(id_demande=a,titre=b,axe=c,pays_concernes=d,impact=e,effort=f,statut=g,base_qat=h) for a,b,c,d,e,f,g,h in dem])
# integrations
integ=[("Kenya","DHIS2 / KHIS","Connecté",4),("Rwanda","eLMIS","En test",10),("Sénégal","DHIS2","Prévu",22),("Ghana","LMIS national","En test",12),("Ouganda","DHIS2","Connecté",5)]
w("integrations.csv",[dict(pays=a,systeme_source=b,statut_integration=c,heures_saisie_manuelle_mois=d) for a,b,c,d in integ])
# plan 90 jours
plan=[
# (id, action, axe, début (jour), fin (jour), responsable, statut, avancement %, priorité, cible)
("P-01","Écouter les utilisateurs et auditer le helpdesk","Pérennité",1,20,"Technical Advisor QAT","Terminé",100,"Haute","20 entretiens utilisateurs"),
("P-02","Classer les tickets récurrents","Formation",10,30,"Équipe helpdesk QMT","Terminé",100,"Moyenne","Top 10 des problèmes"),
("P-03","Publier une FAQ en français et en anglais","Formation",25,55,"Technical Advisor QAT","En cours",60,"Haute","30 % de tickets en moins"),
("P-04","Obtenir un accès « Viewer - Reports » global et former les équipes CHAI aux rapports globaux","Analyse",31,60,"Programme Paludisme CHAI","En cours",45,"Haute","Équipes de 5 pays formées"),
("P-05","Lancer le résumé hebdomadaire des alertes pour les équipes pays","Analyse",45,65,"Développeurs QAT","À venir",0,"Haute","Alertes critiques envoyées chaque lundi"),
("P-06","Former les nouveaux utilisateurs francophones","Formation",60,85,"Technical Advisor QAT","À venir",0,"Moyenne","40 utilisateurs certifiés"),
("P-07","Proposer au QMT une feuille de route DHIS2","Intégration",61,90,"Technical Advisor QAT","Bloqué",10,"Moyenne","Note validée par le QMT"),
("P-08","Publier les indicateurs d'usage trimestriels","Pérennité",75,90,"Équipe données CHAI","À venir",0,"Basse","Rapport aux bailleurs"),
]
w("plan_90_jours.csv",[dict(id_action=a,action=b,axe=c,debut_jour=d,fin_jour=e,responsable=f,statut=g,avancement=h,priorite=i,cible=j) for a,b,c,d,e,f,g,h,i,j in plan])

# --- Pays de la CHAI (liste réelle, indicateurs FICTIFS) ---
# Liste des 37 pays publiée sur clintonhealthaccess.org/where-we-work (consultée en décembre 2026).
import csv, random
random.seed(23)
PAYS_CHAI = [
  # (iso numérique, nom, région, langue de travail)
  ("024","Angola","Afrique","Portugais"),("204","Bénin","Afrique","Français"),("854","Burkina Faso","Afrique","Français"),
  ("120","Cameroun","Afrique","Français"),("384","Côte d'Ivoire","Afrique","Français"),("180","RD Congo","Afrique","Français"),
  ("748","Eswatini","Afrique","Anglais"),("231","Éthiopie","Afrique","Anglais"),("288","Ghana","Afrique","Anglais"),
  ("404","Kenya","Afrique","Anglais"),("426","Lesotho","Afrique","Anglais"),("430","Liberia","Afrique","Anglais"),
  ("454","Malawi","Afrique","Anglais"),("466","Mali","Afrique","Français"),("508","Mozambique","Afrique","Portugais"),
  ("566","Nigeria","Afrique","Anglais"),("646","Rwanda","Afrique","Anglais"),("686","Sénégal","Afrique","Français"),
  ("694","Sierra Leone","Afrique","Anglais"),("710","Afrique du Sud","Afrique","Anglais"),("834","Tanzanie","Afrique","Anglais"),
  ("800","Ouganda","Afrique","Anglais"),("894","Zambie","Afrique","Anglais"),("716","Zimbabwe","Afrique","Anglais"),
  ("116","Cambodge","Asie-Pacifique","Anglais"),("156","Chine","Asie-Pacifique","Anglais"),("356","Inde","Asie-Pacifique","Anglais"),
  ("360","Indonésie","Asie-Pacifique","Anglais"),("418","Laos","Asie-Pacifique","Anglais"),("104","Myanmar","Asie-Pacifique","Anglais"),
  ("598","Papouasie-Nouvelle-Guinée","Asie-Pacifique","Anglais"),("704","Viêt Nam","Asie-Pacifique","Anglais"),
  ("214","République dominicaine","Amérique latine et Caraïbes","Espagnol"),("320","Guatemala","Amérique latine et Caraïbes","Espagnol"),
  ("332","Haïti","Amérique latine et Caraïbes","Français"),("340","Honduras","Amérique latine et Caraïbes","Espagnol"),
  ("591","Panama","Amérique latine et Caraïbes","Espagnol"),
]
# Les 5 pays détaillés dans les autres onglets reprennent les chiffres déjà générés.
lire = lambda f: list(csv.DictReader(open(f, encoding="utf-8")))
stock, usage, prec, integ = lire("projection_stock.csv"), lire("usage_qat.csv"), lire("precision_prevision.csv"), lire("integrations.csv")
detail = {}
for p in ["Kenya","Rwanda","Sénégal","Ghana","Ouganda"]:
  bas = {}
  for r in stock:
    if r["pays"]==p and r["mois"]<"2027-07-01":
      k=r["produit"]; bas[k]=min(bas.get(k,99), float(r["mois_de_stock"]))
  dec_ = [r for r in usage if r["pays"]==p and r["mois"]=="2026-12-01"][0]
  pr = [r for r in prec if r["pays"]==p]
  mape = round(100*sum(abs(int(r["prevision"])-int(r["consommation_reelle"]))/int(r["consommation_reelle"]) for r in pr)/len(pr))
  it = [r for r in integ if r["pays"]==p][0]["statut_integration"]
  detail[p] = dict(statut_qat="Utilisé", modules="Prévision + planification",
    utilisateurs_actifs=int(dec_["utilisateurs_actifs"]),
    plans_a_jour_pct=round(100*int(dec_["plans_a_jour"])/int(dec_["plans_total"])),
    ruptures_projetees=sum(1 for v in bas.values() if v<0.5), delai_revue_jours=int(dec_["delai_revue_jours"]),
    erreur_prevision_pct=mape, integration=it)
non_qat = {"Chine","Afrique du Sud","Inde","Panama"}
pilote = {"Angola","Bénin","Cambodge","Laos","Papouasie-Nouvelle-Guinée","Honduras","Guatemala","République dominicaine","Viêt Nam"}
lignes = []
for iso, nom, region, langue in PAYS_CHAI:
  if nom in detail:
    d = detail[nom]
  elif nom in non_qat:
    d = dict(statut_qat="Non utilisé", modules="", utilisateurs_actifs="", plans_a_jour_pct="", ruptures_projetees="",
             delai_revue_jours="", erreur_prevision_pct="", integration="Aucune")
  else:
    st = "Pilote" if nom in pilote else "Utilisé"
    d = dict(statut_qat=st,
      modules="Planification" if st=="Pilote" or random.random()<0.3 else "Prévision + planification",
      utilisateurs_actifs=random.randint(4,12) if st=="Pilote" else random.randint(10,55),
      plans_a_jour_pct=random.randint(40,70) if st=="Pilote" else random.randint(55,95),
      ruptures_projetees=random.choices([0,1,2],[8,3,1])[0],
      delai_revue_jours=random.randint(18,40) if st=="Pilote" else random.randint(8,30),
      erreur_prevision_pct=random.randint(12,30) if st=="Pilote" else random.randint(6,24),
      integration=random.choices(["Connecté","En test","Prévu","Aucune"],[2,3,3,2] if st=="Utilisé" else [0,1,3,4])[0])
  lignes.append(dict(iso=iso, pays=nom, region=region, langue=langue, **d))
# Valeurs de juin 2026, pour comparer avec décembre
rj = random.Random(31)
for l in lignes:
  if l["statut_qat"] == "Non utilisé":
    l["utilisateurs_juin"] = ""; l["plans_a_jour_juin_pct"] = ""
  elif l["pays"] in detail:
    j = [r for r in usage if r["pays"]==l["pays"] and r["mois"]=="2026-06-01"][0]
    l["utilisateurs_juin"] = int(j["utilisateurs_actifs"])
    l["plans_a_jour_juin_pct"] = round(100*int(j["plans_a_jour"])/int(j["plans_total"]))
  else:
    l["utilisateurs_juin"] = max(1, round(l["utilisateurs_actifs"] / rj.uniform(1.05, 1.4)))
    l["plans_a_jour_juin_pct"] = max(20, l["plans_a_jour_pct"] - rj.randint(2, 15))
with open("pays_chai.csv","w",newline="",encoding="utf-8") as f:
  w=csv.DictWriter(f,fieldnames=list(lignes[0])); w.writeheader(); w.writerows(lignes)


# --- Alertes consolidées (FICTIVES) : ce qu'un résumé hebdomadaire tiré de la liste des problèmes QAT pourrait contenir ---
ra = random.Random(47)
DOMAINES = {
  "Paludisme": ["AL 20/120 (6x4)", "TDR paludisme", "SP+AQ (CPS)", "Artésunate inj. 60 mg", "MILDA"],
  "VIH": ["TLD 30 cp", "Autotest VIH"],
  "Planification familiale": ["Implant 2 tiges", "DMPA-SC"],
  "Laboratoire": ["Cartouches GeneXpert"],
}
TYPES = [("Rupture projetée","Critique"),("Sous le minimum","Haute"),("Expédition en retard","Haute"),
         ("Plan non téléversé","Moyenne"),("Consommation manquante (3 mois)","Moyenne"),("Inventaire manquant (3 mois)","Basse")]
STATUTS_AL = ["Nouvelle","Assignée","En cours","Résolue"]
alertes = []; n = 1
# Les 5 pays détaillés : ruptures cohérentes avec la projection des stocks
for r in stock:
  pass
bas = {}
for r in stock:
  if r["mois"] < "2027-07-01":
    k = (r["pays"], r["produit"]); bas[k] = min(bas.get(k, 99), float(r["mois_de_stock"]))
for (pa, pr), v in sorted(bas.items()):
  if v < 0.5: t = ("Rupture projetée","Critique")
  elif v < 3: t = ("Sous le minimum","Haute")
  else: continue
  alertes.append([pa, "Paludisme", pr, t[0], t[1]])
for e in [r for r in lire("expeditions.csv") if r["statut"] == "Retardée"]:
  alertes.append([e["pays"], "Paludisme", e["produit"], "Expédition en retard", "Haute"])
for l in lignes:
  if l["statut_qat"] == "Non utilisé" or l["pays"] in detail: continue
  for _ in range(int(l["ruptures_projetees"])):
    d = ra.choice(list(DOMAINES)); alertes.append([l["pays"], d, ra.choice(DOMAINES[d]), "Rupture projetée", "Critique"])
  if l["plans_a_jour_pct"] < 60: alertes.append([l["pays"], "Paludisme", "", "Plan non téléversé", "Moyenne"])
  for _ in range(ra.choice([0,0,1,1,2])):
    t = ra.choice(TYPES[1:]); d = ra.choice(list(DOMAINES))
    alertes.append([l["pays"], d, "" if t[0].startswith(("Plan","Inventaire","Consommation")) and ra.random()<.5 else ra.choice(DOMAINES[d]), t[0], t[1]])
lignes_al = []
for i, (pa, dom, pr, ty, cr) in enumerate(alertes):
  jours = ra.randint(0, 27)
  st = ra.choices(STATUTS_AL, [4,3,2,2] if cr != "Critique" else [3,4,3,1])[0]
  lignes_al.append(dict(id_alerte=f"AL-{i+1:03d}", pays=pa, domaine=dom, produit=pr, type=ty, criticite=cr,
    detectee_le=f"2026-{11 if jours > 16 else 12}-{(jours % 16) + 1:02d}", statut=st,
    point_focal="" if st == "Nouvelle" else "Équipe pays CHAI"))
with open("alertes.csv","w",newline="",encoding="utf-8") as f:
  w2 = csv.DictWriter(f, fieldnames=list(lignes_al[0])); w2.writeheader(); w2.writerows(lignes_al)
