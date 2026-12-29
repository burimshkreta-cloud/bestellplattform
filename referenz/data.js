/* Bodrum Grill-House · gemeinsame Daten für Kasse und Online-Shop (Speisekarte 2026) */
const EUR=n=>n.toFixed(2).replace('.',',')+' €';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- Speisekarte (aus der Karte 2026) ---------- */
const CATS=['Drehspieß','Burger','Teiggerichte','Pizza','Grill','Nudeln','Schnitzel','Salate','Kleiner Hunger','Saucen','Getränke','Alkohol','Dessert'];
const STATION={'Drehspieß':'grill','Burger':'grill','Teiggerichte':'grill','Grill':'grill','Pizza':'pizza','Nudeln':'kueche','Schnitzel':'kueche','Salate':'kueche','Kleiner Hunger':'kueche','Saucen':'theke','Getränke':'theke','Alkohol':'theke','Dessert':'theke'};
const ST_LABEL={grill:'Grill',pizza:'Pizza',kueche:'Küche',theke:'Theke'};
const NO_MIN=['Getränke','Alkohol'];
const P50=['Zwiebeln','Paprika','Champignons','Salami','Schinken','Peperoni','Mais','Oliven','Spinat','Ananas','Broccoli','Thunfisch','Ei','Jalapeños','Knoblauch','Weichkäse','Feta','Sucuk'].map(n=>[n,.5]);
const P150=['Krabben','Mozzarella','Drehspießfleisch'].map(n=>[n,1.5]);
const G={
  fleisch:{label:'Fleisch',one:1,def:'Kalb',opts:['Kalb','Hähnchen']},
  ohneS:{label:'Ohne',neg:1,opts:['Zwiebeln','Salat','Tomaten','Tzatziki','Kraut']},
  wunsch:{label:'Wünsche',opts:['Scharf','Wenig Soße','Extra Soße','Soße separat']},
  beilage7:{label:'Dazu',one:1,def:'Kroketten',opts:['Kroketten','Reis']},
  sauce10:{label:'Sauce',one:1,def:'Rahmsauce',opts:['Rahmsauce','Hollandaise']},
  mit10:{label:'Mit',one:1,def:'Champignons',opts:['Ananas','Brokkoli','Champignons']},
  ohneB:{label:'Ohne',neg:1,opts:['Salat','Gurken','Tomaten','Zwiebeln']},
  pz:{label:'Extra Zutat · je 0,50 €',opts:P50},
  pz2:{label:'Extra · je 1,50 €',opts:P150},
  ohneP:{label:'Ohne',neg:1,opts:['Zwiebeln','Knoblauch','Oliven','Peperoni','Gouda']},
  pwunsch:{label:'Wünsche',opts:['Gut durch','Halb / halb','Geschnitten']},
  party:{label:'4 Zutaten inklusive',opts:P50.map(o=>[o[0],0])},
  sorte:{label:'Nudelsorte',one:1,def:'Spaghetti',opts:['Spaghetti','Penne','Tortellini']},
  ueber:{label:'Extra',opts:[['Überbacken',1]]},
  schnitzel:{label:'Fleisch',one:1,def:'Schwein',opts:['Schwein','Pute']},
  grillB:{label:'Beilage',one:1,def:'Pommes',opts:['Pommes','Reis']},
  grillS:{label:'Sauce nach Wahl',one:1,def:'Rahmsauce',opts:['Rahmsauce','Champignonsauce','Hollandaise','Jägersauce']},
  steak:{label:'Rumpsteak mit',one:1,def:'Kräuterbutter',opts:['Kräuterbutter','Champignons & Zwiebeln']},
  dress:{label:'Dressing',one:1,def:'Joghurt',opts:['Joghurt','Cocktail','Balsamico','Granatapfel-Essig']},
  pbr:{label:'Füllung',one:1,def:'Schinken & Salami',opts:['Schinken & Salami','Thunfisch & Gouda','Sucuk',['Drehspießfleisch',1]]},
  s135:{label:'Sauce',one:1,def:'Mayonnaise',opts:['Curry','Jäger','Zigeuner','Mayonnaise','Ketchup']},
  s136:{label:'Sauce',one:1,def:'Tzatziki',opts:['Rahmsauce','Champignonsauce','Tzatziki']},
  softd:{label:'Sorte',one:1,def:'Coca Cola',opts:['Coca Cola','Fanta','Sprite']},
  dessert:{label:'Heute',one:1,def:'Hot Brownie mit Vanilleeis',opts:['Hot Brownie mit Vanilleeis','Milchreis','Türkisches Gebäck']}
};
Object.values(G).forEach(g=>g.opts=g.opts.map(o=>Array.isArray(o)?o:[o,0]));
const MT={
  spiess:['fleisch','ohneS','wunsch'], spiess7:['fleisch','beilage7','ohneS','wunsch'], spiess10:['fleisch','sauce10','mit10'],
  teig:['ohneS','wunsch'], burger:['ohneB','wunsch'], pizza:['pz','pz2','ohneP','pwunsch'], pizzaF:['fleisch','pz','pz2','ohneP','pwunsch'],
  party:['party','pz2','pwunsch'], pbr:['pbr'], nudel:['sorte','ueber'], lasagne:['ueber'], schnitzel:['schnitzel'],
  grill:['grillB','grillS'], grillL:['grillB'], steak:['grillB','steak'], salat:['dress'],
  s135:['s135'], s136:['s136'], soft:['softd'], dessert:['dessert'], none:[]
};
const RAW=`1|Drehspieß|Drehspieß-Tasche|Im Fladenbrot mit Salat & Tzatziki|8.5|spiess
2|Drehspieß|Pomm-Box|Mit Pommes & Tzatziki|8.5|spiess
3|Drehspieß|Vegetarische Tasche|Gem. Salat, Weichkäse & Tzatziki|6.5|teig
4|Drehspieß|Drehspießfleisch mit Salat|Gem. Salat, Tzatziki & Zwiebeln|12.5|spiess
5|Drehspieß|Drehspießfleisch mit Reis|Reis, Tzatziki & Zwiebeln|12.5|spiess
6|Drehspieß|Drehspießfleisch mit Pommes|Pommes, Tzatziki & Zwiebeln|12.5|spiess
7|Drehspieß|Drehspieß-Teller Komplett|Pommes, Kroketten oder Reis, Salat & Tzatziki|14|spiess7
8|Drehspieß|Drehspießfleisch Portion groß|Zwiebeln & Tzatziki|12|spiess
9|Drehspieß|Chili Cheese Drehspieß|Im Fladenbrot mit Salat & Tzatziki|9|spiess
10|Drehspieß|Drehspieß überbacken|Rahm oder Hollandaise, dazu kleine Pommes|15.5|spiess10
11|Burger|Hamburger|Salat, Gurken, Tomaten & Zwiebeln|10|burger
12|Burger|Cheeseburger|Salat, Gurken, Tomaten & Zwiebeln|11|burger
13|Burger|Chickenburger|Salat, Gurken, Tomaten & Zwiebeln|10|burger
14|Burger|Bodrum Burger|Mit Drehspießfleisch & Tzatziki|12|burger
15|Burger|Chili Cheeseburger|Mit Jalapeños|12.5|burger
16|Burger|Style Burger|Rucola, Cheddar & Parmesan|12.5|burger
17|Burger|Gigant Burger|2x Beef & Cheddar|16|burger
18|Burger|Spezial Burger|Gebratene Zwiebeln, Cheddar & BBQ-Sauce|13|burger
18a|Burger|Spiegeleiburger|Spiegelei & Cheddar|13.5|burger
19|Teiggerichte|Dürüm|Drehspießfleisch, Salat & Tzatziki|9|spiess
20|Teiggerichte|Lahmacun|Gem. Salat & Tzatziki|8|teig
21|Teiggerichte|Lahmacun mit Drehspieß|Drehspießfleisch, gem. Salat & Tzatziki|10|spiess
22|Teiggerichte|Falafel Tasche|Mit Salat & Tzatziki|7|teig
23|Teiggerichte|Falafel Dürüm|Mit Salat & Tzatziki|7.5|teig
24|Teiggerichte|Falafel Teller|Salat, Pommes & Tzatziki|10.5|teig
25|Teiggerichte|Halloumi Tasche|Mit Salat & Sauce|7.5|teig
26|Pizza|Margherita|Tomatensauce & Gouda|9.5|pizza
27|Pizza|Funghi|Frische Champignons|10.5|pizza
28|Pizza|Zwiebeln|Frische Zwiebeln|10.5|pizza
29|Pizza|Tonno|Thunfisch & Zwiebeln|12.5|pizza
30|Pizza|Salami|Salami|10.5|pizza
31|Pizza|Schinken|Formfleischschinken|10.5|pizza
32|Pizza|Peperoni|Peperoni|10.5|pizza
33|Pizza|Rucola|Tomaten & Mozzarella|12|pizza
34|Pizza|Alev|Spinat & Mozzarella|12|pizza
35|Pizza|Spinat|Spinat & Zwiebeln|11|pizza
36|Pizza|Hawaii|Schinken & Ananas|12|pizza
37|Pizza|Garnelen I|Garnelen, Spinat, Zwiebeln & Knoblauch|14.5|pizza
38|Pizza|Barbecue|Hähnchenbrust, Mais & Paprika|13.5|pizza
39|Pizza|Aloa|Thunfisch & Ananas|12|pizza
40|Pizza|Popeye I|Spinat & Weichkäse|12|pizza
41|Pizza|Broccoli|Broccoli & Knoblauch|12|pizza
42|Pizza|Mozzarella|Mozzarella & Tomaten|12|pizza
43|Pizza|Kommerner Pizza|Hähnchen oder Kalb, Jalapeños & Hollandaise|14.5|pizzaF
44|Pizza|Frutti di Mare|Meeresfrüchte & Knoblauch|12.5|pizza
45|Pizza|Ligure|Thunfisch & Spinat|12.5|pizza
46|Pizza|Toscana|Schinken, Thunfisch & Zwiebeln|13|pizza
47|Pizza|Broccoli II|Broccoli, Zwiebeln & Weichkäse|12.5|pizza
48|Pizza|Polo|Spinat, Zwiebeln & Ei|12.5|pizza
49|Pizza|Mehmet|Spinat, Feta & Tomaten|12.5|pizza
50|Pizza|Paco|Paprika, Zwiebeln, Broccoli & Mais|12.5|pizza
51|Pizza|Mista|Schinken, Salami & Champignons|13|pizza
52|Pizza|Lachs Pizza|Lachs, Cherrytomaten & Knoblauch|14|pizza
53|Pizza|Kapern Pizza|Kapern, Oliven, Champignons & Thunfisch|14.5|pizza
54|Pizza|Sirena|Thunfisch, Paprika & Oliven|13|pizza
55|Pizza|Contutta|Champignons, Schinken, Oliven & Peperoni|13.5|pizza
56|Pizza|Musti|Schinken, Paprika, Thunfisch & Artischocken|13.5|pizza
57|Pizza|Garnelen|Garnelen & Knoblauch|13.5|pizza
58|Pizza|Calzone|Schinken, Thunfisch, Paprika & Champignons|13|pizza
59|Pizza|Drehspieß Calzone|Hähnchen oder Kalb, Tomaten & Zwiebeln|14.5|pizzaF
60|Pizza|Vegetarisch|Spinat, Broccoli, Zwiebeln, Paprika & Knoblauch|13.5|pizza
61|Pizza|Sultan|Artischocken, Thunfisch, Champignons & Tomaten|13.5|pizza
62|Pizza|Loran|Paprika, Weichkäse, Tomaten & Oliven|13|pizza
63|Pizza|Drehspieß Spezial|Drehspießfleisch, Tomaten & Feta|14.5|pizza
64|Pizza|Royal|Salami, Schinken, Champignons, Thunfisch & Zwiebeln|14|pizza
65|Pizza|Drehspieß|Hähnchen oder Kalb, Champignons & Peperoni|14.5|pizzaF
66|Pizza|Safie|Hähnchen oder Kalb, Peperoni & Zwiebeln|14.5|pizzaF
67|Pizza|Spezial|Schinken, Thunfisch, Champignons & Zwiebeln|13.5|pizza
68|Pizza|Veli|Hähnchen oder Kalb, Knoblauch, Tomaten & Zwiebeln|14.5|pizzaF
69|Pizza|Hasso|Hähnchenbrust, Broccoli, Mais, Paprika & Hollandaise|14.5|pizza
70|Pizza|Bodrum|Hähnchen oder Kalb, Spinat, Zwiebeln, Champignons & Tomaten|14.5|pizzaF
71|Pizza|Lydia|Thunfisch, Champignons, Peperoni & Broccoli|13|pizza
72|Pizza|Franki|Schinken, Salami, Paprika, Champignons & Zwiebeln|13.5|pizza
73|Pizza|Popeye II|Thunfisch, Spinat & Zwiebeln|13|pizza
74|Pizza|Diavolo|Salami, Zwiebeln, Paprika & Peperoni|13|pizza
75|Pizza|Vier Jahreszeiten|Champignons, Schinken, Salami & Thunfisch|13.5|pizza
76|Pizza|Pizza Wurst|Currywurst & Pommes|13.5|pizza
77|Pizza|Pizza Englisch|Pommes, Rahmsauce & Drehspießfleisch|14.5|pizza
78|Pizza|Pizza Chef|Champignons, Paprika & Zwiebeln|12|pizza
79|Pizza|Pizza Inferno|Salami, Zwiebeln, Peperoni & Mais|13|pizza
80|Pizza|Pizza Hüsno|Drehspießfleisch, Zwiebeln & Hollandaise|14.5|pizza
81|Pizza|Pizza Sucuk|Türkische Knoblauchwurst|12.5|pizza
82|Pizza|Pizzabrötchen|6 Stück mit Kräuterbutter|5.5|none
83|Pizza|Pizzabrötchen gefüllt|Füllung nach Wahl|10|pbr
84|Pizza|Partyblech Margherita|4 Zutaten nach Wahl|40|party
85|Grill|Hähnchenbrustfilet|Gebratene Zwiebeln & Sauce nach Wahl|18|grill
86|Grill|Lammkotletts|4 Stück|23|grillL
87|Grill|Pfannengericht|Reis, Hähnchenbrust, Paprika, Champignons & Brokkoli|13.5|none
88|Grill|Rumpsteak 300 g|Kräuterbutter oder Champignons & Zwiebeln|29|steak
89|Nudeln|Napoli|Hausgemachte Tomatensauce|9|nudel
90|Nudeln|Carbonara|Schinken, Sahne & Ei|12|nudel
91|Nudeln|Broccoli|Hausgemachte Tomatensauce|11|nudel
92|Nudeln|Alla Panna|Schinken & Sahnesauce|11|nudel
93|Nudeln|Garnelen|Champignons, Sahnesauce & Knoblauch|13.5|nudel
94|Nudeln|Quattro Formaggi|Parmesan, Mozzarella, Gouda & Sahnesauce|14.5|nudel
95|Nudeln|Vegetaria|Spinat, Broccoli, Paprika & Tomatensahnesauce|13|nudel
96|Nudeln|Lachs|Cherrytomaten, Knoblauch, Rucola & Parmesan|17.5|nudel
97|Nudeln|Lasagne|Béchamel & Fleischsauce|12|lasagne
98|Nudeln|Chicken|Hähnchenbrust & Paprika|13.5|nudel
99|Nudeln|Pesto|Hähnchenbrust, Cherrytomaten, Oliven & Knoblauch|13.5|nudel
100|Nudeln|Drehspieß|Drehspießfleisch, Champignons & Sahnesauce|13|nudel
101|Schnitzel|Wiener Art|Mit Zitrone|12|schnitzel
102|Schnitzel|Jägerschnitzel|Mit Jägersauce|13.5|schnitzel
103|Schnitzel|Paprikaschnitzel|Mit Paprikasauce|13.5|schnitzel
104|Schnitzel|Champignon Schnitzel|Mit Champignonsauce|14.5|schnitzel
105|Schnitzel|Hollandaise|Mit Sauce Hollandaise|14|schnitzel
106|Schnitzel|Hawaii Schnitzel|Ananas, Schinken & Gouda überbacken|15|schnitzel
107|Schnitzel|Rahmschnitzel|Mit Rahmsauce|13.5|schnitzel
108|Schnitzel|Garnelen Curryschnitzel|Gebratene Garnelen & Currysauce|15.5|schnitzel
109|Schnitzel|Spargel Schnitzel|Spargel, Hollandaise & Gouda überbacken|14.5|schnitzel
110|Schnitzel|Schnitzel Al Forno|Schinken, Champignons, Zwiebeln & Gouda|14.5|schnitzel
111|Schnitzel|Champignon-Zwiebel-Schnitzel|Gebratene Champignons & Zwiebeln|14|schnitzel
112|Schnitzel|Schnitzel Levina|Paprika, Zwiebeln, Peperoni & Gouda|14.5|schnitzel
113|Schnitzel|Spinat Schnitzel|Spinat, Ei & Gouda überbacken|14.5|schnitzel
113a|Schnitzel|Bodrum Schnitzel|Champignons, Zwiebeln, Sahnesoße & Gouda|14|schnitzel
114|Salate|Gemischter Salat|Eisberg, Weißkraut, Rotkohl, Mais, Tomaten, Gurken, Oliven|8|salat
115|Salate|Bauern Salat|Gem. Salat, Gouda, Schinken, Ei & Oliven|11|salat
116|Salate|Capricciosa Salat|Gem. Salat, Thunfisch, Ei & Käse|12.5|salat
117|Salate|Alla Greca Salat|Gem. Salat, Oliven, Paprika & Feta|11|salat
118|Salate|Della Nona Salat|Gem. Salat, Schinken, Thunfisch, Garnelen, Ei & Gouda|13.5|salat
119|Salate|Tonno Salat|Gem. Salat, Thunfisch, Zwiebeln & Mais|11|salat
120|Salate|Chef Salat|Gem. Salat, Hähnchen oder Kalbfleisch|12.5|salat
121|Salate|Hawaii Salat|Gem. Salat, Ananas, Schinken & Gouda|12.5|salat
122|Salate|Art des House|Gem. Salat, Hähnchenbrust, Champignons & Zwiebeln|13.5|salat
122a|Salate|Falafel Salat|Gem. Salat mit Falafel|11|salat
123|Kleiner Hunger|Pommes klein||4|none
124|Kleiner Hunger|Pommes groß||4.5|none
124a|Kleiner Hunger|Pommes Spezial|Curry, Mayo & Röstzwiebeln|6|none
125|Kleiner Hunger|Kroketten|6 Stück|5|none
126|Kleiner Hunger|Süßkartoffel Pommes||5|none
127|Kleiner Hunger|Bratwurst||5|none
128|Kleiner Hunger|Currywurst||5.5|none
129|Kleiner Hunger|Zigeunerwurst||5.5|none
130|Kleiner Hunger|Jägerwurst||5.5|none
131|Kleiner Hunger|6er Chicken Nuggets||5.5|none
132|Kleiner Hunger|Bamischeibe|Vegetarisch|4|none
133|Kleiner Hunger|Bratkartoffeln||5|none
134|Kleiner Hunger|6er Chili Cheese Nuggets||5.5|none
135|Saucen|Sauce klein|Curry, Jäger, Zigeuner, Mayo oder Ketchup|1|s135
136|Saucen|Sauce groß|Rahm, Champignon oder Tzatziki|4|s136
137|Saucen|Oliven||3|none
138|Saucen|Weichkäse||3|none
139|Getränke|Cola / Fanta / Sprite 0,33 l|inkl. Pfand|2.7|soft
140|Getränke|Wasser 0,33 l|inkl. Pfand|2.5|none
141|Getränke|Eistee 0,33 l|inkl. Pfand|2.7|none
142|Getränke|Ayran 0,25 l|inkl. Pfand|2|none
143|Getränke|Uludağ 0,33 l|inkl. Pfand|2.7|none
144|Getränke|Cola / Fanta / Sprite 1 l|Nur zum Mitnehmen|3.5|soft
145|Alkohol|Bitburger 0,33 l||2.7|none
146|Alkohol|Reissdorf 0,33 l||2.7|none
147|Alkohol|Gaffel Kölsch 0,33 l||2.7|none
148|Alkohol|Malzbier 0,33 l||2.7|none
149|Alkohol|Mixery 0,33 l||2.7|none
150|Alkohol|Weißwein|Glas|4|none
151|Alkohol|Rotwein|Glas|4|none
152|Alkohol|Raki|Glas|4|none
D1|Dessert|Dessert des Tages|Hausgemacht, tagesaktuell|5|dessert`;
const DEFAULT_MENU=RAW.split('\n').map(l=>{const[no,cat,name,desc,price,mods]=l.split('|');return{id:'n'+no,no,cat,name,desc,price:+price,mods,avail:true}});

