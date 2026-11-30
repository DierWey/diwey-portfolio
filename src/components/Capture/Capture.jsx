import { getCapture, hasCapture } from "../../utils/captures";

/* ------------------------------------------------------------------
   Capture — le <picture> commun aux trois rôles (carousel / card /
   preview).

   Un seul composant pour tous les consommateurs : la logique
   (paliers, densités, replis) vit dans utils/captures.js, le
   balisage vit ici, le consommateur ne garde que le contexte
   (conteneur, ratio, texte alternatif).

   Paliers = breakpoints de la charte, servis par la convention
   HTML du <picture> (sources du plus large au plus petit,
   l'<img> en dernier recours) :
   - desktop  : (min-width: 1024px)
   - tablette : (min-width: 768px)
   - mobile   : source par défaut (le <img>)

   Convention mécanique, pas priorité de design : la charte
   reste desktop-first (recruteur d'abord, media queries SCSS
   en max-width) ; ici, le mobile porte l'<img> parce que le
   plus petit fichier est le fallback universel du <picture> —
   n'importe quel écran réduit, aucun n'étire proprement.

   Chaque <source> porte son srcSet 1x/2x — le navigateur choisit
   le fichier selon sa largeur ET sa densité. Art direction : la
   version mobile n'est pas un rognage du desktop, c'est une
   capture à part, cadrée pour son palier.

   Contrats :
   - hasCapture false → null : le consommateur affiche son
     placeholder (le rôle absent ne casse jamais le rendu) ;
   - <img> : src = mobile 1x (repli @2x si le 1x manque — le
     navigateur réduit), srcSet mobile complet, loading lazy,
     decoding async — une capture de carrousel n'est jamais
     prioritaire sur le texte de la page ;
   - AUCUN style ici : le ratio et la taille vivent dans le
     conteneur (aspect-ratio du consommateur) — le composant
     livre une image qui remplit, il ne décide pas de la forme.
   ------------------------------------------------------------------ */

/* Voici Capture, avec ses props dépaquetées 
(slug, role, alt par défaut vide, className). */
export default function Capture({ slug, role, alt = "", className }) {
  /* Si le projet n'a aucune capture pour ce rôle dans l'index, le composant rend null
  (filet de sécurité. Le ternaire du consommateur (dans ProjectCard.jsx par exemple) gère
  le cas attendu ; le filet de sécurité rend le composant sûr même si un futur appel oublie
  la vérification.) */
  if (!hasCapture(slug, role)) return null;

  /* srcSet (propriété de <img>) d'un palier (desktop, tablet ou mobile), sans trou : 
  1x seul, 2x seul, ou les deux */
  const srcSetOf = (palier) => {
    /* cap = l'objet densités { "1x": url, "2x": url } renvoyé par getCapture (la capture
    de ce projet (ohmyfood, nina-carducci…) pour ce rôle (card, carousel ou preview)
    à ce palier (desktop, tablet ou mobile)) */
    const cap = getCapture(slug, role, palier);
    /* Si les deux densités existent (l'URL est toujours une chaîne remplie, la case manquante
    est ""), renvoie le srcSet complet : "url-1x 1x, url-2x 2x" (la grammaire exacte de 
    l'attribut srcSet : paires "URL + descripteur" séparées par des virgules.) */
    if (cap["1x"] && cap["2x"]) return `${cap["1x"]} 1x, ${cap["2x"]} 2x`;
    /* si seule la densité 1x ou la densité 2x existe, alors rends-la  
    (le ternaire : @1x présent ? rends le srcSet du @1x seul, sinon celui du @2x seul.
    Il n'y a jamais de trou dans la chaîne) */
    return cap["1x"] ? `${cap["1x"]} 1x` : `${cap["2x"]} 2x`;
  };

  /* def = l'objet densités { "1x": url, "2x": url } renvoyé par getCapture de la capture 
  de ce projet (ohmyfood, nina-carducci…) pour ce rôle (card, carousel ou preview),
  au palier mobile. On prend la capture mobile par défaut parce que <picture> suit la 
  convention HTML : sources en min-width avec l'<img> qui porte le mobile en dernier recours. */
  const def = getCapture(slug, role, "mobile");
  /* src = l'URL principale de l'<img> : le @1x du mobile ; et si le @1x manque, 
  alors le @2x du mobile prend sa place (|| = secours si la case est vide — le navigateur
  réduira proprement). 
  Si le palier mobile manque, def contient déjà le repli servi par la cascade (tablet ou desktop). */
  const src = def["1x"] || def["2x"];

  return (
    <picture className={className}>
      {/* La source du palier desktop : si la fenêtre mesure 1024 px ou plus,
      le navigateur prend CE srcSet et ignore tout le reste du <picture>.*/}
      <source media="(min-width: 1024px)" srcSet={srcSetOf("desktop")} />
      <source media="(min-width: 768px)" srcSet={srcSetOf("tablet")} />
      <img
        src={src}
        srcSet={srcSetOf("mobile")}  //Comme dit plus haut : capture mobile par défaut
        alt={alt}
        loading="lazy"      // le navigateur reporte le téléchargement tant que l'image est
                            // hors écran (carousel par exemple)
        decoding="async"    // quand l'image arrive, son décodage se fait sans bloquer les 
                            // interactions de la page.
      />
    </picture>
  );
}
