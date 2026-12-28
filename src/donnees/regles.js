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
  // W : pelouse, buis et haies. Mois des livres, sauf les tailles de printemps
  // des haies, écartées à cause des nids (Rustica n° 2942, 2837).
  {id:"W01",titre:"Scarifier la pelouse",plantes:["Pelouse"],mois:[3,4,5,9,10],decl:{k:"sansgel"},stade:"terre ni sèche ni détrempée",type:"soin"},
  {id:"W02",titre:"Regarnir la pelouse",plantes:["Pelouse"],mois:[3,4,9,10],decl:{k:"sansgel"},stade:"de préférence en automne",type:"plantation"},
  {id:"W03",titre:"Étaler du compost fin sur la pelouse",plantes:["Pelouse"],mois:[3,4,5,9,10,11],decl:{k:"sansgel"},type:"soin"},
  {id:"W04",titre:"Chauler la pelouse, seulement si la terre est acide",plantes:["Pelouse"],mois:[10,11,12,2,3],decl:{k:"sansgel"},stade:"seulement après un test de pH",type:"soin"},
  {id:"W07",titre:"Nourrir la pelouse en automne",plantes:["Pelouse"],mois:[9,10],type:"soin"},
  {id:"W10",titre:"Tailler le buis",especes:["Buis"],plantes:["Buis"],mois:[5,6,8,9],des:"05-20",decl:{k:"sansgel"},interdit:[12,1,2],stade:"temps couvert, sans pluie, pas de nid",type:"taille"},
  {id:"W20",titre:"Tailler les haies persistantes",especes:["Haie"],mois:[8,9],des:"08-16",interdit:[4,5,6,7],stade:"pas de nid occupé",type:"taille"},
  {id:"W21",titre:"Tailler les haies à feuilles caduques",especes:["Haie"],mois:[8,9,11,12,1,2],des:"08-16",decl:{k:"sansgel"},stade:"en été : pas de nid occupé ; en hiver : feuilles tombées",type:"taille"},
  // aPlanter : la règle vise les arbres notés « pas encore planté ».
  {id:"W31",titre:"Planter les poivriers",especes:["Poivrier de Sichuan","Poivrier Timut"],aPlanter:true,mois:[3,4,9,10],decl:{k:"sansgel"},stade:"soleil, sol drainé",type:"plantation"},
  {id:"W33",titre:"Récolter le poivre",especes:["Poivrier de Sichuan","Poivrier Timut"],mois:[8,9,10],stade:"baies bien rouges, pied de 4 à 5 ans",type:"recolte"},
  {id:"W34",titre:"Planter le palmier",especes:["Palmier"],aPlanter:true,mois:[4,5,6],decl:{k:"sansgel"},stade:"sol bien drainé",type:"plantation"},
  {id:"W35",titre:"Protéger le palmier du gel",especes:["Palmier"],mois:[11,12,1,2],decl:{k:"tmin_le",v:-8,h:6},stade:"seulement par grand froid, à retirer au redoux",type:"abri"},
  // Décembre : seul mois donné par un livre et hors du vol du charançon rouge.
  {id:"W36",titre:"Couper les palmes sèches",especes:["Palmier"],mois:[12],decl:{k:"sansgel"},stade:"palmes brunes jusqu'à la base",type:"soin"},
  {id:"N2101",titre:"Nourrir les agrumes en pot",plantes:["Agrumes (9 pots)"],mois:[3,4,5,6,7,8,9],stade:"terre déjà humide",type:"soin",rythme:15},
  // jardin : tâche pour tout le jardin, sans plante.
  {id:"W40",titre:"Fermer les cuves contre le moustique tigre",jardin:"Cuves et gouttières",mois:[3,4],type:"soin"},
  {id:"W41",titre:"Vider les eaux stagnantes",jardin:"Soucoupes, seaux, bâches, cuves",mois:[4,5,6,7,8,9,10,11],type:"soin",rythme:7},
  {id:"W42",titre:"Chercher les petits nids de frelon asiatique",jardin:"Abri, avant-toits, buissons",mois:[4,5,6],type:"soin",rythme:14},
];

