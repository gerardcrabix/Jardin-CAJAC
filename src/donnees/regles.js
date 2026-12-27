// Quand agir, et sur quoi. Le « comment », les sources et les désaccords entre
// auteurs sont dans conseils.json, sous le même identifiant.
// type    : taille | soin | abri | eau | recolte | plantation
// decl    : déclencheur météo, évalué par src/moteur/moteur.js. Ces seuils sont
//           des choix de l'app, sauf ceux de R121 et R130 (Dumont).
// des     : jour « MM-JJ » avant lequel on n'agit pas. Dans decl (tmin_le),
//           jour à partir duquel on agit même sans gel annoncé.
// stade   : condition à constater sur place avant d'agir
// rythme  : jours avant de reproposer la tâche ; absent = une fois par saison
export const NOYAU = ["Prunier","Pêcher","Abricotier","Cerisier","Amandier"];
export const PEPINS = ["Pommier","Poirier"];

export const REGLES = [
  {id:"R01",titre:"Rentrer les agrumes en véranda",plantes:["Agrumes (9 pots)"],mois:[10,11],decl:{k:"tmin_le",v:3,h:6,des:"10-15"},type:"abri"},
  {id:"R02",titre:"Sortir les agrumes",plantes:["Agrumes (9 pots)"],mois:[5,6],des:"05-15",stade:"jour couvert, gelées passées",decl:{k:"tmin_gt",v:8,n:7},type:"abri"},
  {id:"R10",titre:"Cuivre préventif contre la cloque",especes:["Pêcher"],mois:[11,2],stade:"si la moitié des feuilles est tombée (nov.) ou bourgeons gonflés (févr.)",decl:{k:"secs",n:2},type:"soin"},
  {id:"R11",titre:"Taille de fructification du pêcher",especes:["Pêcher"],mois:[2,3],stade:"boutons roses, début de floraison",decl:{k:"sansgel"},interdit:[12,1],type:"taille"},
  {id:"R12",titre:"Voile la nuit sur les fleurs",especes:["Pêcher","Abricotier","Amandier"],mois:[2,3,4],stade:"en fleur ou jeunes fruits",decl:{k:"tmin_le",v:-1,h:5},type:"abri",rythme:1},
  {id:"R20",titre:"Taille de l'abricotier",especes:["Abricotier"],mois:[7,8],stade:"récolte terminée",decl:{k:"secs",n:2},interdit:[12,1,2],type:"taille"},
  {id:"R30",titre:"Taille légère du prunier",especes:["Prunier"],mois:[8,9],stade:"récolte terminée",decl:{k:"secs",n:3},interdit:[12,1,2],type:"taille"},
  {id:"R31",titre:"Retirer les fruits momifiés",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier"],mois:[11,12],stade:"après la chute des feuilles",type:"soin"},
  {id:"R32",titre:"Taille de formation (jeunes)",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier"],filtre:{age:"jeune"},mois:[3],stade:"avant ou au gonflement des bourgeons",decl:{k:"sansgel"},type:"taille"},
  {id:"R40",titre:"Taille du cerisier",especes:["Cerisier"],mois:[7,8],stade:"récolte terminée",decl:{k:"secs",n:2},interdit:[12,1,2],type:"taille"},
  {id:"R41",titre:"Filets contre les mouches des cerises",especes:["Cerisier"],mois:[5,6],stade:"fruits qui changent de couleur",type:"abri"},
  {id:"R50",titre:"Taille de fructification",especes:["Pommier","Poirier"],mois:[12,1,2],stade:"feuilles tombées (repos complet)",decl:{k:"sansgel"},type:"taille"},
  {id:"R51",titre:"Pincements des palissés",especes:["Pommier"],filtre:{forme:"palissé"},mois:[5,6,7,8,9],stade:"pousses de l'année de plus de 5 feuilles",type:"taille",rythme:21},
  {id:"R52",titre:"Éclaircir les pommes",especes:["Pommier"],mois:[6],stade:"fruits de la taille d'une noix, après la chute naturelle",type:"taille"},
  {id:"R52P",titre:"Éclaircir les poires",especes:["Poirier"],mois:[5],stade:"fruits de la taille d'une noix",type:"taille"},
  {id:"R52N",titre:"Éclaircir pêches et abricots",especes:["Pêcher","Abricotier"],mois:[4,5],des:"04-20",stade:"jeunes fruits formés",type:"taille"},
  {id:"R53",titre:"Évacuer les feuilles tavelées",especes:["Pommier"],mois:[11],stade:"chute des feuilles",type:"soin",rythme:14},
  {id:"R55",titre:"Couper les rameaux atteints de feu bactérien",especes:["Poirier"],mois:[5,6,7,8,9],stade:"rameaux noircis en crosse",decl:{k:"secs",n:1},type:"soin",rythme:14},
  {id:"R57",titre:"Arrosage profond des jeunes arbres",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier","Pommier","Poirier"],filtre:{age:"jeune"},mois:[5,6,7,8,9],decl:{k:"sec_chaud",v:25},type:"eau",rythme:7},
  {id:"R60",titre:"Taille légère du figuier",especes:["Figuier"],mois:[3],decl:{k:"sansgel"},type:"taille"},
  {id:"R70",titre:"Récolter les kiwis avant le gel",especes:["Kiwi (actinidia)"],mois:[10,11],decl:{k:"tmin_le",v:1,h:7,des:"10-25"},type:"recolte"},
  {id:"R71",titre:"Taille d'hiver du kiwi",especes:["Kiwi (actinidia)"],mois:[12,1,2],decl:{k:"sansgel"},type:"taille"},
  {id:"R80",titre:"Supprimer les gourmands du noyer",especes:["Noyer"],mois:[9,10,11],decl:{k:"secs",n:2},interdit:[1,2,3,4],type:"taille"},
  {id:"R90",titre:"Récolter les kakis",especes:["Kaki (plaqueminier)"],mois:[11,12],stade:"fruits bien orange",decl:{k:"tmin_le",v:-2,h:7,des:"11-01"},type:"recolte",rythme:7},
  {id:"R95",titre:"Ramasser les feijoas au sol",especes:["Feijoa (goyavier du Brésil)"],mois:[10,11],type:"recolte",rythme:7},
  {id:"R111",titre:"Arracher et rentrer les glaïeuls",plantes:["Glaïeuls"],mois:[10,11],stade:"feuillage grillé par les premières gelées",decl:{k:"apres_gel"},type:"recolte"},
  {id:"R110",titre:"Planter les tulipes",plantes:["Tulipes"],mois:[10,11],decl:{k:"sansgel"},type:"plantation"},
  {id:"R121",titre:"Rentrer basilic et citronnelle",plantes:["Basilic","Citronnelle"],mois:[9,10,11],decl:{k:"tmin_le",v:10,h:6},type:"abri"},
  {id:"R120",titre:"Arrêter tomates et courgettes",plantes:["Tomates","Courgettes","Potimarron"],mois:[10,11],decl:{k:"tmin_le",v:5,h:6},type:"recolte"},
  {id:"R130",titre:"Plantation légumes d'été",plantes:["Tomates","Courgettes","Potimarron","Basilic"],mois:[5,6],des:"05-15",decl:{k:"tmin_gt",v:10,n:7,sol:18},type:"plantation"},
  {id:"R112",titre:"Ne pas tailler les hortensias",plantes:["Hortensias"],mois:[],interdit:[10,11,12,1,2],type:"taille"},
  {id:"R114",titre:"Taille des hortensias",plantes:["Hortensias"],mois:[3,4],des:"03-20",decl:{k:"sansgel"},type:"taille"},
  {id:"R113",titre:"Taille des rosiers",plantes:["Rosiers"],mois:[3],decl:{k:"sansgel"},interdit:[11,12,1],type:"taille"},
  {id:"R140",titre:"Traitement d'hiver (huile blanche) et brossage des troncs",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier","Pommier","Poirier"],mois:[12,1,2],decl:{k:"doux_sec",v:5},type:"soin"},
  {id:"N01",titre:"Protéger le figuier pour l'hiver",especes:["Figuier"],mois:[11,12],des:"11-20",type:"abri"},
  {id:"N03",titre:"Tailler groseilliers et cassissiers",plantes:["Groseilliers","Cassissiers"],mois:[2],decl:{k:"sansgel"},type:"taille"},
  {id:"N04",titre:"Tailler les framboisiers",plantes:["Framboisiers"],mois:[7,8],stade:"récolte terminée",type:"taille"},
  {id:"N05",titre:"Ensacher pommes et poires",especes:["Pommier","Poirier"],mois:[5,6],stade:"fruits de la taille d'une noix, éclaircissage fait",type:"soin"},
  {id:"N06",titre:"Taille d'été du kiwi",especes:["Kiwi (actinidia)"],mois:[7,8],type:"taille",rythme:28},
  {id:"N07",titre:"Filet contre les oiseaux",especes:["Cerisier"],plantes:["Framboisiers"],mois:[5,6,7],stade:"fruits qui commencent à se colorer",type:"abri"},
  {id:"N08",titre:"Tailler les rosiers qui ne fleurissent qu'une fois",plantes:["Rosiers"],mois:[7,8],stade:"floraison terminée",type:"taille"},
  {id:"N09",titre:"Retirer les fleurs fanées des rhododendrons et camélias",plantes:["Rhododendrons","Camelias"],mois:[4,5,6,7],stade:"floraison terminée",type:"soin"},
  {id:"N10",titre:"Arracher et garder les bulbes de tulipes",plantes:["Tulipes"],mois:[5,6],stade:"feuillage entièrement sec",type:"recolte"},
  {id:"N11",titre:"Rempoter les agrumes (tous les 4 à 5 ans)",plantes:["Agrumes (9 pots)"],mois:[3],type:"plantation",rythme:1400},
  {id:"N13",titre:"Vérifier que les deux cerisiers fleurissent ensemble",especes:["Cerisier"],mois:[3,4],stade:"arbres en fleur",type:"soin"},
  {id:"N14",titre:"Cueillir les variétés d'hiver et les conserver",especes:["Pommier","Poirier"],mois:[10],des:"10-15",type:"recolte"},
  {id:"N15",titre:"Ne traiter aucun arbre en fleur",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier","Pommier","Poirier"],mois:[],interdit:[3,4,5],type:"soin"},
  {id:"N16",titre:"Changer les tomates de place",plantes:["Tomates"],mois:[5],type:"plantation"},
  {id:"N17",titre:"Supprimer les rejets du porte-greffe des rosiers",plantes:["Rosiers"],mois:[4,5,6,7,8,9],type:"taille",rythme:30},
  {id:"N18",titre:"Tailler le feijoa",especes:["Feijoa (goyavier du Brésil)"],mois:[3],decl:{k:"sansgel"},type:"taille"},
  {id:"N19",titre:"Couper les rameaux de pêcher qui ont porté",especes:["Pêcher"],mois:[7,8,9],stade:"récolte terminée",type:"taille"},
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
    "Pièges à phéromone pour le carpocapse",
    "Premier éclaircissage : pêchers, abricotiers (fin avril)"
  ],
  "5": [
    "Légumes d'été après la mi-mai, sol à 18 °C",
    "Sortie des agrumes après la mi-mai, par temps couvert",
    "Éclaircissage des poiriers",
    "Filet contre les oiseaux sur les cerisiers"
  ],
  "6": [
    "Éclaircissage des pommiers",
    "Pincements des palissés",
    "Ensachage des fruits",
    "Arrosage des arbres de moins de 3 ans"
  ],
  "7": [
    "Taille après récolte : cerisiers, abricotiers",
    "Taille d'été du kiwi",
    "Arrosage selon pluie",
    "Paillage épais anti-sécheresse"
  ],
  "8": [
    "Taille après récolte : pruniers",
    "Deuxième taille d'été du kiwi",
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
    "Arracher les glaïeuls après les premières gelées",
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
  {id:"M01",t:"Semis au chaud",m:[2,3,4],p:"Tomates, basilic",c:"Intérieur ≥ 18 °C"},
  {id:"M02",t:"Semis en pleine terre",m:[5,6],p:"Courgettes, potimarron",c:"Sol à 21 °C pendant 3 à 4 jours"},
  {id:"M03",t:"Semis d'hiver en bouteille (winter sowing)",m:[12,1,2,3],p:"Vivaces et aromatiques rustiques : sauge, ciboulette, thym ; fleurs rustiques",c:"Bouteille coupée et percée, terreau humide. Dehors au froid : essai, pas dans tes livres"},
  {id:"M04",t:"Semis précoces en bouteille ou mini-serre",m:[2,3],p:"Tomates, basilic (à l'intérieur, lumineux), salades, pois (dehors sous bouteille)",c:"Bouteille = cloche : la retirer le jour si Tmax > 15 °C"},
  {id:"M05",t:"Stratifier des noyaux",m:[11,12,1,2],p:"Pêche de vigne, abricot, amande",c:"Sable humide au froid, semis au printemps"},
  {id:"M06",t:"Boutures de bois sec",m:[11,12,1,2,3],p:"Cassissiers, groseilliers, figuier, rosiers",c:"Feuilles tombées ; rameau de l'année de 20 cm, bois de 2 ans pour le figuier"},
  {id:"M07",t:"Boutures semi-aoûtées",m:[7,8,9],p:"Hortensias, romarin, thym, sauge, verveine, camélia, buis, kiwi",c:"À l'étouffée, mi-ombre"},
  {id:"M08",t:"Boutures herbacées",m:[4,5,6],p:"Menthe, basilic dans l'eau",c:""},
  {id:"M09",t:"Marcottage par couchage",m:[11,12,3],p:"Rhododendrons, camélias, cassis, groseilliers, kiwi, figuier",c:"Rameau souple, proche du sol"},
  {id:"M10",t:"Drageons",m:[10,11],p:"Framboisiers, amélanchier",c:"Séparer avec racines"},
  {id:"M11",t:"Stolons",m:[6,7,8,9],p:"Fraisiers",c:"Les plus vigoureux"},
  {id:"M12",t:"Division de souche",m:[11,2,3],p:"Rhubarbe, ciboulette, menthe, estragon",c:"Hors gel"},
  {id:"M13",t:"Greffe en fente",m:[3,4],p:"Pommiers, poiriers, pruniers",c:"Greffon au repos, porte-greffe en début de sève"},
  {id:"M14",t:"Greffe en écusson à œil dormant",m:[7,8,9],p:"Fruits à noyau, pépins, rosiers",c:"Écorce qui se décolle"},
  {id:"N12",t:"Planter les arbres en racines nues",m:[11,12,1,2,3],p:"Arbres fruitiers, rosiers",c:"Hors gel ; novembre et décembre de préférence"},
];
