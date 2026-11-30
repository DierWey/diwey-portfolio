/* ------------------------------------------------------------------
captures.js — résolution des fichiers de capture d'un projet.

Convention de nommage (le dossier est la seule source de vérité) :
- dossier par projet : src/assets/pictures/{slug}/
- nommage : {role}-{palier}.webp + {role}-{palier}@2x.webp
- rôles : carousel / card / preview —la même vue du projet,
  cadrée différemment pour son consommateur ;
- paliers : desktop / tablet / mobile (mêmes frontières que les
  breakpoints : ≥1024 / 768-1023 / <768).

Résolution par import.meta.glob, eager + query: '?url' : chaque
module ne livre que son URL d'asset hashé par Vite, AUCUN octet
d'image dans le bundle. Le slug du JSON reste la clé de jointure :
le composant qui consomme n'invente jamais de chemin, il demande.

Résilience — la fonction de résolution ne casse jamais : elle sert ce qui existe.
- densité manquante : le @2x sert de repli au @1x (le navigateur
  réduit — un peu plus lourd, jamais cassé) ;
- palier manquant : repli sur le palier le plus proche ;
- rôle absent : hasCapture() répond false, le consommateur garde
  son placeholder (repli durable, volontaire : un projet entré au
  JSON sans captures s'affiche proprement pendant leur production).
------------------------------------------------------------------ */

/* A la compilation, fait l'inventaire de toutes les images webp se 
trouvant dans pictures/ — le premier * attrape le dossier de chaque 
projet (ohmyfood, kasa…), le second les fichiers webp. Et range les 
dans l'objet PICTURES. */
const PICTURES = import.meta.glob("/src/assets/pictures/*/*.webp", {
  /* Tout de suite : dès que captures.js est importé, les URL de toutes
   les images sont disponibles dans PICTURES (pas de promesses à attendre)
   — getCapture répond alors de façon    synchrone pendant le rendu React. */
  eager: true,
  /* pour chaque image, ne livre que l'ADRESSE — pas le  contenu. Le .webp 
  reste un fichier normal : Vite le copie dans le build avec un nom haché,
  et le code ne reçoit que la chaîne URL qui pointe dessus. 
  Zéro octet d'image dans le bundle. */
  query: "?url",
  /* chaque entrée de PICTURES vaut directement la valeur exportée par le module-image.
  Avec ?url, c'est la chaîne URL toute nue ("/src/assets/pictures/ohmyfood/card-desktop.webp":
  "/assets/card-desktop-aB12x3.webp",). 
  Sans cette ligne, chaque entrée serait un objet module 
  ("/src/assets/pictures/ohmyfood/card-desktop.webp": 
  {default: "/assets/card-desktop-aB12x3.webp", 
  },) */
  import: "default",
});

/* index est la bibliothèque des captures. Elle range les URL dans cet ordre : 
projet, puis role, puis palier, puis densité (1x ou 2x). 
La boucle construit cette bibliothèque à partir de PICTURES.
Pour chaque fichier, l'expression régulière lit son nom. Un nom mal formé ne respecte pas 
la convention. La boucle l'ignore et passe au fichier suivant.
Une image mal nommée ne doit pas casser la résolution des autres. */
const index = {}; // Déclaration d'un objet vide dans lequel la boucle 
                  // qui suit rangera ses résultats
/* Pour chaque paire [chemin, URL] de l'inventaire PICTURES, un tour de boucle attribue 
à path le chemin du fichier, et à url son adresse hachée. 
Ex : pour "/src/assets/pictures/ohmyfood/card-desktop.webp": "/assets/card-desktop-aB12x3.webp"
se trouvant dans PICTURES, path = "/src/assets/pictures/ohmyfood/card-desktop.webp" 
et url  = "/assets/card-desktop-aB12x3.webp"*/
for (const [path, url] of Object.entries(PICTURES)) {
  /* Soumet path à l'expression régulière en paramètre (règle de nommage). 
  S'il est conforme, met dans m un tableau des morceaux capturés. 
  Sinon, m vaut null. */
  const m = path.match(
    /* Règle de nommage : dans le dossier pictures, un dossier composé de n'importe quel
    caractère sauf la barre oblique, dans lequel on trouve un fichier composé de carousel,
    card ou preview, puis d'un tiret, puis de desktop, tablet ou mobile, puis éventuellement
    de @2x, puis se terminant exactement par .webp*/
    /\/pictures\/([^/]+)\/(carousel|card|preview)-(desktop|tablet|mobile)(@2x)?\.webp$/
  );
  /* si m vaut null (chemin non conforme à la règle de nommage), saute ce fichier
  (la boucle enchaîne sur le suivant) */
  if (!m) continue;

  /* m vaut un tableau de 5 valeurs sans noms : la case 0 (le morceau de chemin conforme,
  déjà connu via path) est consommée par la virgule sans être nommée ; les 4 cases suivantes
  sont rangées dans les variables slug, role, palier, is2x.*/
  const [, slug, role, palier, is2x] = m;
  /* Si la propriété d'index nommée par le slug du fichier (ex. index.ohmyfood) n'existe pas
  encore, crée-la et affecte-lui un objet vide ; 
  si elle existe déjà (autre fichier du même projet), réutilise-la sans la toucher. */
  index[slug] ??= {};
  /* Si la propriété de la propriété d'index nommée par le slug, elle-même nommée par le rôle
  du fichier (ex. index.ohmyfood.card) n'existe pas encore, crée-la et affecte-lui un objet vide ;
  si elle existe déjà (autre fichier du même projet et du même rôle), réutilise-la sans la toucher. */
  index[slug][role] ??= {};
  /* Si la propriété de la propriété de la propriété d'index nommée par le slug, elle-même nommée
  par le role, elle-même nommée par le palier du fichier (ex. index.ohmyfood.card.desktop)
  n'existe pas encore, crée-la et affecte-lui un objet vide ;
  si elle existe déjà (autre fichier du même projet et du même rôle et du même palier),
  réutilise-la sans la toucher. */
  index[slug][role][palier] ??= {};
  /* Si is2x est rempli, la clé de densité visée est "2x" ; sinon, "1x". */
  index[slug][role][palier][is2x ? "2x" : "1x"] = url;
}