// f : fiches ouvertes par la ligne, choisies à la main.
export const TRAVAUX = {
  "1": [
    {t:"Taille pommiers, poiriers, kiwi (hors gel)",f:["R50","R71"]},
    {t:"Traitement d'hiver, brossage des troncs (T > 5 °C, sec)",f:["R140"]},
    {t:"Prélever les greffons pour mars",f:["N213","N368"]},
    {t:"Outils, commande des semences",f:["N02","N275","N284"]}
  ],
  "2": [
    {t:"Fin de taille pommiers, poiriers",f:["R50"]},
    {t:"2e cuivre pêchers (bourgeons gonflés)",f:["R10","P04"]},
    {t:"Plantation en racines nues (sol ni gelé ni détrempé)",f:["N12","N439","N452"]},
    {t:"Compost au pied des arbres",f:["N186"]},
    {t:"Voile sur pêchers, abricotiers, amandier en fleur si gel",f:["R12","N383"]}
  ],
  "3": [
    {t:"Taille rosiers, hortensias, figuier, aromatiques ligneuses",f:["R113","R114","R60","N81"]},
    {t:"Taille de formation des jeunes fruits à noyau",f:["R32"]},
    {t:"Désherbage, griffage",f:["N449","N186"]},
    {t:"Pelouse : mousse",f:["W06"]},
    {t:"Haies et vieux buis : rajeunir avant les nids",f:["W22","W11","W23"]}
  ],
  "4": [
    {t:"Paillage une fois le sol réchauffé",f:["N90","N465"]},
    {t:"Pièges à phéromone pour le carpocapse",f:["N391"]},
    {t:"Premier éclaircissage : pêchers, abricotiers (fin avril)",f:["R52N"]},
    {t:"Pelouse : reprendre la tonte, haute",f:["W05"]},
    {t:"Haies : ne pas tailler, les oiseaux nichent",f:["W23"]},
    {t:"Moustique tigre : cuves fermées, eaux vidées",f:["W40","W41","P21"]},
    {t:"Frelon asiatique : chercher les petits nids",f:["W42","P22"]}
  ],
  "5": [
    {t:"Légumes d'été après la mi-mai, sol à 18 °C",f:["R130"]},
    {t:"Sortie des agrumes après la mi-mai, par temps couvert",f:["R02"]},
    {t:"Éclaircissage des poiriers",f:["R52P","N470"]},
    {t:"Filet contre les oiseaux sur les cerisiers",f:["N07","N170"]}
  ],
  "6": [
    {t:"Éclaircissage des pommiers",f:["R52","N305"]},
    {t:"Pincements des palissés",f:["R51","N303"]},
    {t:"Ensachage des fruits",f:["N05"]},
    {t:"Arrosage des arbres de moins de 3 ans",f:["R57","N176","N471"]},
    {t:"Moustique tigre et frelon : contrôle chaque semaine",f:["W41","W42"]}
  ],
  "7": [
    {t:"Taille après récolte : cerisiers, abricotiers",f:["R40","R20","N371"]},
    {t:"Taille d'été du kiwi",f:["N06"]},
    {t:"Arrosage selon pluie",f:["N78","N77"]},
    {t:"Paillage épais anti-sécheresse",f:["N90"]},
    {t:"Moustique tigre : vider les eaux stagnantes",f:["W41"]}
  ],
  "8": [
    {t:"Taille après récolte : pruniers",f:["R30","N371"]},
    {t:"Deuxième taille d'été du kiwi",f:["N06"]},
    {t:"Arrosage selon pluie",f:["N78","N77"]},
    {t:"Repiquage des stolons de fraisiers",f:["M11","N352","N164"]},
    {t:"Moustique tigre : vider les eaux stagnantes",f:["W41"]}
  ],
  "9": [
    {t:"Gourmands du noyer",f:["R80"]},
    {t:"Division des vivaces, engrais vert",f:["N49","N88"]},
    {t:"Plantation des fraisiers",f:["N70","N161"]}
  ],
  "10": [
    {t:"Rentrer les gélives (agrumes, citronnelle, basilic)",f:["R01","R121"]},
    {t:"Arracher les glaïeuls après les premières gelées",f:["R111"]},
    {t:"Planter les tulipes",f:["R110"]}
  ],
  "11": [
    {t:"Feuilles : saines en paillage, malades évacuées",f:["R53","N483","N90"]},
    {t:"Fruits momifiés",f:["R31","N109"]},
    {t:"Plantation en racines nues (meilleure période)",f:["N12","N108","N439"]},
    {t:"Paillage d'hiver : pied du figuier, rhubarbe, verveine",f:["N01","N400"]},
    {t:"Arracher les cultures d'été",f:["R120"]}
  ],
  "12": [
    {t:"Début de la taille d'hiver : pommiers, poiriers, kiwi",f:["R50","R71"]},
    {t:"Contrôle de la véranda (5 à 12 °C)",f:["N397"]}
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
