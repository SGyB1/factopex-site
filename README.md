# Le site de FactOpex (factopex.com)

Le site de présentation de l'app FactOpex, en français et en anglais, avec les pages légales exigées par Google Play.
Site statique pour GitHub Pages : du HTML, du CSS et du JavaScript, **sans étape de construction**.

## Voir le site sur ton ordi

Dans ce dossier :

    python3 -m http.server 8095

Puis ouvre http://localhost:8095 dans ton navigateur. `Ctrl+C` arrête le serveur.

## Les pages

| Adresse | Fichier | Quoi |
|---|---|---|
| `/` | `index.html` | La page en français |
| `/en/` | `en/index.html` | La même page en anglais |
| `/conditions/` | `conditions/index.html` | Conditions d'utilisation, FR et EN dans la même page |
| `/confidentialite/` | `confidentialite/index.html` | Politique de confidentialité, FR et EN dans la même page |
| `/terms/`, `/privacy/` | | Raccourcis anglais vers les deux pages légales |
| (adresse inconnue) | `404.html` | Page introuvable |

L'app ouvre `factopex.com/conditions` et `factopex.com/confidentialite` dans les deux langues : c'est pourquoi chaque page légale
contient le français et l'anglais. La langue montrée vient de l'adresse (`#fr` ou `#en`), sinon de la langue du navigateur.

Le reste : `assets/` (styles, animations, polices, images), `CNAME` (le domaine), `.nojekyll` (GitHub sert les fichiers tels quels),
`robots.txt`, `sitemap.xml`.

## Les règles du site

- **Aucun suivi** : pas d'analytics, pas de témoins (cookies), pas de stockage, aucun formulaire.
- **Rien ne se charge d'un autre site** : les polices et les images sont dans `assets/`. Chaque page l'impose aussi au navigateur
  (la ligne `Content-Security-Policy` du haut).
- **Honnête** : seulement des fonctions qui existent dans l'app. Pas de faux avis, pas de nombre d'utilisateurs, pas de logo
  Google Play tant que l'app n'est pas sortie.
- **Les couleurs et les polices de l'app** : noir, bleu acier, laiton, crème ; Barlow Condensed et Source Sans 3.
- **Une version calme** pour « réduire les animations », et la page se lit au complet sans JavaScript.

## Changer un texte

- Une phrase de la page : la changer dans `index.html` **et** dans `en/index.html` (les deux pages ont la même structure).
- Les textes légaux : ils viennent tels quels de `docs/legal/` de l'app (jamais `pour-l-avocat.md`). Quand ils changent :

      python3 outils/pages-legales.py

- Avant de mettre en ligne :

      node outils/verifier.mjs

  Il vérifie le CNAME, que rien ne vient d'un autre site, qu'il n'y a aucun suivi, que les textes légaux sont ceux de l'app mot pour
  mot, que la page anglaise a la même structure que la française, et le pied de page.

Le dossier `outils/` ne sert pas au site : ce sont deux outils de vérification.

## Les polices

Barlow Condensed et Source Sans 3, sous licence SIL Open Font License (les licences sont dans `assets/fonts/`). Elles sont réduites
aux caractères du français et de l'anglais.
