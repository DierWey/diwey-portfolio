import { useState } from 'react';
import { Link } from 'react-router-dom';
import data from '../../data/projects.json';
import BrowserFrame from '../BrowserFrame/BrowserFrame';
import Capture from '../Capture/Capture';
import { hasCapture } from '../../utils/captures';

/* ------------------------------------------------------------------
   Carousel — carrousel des projets sélectionnés, page Accueil.

   Un projet à la fois, dans un BrowserFrame (adresse simulée
   {slug}.diwey.dev) : flèches précédent/suivant, compteur
   numéroté de 01 à 06 et titre du projet courant.

   Contrats :
   - La rotation est un état React (index), PAS une animation
     auto : le carrousel ne bouge que si on lui demande — aucune
     animation gratuite.
   - Le slide est un <Link> vers la fiche : le carrousel est une
     invitation, la barre d'adresse simulée en est la promesse.
     Nom accessible porté par aria-label (« Voir le projet X ») —
     l'image elle-même vit en alt="".
   - Capture réelle si le rôle `carousel` existe pour le projet,
     placeholder beige sinon (repli de résilience : la source
     est remplacée projet par projet, jamais de trou). Un jour
     sans capture ≠ un jour sans carrousel.
   - Flèches : vrais <button type="button"> avec aria-label —
     l'icône seule n'est pas un nom, le SVG est aria-hidden.
   - aria-roledescription="carrousel" : annonce le motif aux
     lecteurs d'écran, le reste vit dans le DOM natif.
   ------------------------------------------------------------------ */

// Tableau "projects" du json directement manipulable
const projects = data.projects;

export default function Carousel() {
  // mémorisation du rang (index) de la fiche (projet), avec 0 comme valeur initiale pour l'index
  const [index, setIndex] = useState(0);
  // la fiche (le projet) pointée par l'index courant
  const current = projects[index];
  // nombre total de fiches
  const total = projects.length;

  // Fonction qui permet de faire reculer d'une fiche, la première bouclant sur la dernière
  const previous = () => setIndex((i) => (i - 1 + total) % total);
  // Fonction qui permet de faire avancer d'une fiche, la dernière bouclant sur la première
  const next = () => setIndex((i) => (i + 1) % total);
  // numéro courant du compteur, affiché à deux chiffres : 1 devient 01
  const numero = String(index + 1).padStart(2, '0');

  return (
    <div className="carousel" aria-roledescription="carrousel" aria-label="Projets sélectionnés">
      {/* Cadre parent : porte bordure + rayon + hauteur totale.
          La barre de navigateur simulée vit dans BrowserFrame
          (32 constant, points 8, pilule URL). */}
      <div className="carousel__frame">
        <BrowserFrame url={`${current.slug}.diwey.dev`}>
          <Link
            className="carousel__slide"
            to={`/portfolio/${current.slug}`}
            aria-label={`Voir le projet ${current.title}`}
          >
            {hasCapture(current.slug, 'carousel') ? (
              // Si le rôle carousel existe, alors on affiche la capture correspondante
              <Capture
                slug={current.slug}
                role="carousel"
                alt=""  /* alt="" : le nom accessible du lien vit dans
                        l'aria-label ci-dessus — l'image ne le répète pas */
                className="carousel__image"
              />
            ) : (
              // Sinon, affichage du placeholder
              <div className="carousel__capture">
                <span>Capture — {current.title}</span>
              </div>
            )}
          </Link>
        </BrowserFrame>
      </div>

      <div className="carousel__bar">
        <button
          type="button"
          className="carousel__arrow"
          onClick={previous}
          aria-label="Projet précédent"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <p className="carousel__index">
          <span className="carousel__index-num">{numero} /</span> {current.title}
        </p>
        <button
          type="button"
          className="carousel__arrow"
          onClick={next}
          aria-label="Projet suivant"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
        </button>
      </div>
    </div>
  );
}