/* Ordres de repli entre paliers. 
   Pour chaque palier demandé (desktop, tablet ou mobile), FALLBACK donne
   la liste des paliers à essayer, dans l'ordre : d'abord le palier demandé,
   puis les autres.
   Une capture manquante est donc servie par le palier le plus proche,
   et le rendu d'un projet incomplet reste propre. */
const FALLBACK = {
  desktop: ["desktop", "tablet", "mobile"],
  tablet: ["tablet", "desktop", "mobile"],
  mobile: ["mobile", "tablet", "desktop"],
};

/* getCapture est la fonction de consultation du module.
   Elle reçoit le slug du projet, le rôle et le palier demandés,
   et rend toujours un objet à deux clés : "1x" et "2x".
   Si la capture existe, chaque clé vaut l'URL hachée ; sinon, chaque clé vaut "".
   Le composant qui l'appelle peut donc construire son srcSet sans jamais
   vérifier l'existence de la capture demandée : les cas manquants sont déjà gérés ici. */
export function getCapture(slug, role, palier) {
  /* Déclaration de la constante roleIndex, qui reçoit l'étage du rôle dans l'index,
  c'est-à-dire l'objet qui contient les paliers de ce role (exemple : index.ohmyfood.card).
  Si le projet ou le role est inconnu, alors roleIndex vaut undefined, sans erreur. */
  const roleIndex = index[slug]?.[role];
  /* Cas de l'absence totale : 
  Si le projet est inconnu dans l'index, ou si le projet est connu mais que son role (card,
  preview ou carousel) est absent, getCapture rend quand même un objet à deux clés, comme
  dans le cas réussi, mais avec des valeurs vides : { "1x": "", "2x": "" }. 
  Le composant appelant peut donc lire cap["1x"] sans jamais vérifier si la capture existe
  dans l'index. */
  if (!roleIndex) return { "1x": "", "2x": "" };
  /* Boucle effectuée sur le plan de repli (FALLBACK)
  La boucle parcourt, dans l'ordre donné par FALLBACK, les paliers à essayer : 
  d'abord celui demandé, puis ses secours.
  Si le palier demandé est inconnu de FALLBACK, on parcourt la liste desktop par défaut. */
  for (const p of FALLBACK[palier] || FALLBACK.desktop) {
    /* Si la pièce du palier courant (roleIndex[p]) existe, le test passe : on rend l'objet
    { "1x", "2x" } avec les URL de ce palier, densité par densité, puis la boucle s'arrête.
    Si elle n'existe pas (roleIndex[p] vaut undefined), la boucle passe au palier suivant de
    la liste FALLBACK. */
    if (roleIndex[p]) {
      return { "1x": roleIndex[p]["1x"] || "", "2x": roleIndex[p]["2x"] || "" };
    }
  }
  /* Filet de sécurité final : 
  Si la boucle a épuisé toute la liste FALLBACK sans trouver un seul palier avec des captures,
  on rend l'objet vide (les deux clés ont comme valeurs ""). */
  return { "1x": "", "2x": "" };
}

/* hasCapture vérifie si un role donné (carousel, preview ou card) existe pour un projet donné.
Si c'est le cas, la réponse est true. Si ce n'est pas le cas, la réponse est false.
Carousel.jsx, ProjectCard.jsx et ProjectDetail.jsx font appel à cette fonction pour gérer 
les placeholders */
export function hasCapture(slug, role) {
  return Boolean(index[slug]?.[role]);
}
