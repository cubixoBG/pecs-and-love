/**
 * Valeurs pour 100 g de partie comestible.
 *
 * Clés « c… » : code aliment de la table Ciqual 2025 de l'Anses (doi.org/10.5281/zenodo.17550133), sous licence
 * CC BY 4.0. Modifications : sélection, noms raccourcis, valeurs arrondies. Énergie selon le règlement UE
 * n° 1169/2011, protéines = azote × 6,25, comme sur les étiquettes. « traces » donne 0, « < x » donne x / 2,
 * une valeur absente reste vide.
 * Clés « u… » : numéro FDC de l'USDA (FoodData Central, domaine public), pour ce que Ciqual n'a pas.
 *
 * Les portions sont des ordres de grandeur choisis pour l'app, elles ne viennent pas de ces tables.
 * Une clé publiée ne change jamais de sens : elle est enregistrée avec les repas.
 *
 * clé|nom|kcal|protéines|glucides|lipides|portion=grammes;…|autres mots de recherche
 */
export const tableAliments = `c36018|Poulet, filet sans peau, cuit|141|30.1|0|2|filet=120|blanc escalope aiguillette
c36017|Poulet, filet sans peau, cru|110|23.4|0|1.5|filet=130|blanc escalope aiguillette
c36006|Poulet, cuisse sans peau, cuite|171|24.8|0|8|cuisse=120|
c36004|Poulet, cuisse avec peau, cuite|205|25.9|0|11.3|cuisse=140|
c36005|Poulet rôti, viande et peau|204|28.9|0|9.9|part=130|
c36036|Escalope de poulet panée, cuite|339|7.3|21.7|24|escalope=130|milanaise viennoise
c36306|Dinde, escalope, cuite|124|28.5|0|1.1|escalope=120|blanc filet
c6251|Steak haché 5 % MG, cuit|155|25.5|0|5.8|steak=100|bœuf viande hachée
c6250|Steak haché 5 % MG, cru|130|21.9|0.3|4.6|steak=125|bœuf viande hachée
c6253|Steak haché 10 % MG, cuit|210|26.1|0|11.8|steak=100|bœuf viande hachée
c6252|Steak haché 10 % MG, cru|170|20|0|10|steak=125|bœuf viande hachée
c6255|Steak haché 15 % MG, cuit|239|23.6|0|16.1|steak=100|bœuf viande hachée
c6254|Steak haché 15 % MG, cru|215|20.2|0.5|14.8|steak=125|bœuf viande hachée
c6257|Steak haché 20 % MG, cuit|265|23|0|19.2|steak=100|bœuf viande hachée
c6200|Steak de bœuf, cuit|128|27.6|0|1.9|steak=130|bifteck
c6201|Steak de bœuf, cru|229|18.7|0.1|17.2|steak=150|bifteck
c6207|Rumsteck de bœuf, cuit|138|29|0|2.1|pavé=130|steak
c6100|Entrecôte, partie maigre, cuite|198|25.5|0|10.7|entrecôte=180|bœuf
c6110|Faux-filet de bœuf, cuit|182|27.1|0|8.2|pièce=150|steak
c6210|Rosbif, cuit|126|24.1|0.3|3.2|tranche=40|bœuf rôti
c6230|Bœuf à bourguignon ou pot-au-feu, cuit|172|34|0|4|part=130|mijoté
c6520|Veau, escalope, cuite|147|31|0|2.5|escalope=120|
c6551|Veau, rôti, cuit|143|28.1|0|3.4|tranche=60|
c28203|Porc, filet mignon, cuit|168|26.1|0|7.1|part=130|
c28204|Porc, filet mignon, cru|123|21.2|0.4|4.1|part=150|
c28101|Porc, côte, cuite|211|29.6|0|10.3|côte=130|
c28301|Porc, rôti, cuit|163|30.5|0.7|4.3|tranche=60|
c21503|Agneau, gigot, cuit|169|26.8|0|6.8|tranche=60|
c21501|Agneau, côtelette, cuite|240|25.7|0|15.2|côtelette=50|
c36205|Magret de canard, cuit|188|26.7|0|9.1|demi-magret=150|
c8109|Confit de canard, cuisse sans peau|195|32|0|7.4|cuisse=130|
c9104|Riz blanc, cuit|155|3.3|33.2|0.7|portion=180;bol=250;cuillère à soupe=25|
c9100|Riz blanc, cru|350|7.4|77.5|0.8|portion=70|
c9125|Riz basmati, cuit|148|3.2|32.9|0.4|portion=180;bol=250;cuillère à soupe=25|
c9124|Riz thaï, cuit|143|2.5|31.4|0.8|portion=180;bol=250;cuillère à soupe=25|
c9103|Riz complet, cuit|187|4.1|37.6|1.8|portion=180;bol=250;cuillère à soupe=25|
c9102|Riz complet, cru|350|7.4|71.4|2.8|portion=70|
c9811|Pâtes, cuites|167|6.7|31.4|1.1|assiette=230;portion=180|spaghetti coquillettes penne macaroni tagliatelles
c9810|Pâtes, crues|364|13.1|72.7|1.6|assiette=100;portion=80|spaghetti coquillettes penne macaroni tagliatelles sèches
c9871|Pâtes complètes, cuites|179|7.9|31.3|1.4|assiette=230;portion=180|spaghetti blé complet
c9870|Pâtes complètes, crues|353|12.6|67.6|2.2|assiette=100;portion=80|spaghetti blé complet sèches
c9876|Pâtes de lentilles corail, cuites|168|12.6|25.1|0.8|assiette=200|sans gluten légumineuses
c9824|Pâtes sans gluten, cuites|163|3.3|34.4|1.1|assiette=230|
c25510|Gnocchis, cuits|178|5|34.1|2|assiette=200|
c9683|Semoule, cuite|164|6.4|31|0.9|portion=180;bol=250|couscous graine
c9681|Semoule, crue|366|13.5|72.7|1.3|portion=70|couscous graine
c9691|Boulgour, cuit|131|4.6|24.1|1|portion=180|
c9341|Quinoa, cuit|149|5|27.9|1.1|portion=180|
c9340|Quinoa, cru|358|14.1|58.1|6.1|portion=70|
c9081|Blé, cuit|153|5.8|28.2|1.1|portion=180|ebly
c9615|Polenta, cuite|76|1.4|16.9|0.1|portion=200|
c9901|Vermicelles de riz, cuits|87|1.5|20.1|0.3|portion=150|nouilles
c4003|Pommes de terre, cuites à l’eau|81|1.8|16.8|0.3|pomme de terre=100;portion=200|pdt patate vapeur
c4008|Pommes de terre, crues|80|2|16.2|0.1|pomme de terre=110;portion=220|pdt patate
c4026|Pommes de terre, cuites au four|91|2.5|19|0.1|pomme de terre=100;portion=200|pdt patate rôtie
c4032|Frites, cuites en friteuse|258|3.3|32.7|11.9|petite portion=100;portion=150|pdt patate pomme de terre
c4030|Frites, cuites au four|213|3.8|32.6|6.6|portion=150|pdt patate pomme de terre
c4040|Purée de pommes de terre, lait et beurre|117|2|11.3|6.7|portion=200;cuillère à soupe=40|pdt patate
c4021|Pommes dauphine|302|4.5|30.2|17.7|boule=15;portion=120|pdt patate pomme de terre
c4035|Pommes noisettes|191|2.8|28.4|6.6|portion=150|pdt patate pomme de terre
c4102|Patate douce, cuite|79|1.7|16.3|0.1|portion=200|
c4101|Patate douce, crue|81|1.6|17.1|0.1|patate=250|
c25413|Hamburger|251|13.3|29.5|8.4|hamburger=105|burger fast food
c25414|Cheeseburger|290|14|22.3|15.8|cheeseburger=120|burger fast food
c25415|Double cheeseburger|290|15.5|19.4|16.7|burger=165|hamburger fast food
c25429|Kebab, sandwich dans une baguette|272|15|29.9|9.8|kebab=350|grec döner fast food
c25512|Nuggets de volaille|247|13.1|18|13.2|nugget=20|poulet croquette
c25459|Burrito au bœuf|170|8|14.3|8.5|burrito=250|tex mex
c25460|Fajita au poulet|158|12.7|16|4.5|fajita=180|tex mex
c25403|Hot-dog|278|10.9|26.3|13.8|hot-dog=130|
c25647|Wrap poulet crudités|222|9.6|23.6|9.2|wrap=200|sandwich
c25517|Sandwich jambon-beurre|285|11.6|35.1|10.5|sandwich=200|baguette
c25485|Sandwich jambon emmental|284|12.7|27.9|12.9|sandwich=200|baguette fromage
c25476|Sandwich poulet crudités mayonnaise|263|10.4|34.9|8.5|sandwich=230|baguette
c25431|Sandwich thon crudités mayonnaise|275|10.3|32.1|11.3|sandwich=230|baguette
c25577|Sandwich pain de mie poulet crudités|199|8.8|23|7.4|sandwich=160|club triangle
c25547|Croque-monsieur|253|10.6|26.1|11.4|croque=130|
c39001|Milkshake|126|3.3|17.4|4.7|gobelet=300|
c22000|Œuf entier, cru|140|12.8|0.1|9.8|œuf=55|
c22010|Œuf dur|134|13.5|0.5|8.6|œuf=55|
c22505|Œuf au plat, sans matière grasse|157|14.6|1.4|10.4|œuf=50|
c22502|Œufs brouillés, avec matière grasse|167|11.9|0.4|13|part de 2 œufs=120|
c22001|Blanc d’œuf, cru|48|10.9|0.7|0.2|blanc=33|
c22008|Blanc d’œuf, cuit|47|10.3|1.1|0.2|blanc=33|
c22002|Jaune d’œuf, cru|307|15.5|1.1|26.7|jaune=18|
c22500|Omelette nature|196|13.8|0.9|15.3|part de 2 œufs=120|œuf
c22506|Omelette au fromage|255|17.7|2.6|19.3|part de 2 œufs=140|œuf
c22510|Tortilla espagnole aux pommes de terre|165|5.6|11.7|9.9|part=130|omelette œuf
c26229|Saumon, grillé ou poêlé|223|25.5|0|13.5|pavé=125|cuit poisson
c26038|Saumon, cuit à la vapeur|199|23|0.9|11.5|pavé=125|poisson
c26036|Saumon, cru|193|20.5|0|12.4|pavé=140|poisson sashimi
c26037|Saumon fumé|184|22.2|0.1|10.5|tranche=35|poisson
c26039|Thon au naturel, en boîte, égoutté|143|26.8|0|3.9|petite boîte=56;boîte=112|poisson conserve
c26180|Thon à l’huile, en boîte, égoutté|206|23.3|0.8|12.2|petite boîte=56;boîte=112|poisson conserve
c26041|Thon, cuit au four|136|29.9|0|1.8|pavé=130|poisson steak
c26053|Thon, cru|155|24|2.7|5.4|pavé=140|poisson
c26023|Cabillaud, cuit au four|95|22.3|0|0.6|filet=130|poisson blanc morue
c26043|Cabillaud, cru|77|18.1|0|0.6|filet=150|poisson blanc morue
c26192|Lieu jaune ou colin, cuit|98|24.4|0|0.3|filet=130|poisson blanc
c26022|Merlan, cuit à la vapeur|98|23|0|0.7|filet=120|poisson blanc
c26030|Poisson pané, frit|194|11.9|13.5|10|bâtonnet=25;portion=100|
c26019|Maquereau, cuit au four|228|21.5|0|15.8|filet=80|poisson
c26096|Maquereau à la moutarde, en boîte, égoutté|218|20.8|1.5|14.2|boîte=110|poisson filet conserve
c26034|Sardines à l’huile, en boîte, égouttées|217|23.3|0.3|13.7|sardine=25;boîte=95|poisson conserve
c26040|Sardines à l’huile d’olive, en boîte, égouttées|224|23.3|0.1|14.5|sardine=25;boîte=95|poisson conserve
c27006|Truite, cuite au four|183|26.6|0|8.5|filet=120|poisson
c27031|Dorade royale, cuite au four|148|23.6|0|5.9|filet=120|poisson daurade
c27030|Bar ou loup, cuit au four|151|22.2|1|6.5|filet=120|poisson
c26177|Anchois à l’huile, égouttés|199|24.9|0|11|filet=4|poisson
c26046|Surimi|117|7.5|11.8|4.3|bâtonnet=16|crabe
c10007|Crevettes, cuites|91|20.5|0.2|0.8|crevette=10;portion=100|gambas
c10013|Moules, cuites|108|17.2|5.1|2.1|assiette=150|
c10037|Calamar, cuit à l’eau|149|32.5|1.6|1.4|portion=120|encornet
c10002|Calamars à la romaine, beignets|229|8.7|26.7|9.5|beignet=20;portion=100|encornet
c10004|Noix de Saint-Jacques, cuites|110|20.2|3.2|1.8|noix=25|coquille
c10011|Huîtres, crues|67|8.6|3.9|1.9|huître=12|
c28906|Jambon blanc sans couenne, dégraissé|115|20.3|0.1|3.7|tranche=40|cuit porc
c28900|Jambon blanc supérieur|113|21|0.8|2.8|tranche=40|cuit porc
c28963|Blanc de poulet en tranches|105|20.7|1.4|1.8|tranche=30|jambon charcuterie
c28964|Blanc de dinde en tranches|99|20.9|0|1.7|tranche=30|jambon charcuterie
c28800|Jambon cru|239|25.9|4.3|13.2|tranche=20|sec
c28844|Jambon de Parme|248|27.2|0.3|15.4|tranche=15|cru sec
c28860|Viande des Grisons|207|38.9|0.6|5.5|tranche=8|bœuf séché
c28503|Bresaola|172|32.8|0.5|4.3|tranche=10|bœuf séché
c28727|Bacon, filet|118|23.1|0.7|2.6|tranche=10|
c28725|Lardons fumés, cuits|277|14.7|4.8|22.1|poignée=40|
c30300|Saucisson sec|418|24.2|5.5|33.1|tranche=6|
c30317|Chorizo en tranches|320|22.6|1.5|23.9|tranche=5|
c30789|Mortadelle|310|15.2|0.7|27.4|tranche=15|
c30005|Chipolata, cuite|283|18.8|0.8|22.4|chipolata=50|saucisse
c30011|Saucisse de Toulouse, cuite|279|18.8|1.3|22.1|saucisse=110|
c30134|Saucisse de Francfort|279|13.7|3.4|23.4|saucisse=35|knack strasbourg hot dog
c30131|Saucisse de volaille type knack|236|14|1.8|18.9|saucisse=35|poulet dinde
c8704|Boudin noir, cuit|246|11.9|3.8|20.3|boudin=120|
c8000|Rillettes de porc|391|13|3.7|36|cuillère à soupe=25|
c8323|Foie gras de canard, bloc|478|5.8|1.1|50|tranche=40|
c19644|Fromage blanc 0 %|48|7.2|4.2|0.1|pot=100;bol=200|maigre
c19646|Fromage blanc 3 % MG|76|7.1|3.9|3.2|pot=100;bol=200|
c19711|Fromage blanc 7 à 8 % MG|116|5.4|5.9|7.6|pot=100;bol=200|entier
c19724|Spécialité laitière riche en protéines, nature|75|9.1|3.5|2.7|pot=140;bol=200|skyr yaourt protéiné hyperprotéiné high protein
c19594|Yaourt nature 0 %|39|4.1|4.9|0.1|pot=125|yogourt maigre
c19593|Yaourt nature|50|3.8|4.3|1.7|pot=125|yogourt
c19599|Yaourt nature sucré|82|2.9|10.7|2.8|pot=125|yogourt
c19587|Yaourt aux fruits, sucré|89|3.2|12.6|2.4|pot=125|yogourt
c19860|Yaourt à la grecque, nature|103|3|3.7|8.2|pot=125|yogourt grec
c19554|Yaourt au lait de brebis, nature|67|5.5|3.5|3|pot=125|yogourt
c19663|Petit-suisse 0 %|57|9.7|4.2|0.1|petit-suisse=60|
c19664|Petit-suisse 4 % MG|88|9.5|3.1|3.9|petit-suisse=60|
c19641|Faisselle 6 % MG|84|4.4|3.4|5.5|pot=100|
c19865|Kéfir de lait|61|3.1|4.5|3.4|verre=200|
c19041|Lait demi-écrémé|48|3.4|5|1.6|verre=200;bol=250|vache
c19050|Lait écrémé|34|3.5|5|0|verre=200;bol=250|vache
c19023|Lait entier|65|3.4|4.8|3.5|verre=200;bol=250|vache
c18900|Boisson au soja, nature|42|3.5|1.9|2.1|verre=200;bol=250|lait de soja végétal
c18107|Boisson à l’amande, sans sucres ajoutés|36|1.1|0.7|3.2|verre=200;bol=250|lait d’amande végétal
c18899|Boisson à l’avoine, sans sucres ajoutés|41|0.3|7.8|1.1|verre=200;bol=250|lait d’avoine végétal
c18904|Boisson au riz|52|0.3|10.8|1|verre=200;bol=250|lait de riz végétal
c39200|Crème dessert au chocolat|121|3.4|17.9|3.5|pot=125|danette
c39212|Riz au lait|121|2.9|18.9|3.4|pot=120|
c39206|Mousse au chocolat|155|5|20.3|5.5|pot=60|
c39209|Crème caramel|155|4.7|21|5.7|pot=100|flan
c19698|Tiramisu|242|4.3|30.2|9.8|part=100|
c19417|Crème entière 30 % MG|293|2.2|3.7|30|cuillère à soupe=15|fraîche fluide liquide
c19436|Crème légère 12 à 20 % MG, fluide|173|2.9|4.3|16|cuillère à soupe=15;briquette=200|fraîche allégée liquide
c12115|Emmental|373|27.3|0|28.8|tranche=30|fromage gruyère
c12118|Emmental râpé|368|27.1|0.6|28.2|poignée=30|fromage gruyère
c12110|Comté|413|27.2|0|33.8|morceau=30|fromage
c12001|Camembert|280|19.1|0|22.5|part=30|fromage
c12020|Brie|345|17.3|0.7|30.4|part=30|fromage
c19590|Mozzarella|227|16.1|0.7|17.7|boule=125;tranche=20|fromage
c19591|Mozzarella di bufala|260|14.3|0.2|22.3|boule=125|fromage buffala
c12066|Feta|284|14.8|0.5|24.3|part=50|fromage brebis
c12120|Parmesan|411|30.5|1.1|31|cuillère à soupe=10;morceau=30|fromage
c12749|Raclette, fromage|342|22.9|0|27.5|tranche=30|
c12726|Cheddar|399|24.2|1.2|32.6|tranche=20|fromage
c12736|Gouda|369|24.2|0|30.2|tranche=30|fromage
c12045|Reblochon|322|19.9|0|26.9|part=30|fromage
c12758|Tomme de vache|364|21.1|3.4|29.4|morceau=30|fromage
c12500|Roquefort|384|19.1|0|33.9|part=30|fromage bleu
c12524|Gorgonzola|318|19.1|0|26.9|part=30|fromage bleu
c12812|Fromage de chèvre, bûche|285|18.4|0|23.3|rondelle=20|
c12805|Fromage de chèvre frais|194|11.7|2.5|15.2|part=30|
c12300|Fromage fondu en tranchettes|246|13.8|5.3|18.5|tranche=20|croque hamburger toastinette
c12306|Fromage fondu en portion|305|8.6|3|28.6|portion=20|vache qui rit kiri
c12070|Fromage frais ail et fines herbes|320|7.9|2.7|30.8|cuillère à soupe=20|boursin
c19585|Ricotta||8|4.1|10.7|cuillère à soupe=30|fromage
c19584|Mascarpone|369|5.9|3.1|37|cuillère à soupe=30|fromage
c20587|Lentilles vertes, cuites|125|10.1|16.2|0.6|portion=180;cuillère à soupe=25|légumineuse
c20585|Lentilles vertes, crues|327|25.1|44.5|1.8|portion=60|légumineuse sèches
c20589|Lentilles corail, cuites|123|10.6|15|0.5|portion=180|légumineuse
c20535|Lentilles corail, crues|328|27.7|44.9|0.8|portion=60|légumineuse sèches
c20532|Pois chiches, en boîte, égouttés|122|6.7|15|2.7|portion=130;boîte=265|légumineuse conserve
c20524|Haricots rouges, en boîte, égouttés|108|8.3|13|1|portion=130;boîte=250|légumineuse conserve
c20503|Haricots rouges, cuits à l’eau|116|9.6|12.3|0.6|portion=150|légumineuse
c20194|Haricots blancs à la tomate|81|4.8|11.7|0.5|portion=200|légumineuse baked beans
c20506|Pois cassés, cuits à l’eau|129|8.6|16.3|1.5|portion=150|légumineuse
c20904|Tofu nature|147|14.7|2.9|8.5|pavé=125|soja
c20912|Tofu fumé|164|16.4|2.9|9.5|pavé=100|soja
c20917|Tempeh|157|17.6|7.9|4.7|pavé=100|soja
c25598|Seitan|134|20.6|6.7|2.5|pavé=100|
c20591|Protéines de soja texturées, réhydratées|150|20.4|7|2.9|portion=100|pst
c20914|Galette au soja|252|17|8.5|14.7|galette=80|steak végétal végé
c25590|Falafels|211|7.4|17.7|10.8|falafel=20|pois chiche
c20303|Brocoli, cuit|22|2.2|1|0.5|portion=150|légume
c20057|Brocoli, cru|32|2.9|2.1|0.4|portion=150|légume
c20320|Haricots verts, cuits|27|1.8|3.4|0.1|portion=150|légume
c20021|Courgette, cuite|16|0.9|1.4|0.4|portion=150|légume
c20009|Carotte, crue|30|0.8|5.2|0.3|carotte=100|légume râpée
c20306|Carottes, cuites|30|0.3|5.7|0.1|portion=150|légume
c20276|Tomate, crue|18|0.5|3.4|0.3|tomate=120|légume
c20172|Tomates cerises|32|1.3|5.6|0.3|tomate cerise=12;poignée=100|légume
c20019|Concombre, avec peau|17|0.7|2.9|0.1|portion=100;concombre=350|légume
c25604|Salade verte, sans sauce|14|1|1.5|0.1|assiette=50|légume laitue
c20099|Mâche|15|2|0.5|0.3|assiette=50|légume salade
c20217|Roquette|28|2.6|2.1|0.7|poignée=20|légume salade
c20027|Épinards, cuits|20|3.2|0.3|0.1|portion=150|légume
c20270|Épinards, jeunes pousses|17|2.1|0|0.4|poignée=30|légume salade
c20017|Chou-fleur, cuit à l’eau|21|1.6|1.6|0.5|portion=150|légume
c20015|Chou vert, cuit|24|1|3|0.5|portion=150|légume
c20014|Chou rouge, cru|26|1.1|4.3|0.3|portion=100|légume
c20056|Champignons de Paris, crus|21|2.1|1.8|0.4|portion=100|légume
c20087|Poivron rouge, cru|34|1.1|6|0.3|poivron=150|légume
c20300|Aubergine, cuite au four|31|1.3|3.8|0.1|portion=150|légume
c20034|Oignon, cru|39|1.1|6.3|0.6|oignon=100|légume
c20035|Oignon, cuit|35|1.3|6.2|0.2|portion=50|légume
c20326|Petits pois, cuits|81|6.4|9.9|0.6|portion=150|légume
c20036|Petits pois, en boîte, égouttés|93|4.9|13.7|0.8|portion=150|légume conserve
c20066|Maïs doux, en boîte, égoutté|105|2.7|18.3|1.7|cuillère à soupe=20;petite boîte=140|légume conserve
c20327|Poireau, cuit à l’eau|25|2.6|2.2|0.1|portion=150|légume
c20299|Asperges vertes, cuites|25|2.7|1.7|0.3|asperge=20;portion=150|légume
c20003|Betterave rouge, cuite|42|1.4|7.1|0.4|portion=100|légume
c20045|Radis|11|0.9|1.5|0.3|radis=8;portion=80|légume
c20096|Potiron, cuit|26|0.8|4.5|0.1|portion=150|légume courge citrouille
c20141|Butternut, cuite|28|0.7|4.6|0.2|portion=150|légume courge doubeurre
c20000|Artichaut, cuit|33|2.5|1|0.3|cœur=100|légume
c13004|Avocat|203|1.6|0|20.6|demi-avocat=75;avocat=150|légume
c20170|Purée de tomate, en boîte|48|1.5|8.4|0.2|cuillère à soupe=20;petite boîte=140|légume passata
c25018|Ratatouille|57|1.2|5|3.1|portion=200|légume
c13005|Banane|88|1.1|19.7|0.3|banane=120;petite banane=90|fruit
c13039|Pomme|54|0.3|11.6|0.3|pomme=150|fruit
c13037|Poire|57|0.4|12.3|0.3|poire=150|fruit
c13034|Orange|42|0.8|8|0.3|orange=160|fruit agrume
c13024|Clémentine ou mandarine|46|0.8|9.2|0.3|clémentine=60|fruit agrume
c13021|Kiwi|61|0.9|11|0.6|kiwi=80|fruit
c13014|Fraises|35|0.6|6|0.3|fraise=12;bol=150|fruit rouge
c13015|Framboises|48|1.2|5.8|0.8|poignée=60;barquette=125|fruit rouge
c13028|Myrtilles|58|0.9|10.6|0.3|poignée=60;barquette=125|fruit rouge
c13029|Mûres|46|1.1|6.5|0.7|poignée=60|fruit rouge
c13044|Raisin blanc|72|0.8|16.6|0.3|grappe=150|fruit
c13045|Raisin noir|70|0.6|15.6|0.3|grappe=150|fruit
c13043|Pêche|38|0.9|7.5|0.3|pêche=150|fruit
c13000|Abricot|44|0.8|9|0.3|abricot=45|fruit
c13100|Prune|52|0.7|9.9|0.3|prune=35|fruit
c13008|Cerises|54|0.8|13|0.1|poignée=80|fruit
c13025|Mangue|71|0.6|14.3|0.3|demi-mangue=150|fruit
c13002|Ananas frais|52|0.3|11.7|0.3|tranche=80|fruit
c13026|Melon|60|1.1|14.8|0.3|tranche=100;demi-melon=300|fruit cantaloup
c13036|Pastèque|35|0.7|8.3|0.3|tranche=250|fruit
c13018|Grenade|81|1.4|14.3|1.2|demi-grenade=90|fruit
c13066|Kaki|66|0.9|14.3|0.1|kaki=170|fruit
c13134|Salade de fruits|79|0.6|18|0.2|bol=150|
c13187|Compote de pommes sans sucres ajoutés|56|1.1|11.6|0.3|gourde=90;pot=100|fruit purée
c13038|Compote de pommes|107|0.3|25.8|0.2|pot=100|fruit sucrée
c13011|Datte séchée|287|1.8|64.7|0.3|datte=8|fruit sec medjool
c13042|Pruneau|229|1.6|55.4|0.4|pruneau=9|fruit sec
c13046|Raisins secs|322|3|73.2|0.9|poignée=30|fruit sec
c13623|Abricot sec|200|2.3|51.1|0.4|abricot=8|fruit
c13013|Figue séchée|261|2.9|55|1.2|figue=20|fruit sec
c15000|Amandes|615|22.6|9.5|51.3|poignée=25;amande=1.2|oléagineux
c15005|Noix|709|15.7|6.9|67.3|cerneau=4;poignée=25|oléagineux
c15054|Noix de cajou, sans sel|618|20.5|21.3|48.1|poignée=25|oléagineux
c15019|Noix de cajou, salées|632|18|26.7|49.5|poignée=25|oléagineux apéritif
c15004|Noisettes|632|17|7.2|56.9|poignée=25|oléagineux
c15044|Pistaches, sans sel|631|21.7|14.9|51.6|poignée=25|oléagineux
c15009|Pistaches, salées|617|22.3|15.9|49.5|poignée=25|oléagineux apéritif
c15053|Cacahuètes, grillées sans sel|644|26.9|14.4|51.9|poignée=25|oléagineux arachide
c15002|Cacahuètes, grillées salées|635|26.2|14.2|50.8|poignée=25|oléagineux arachide apéritif
c15047|Graines de chia|454|19.5|7.7|30.7|cuillère à soupe=10|
c15010|Graines de sésame|606|20.9|12.8|49.7|cuillère à soupe=10|
c15011|Graines de tournesol|653|25.1|10.1|55.5|cuillère à soupe=10|
c15025|Pignons de pin|712|16.2|2.9|68.4|cuillère à soupe=10|
c15202|Beurre de cacahuète|643|25.4|17.3|51.4|cuillère à soupe=15;cuillère à café=7|peanut butter arachide
c15203|Tahin, purée de sésame|631|20.3|13.8|53.4|cuillère à soupe=15|
c7001|Pain blanc, baguette|287|9.1|58.3|1.4|quart de baguette=60;demi-baguette=125;tranche=30|
c7110|Pain complet|234|9.5|41.2|1.7|tranche=40|intégral
c7100|Pain de campagne|253|8.3|50|1.3|tranche=40|
c7200|Pain de mie blanc|279|7.7|50.4|4.4|tranche=25|toast
c7111|Pain de mie complet|257|8|41.8|4.1|tranche=30|toast
c7259|Pain à burger ou hot-dog|283|9|47.2|4.9|pain=60|bun
c7180|Pain pita|249|8.2|48.8|1.5|pita=70|
c7815|Tortilla de blé|320|8.8|53|7.5|petite tortilla=40;grande tortilla=65|wrap galette pain
c7300|Biscotte|394|11|73.2|5.4|biscotte=9|
c7352|Galette de riz complet soufflé|381|8.8|77.9|3|galette=8|rice cake
c23805|Blini|270|5.9|34.6|11.5|blini=16|
c32140|Flocons d’avoine, crus|369|11.4|57.7|7.8|portion=50;cuillère à soupe=10|porridge
c9313|Flocons d’avoine cuits à l’eau|69|2.7|10.3|1.5|bol=250|porridge
c32113|Muesli floconneux, sans sucres ajoutés|374|10.3|59.8|8.1|bol=50|céréales
c32108|Muesli croustillant aux fruits|442|8.7|62.7|15.7|bol=50|céréales granola
c32014|Pétales de maïs nature|372|6.9|82.4|0.7|bol=40|céréales corn flakes
c32001|Céréales au chocolat|393|8.2|74.7|5.1|bol=40|petit déjeuner chocapic
c32040|Blé soufflé au miel ou caramel|382|8.9|77.6|2.5|bol=40|céréales
c7620|Croissant au beurre|420|7.3|45.7|22.6|croissant=60|viennoiserie
c7730|Pain au chocolat|423|8.2|45.4|22.5|pain au chocolat=70|chocolatine viennoiserie
c7742|Brioche|420|11.3|50.7|19.1|tranche=40|
c7711|Pain au lait|357|8.7|50.5|12.3|pain au lait=35|
c23827|Pancake|358|5.5|45.3|16.6|pancake=40|
c23799|Crêpe nature|257|6.3|41.6|6.8|crêpe=50|
c23850|Gaufre nature|301|8|36.1|13.4|gaufre=100|
c31024|Confiture de fraise|248|0.3|60.5|0.5|cuillère à café=10;cuillère à soupe=20|
c31008|Miel|331|0.7|82.1|0|cuillère à café=8;cuillère à soupe=20|
c31032|Pâte à tartiner chocolat noisette|549|5|57.9|32.4|cuillère à café=10;cuillère à soupe=20|nutella
c31016|Sucre blanc|399|0|99.7|0|morceau=5;cuillère à café=5|
c18101|Cacao sucré en poudre|379|6.7|75.6|3.3|cuillère à soupe=10|chocolat nesquik
c17270|Huile d’olive|899|0.3|0|99.9|cuillère à soupe=10;cuillère à café=4|
c17130|Huile de colza|900|0|0|100|cuillère à soupe=10;cuillère à café=4|
c17440|Huile de tournesol|900|0.3|0|100|cuillère à soupe=10;cuillère à café=4|
c16040|Huile de coco|897|0|0.4|99.5|cuillère à soupe=10;cuillère à café=4|
c16400|Beurre doux|753|0.6|0.7|83|noisette=5;plaquette individuelle=10|
c16402|Beurre demi-sel|725|0.8|0.5|80|noisette=5;plaquette individuelle=10|
c16415|Beurre léger 40 % MG|390|0.3|3.6|41.7|noisette=5|allégé
c16591|Margarine, 41 à 62 % MG|540|0.3|0.1|60|noisette=5|
c18041|Lait de coco, en conserve|199|1.9|4.3|19.2|cuillère à soupe=15;briquette=200|crème
c11054|Mayonnaise|692|1.3|3.4|74.5|cuillère à soupe=15;cuillère à café=5|sauce
c11008|Ketchup|108|1.2|23.7|0.2|cuillère à soupe=15;sachet=10|sauce
c11013|Moutarde|151|6.9|4.3|11.2|cuillère à café=5|sauce
c11100|Sauce barbecue|136|0.6|30.3|0.6|cuillère à soupe=15|bbq
c11196|Sauce burger|427|1.3|13.2|40.4|cuillère à soupe=15|
c11240|Sauce algérienne|486|1.8|14|46.8|cuillère à soupe=15|
c11203|Sauce kebab|433|1.2|6.9|44.1|cuillère à soupe=15|blanche
c11248|Sauce césar|448|1.8|7|45.7|cuillère à soupe=15|caesar
c11110|Vinaigrette|475|0.6|2.9|51|cuillère à soupe=12|sauce salade
c11104|Sauce soja|40|7.3|1.7|0.3|cuillère à soupe=15|salée
c11216|Sauce soja sucrée|171|2.9|39.5|0.3|cuillère à soupe=15|
c11301|Sauce teriyaki|88|5.9|16|0|cuillère à soupe=15|
c11107|Sauce tomate aux oignons|79|1.5|7.7|4.2|louche=80|
c11114|Sauce bolognaise|94|4.2|7.3|4.8|louche=80|tomate viande
c11179|Pesto|370|3.9|6.6|35.4|cuillère à soupe=15|sauce
c11101|Béchamel|105|2.6|6.2|7.4|louche=80|sauce
c11091|Vinaigre balsamique|92|0.7|18|0.3|cuillère à soupe=15|
c11004|Cornichon|16|1.1|0.8|0.3|cornichon=8|
c13033|Olives vertes|164|1.1|0.6|16.6|olive=4;poignée=30|
c13032|Olives noires|173|1.4|0.1|17.2|olive=4;poignée=30|
c25620|Guacamole|191|1.8|4.6|17.2|cuillère à soupe=25|avocat
c25621|Houmous|258|8.1|9|19.9|cuillère à soupe=25|hummus pois chiche
c19863|Tzatziki au yaourt|138|6.1|3.8|10.9|cuillère à soupe=25|
c25624|Caviar d’aubergine|154|1.3|4.4|13.8|cuillère à soupe=25|
c8293|Tarama|518|6.1|4|53|cuillère à soupe=25|
c25404|Pizza margherita|224|8.7|29.6|7.4|part=100;pizza=400|fromage
c25548|Pizza reine ou royale|208|9.5|25.9|6.9|part=100;pizza=400|jambon champignons regina
c25435|Pizza jambon fromage|228|10.7|26.2|8.5|part=100;pizza=400|
c25462|Pizza au chorizo ou salami|236|9.9|24.7|10.4|part=100;pizza=400|
c26272|Pizza au poulet|211|9.9|28.2|6.1|part=100;pizza=400|
c26273|Pizza raclette ou tartiflette|246|9.7|27.3|10.4|part=100;pizza=400|savoyarde
c25405|Quiche lorraine|269|8.4|21.5|16.4|part=150|tarte lardons
c25417|Tarte aux légumes|216|5|21.8|11.7|part=150|quiche
c25550|Flammekueche|300|8.8|31.8|14.8|part=150;tarte=300|tarte flambée lardons
c25562|Crêpe complète|219|15.3|15.2|9.8|crêpe=180|galette œuf jambon fromage
c25081|Lasagnes à la bolognaise|134|6.3|13.5|5.7|part=300|bœuf viande
c25085|Pâtes à la bolognaise|116|5.3|13.6|4.1|assiette=300|spaghetti bolo
c25135|Pâtes à la carbonara|161|5.9|14.2|8.7|assiette=300|spaghetti
c25122|Gratin de pâtes au jambon|179|7.1|16.4|9.2|part=300|
c25019|Raviolis au bœuf, sauce tomate|95|4.2|12.5|2.8|assiette=300;boîte=800|conserve
c25138|Couscous au poulet|130|7.5|15.6|3.9|assiette=400|semoule
c25127|Couscous royal|132|7.7|14|4.5|assiette=400|semoule merguez
c25009|Hachis parmentier|138|6|9.4|8.2|part=300|purée viande
c25111|Chili con carne|118|7.1|13|3.4|assiette=300|bœuf haricots rouges
c25242|Paella|135|6.4|22|2.2|assiette=350|riz
c25088|Riz cantonais|164|5.5|23.6|4.9|assiette=250|
c25189|Risotto aux fromages|195|5.9|30.9|5.2|assiette=300|riz
c25033|Bœuf bourguignon|84|10.3|4.2|2.6|portion=300|
c25002|Cassoulet|129|8.1|9.4|5.8|assiette=350|
c25003|Choucroute garnie|109|5.1|2.8|8.1|assiette=350|
c25137|Tartiflette|161|6|13.5|8.9|part=300|
c25089|Cordon bleu de volaille|226|14|14.6|12.2|cordon bleu=100|poulet dinde
c25154|Brandade ou parmentier de poisson|117|6.4|8.6|6.2|part=300|purée morue
c25586|Brochette de volaille, cuite|134|23.1|1.4|4|brochette=100|poulet dinde
c25585|Brochette de bœuf, cuite|136|21.9|0.3|5.2|brochette=100|
c25456|Sushi ou maki|171|6.7|26.9|3.7|maki=20;sushi=30;plateau de 12=300|japonais
c9085|Nouilles asiatiques cuisinées|140|5.1|18.8|4.3|assiette=300|ramen wok chinois
c25582|Nem au poulet|197|8.1|20.9|8.1|nem=50|chinois
c25419|Rouleau de printemps|103|4.6|16.6|1.8|rouleau=100|chinois
c25608|Taboulé|179|4.9|23.7|6.7|portion=200|semoule salade
c25628|Salade César au poulet|151|8.1|4.9|10|saladier individuel=250|caesar
c26257|Carottes râpées, avec sauce|74|0.8|5.7|4.8|portion=100|salade
c26259|Coleslaw|105|0.9|5.8|8.1|portion=100|chou carotte salade
c25903|Soupe de légumes|37|0.8|4.5|1.4|bol=250;assiette=300|velouté
c25914|Soupe à la tomate|36|0.8|5.9|0.9|bol=250;assiette=300|velouté
u173180|Whey, protéines en poudre|352|78.1|6.3|1.6|dose=30|protéine shaker shake
c20903|Isolat de protéines de soja|402|88.3|1.8|3.4|dose=30|poudre végétale shaker
u173158|Barre protéinée|412|30.3|38.4|15.2|barre=50|protéine
c18348|Boisson pour le sport, sucrée|22|0|5.4|0|bouteille=500|isotonique
c31074|Chocolat noir 70 %|591|10.4|26.9|46.3|carré=10|tablette
c31004|Chocolat au lait|550|7.5|58.9|30.8|carré=10|tablette
c31010|Chocolat blanc|563|6.2|57.1|34.2|carré=10|tablette
c31000|Barre chocolatée biscuitée|492|5.6|61.4|24.1|barre=50|twix
c31106|Barre de céréales au chocolat|451|6.5|73|14.9|barre=25|
c31113|Barre de céréales aux fruits|379|5.5|74.1|7.1|barre=25|
c24684|Cookie au chocolat|493|6.4|61|23.8|cookie=20;gros cookie=75|biscuit
c24015|Petit-beurre|450|7.8|73.4|13.3|biscuit=8|gâteau
c24016|Biscuit avec tablette de chocolat|485|5.6|68.8|20|biscuit=13|gâteau petit écolier
c24231|Goûter fourré au chocolat|471|6.3|67.5|18.5|biscuit=20|gâteau prince
c24632|Madeleine|441|5.5|55.3|21.6|madeleine=25|gâteau
c23585|Gâteau au chocolat|445|5.9|51|24|part=80|
c23586|Fondant au chocolat|467|6|43|29.7|part=80|gâteau mi-cuit
c23032|Brownie au chocolat|458|5.9|50.6|25.4|part=50|gâteau
c23952|Muffin au chocolat|444|5.6|52.5|23|muffin=80|gâteau
c23880|Donut au sucre|404|7.3|39.4|23.7|donut=60|beignet
c23490|Tarte aux pommes|227|2.5|32.7|8.8|part=120|
c23525|Flan pâtissier|211|3.9|33.2|6.8|part=150|
c23477|Éclair|264|5.8|31.6|11.8|éclair=90|
c23001|Cheesecake|337|5.4|34.1|19.7|part=110|
c39515|Glace|191|2.5|26.1|8.4|boule=50|crème glacée
c39503|Glace en bâtonnet au chocolat|329|3.2|33.3|20|bâtonnet=70|esquimau magnum
c39524|Sorbet|122|0.4|28.7|0.6|boule=50|glace
c31060|Bonbons gélifiés|339|4.9|76.9|0.5|bonbon=5;poignée=40|haribo
c4004|Chips|532|6|51|32.7|poignée=25;petit sachet=30|apéritif
c38417|Tortilla chips nature|488|6.7|62.6|22.5|poignée=25|maïs apéritif nachos
c9231|Pop-corn sans huile|419|11|59.7|12.3|bol=25|
c18066|Eau|0|0|0|0|verre=200|robinet
c18071|Café expresso, sans sucre|7|0.3|1.2|0.2|tasse=40|
c18004|Café filtre, sans sucre|6|0.3|1.4|0|tasse=150|noir
c18151|Café au lait ou cappuccino, sans sucre|22|1.4|2.3|0.8|tasse=200|latte
c18020|Thé, sans sucre|0|0.1|0|0|tasse=250|
c18104|Chocolat chaud|66|3.8|9.5|1.4|tasse=250|
c2070|Jus d’orange, pur jus|45|0.6|9.6|0.1|verre=200|fruit
c2074|Jus de pomme, pur jus|49|0.2|11.4|0.1|verre=200|fruit
c18018|Cola|40|0|10|0|canette=330;verre=200|coca soda pepsi
c18060|Cola sans sucres|1|0|0.3|0|canette=330;verre=200|coca zéro light soda pepsi
c18049|Boisson gazeuse aux fruits, sucrée|34|0|8.4|0|canette=330;verre=200|soda orangina fanta
c18075|Thé glacé|23|0|5.8|0|canette=330;verre=200|ice tea soda
c18352|Boisson énergisante, sucrée|41|0.1|10.2|0|canette=250|red bull monster energy
c2500|Smoothie|60|0.6|12.9|0.3|bouteille=250|fruit
c5001|Bière blonde, 4 à 5°|39|0.4|3.1|0|demi=250;pinte=500;bouteille=330|alcool
c5214|Vin rouge|76|0.2|0|0.3|verre=125|alcool
c5215|Vin blanc sec|55|0.3|0.2|0|verre=125|alcool
c5216|Vin rosé|69|0.1|1.4|0|verre=125|alcool
c5207|Champagne|76|0.3|1.4|0|coupe=100|alcool
c1005|Whisky|252|0|0.1|0|verre=40|alcool`;
