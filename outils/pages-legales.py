# Refait les deux pages légales du site à partir des textes de l'app, tels quels (mise en forme seulement) :
#   python3 outils/pages-legales.py [dossier des textes]      (par défaut : ../docs/legal)
# Il lit conditions-fr.md, conditions-en.md, confidentialite-fr.md et confidentialite-en.md, jamais pour-l-avocat.md.
# Ensuite : node outils/verifier.mjs (il compare le site aux textes, mot pour mot).
# Ce fichier ne sert pas au site : c'est un outil. Le site marche tel quel, sans étape de construction.
import sys, re, html, os
SITE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(SITE, '..', 'docs', 'legal')
NB = '&nbsp;'
def inline(t, fr):
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'(https://[^\s)<]+)', r'<a href="\1" rel="noopener noreferrer">\1</a>', t)
    t = re.sub(r'(?<![\w.:/])(support@factopex\.com)', r'<a href="mailto:\1">\1</a>', t)
    if fr:  # l'espace insécable du français, pour qu'un signe ne tombe jamais seul au début d'une ligne
        t = re.sub(r' ([:;?!»])', NB + r'\1', t)
        t = t.replace('« ', '«' + NB)
    t = t.replace(' › ', NB + '›' + NB).replace(' — ', NB + '— ')
    return t
def convert(path, fr):
    out, para, items = [], [], []
    def flush():
        nonlocal para, items
        if para: out.append('<p>' + inline(' '.join(para), fr) + '</p>'); para = []
        if items: out.append('<ul>\n' + '\n'.join('  <li>' + inline(i, fr) + '</li>' for i in items) + '\n</ul>'); items = []
    for line in open(path, encoding='utf-8').read().split('\n'):
        line = line.rstrip()
        if not line: flush()
        elif line.startswith('## '): flush(); out.append('<h2>' + inline(line[3:], fr) + '</h2>')
        elif line.startswith('# '): flush(); out.append('<h1>' + inline(line[2:], fr) + '</h1>')
        elif line.startswith('- '):
            if para: flush()
            items.append(line[2:])
        else:
            if items: flush()
            para.append(line)
    flush()
    return '\n'.join('      ' + l for l in '\n'.join(out).split('\n'))

PAGE = '''<!DOCTYPE html>
<html lang="fr-CA" data-legal data-title-fr="{tfr} — FactOpex" data-title-en="{ten} — FactOpex">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{tfr} · {ten} — FactOpex</title>
<meta name="description" content="{dfr} {den}">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'self'">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#0E0F12">
<link rel="canonical" href="https://factopex.com/{slug}/">
<link rel="icon" href="../assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="../assets/img/icone-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="../assets/img/icone-180.png">
<link rel="preload" href="../assets/fonts/barlow-condensed-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../assets/fonts/source-sans-3-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/css/site.css">
<script src="../assets/js/langue.js"></script>
</head>
<body class="legal">
<a class="skip" href="#contenu">Aller au contenu · <span lang="en">Skip to content</span></a>

<header class="top">
  <a class="top__brand" href="../" data-home data-root="../" aria-label="FactOpex"><img src="../assets/img/factopex-mot-symbole.webp" width="125" height="26" alt="FactOpex"></a>
  <nav class="lang" aria-label="Langue · Language"><a href="#fr" data-tab="fr" lang="fr" aria-label="Français">FR</a><a href="#en" data-tab="en" lang="en" aria-label="English">EN</a></nav>
</header>

<main id="contenu" class="legal__main">
  <div class="legal__wrap">
    <!-- Le texte vient tel quel de docs/legal/{ffr} : mise en forme seulement. -->
    <article class="legal__doc" id="fr" lang="fr-CA" data-l="fr">
{bfr}
    </article>
    <!-- The text comes as is from docs/legal/{fen}: formatting only. -->
    <article class="legal__doc" id="en" lang="en" data-l="en">
{ben}
    </article>
    <p><a class="legal__back" href="../" data-l="fr">← Retour à l’accueil</a><a class="legal__back" href="../en/" data-l="en" lang="en">← Back to home</a></p>
  </div>
</main>

<footer class="foot">
  <div class="wrap foot__in">
    <div class="foot__brand">
      <img src="../assets/img/factopex-mot-symbole.webp" width="144" height="30" alt="FactOpex" loading="lazy">
    </div>
    <nav class="foot__links" data-l="fr" aria-label="Pages légales">
      <a href="../conditions/#fr">Conditions d’utilisation</a>
      <a href="../confidentialite/#fr">Politique de confidentialité</a>
    </nav>
    <nav class="foot__links" data-l="en" lang="en" aria-label="Legal pages">
      <a href="../conditions/#en">Terms of Use</a>
      <a href="../confidentialite/#en">Privacy Policy</a>
    </nav>
    <div class="foot__links">
      <a href="mailto:support@factopex.com">support@factopex.com</a>
    </div>
    <div class="foot__legal">
      <p>© 2026 SGyB Apps, Laval (Québec).</p>
      <p data-l="fr">Responsable de la protection des renseignements personnels&nbsp;: le propriétaire de FactOpex — <a href="mailto:support@factopex.com">support@factopex.com</a></p>
      <p data-l="en" lang="en">Person in charge of the protection of personal information: the owner of FactOpex — <a href="mailto:support@factopex.com">support@factopex.com</a></p>
    </div>
  </div>
</footer>
</body>
</html>
'''
for slug, ffr, fen, tfr, ten, dfr, den in [
    ('conditions', 'conditions-fr.md', 'conditions-en.md', 'Conditions d’utilisation', 'Terms of Use', 'Les conditions d’utilisation de FactOpex.', 'The FactOpex Terms of Use.'),
    ('confidentialite', 'confidentialite-fr.md', 'confidentialite-en.md', 'Politique de confidentialité', 'Privacy Policy', 'La politique de confidentialité de FactOpex.', 'The FactOpex Privacy Policy.'),
]:
    os.makedirs(f'{SITE}/{slug}', exist_ok=True)
    page = PAGE.format(slug=slug, ffr=ffr, fen=fen, tfr=tfr, ten=ten, dfr=dfr, den=den, bfr=convert(f'{SRC}/{ffr}', True), ben=convert(f'{SRC}/{fen}', False))
    open(f'{SITE}/{slug}/index.html', 'w', encoding='utf-8').write(page)
    print(slug, len(page))
