// Quand surveiller, et sur quoi. Reconnaître, prévenir, traiter et sources sont
// dans conseils.json, sous le même identifiant.
export const PARASITES = [
  {id:"P01",nom:"Pyrale du buis",type:"insecte",especes:["Buis"],plantes:["Buis"],mois:[4,5,6,7,8,9,10],decl:{k:"doux_sec",v:15}},
  {id:"P02",nom:"Cochenilles",type:"insecte",plantes:["Agrumes (9 pots)"],mois:[1,2,3,4,10,11,12]},
  {id:"P03",nom:"Araignée rouge (acarien)",type:"acarien",plantes:["Agrumes (9 pots)"],mois:[1,2,3,11,12,6,7,8]},
  {id:"P04",nom:"Cloque du pêcher",type:"champignon",especes:["Pêcher"],mois:[2,3,4],decl:{k:"pluie_doux",v:5,n:2}},
  {id:"P05",nom:"Moniliose",type:"champignon",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier","Pommier","Poirier"],mois:[3,4,5,6,7,8,11,12],decl:{k:"pluie_doux",v:8,n:2}},
  {id:"P06",nom:"Tavelure",type:"champignon",especes:["Pommier","Poirier"],mois:[3,4,5,6],decl:{k:"pluie_doux",v:5,n:2}},
  {id:"P07",nom:"Carpocapse (ver des pommes)",type:"insecte",especes:["Pommier","Poirier"],mois:[5,6,7,8],decl:{k:"tmax_ge",v:20}},
  {id:"P08",nom:"Pucerons",type:"insecte",especes:["Prunier","Pêcher","Abricotier","Cerisier","Amandier","Pommier","Poirier"],plantes:["Rosiers","Groseilliers","Cassissiers"],mois:[4,5,6],decl:{k:"tmax_ge",v:15}},
  {id:"P09",nom:"Feu bactérien",type:"bactérie",especes:["Poirier","Pommier"],mois:[5,6,7,8,9]},
  {id:"P10",nom:"Psylle du poirier",type:"insecte",especes:["Poirier"],mois:[3,4,5,6,7]},
  {id:"P11",nom:"Rouille grillagée du poirier",type:"champignon",especes:["Poirier"],mois:[5,6,7,8]},
  {id:"P12",nom:"Mouche de la cerise et drosophile Suzukii",type:"insecte",especes:["Cerisier"],mois:[5,6,7]},
  {id:"P13",nom:"Maladie du plomb",type:"champignon",especes:["Prunier","Cerisier","Abricotier","Pêcher"],mois:[11,12,1,2]},
  {id:"P14",nom:"Oïdium (blanc)",type:"champignon",especes:["Pommier"],plantes:["Groseilliers","Courgettes","Potimarron","Rosiers"],mois:[5,6,7,8,9],decl:{k:"tmax_ge",v:24}},
  {id:"P15",nom:"Mildiou de la tomate",type:"champignon",plantes:["Tomates"],mois:[6,7,8,9],decl:{k:"pluie_doux",v:10,n:2}},
  {id:"P16",nom:"Botrytis (pourriture grise)",type:"champignon",plantes:["Fraisiers","Framboisiers"],mois:[5,6,7],decl:{k:"pluie_doux",v:8,n:2}},
  {id:"P17",nom:"Limaces et escargots",type:"mollusque",plantes:["Tomates","Courgettes","Potimarron","Fraisiers"],mois:[3,4,5,6,9,10],decl:{k:"pluie_doux",v:5,n:1}},
  {id:"P18",nom:"Otiorhynque",type:"insecte",plantes:["Rhododendrons","Camelias"],mois:[5,6,7,8]},
  {id:"P19",nom:"Chlorose (sol calcaire)",type:"carence",plantes:["Rhododendrons","Camelias","Myrtillier","Hortensias"],mois:[4,5,6,7,8]},
  {id:"P20",fond:true,nom:"Gommose",type:"physiologique",especes:["Cerisier","Prunier","Abricotier","Pêcher"],mois:[1,2,3,4,5,6,7,8,9,10,11,12]},
];