/* ---------- Lieferzonen (laut Karte: Liefergebühr 2 €, Mindestbestellwert ohne Getränke) ---------- */
const FEE=2;
const ZONES=[[25,'Kommern'],[30,'Kommern-Süd,Mechernich,Schaven,Gehn,Denrath,Roggendorf,Eicks,Katzvey'],
 [35,'Schwerfen,Schützendorf,Berg,Breitenbenden,Enzen,Sinzenich,Firmenich,Obergartzem,Glehn,Floisdorf,Hostel,Virnich,Strempt'],
 [40,'Wallenthal,Vussem,Wachendorf,Antweiler,Lessenich,Wisskirchen,Bürvenich,Ülpenich,Lövenich,Linzenich,Euenheim,Bergbuir,Bleibuir,Kalenberg,Satzvey,Scheven,Lückerath']]
 .flatMap(([min,list])=>list.split(',').map(o=>({ort:o,min})));
const zoneMin=o=>{const z=ZONES.find(z=>z.ort===o);return z?z.min:0};

/* ---------- State ---------- */
const KEY='bodrum-kasse-demo-v3';
function selPrice(sel){let s=0;for(const k in sel){const g=G[k];if(!g)continue;const v=sel[k];(Array.isArray(v)?v:[v]).forEach(x=>{const o=g.opts.find(o=>o[0]===x);if(o)s+=o[1]})}return s}
function defSel(p){const sel={};MT[p.mods].forEach(k=>{const g=G[k];sel[k]=g.one?g.def:[]});return sel}
function mkLine(p,sel,qty=1,note=''){return{pid:p.id,no:p.no,name:p.name,cat:p.cat,price:p.price+selPrice(sel),qty,sel,note}}
function seed(){
  const menu=DEFAULT_MENU.map(p=>({...p})), now=Date.now();
  const P=no=>menu.find(p=>p.no===no);
  const L=(no,q,over={},note)=>{const p=P(no);return mkLine(p,{...defSel(p),...over},q,note)};
  const customers=[
    {tel:'0151 23456789',name:'Familie Krämer',str:'Kölner Str. 14',ort:'Mechernich',orders:7,demo:true},
    {tel:'02443 912345',name:'Herr Becker',str:'Am Bleiberg 3',ort:'Kommern',orders:3,demo:true}];
  const orders=[];let n=201;
  const mk=(minsAgo,status,type,items,pay,extra={})=>{
    const sub=items.reduce((s,i)=>s+i.price*i.qty,0),fee=type==='liefer'?FEE:0;
    orders.push({id:'o'+n,no:n++,created:now-minsAgo*60000,readyAt:['fertig','abgeholt','unterwegs'].includes(status)?now-minsAgo*60000+Math.min(14,minsAgo-1)*60000:null,status,type,pay,items,done:[],sub,fee,total:sub+fee,name:'',tel:'',str:'',ort:'',note:'',demo:true,...extra});
  };
  const pool=[[L('1',2),L('139',2,{softd:'Coca Cola'})],[L('65',1),L('82',1)],[L('19',1),L('142',1)],[L('7',2,{fleisch:'Hähnchen'}),L('139',2)],[L('36',1),L('30',1)],
    [L('104',1,{schnitzel:'Pute'})],[L('20',2),L('4',1)],[L('90',1,{sorte:'Penne'}),L('114',1)],[L('14',1),L('124',1)],[L('70',1),L('139',1,{softd:'Fanta'})],[L('2',3)],[L('88',1)]];
  for(let k=0;k<32;k++){const mins=60*9.5-k*17+(k*7)%9;const t=k%3===0?'liefer':k%3===1?'abhol':'hier';
    mk(mins,t==='liefer'?'unterwegs':'abgeholt',t,pool[k%pool.length].map(x=>({...x})),k%2?'karte':'bar',t==='liefer'?{ort:ZONES[k%ZONES.length].ort,str:'Beispielweg '+(k+1),name:'Kunde '+(k+1)}:{});}
  mk(16,'fertig','liefer',[L('65',2,{fleisch:'Hähnchen'}),L('82',1),L('144',1,{softd:'Coca Cola'})],'offen',{name:'Familie Krämer',tel:'0151 23456789',str:'Kölner Str. 14',ort:'Mechernich'});
  mk(12,'fertig','abhol',[L('1',2,{ohneS:['Zwiebeln']})],'bar',{name:'Ali'});
  mk(14,'neu','liefer',[L('7',1,{fleisch:'Hähnchen',beilage7:'Reis'}),L('102',1,{schnitzel:'Pute'}),L('139',2)],'offen',{name:'Herr Becker',tel:'02443 912345',str:'Am Bleiberg 3',ort:'Kommern',note:'Bitte klingeln bei Becker/Hoff'});
  mk(8,'neu','hier',[L('19',1,{fleisch:'Hähnchen',ohneS:['Tomaten','Kraut'],wunsch:['Scharf']}),L('20',2),L('142',2)],'bar');
  mk(5,'neu','abhol',[L('70',1,{pz:['Jalapeños']},'Halb Salami'),L('36',1),L('92',1,{sorte:'Tortellini',ueber:['Überbacken']})],'offen',{name:'Tel. Murat',tel:'0176 5550112'});
  mk(1,'eingang','liefer',[L('43',1,{fleisch:'Hähnchen'}),L('115',1,{dress:'Balsamico'}),L('139',2,{softd:'Sprite'})],'offen',{source:'online',payHint:'bar',name:'Sandra Hoff',tel:'0157 3344556',str:'Bahnhofstr. 7',ort:'Kommern',note:'Hinterer Eingang'});
  mk(2,'neu','hier',[L('14',1,{ohneB:['Zwiebeln']}),L('124a',1),L('146',1)],'karte');
  return{menu,orders,customers,nextNo:n,cart:[],ctype:'abhol',cust:{tel:'',name:'',str:'',ort:'',note:''},sound:false};
}
function load(){try{const r=localStorage.getItem(KEY);if(r)return JSON.parse(r)}catch(e){}return null}
