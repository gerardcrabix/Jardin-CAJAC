// Règles de travail au jardin, reprises de l'ancienne app « Jardin Sannois ».
// type    : taille | soin | abri | eau | recolte | plantation
// decl    : déclencheur météo, évalué par src/moteur/moteur.js
// stade   : condition à constater sur place avant d'agir
// rythme  : jours avant de reproposer la tâche ; absent = une fois par saison
export const NOYAU = ["Prunier","Pêcher","Abricotier","Cerisier","Amandier"];
export const PEPINS = ["Pommier","Poirier"];

export const REGLES = [
  {id:"R01",titre:"Rentrer les agrumes en véranda",plantes:["Agrumes (9 pots)"],mois:[9,10,11,12],decl:{k:"tmin_le",v:3,h:6},conf:"Moyenne",src:"Connaissance générale",type:"abri"},
  {id:"R02",titre:"Sortir les agrumes",plantes:["Agrumes (9 pots)"],mois:[4,5],decl:{k:"tmin_gt",v:8,n:7},conf:"Moyenne",src:"Connaissance générale",type:"abri"},
  {id:"R10",titre:"Cuivre préventif contre la cloque",especes:["Pêcher"],mois:[11,2],stade:"si la moitié des feuilles est tombée (nov.) ou bourgeons gonflés (févr.)",decl:{k:"secs",n:2},conf:"Moyenne (Vergers à l'ancienne p. 115 est réservé)",src:"Connaissance générale ; à arbitrer",type:"soin"},
  {id:"R11",titre:"Taille de fructification du pêcher",especes:["Pêcher"],mois:[3,4],stade:"à la floraison",decl:{k:"sansgel"},interdit:[11,12,1],conf:"Moyenne à élevée",src:"Trédoulat (méthode)",type:"taille"},
  {id:"R12",titre:"Voile la nuit sur les fleurs",especes:["Pêcher","Abricotier","Amandier"],mois:[2,3,4],stade:"en fleur ou jeunes fruits",decl:{k:"tmin_le",v:-1,h:5},conf:"Moyenne (seuil à sourcer, Legave ch. 5)",src:"Connaissance générale",type:"abri",rythme:1},
  {id:"R20",titre:"Taille de l'abricotier",especes:["Abricotier"],mois:[7,8],decl:{k:"secs",n:2},interdit:[12,1,2],conf:"Moyenne à élevée",src:"Connaissance générale ; Trédoulat : début nov.",type:"taille"},
  {id:"R30",titre:"Taille légère du prunier",especes:["Prunier"],mois:[8,9],decl:{k:"secs",n:3},interdit:[12,1,2],conf:"Élevée",src:"Connaissance générale ; Trédoulat : début nov.",type:"taille"},
  {id:"R31",titre:"Retirer les fruits momifiés",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier"],mois:[11,12],stade:"après la chute des feuilles",conf:"Élevée",src:"Connaissance générale",type:"soin"},
  {id:"R32",titre:"Taille de formation (jeunes)",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier"],filtre:{age:"jeune"},mois:[3,4],stade:"au débourrement",decl:{k:"sansgel"},conf:"Moyenne",src:"Connaissance générale",type:"taille"},
  {id:"R40",titre:"Taille du cerisier",especes:["Cerisier"],mois:[7,8],decl:{k:"secs",n:2},interdit:[12,1,2],conf:"Élevée",src:"Trédoulat : le plus sensible à la gomme",type:"taille"},
  {id:"R41",titre:"Filets contre les mouches des cerises",especes:["Cerisier"],mois:[5,6],stade:"fruits qui changent de couleur",conf:"Moyenne",src:"Connaissance générale",type:"abri"},
  {id:"R50",titre:"Taille de fructification",especes:["Pommier","Poirier"],mois:[12,1,2],stade:"feuilles tombées (repos complet)",decl:{k:"sansgel"},conf:"Élevée",src:"Trédoulat : nov. à févr.",type:"taille"},
  {id:"R51",titre:"Pincements des palissés",especes:["Pommier"],filtre:{forme:"palissé"},mois:[6,7,8],stade:"pousses de 20 à 30 cm",conf:"Élevée",src:"Connaissance générale",type:"taille",rythme:21},
  {id:"R52",titre:"Éclaircir les fruits",especes:["Pommier","Poirier","Pêcher","Abricotier"],mois:[6],stade:"après la chute naturelle des jeunes fruits",conf:"Élevée",src:"Connaissance générale",type:"taille"},
  {id:"R53",titre:"Évacuer les feuilles tavelées",especes:["Pommier"],mois:[11],stade:"chute des feuilles",conf:"Élevée",src:"Connaissance générale",type:"soin",rythme:14},
  {id:"R55",titre:"Couper les rameaux atteints de feu bactérien",especes:["Poirier"],mois:[5,6,7,8,9],stade:"rameaux noircis en crosse",decl:{k:"secs",n:1},conf:"Élevée",src:"Connaissance générale",type:"soin",rythme:14},
  {id:"R57",titre:"Arrosage profond des jeunes arbres",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier","Pommier","Poirier"],filtre:{age:"jeune"},mois:[5,6,7,8,9],decl:{k:"sec_chaud",v:25},conf:"Moyenne (seuil à valider)",src:"Connaissance générale",type:"eau",rythme:7},
  {id:"R60",titre:"Taille légère du figuier",especes:["Figuier"],mois:[3],decl:{k:"sansgel"},conf:"Moyenne",src:"Connaissance générale",type:"taille"},
  {id:"R70",titre:"Récolter les kiwis avant le gel",especes:["Kiwi (actinidia)"],mois:[10,11],decl:{k:"tmin_le",v:1,h:7},conf:"Moyenne à élevée",src:"Connaissance générale",type:"recolte"},
  {id:"R71",titre:"Taille d'hiver du kiwi",especes:["Kiwi (actinidia)"],mois:[12,1,2],decl:{k:"sansgel"},conf:"Élevée",src:"Connaissance générale",type:"taille"},
  {id:"R80",titre:"Supprimer les gourmands du noyer",especes:["Noyer"],mois:[8,9],decl:{k:"secs",n:2},interdit:[1,2,3,4],conf:"Élevée",src:"Trédoulat : supporte mal la taille",type:"taille"},
  {id:"R90",titre:"Récolter les kakis",especes:["Kaki (plaqueminier)"],mois:[10,11],stade:"fruits colorés",decl:{k:"tmin_le",v:-2,h:7},conf:"Faible à moyenne",src:"Connaissance générale",type:"recolte",rythme:7},
  {id:"R95",titre:"Ramasser les feijoas au sol",especes:["Feijoa (goyavier du Brésil)"],mois:[10,11],conf:"Moyenne",src:"Connaissance générale",type:"recolte",rythme:7},
  {id:"R111",titre:"Arracher et rentrer les glaïeuls",plantes:["Glaïeuls"],mois:[10,11],decl:{k:"tmin_le",v:1,h:7},conf:"Élevée",src:"Connaissance générale",type:"recolte"},
  {id:"R110",titre:"Planter les tulipes",plantes:["Tulipes"],mois:[10,11,12],decl:{k:"sol_lt",v:10},conf:"Moyenne (seuil à sourcer)",src:"Connaissance générale",type:"plantation"},
  {id:"R121",titre:"Rentrer basilic et citronnelle",plantes:["Basilic","Citronnelle"],mois:[9,10,11],decl:{k:"tmin_le",v:5,h:6},conf:"Élevée",src:"Connaissance générale",type:"abri"},
  {id:"R120",titre:"Arrêter tomates et courgettes",plantes:["Tomates","Courgettes","Potimarron"],mois:[10,11],decl:{k:"tmin_le",v:5,h:6},conf:"Élevée",src:"Connaissance générale",type:"recolte"},
  {id:"R130",titre:"Plantation légumes d'été",plantes:["Tomates","Courgettes","Potimarron","Basilic"],mois:[5,6],decl:{k:"tmin_gt",v:10,n:7},conf:"Moyenne",src:"Connaissance générale",type:"plantation"},
  {id:"R112",titre:"Ne pas tailler les hortensias",plantes:["Hortensias"],mois:[],interdit:[9,10,11,12,1,2],conf:"Élevée",src:"Connaissance générale",type:"taille"},
  {id:"R114",titre:"Taille des hortensias",plantes:["Hortensias"],mois:[3],decl:{k:"sansgel"},conf:"Moyenne",src:"Reprise du calendrier de mars de l'ancienne app",type:"taille"},
  {id:"R113",titre:"Taille des rosiers",plantes:["Rosiers"],mois:[3],decl:{k:"sansgel"},interdit:[11,12,1],conf:"Élevée",src:"Connaissance générale",type:"taille"},
  {id:"R140",titre:"Traitement d'hiver (huile blanche) et brossage des troncs",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier","Pommier","Poirier"],mois:[12,1,2],decl:{k:"doux_sec",v:5},conf:"Moyenne",src:"Trédoulat",type:"soin"},
];

export const TRAVAUX = {
  "1": [
    "Taille pommiers, poiriers, kiwi (hors gel)",
    "Traitement d'hiver, brossage des troncs (T > 5 °C, sec)",
    "Prélever les greffons pour mars",
    "Outils, commande des semences"
  ],
  "2": [
    "Fin de taille pommiers, poiriers",
    "2e cuivre pêchers (bourgeons gonflés)",
    "Plantation en racines nues (sol ni gelé ni détrempé)",
    "Compost au pied des arbres",
    "Voile sur pêchers, abricotiers, amandier en fleur si gel"
  ],
  "3": [
    "Taille rosiers, hortensias, figuier, aromatiques ligneuses",
    "Taille de formation des jeunes fruits à noyau",
    "Désherbage, griffage"
  ],
  "4": [
    "Paillage une fois le sol réchauffé",
    "Pièges à phéromone : buis, carpocapse",
    "Sortie progressive des agrumes"
  ],
  "5": [
    "Plantation légumes d'été quand Tmin > 10 °C durable",
    "Filets sur cerisiers"
  ],
  "6": [
    "Éclaircissage des fruits",
    "Taille en vert des palissés et du kiwi",
    "Arrosage des arbres de moins de 3 ans"
  ],
  "7": [
    "Taille après récolte : cerisiers, abricotiers",
    "Arrosage selon pluie",
    "Paillage épais anti-sécheresse"
  ],
  "8": [
    "Taille après récolte : pruniers",
    "Arrosage selon pluie",
    "Repiquage des stolons de fraisiers"
  ],
  "9": [
    "Gourmands du noyer",
    "Division des vivaces, engrais vert",
    "Plantation des fraisiers"
  ],
  "10": [
    "Rentrer les gélives (agrumes, citronnelle, basilic)",
    "Arracher les glaïeuls",
    "Planter les tulipes"
  ],
  "11": [
    "Feuilles : saines en paillage, malades évacuées",
    "Fruits momifiés",
    "Plantation en racines nues (meilleure période)",
    "Paillage d'hiver : pied du figuier, rhubarbe, verveine",
    "Arracher les cultures d'été"
  ],
  "12": [
    "Début de la taille d'hiver : pommiers, poiriers, kiwi",
    "Contrôle de la véranda (5 à 12 °C)"
  ]
};

export const MULTIPLICATION = [
  {t:"Semis au chaud",m:[2,3,4],p:"Tomates, basilic",c:"Intérieur ≥ 18 °C"},
  {t:"Semis en pleine terre",m:[5,6],p:"Courgettes, potimarron",c:"Tmin > 10 °C"},
  {t:"Semis d'hiver en bouteille (winter sowing)",m:[12,1,2,3],p:"Vivaces et aromatiques rustiques : sauge, ciboulette, thym ; fleurs rustiques",c:"Bouteille coupée percée, terreau humide, dehors au froid ; ouvrir quand Tmin > 5 °C durable"},
  {t:"Semis précoces en bouteille ou mini-serre",m:[2,3],p:"Tomates, basilic (à l'intérieur, lumineux), salades, pois (dehors sous bouteille)",c:"Bouteille = cloche : la retirer le jour si Tmax > 15 °C"},
  {t:"Stratifier des noyaux",m:[11,12,1,2],p:"Pêche de vigne, abricot, amande",c:"Sable humide au froid, semis au printemps"},
  {t:"Boutures de bois sec",m:[11,12,1,2],p:"Cassissiers, groseilliers, figuier, rosiers",c:"Rameau de l'année, 20 cm, hors gel"},
  {t:"Boutures semi-aoûtées",m:[7,8,9],p:"Hortensias, romarin, thym, sauge, verveine, camélia, buis, kiwi",c:"À l'étouffée, mi-ombre"},
  {t:"Boutures herbacées",m:[4,5,6],p:"Menthe, basilic dans l'eau",c:""},
  {t:"Marcottage par couchage",m:[4,5,6,7,8],p:"Rhododendrons, camélias, cassis, groseilliers, kiwi, figuier",c:"Sevrage 1 an après (Guedj p. 71)"},
  {t:"Drageons",m:[10,11],p:"Framboisiers, amélanchier",c:"Séparer avec racines"},
  {t:"Stolons",m:[7,8],p:"Fraisiers",c:"Les plus vigoureux"},
  {t:"Division de souche",m:[11,2,3],p:"Rhubarbe, ciboulette, menthe, estragon",c:"Hors gel"},
  {t:"Greffe en fente",m:[3],p:"Pommiers, poiriers, pruniers",c:"Greffons de janvier (Guedj p. 95-97)"},
  {t:"Greffe en écusson à œil dormant",m:[7,8,9],p:"Fruits à noyau, pépins, rosiers",c:"Écorce qui se décolle (Guedj p. 96-97)"},
];
