/* ══════════════════════════════════════════════════════════════
   Rapport PDF de l'audit IA gratuit — TechRepair Content
   Rédigé automatiquement à partir du diagnostic de la page, aux
   couleurs du site. Dépend de pdfmake (js/rapport/pdfmake.min.js)
   et de la police Manrope (js/rapport/polices-rapport.js), chargés
   à la demande.
   Usage : RapportAuditIA.creer({ url, score, checks, prenom }) → { url, nom }
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var C = {
    bleu: '#1A56DB', bleuFonce: '#1342b0', bleuClair: '#EFF6FF', nuit: '#0F1B3D',
    texte: '#1e293b', gris: '#64748b', bord: '#e2e8f0', fond: '#F8FAFC',
    vert: '#059669', vertClair: '#ECFDF5', orange: '#F97316', orangeClair: '#FFF7ED',
    rouge: '#DC2626', rougeClair: '#FEF2F2'
  };
  var SITE = 'https://www.techrepaircontent.com';

  /* ── Base de connaissances : chaque point du diagnostic, expliqué ── */
  var FICHES = [
    { motif: /https|ssl|tls|s[ée]curis/i, titre: 'Servir la page en HTTPS', definition: 'Le HTTPS est la version sécurisée de l’adresse d’un site : le petit cadenas affiché à côté de l’adresse dans le navigateur. Il chiffre les échanges entre le visiteur et le site, pour que personne ne puisse les lire ou les modifier en chemin.', impact: 3, effort: 1,
      pourquoi: 'Google traite le HTTPS comme un signal de confiance, et les assistants IA écartent volontiers les pages qui déclenchent un avertissement de sécurité.',
      etapes: ['Demandez à votre hébergeur d’activer un certificat de sécurité (SSL/TLS) : la plupart le proposent gratuitement.', 'Faites rediriger toutes les adresses en http:// vers https:// (redirection 301).', 'Mettez à jour les liens internes, la balise canonique et le sitemap.'],
      code: '# .htaccess (Apache)\nRewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]' },
    { motif: /robots|gptbot|claudebot|perplexity|crawler|bots? ia|robots ia|google-extended/i, titre: 'Laisser les robots des IA lire la page', definition: 'Le fichier robots.txt est une petite page de consignes, placée à la racine du site (votre-domaine.fr/robots.txt), qui dit aux robots d’exploration quelles pages ils peuvent lire. Les robots des IA (GPTBot pour ChatGPT, ClaudeBot pour Claude, PerplexityBot pour Perplexity, Google-Extended pour Gemini) le consultent avant de lire votre site.', impact: 3, effort: 1,
      pourquoi: 'Si le fichier robots.txt bloque GPTBot, ClaudeBot, PerplexityBot ou Google-Extended, les moteurs de réponse ne peuvent ni lire ni citer vos pages, même si elles se classent bien sur Google.',
      etapes: ['Ouvrez votre-domaine.fr/robots.txt et repérez les règles Disallow qui visent les robots des IA.', 'Autorisez explicitement les robots que vous acceptez, en gardant fermées les zones privées.', 'Déclarez l’adresse de votre sitemap à la fin du fichier.'],
      code: 'User-agent: GPTBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: https://www.votre-domaine.fr/sitemap.xml' },
    { motif: /llms/i, titre: 'Publier un fichier llms.txt', definition: 'Le fichier llms.txt est un texte simple, placé à la racine du site, qui présente votre entreprise et la liste de vos pages les plus utiles, à l’intention des IA conversationnelles (LLM signifie « grand modèle de langage », la technologie de ChatGPT ou de Gemini). C’est l’équivalent d’un sommaire écrit pour elles.', impact: 1, effort: 1,
      pourquoi: 'Le fichier llms.txt est une convention récente, encore peu exploitée, qui présente en Markdown vos pages essentielles aux modèles de langage. Il coûte peu et prépare le terrain.',
      etapes: ['Créez un fichier llms.txt à la racine du site.', 'Présentez l’entreprise en une phrase, puis listez vos pages de référence avec une ligne de description chacune.', 'Mettez-le à jour quand vous publiez une page importante.'],
      code: '# Votre entreprise\n> Ce que vous faites, pour qui, en une phrase.\n\n## Pages essentielles\n- [Offre](https://www.votre-domaine.fr/offre) : ce que couvre l’offre\n- [Tarifs](https://www.votre-domaine.fr/tarifs) : prix publics\n- [FAQ](https://www.votre-domaine.fr/faq) : réponses aux questions courantes' },
    { motif: /faq/i, titre: 'Baliser les questions fréquentes (FAQPage)', definition: 'Le balisage FAQPage est un petit bloc de code invisible pour le visiteur qui signale aux moteurs : « voici une liste de questions et leurs réponses ». Il s’ajoute à une foire aux questions déjà affichée sur la page.', impact: 2, effort: 1,
      pourquoi: 'Des questions et réponses balisées sont faciles à extraire : les moteurs de réponse y trouvent des passages courts, autonomes et directement citables.',
      etapes: ['Rédigez 3 à 5 questions telles que vos clients les posent, avec des réponses de 2 à 4 phrases.', 'Affichez-les sur la page, puis ajoutez le balisage FAQPage en JSON-LD.', 'Vérifiez le résultat avec le test des résultats enrichis, un outil gratuit de Google qui contrôle ce code.'],
      code: '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "FAQPage",\n  "mainEntity": [{\n    "@type": "Question",\n    "name": "Combien coûte votre service ?",\n    "acceptedAnswer": { "@type": "Answer", "text": "Réponse en 2 à 4 phrases." }\n  }]\n}\n</script>' },
    { motif: /organi[sz]ation|entit[ée]|logo|sameas/i, titre: 'Déclarer votre entreprise (Organization)', definition: 'Le balisage Organization est une fiche d’identité de votre entreprise, écrite en code invisible pour le visiteur : nom, logo, site, profils officiels. Les moteurs s’en servent pour savoir qui publie la page.', impact: 2, effort: 1,
      pourquoi: 'Le balisage Organization relie votre site à une entité identifiable : nom, logo, profils officiels. Les IA s’en servent pour savoir qui parle et pour éviter de vous confondre avec un homonyme.',
      etapes: ['Ajoutez un bloc JSON-LD Organization sur la page d’accueil.', 'Renseignez le nom légal, le logo, l’adresse du site et vos profils officiels (sameAs).', 'Gardez exactement les mêmes informations partout (site, LinkedIn, annuaires).'],
      code: '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "Organization",\n  "name": "Votre entreprise",\n  "url": "https://www.votre-domaine.fr",\n  "logo": "https://www.votre-domaine.fr/logo.png",\n  "sameAs": ["https://www.linkedin.com/company/votre-entreprise"]\n}\n</script>' },
    { motif: /auteur|author|date|publi|article|e-?e-?a-?t/i, titre: 'Signer et dater le contenu', definition: 'Il s’agit d’afficher clairement qui a écrit la page et quand elle a été mise à jour, puis de répéter ces informations dans un code invisible (balisage Article) que lisent les moteurs.', impact: 2, effort: 1,
      pourquoi: 'Un auteur identifié et une date de mise à jour aident Google à juger l’expertise (critères E-E-A-T) et permettent aux IA de privilégier une information récente.',
      etapes: ['Affichez l’auteur et la date de mise à jour près du titre.', 'Ajoutez un balisage Article avec author, datePublished et dateModified.', 'Reliez l’auteur à une page qui présente son expérience.'],
      code: '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "Article",\n  "headline": "Titre de la page",\n  "author": { "@type": "Person", "name": "Prénom Nom" },\n  "datePublished": "2026-01-15",\n  "dateModified": "2026-12-01"\n}\n</script>' },
    { motif: /json-?ld|donn[ée]es structur|schema|balisage/i, titre: 'Ajouter des données structurées (JSON-LD)', definition: 'Les données structurées sont des informations ajoutées dans le code de la page, invisibles pour le visiteur, qui décrivent son contenu dans un format standard compris par Google et les IA : « ceci est une entreprise », « ceci est un produit à tel prix », « ceci est un article écrit par telle personne ». JSON-LD est le format recommandé par Google pour les écrire.', impact: 3, effort: 2,
      pourquoi: 'Les données structurées décrivent sans ambiguïté ce que contient la page : entreprise, produit, article, questions. Google les utilise pour ses résultats enrichis, les IA pour comprendre et citer.',
      etapes: ['Choisissez le type qui correspond à la page : Organization, Product, Article, FAQPage, BreadcrumbList.', 'Faites ajouter le bloc de code dans la partie <head> de la page (votre CMS ou une extension SEO le permet souvent sans développeur).', 'Vérifiez-le avec le test des résultats enrichis, un outil gratuit de Google qui contrôle ce code.'],
      code: '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebPage",\n  "name": "Titre de la page",\n  "description": "Ce que la page apporte, en une phrase."\n}\n</script>' },
    { motif: /sitemap/i, titre: 'Publier et déclarer un sitemap XML', definition: 'Le sitemap (plan du site) est un fichier qui liste toutes les pages que vous voulez voir explorées, avec leur date de mise à jour. Les robots s’en servent comme d’un inventaire pour ne rien oublier.', impact: 2, effort: 1,
      pourquoi: 'Le sitemap liste les pages à explorer et leur date de mise à jour : les robots découvrent plus vite vos contenus récents.',
      etapes: ['Générez un fichier sitemap.xml : la plupart des CMS le font automatiquement, ou avec une extension SEO.', 'Déclarez-le dans robots.txt et dans la Search Console.', 'N’y laissez que des pages indexables, sans redirection ni erreur.'],
      code: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://www.votre-domaine.fr/</loc>\n    <lastmod>2026-12-01</lastmod>\n  </url>\n</urlset>' },
    { motif: /canoni/i, titre: 'Déclarer une adresse canonique', definition: 'Une même page est souvent accessible par plusieurs adresses (avec ou sans « www », avec des paramètres de suivi…). La balise canonique, invisible pour le visiteur, indique aux moteurs laquelle est l’adresse officielle.', impact: 2, effort: 1,
      pourquoi: 'La balise canonique indique la version de référence d’une page. Sans elle, des doublons (paramètres, http/https, avec ou sans www) diluent les signaux de la page.',
      etapes: ['Ajoutez dans le code de chaque page une balise canonique avec l’adresse complète de la page.', 'Faites-la pointer vers l’adresse finale, en HTTPS, sans paramètre.', 'Vérifiez qu’elle correspond à l’adresse déclarée dans le sitemap.'],
      code: '<link rel="canonical" href="https://www.votre-domaine.fr/page/">' },
    { motif: /open ?graph|og:|partage|twitter/i, titre: 'Compléter les balises de partage (Open Graph)', definition: 'Les balises Open Graph sont des lignes de code invisibles qui choisissent le titre, le texte et l’image affichés quand quelqu’un partage votre page sur LinkedIn, Facebook ou dans une messagerie.', impact: 1, effort: 1,
      pourquoi: 'Les balises Open Graph contrôlent le titre, la description et l’image affichés quand la page est partagée sur LinkedIn ou dans une messagerie : elles servent la notoriété plus que le classement.',
      etapes: ['Ajoutez og:title, og:description, og:image et og:url.', 'Utilisez une image de 1200 × 630 pixels au moins.', 'Testez l’aperçu avec l’inspecteur de publication de LinkedIn.'],
      code: '<meta property="og:title" content="Titre de la page">\n<meta property="og:description" content="Ce que la page apporte.">\n<meta property="og:image" content="https://www.votre-domaine.fr/partage.jpg">\n<meta property="og:url" content="https://www.votre-domaine.fr/page/">' },
    { motif: /meta ?desc|description/i, titre: 'Rédiger une meta description', definition: 'La meta description est le court texte de présentation que Google affiche souvent sous le titre de votre page dans ses résultats. Elle est écrite dans le code de la page et n’apparaît pas sur la page elle-même.', impact: 2, effort: 1,
      pourquoi: 'La meta description résume la page dans les résultats de recherche. Elle ne fait pas classer la page, mais elle donne envie de cliquer et sert souvent de résumé aux outils qui lisent la page.',
      etapes: ['Écrivez 140 à 160 caractères qui disent ce que le lecteur va trouver.', 'Placez-y la requête principale et un bénéfice concret.', 'Rédigez une description différente pour chaque page.'],
      code: '<meta name="description" content="Ce que la page apporte, pour qui, avec un bénéfice concret, en 140 à 160 caractères.">' },
    { motif: /\btitle\b|balise titre|titre de la page|<title>/i, titre: 'Soigner la balise title', definition: 'La balise title est le titre officiel de la page, écrit dans son code. C’est lui qui s’affiche dans l’onglet du navigateur et, en bleu, dans les résultats de Google. Il peut être différent du grand titre visible sur la page.', impact: 3, effort: 1,
      pourquoi: 'Le title reste le signal le plus direct sur le sujet de la page, pour Google comme pour les IA qui résument les résultats.',
      etapes: ['Placez la requête principale au début.', 'Restez sous 60 caractères pour éviter la coupure.', 'Ajoutez le bénéfice ou la donnée attendue, puis la marque s’il reste la place.'],
      code: '<title>Requête principale : bénéfice concret | Marque</title>' },
    { motif: /\bh1\b|titre principal/i, titre: 'Donner à la page un seul titre H1 clair', definition: 'Le H1 est le titre principal visible sur la page, en général le plus grand. Dans le code, les titres sont numérotés de H1 (le plus important) à H6 ; une page ne devrait avoir qu’un seul H1.', impact: 2, effort: 1,
      pourquoi: 'Le H1 annonce le sujet de la page. Un H1 absent, multiple ou vague rend la page plus difficile à comprendre et à résumer.',
      etapes: ['Gardez un seul H1 par page.', 'Formulez-le comme la promesse de la page, avec la requête principale.', 'Hiérarchisez ensuite les parties en H2, puis en H3.'],
      code: '<h1>Requête principale : ce que la page permet de faire</h1>' },
    { motif: /\bh2\b|\bhn\b|hi[ée]rarch|intertitre|structure des titres|titres/i, titre: 'Structurer la page en parties (H2, H3)', definition: 'Les H2 et H3 sont les intertitres de la page : ils découpent le texte en parties et en sous-parties, comme les titres de chapitres d’un livre. Les moteurs s’en servent pour comprendre de quoi parle chaque partie.', impact: 2, effort: 2,
      pourquoi: 'Les moteurs de réponse découpent les pages en passages. Des intertitres explicites, dont certains formulés comme des questions, rendent chaque passage autonome et citable.',
      etapes: ['Découpez le contenu en parties H2 de 150 à 300 mots.', 'Formulez au moins deux intertitres comme les questions de vos clients.', 'Commencez chaque partie par la réponse, en deux ou trois phrases.'],
      code: '<h2>Combien coûte … ?</h2>\n<p>Réponse directe en deux phrases, puis le détail.</p>' },
    { motif: /\balt\b|images?/i, titre: 'Décrire les images (attribut alt)', definition: 'L’attribut alt est une courte description de chaque image, écrite dans le code. Elle est lue par les robots, qui ne voient pas les images, et par les logiciels qui lisent les pages à voix haute pour les personnes malvoyantes.', impact: 1, effort: 1,
      pourquoi: 'Le texte alternatif rend les images compréhensibles par les robots et accessibles aux personnes malvoyantes.',
      etapes: ['Ajoutez un alt descriptif à chaque image porteuse de sens.', 'Laissez un alt vide aux images purement décoratives.', 'Décrivez ce que montre l’image, sans empiler de mots-clés.'],
      code: '<img src="tableau-de-bord.png" alt="Tableau de bord affichant le taux de conversion par canal" width="1200" height="675">' },
    { motif: /\blang\b|langue/i, titre: 'Déclarer la langue de la page', definition: 'L’attribut lang est une mention dans le code de la page qui indique dans quelle langue elle est écrite (par exemple fr pour le français).', impact: 1, effort: 1,
      pourquoi: 'L’attribut lang indique la langue du contenu : les robots servent alors la bonne version aux bons utilisateurs.',
      etapes: ['Ajoutez lang="fr" sur la balise <html>.', 'Pour un site en plusieurs langues, reliez les versions entre elles avec la balise hreflang.', 'Vérifiez que chaque version linguistique a sa propre adresse.'],
      code: '<html lang="fr">' },
    { motif: /viewport|mobile|responsive/i, titre: 'Adapter la page au mobile', definition: 'Une page adaptée au mobile s’affiche correctement sur un téléphone, sans zoom ni défilement de côté. La balise viewport, dans le code, demande au téléphone d’adapter la page à la largeur de son écran.', impact: 2, effort: 2,
      pourquoi: 'Google explore et classe d’abord la version mobile des pages. Une page mal affichée sur téléphone perd en visibilité.',
      etapes: ['Ajoutez la balise viewport dans le <head>.', 'Vérifiez qu’aucun élément ne déborde en largeur sur un écran de 390 pixels.', 'Testez les pages clés sur un vrai téléphone.'],
      code: '<meta name="viewport" content="width=device-width, initial-scale=1">' },
    { motif: /noindex|index(able|ation)/i, titre: 'Rendre la page indexable', definition: 'Une page indexable est une page que Google a le droit d’enregistrer dans son index, c’est-à-dire la base dans laquelle il cherche ses résultats. Une consigne noindex, dans le code ou envoyée par le serveur, lui interdit de l’enregistrer : la page n’apparaît alors jamais dans les résultats.', impact: 3, effort: 1,
      pourquoi: 'Une balise noindex ou un en-tête X-Robots-Tag empêche la page d’apparaître dans Google et la rend invisible pour les moteurs de réponse qui s’appuient sur l’index.',
      etapes: ['Retirez la balise meta robots noindex si la page doit être trouvée.', 'Demandez à la personne qui gère le serveur de vérifier qu’aucun réglage X-Robots-Tag: noindex n’est envoyé.', 'Demandez l’indexation dans la Search Console.'],
      code: '<meta name="robots" content="index, follow">' },
    { motif: /contenu|texte|mots|longueur/i, titre: 'Étoffer le contenu de la page', definition: 'Il s’agit du texte réellement lisible sur la page. Une page qui contient peu de texte, ou un texte très général, donne peu d’informations précises que Google et les IA pourraient reprendre.', impact: 2, effort: 3,
      pourquoi: 'Une page trop mince donne peu de matière à citer. Les moteurs de réponse reprennent des passages précis, sourcés et autonomes.',
      etapes: ['Répondez aux 3 à 5 questions que se pose votre acheteur sur ce sujet.', 'Ajoutez des chiffres datés et sourcés, des exemples et des étapes.', 'Définissez le sujet en une phrase dès le début de la page.'],
      code: null },
    { motif: /vitesse|perf|temps de chargement|poids|lcp|core web/i, titre: 'Alléger et accélérer la page', definition: 'La vitesse d’une page, c’est le temps qu’elle met à s’afficher et à devenir utilisable. Elle dépend surtout du poids des images, des vidéos et des scripts (programmes) chargés.', impact: 2, effort: 2,
      pourquoi: 'Une page lente est moins explorée et moins appréciée des visiteurs. Les robots disposent d’un temps limité pour lire chaque site.',
      etapes: ['Compressez les images et enregistrez-les en WebP ou AVIF, des formats plus légers que le JPEG.', 'Faites charger en dernier les programmes non essentiels (fenêtre de discussion, outils de suivi…).', 'Mesurez la vitesse avant et après avec PageSpeed Insights, un outil gratuit de Google.'],
      code: '<img src="visuel.webp" loading="lazy" width="800" height="450" alt="…">\n<script src="outil.js" defer></script>' }
  ];
  var FICHE_DEFAUT = { titre: null, impact: 2, effort: 2, definition: null,
    pourquoi: 'Ce point fait partie des signaux que Google et les moteurs de réponse utilisent pour comprendre, classer et citer une page.',
    etapes: ['Relisez le constat ci-dessus et identifiez l’élément de la page concerné.', 'Corrigez-le sur cette page, puis sur les modèles de pages qui la produisent.', 'Relancez l’audit pour vérifier la correction.'],
    code: null };

  function sansHtml(s) { var d = document.createElement('div'); d.innerHTML = String(s == null ? '' : s).replace(/<(?!\/?(?:a|b|br|code|em|i|li|p|small|span|strong|sub|sup|ul)\b)/gi, '&lt;'); /* « Balise <title> » reste du texte */ return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  function fiche(check) {
    var t = sansHtml(check.label) + ' ' + sansHtml(check.detail);
    for (var i = 0; i < FICHES.length; i++) if (FICHES[i].motif.test(sansHtml(check.label))) return FICHES[i];
    for (var j = 0; j < FICHES.length; j++) if (FICHES[j].motif.test(t)) return FICHES[j];
    return FICHE_DEFAUT;
  }
  var LEXIQUE = [
    { m: /moteurs? de r[ée]ponse/i, t: 'Moteur de réponse IA', d: 'Outil qui répond directement à une question en rédigeant une réponse, au lieu d’afficher une liste de liens : ChatGPT, Perplexity, Gemini ou les réponses IA de Google. Il cite parfois les pages dont il s’est servi.' },
    { m: /robots?/i, t: 'Robot d’exploration', d: 'Programme qui parcourt automatiquement les sites pour lire leurs pages : celui de Google pour son moteur de recherche, ceux des IA pour nourrir leurs réponses.' },
    { m: /balis|<head>|code/i, t: 'Code de la page (HTML) et balise', d: 'Chaque page web est écrite dans un langage appelé HTML, que le navigateur transforme en page lisible. Une balise est une instruction de ce code, entre chevrons, comme <title> ou <h1>. La partie <head> regroupe les informations destinées aux navigateurs et aux moteurs, invisibles pour le visiteur.' },
    { m: /index/i, t: 'Index', d: 'Immense base de données dans laquelle Google enregistre les pages qu’il a lues. Une page absente de l’index ne peut pas apparaître dans ses résultats.' },
    { m: /search console/i, t: 'Search Console', d: 'Outil gratuit de Google qui montre comment il voit votre site : pages enregistrées, erreurs, requêtes qui vous amènent des visiteurs. Il permet aussi de lui signaler une page à relire.' },
    { m: /redirection 301|301/i, t: 'Redirection 301', d: 'Réglage qui envoie automatiquement le visiteur et les robots d’une ancienne adresse vers la nouvelle, et indique que le changement est définitif.' },
    { m: /requ[êe]te/i, t: 'Requête', d: 'Les mots qu’un internaute tape dans Google, ou la question qu’il pose à une IA.' },
    { m: /e-e-a-t/i, t: 'E-E-A-T', d: 'Critères de qualité de Google : expérience, expertise, autorité et fiabilité de l’auteur et du site.' },
    { m: /cms/i, t: 'CMS', d: 'Logiciel qui sert à gérer le site sans coder : WordPress, Webflow, Shopify…' }
  ];
  var NIV = ['', 'Faible', 'Moyen', 'Élevé'];
  var EFF = ['', 'Rapide', 'Moyen', 'Important'];

  /* ── Éléments graphiques ── */
  function anneau(score, taille, epais, couleur, fond) {
    var cx = taille / 2, r = (taille - epais) / 2, pts = [], n = Math.max(2, Math.round(120 * score / 100));
    for (var i = 0; i <= n; i++) {
      var a = -Math.PI / 2 + 2 * Math.PI * (score / 100) * (i / n);
      pts.push({ x: cx + r * Math.cos(a), y: cx + r * Math.sin(a) });
    }
    var c = [{ type: 'ellipse', x: cx, y: cx, r1: r, r2: r, lineWidth: epais, lineColor: fond }];
    if (score > 0) c.push({ type: 'polyline', points: pts, lineWidth: epais, lineColor: couleur, lineCap: 'round' });
    return c;
  }
  function pastille(txt, fond, coul) {
    return { table: { body: [[{ text: txt, color: coul, fontSize: 7.5, bold: true, characterSpacing: 0.6, margin: [6, 2, 6, 1] }]] },
      layout: { fillColor: function () { return fond; }, hLineWidth: function () { return 0; }, vLineWidth: function () { return 0; }, paddingLeft: function () { return 0; }, paddingRight: function () { return 0; }, paddingTop: function () { return 0; }, paddingBottom: function () { return 0; } } };
  }
  function encadre(contenu, fond, bord, marge) {
    return { table: { widths: ['*'], body: [[{ stack: contenu, margin: marge || [16, 14, 16, 14] }]] },
      layout: { fillColor: function () { return fond === '#fff' ? null : fond; }, hLineWidth: function () { return bord ? 0.8 : 0; }, vLineWidth: function () { return bord ? 0.8 : 0; }, hLineColor: function () { return bord; }, vLineColor: function () { return bord; }, paddingLeft: function () { return 0; }, paddingRight: function () { return 0; }, paddingTop: function () { return 0; }, paddingBottom: function () { return 0; } } };
  }
  function titrePartie(num, txt) {
    return { margin: [0, 6, 0, 14], columns: [
      { width: 'auto', stack: [{ canvas: [{ type: 'rect', x: 0, y: 0, w: 26, h: 26, r: 6, color: C.bleu }] }, { text: num, color: '#fff', bold: true, fontSize: 11, alignment: 'center', width: 26, relativePosition: { x: 0, y: -21 } }] },
      { width: '*', text: txt, fontSize: 18, bold: true, color: C.nuit, margin: [10, 3, 0, 0] }] };
  }
  function couleurScore(s) { return s >= 70 ? C.vert : (s >= 40 ? C.orange : C.rouge); }
  function libelleScore(s) { return s >= 70 ? 'Bonne préparation IA' : (s >= 40 ? 'Préparation IA partielle' : 'Préparation IA à renforcer'); }
  function lectureScore(s) {
    if (s >= 70) return 'Les fondations sont en place : Google et les moteurs de réponse peuvent lire et comprendre l’essentiel de la page. Les points restants sont des gains de précision, à traiter dans l’ordre ci-dessous.';
    if (s >= 40) return 'La page est lisible, mais plusieurs signaux manquent pour que les moteurs de réponse la comprennent sans ambiguïté et la citent. Les premières corrections du plan d’action sont rapides et à fort effet.';
    return 'Plusieurs signaux de base manquent : en l’état, la page a peu de chances d’être reprise par les moteurs de réponse. Commencez par les corrections d’impact élevé, la plupart prennent moins d’une heure.';
  }

  function construire(d) {
    var checks = (d.checks || []).map(function (c) { return { label: sansHtml(c.label), detail: sansHtml(c.detail), passed: c.passed }; });
    var aCorriger = checks.filter(function (c) { return c.passed === false; })
      .map(function (c) { var f = fiche(c); return { c: c, f: f }; })
      .sort(function (a, b) { return (b.f.impact - a.f.impact) || (a.f.effort - b.f.effort); });
    var valides = checks.filter(function (c) { return c.passed === true; });
    var sansObjet = checks.filter(function (c) { return c.passed === null; });
    var score = Math.max(0, Math.min(100, Math.round(Number(d.score) || 0)));
    var date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    var url = sansHtml(d.url || '');
    var prenom = sansHtml(d.prenom || '');
    var sc = couleurScore(score);

    var contenu = [];

    /* Page de garde */
    contenu.push(
      { columns: [
        { width: 'auto', stack: [{ canvas: [{ type: 'rect', x: 0, y: 0, w: 34, h: 34, r: 7, color: C.bleu }] }, { text: 'TRD', color: '#fff', bold: true, fontSize: 11, width: 34, alignment: 'center', relativePosition: { x: 0, y: -24 } }] },
        { width: '*', stack: [{ text: 'TechRepair Content', color: '#fff', bold: true, fontSize: 12 }, { text: 'Contenus SEO et visibilité dans les IA', color: '#93C5FD', fontSize: 8.5 }], margin: [10, 3, 0, 0] }
      ] },
      { text: 'RAPPORT', color: C.orange, bold: true, fontSize: 10, characterSpacing: 3, margin: [0, 120, 0, 10] },
      { text: 'Préparation de votre page aux moteurs de réponse IA', color: '#fff', bold: true, fontSize: 30, lineHeight: 1.08, margin: [0, 0, 60, 14] },
      { text: 'Ce que Google, ChatGPT, Perplexity et Gemini voient de la page analysée, et les corrections à faire, dans l’ordre.', color: '#CBD5E1', fontSize: 12, lineHeight: 1.35, margin: [0, 0, 90, 46] },
      { columns: [
        { width: 140, stack: [{ canvas: anneau(score, 130, 12, sc, '#24315A') }, { text: score + ' %', color: '#fff', bold: true, fontSize: 28, alignment: 'center', width: 130, relativePosition: { x: 0, y: -86 } }, { text: 'SCORE', color: '#93C5FD', bold: true, fontSize: 7.5, characterSpacing: 2, alignment: 'center', width: 130, relativePosition: { x: 0, y: -58 } }] },
        { width: '*', margin: [22, 18, 0, 0], stack: [
          { text: libelleScore(score), color: '#fff', bold: true, fontSize: 16, margin: [0, 0, 0, 8] },
          { text: valides.length + ' point' + (valides.length > 1 ? 's' : '') + ' validé' + (valides.length > 1 ? 's' : '') + '   ·   ' + aCorriger.length + ' à corriger' + (sansObjet.length ? '   ·   ' + sansObjet.length + ' sans objet' : ''), color: '#CBD5E1', fontSize: 10.5 }
        ] }
      ] },
      { margin: [0, 80, 0, 0], table: { widths: ['*', '*', '*'], body: [[
        { stack: [{ text: 'PAGE ANALYSÉE', color: '#93C5FD', fontSize: 7.5, bold: true, characterSpacing: 1.5 }, { text: url, color: '#fff', fontSize: 9.5, margin: [0, 4, 0, 0] }] },
        { stack: [{ text: 'PRÉPARÉ POUR', color: '#93C5FD', fontSize: 7.5, bold: true, characterSpacing: 1.5 }, { text: prenom || 'Vous', color: '#fff', fontSize: 9.5, margin: [0, 4, 0, 0] }] },
        { stack: [{ text: 'DATE', color: '#93C5FD', fontSize: 7.5, bold: true, characterSpacing: 1.5 }, { text: date, color: '#fff', fontSize: 9.5, margin: [0, 4, 0, 0] }] }
      ]] }, layout: { hLineWidth: function (i) { return i === 0 ? 0.8 : 0; }, vLineWidth: function () { return 0; }, hLineColor: function () { return '#34436E'; }, paddingTop: function () { return 12; }, paddingLeft: function () { return 0; } } },
      { text: '', pageBreak: 'after' }
    );

    /* 1. Synthèse */
    var boites = [
      { v: score + ' %', l: 'Score de préparation IA', c: sc, f: '#fff' },
      { v: String(aCorriger.length), l: 'Point' + (aCorriger.length > 1 ? 's' : '') + ' à corriger', c: aCorriger.length ? C.orange : C.vert, f: '#fff' },
      { v: String(valides.length), l: 'Point' + (valides.length > 1 ? 's' : '') + ' validé' + (valides.length > 1 ? 's' : ''), c: C.vert, f: '#fff' }
    ];
    contenu.push(titrePartie('1', 'Synthèse'));
    contenu.push({ columns: boites.map(function (b) {
      return { width: '*', stack: [encadre([{ text: b.v, fontSize: 24, bold: true, color: b.c }, { text: b.l, fontSize: 9, color: C.gris, margin: [0, 2, 0, 0] }], C.fond, C.bord, [14, 12, 14, 12])] };
    }), columnGap: 10, margin: [0, 0, 0, 16] });
    contenu.push({ text: lectureScore(score), fontSize: 10.5, lineHeight: 1.45, color: C.texte, margin: [0, 0, 0, 18] });

    if (aCorriger.length) {
      var top = aCorriger.slice(0, 3);
      contenu.push(encadre([
        { text: 'VOS PRIORITÉS', color: C.bleu, bold: true, fontSize: 8, characterSpacing: 1.8, margin: [0, 0, 0, 8] }
      ].concat(top.map(function (x, i) {
        return { columns: [{ width: 20, text: String(i + 1), bold: true, color: C.bleu, fontSize: 12 }, { width: '*', stack: [{ text: x.f.titre || x.c.label, bold: true, fontSize: 10.5, color: C.nuit }, { text: 'Impact ' + NIV[x.f.impact].toLowerCase() + ' · effort ' + EFF[x.f.effort].toLowerCase(), fontSize: 8.5, color: C.gris, margin: [0, 1, 0, 0] }] }], margin: [0, 0, 0, 8] };
      })), C.bleuClair, null, [16, 14, 16, 6]));
    } else {
      contenu.push(encadre([{ text: 'Aucun point bloquant', bold: true, color: C.vert, fontSize: 11 }, { text: 'Tous les critères applicables sont validés sur cette page. Étendez la vérification aux autres pages importantes du site.', fontSize: 10, color: C.texte, margin: [0, 4, 0, 0] }], C.vertClair, null));
    }
    contenu.push({ text: 'Comment lire ce rapport', bold: true, fontSize: 11, color: C.nuit, margin: [0, 22, 0, 6] });
    contenu.push({ ul: [
      'Les moteurs de réponse IA sont les outils qui rédigent directement une réponse à une question (ChatGPT, Perplexity, Gemini, réponses IA de Google). Le score mesure si votre page leur donne, ainsi qu’à Google, les informations dont ils ont besoin pour la comprendre et la citer.',
      'L’impact indique ce que la correction peut changer pour votre visibilité ; l’effort, le temps qu’elle demande (rapide : moins d’une heure, en général).',
      'Le plan d’action classe les corrections de l’impact le plus élevé au plus faible, puis de la plus rapide à la plus longue.',
      'Chaque correction commence par expliquer de quoi il s’agit, puis indique ce que l’analyse a relevé sur votre page, pourquoi cela compte et la marche à suivre. Les exemples de code sont à transmettre à la personne qui gère votre site ; les termes techniques sont expliqués à la fin du rapport.',
      'Le diagnostic porte sur la page analysée et sur les signaux techniques de base : il ne mesure ni la qualité éditoriale ni la notoriété du site.'
    ], fontSize: 9.5, lineHeight: 1.4, color: C.texte, markerColor: C.bleu });

    /* 2. Plan d'action */
    if (aCorriger.length) {
      contenu.push({ text: '', pageBreak: 'before' });
      contenu.push(titrePartie('2', 'Plan d’action'));
      aCorriger.forEach(function (x, i) {
        var f = x.f, bloc = [];
        bloc.push({ text: [{ text: (i + 1) + '.  ', color: C.bleu }, { text: f.titre || x.c.label }], bold: true, fontSize: 12.5, color: C.nuit, margin: [0, 0, 0, 6] });
        bloc.push({ columns: [
          { width: 'auto', stack: [pastille('IMPACT ' + NIV[f.impact].toUpperCase(), f.impact === 3 ? C.rougeClair : (f.impact === 2 ? C.orangeClair : C.bleuClair), f.impact === 3 ? C.rouge : (f.impact === 2 ? '#C2410C' : C.bleu))] },
          { width: 'auto', stack: [pastille('EFFORT ' + EFF[f.effort].toUpperCase(), '#F1F5F9', C.gris)] },
          { width: '*', text: '' }], columnGap: 6, margin: [0, 0, 0, 10] });
        if (f.definition) bloc.push(encadre([{ text: 'DE QUOI S’AGIT-IL ?', color: C.bleu, bold: true, fontSize: 7.5, characterSpacing: 1.4, margin: [0, 0, 0, 4] }, { text: f.definition, fontSize: 9.5, color: C.texte, lineHeight: 1.35 }], C.bleuClair, null, [12, 9, 12, 9]));
        if (f.definition) bloc.push({ text: '', margin: [0, 0, 0, 8] });
        bloc.push({ text: [{ text: 'Ce que l’analyse a relevé sur votre page  ', bold: true, color: C.nuit }, { text: x.c.detail || x.c.label }], fontSize: 9.5, color: C.texte, lineHeight: 1.35, margin: [0, 0, 0, 6] });
        bloc.push({ text: [{ text: 'Pourquoi c’est important  ', bold: true, color: C.nuit }, { text: f.pourquoi }], fontSize: 9.5, color: C.texte, lineHeight: 1.35, margin: [0, 0, 0, 6] });
        bloc.push({ text: 'Comment corriger (à transmettre à la personne qui gère votre site si besoin)', bold: true, color: C.nuit, fontSize: 9.5, margin: [0, 0, 0, 3] });
        bloc.push({ ol: f.etapes.slice(), /* copie : pdfmake modifie la liste, ce qui faisait échouer le rapport suivant */ fontSize: 9.5, color: C.texte, lineHeight: 1.35, markerColor: C.bleu, margin: [0, 0, 0, f.code ? 8 : 0] });
        if (f.code) bloc.push({ unbreakable: true, stack: [encadre([{ text: f.code, font: 'Mono', fontSize: 7.6, color: '#E2E8F0', lineHeight: 1.3, preserveLeadingSpaces: true }], C.nuit, null, [12, 10, 12, 10])] });
        contenu.push({ margin: [0, 0, 0, 14], stack: [encadre(bloc, '#fff', C.bord)] });
      });
    }

    /* 3. Ce qui fonctionne déjà / sans objet */
    var num = aCorriger.length ? '3' : '2';
    if (valides.length || sansObjet.length) {
      contenu.push({ text: '', pageBreak: 'before' });
      contenu.push(titrePartie(num, 'Ce qui fonctionne déjà'));
      if (valides.length) {
        contenu.push({ table: { widths: [44, '*'], body: valides.map(function (c) {
          return [pastille('VALIDÉ', C.vertClair, C.vert), { stack: [{ text: c.label, bold: true, fontSize: 9.5, color: C.nuit }, c.detail ? { text: c.detail, fontSize: 8.8, color: C.gris, margin: [0, 1, 0, 0] } : ''] }];
        }) }, layout: { hLineWidth: function (i, n) { return i === 0 || i === n.table.body.length ? 0 : 0.6; }, vLineWidth: function () { return 0; }, hLineColor: function () { return C.bord; }, paddingTop: function () { return 7; }, paddingBottom: function () { return 7; } }, margin: [0, 0, 0, 14] });
      } else {
        contenu.push({ text: 'Aucun point validé pour l’instant : le plan d’action ci-dessus indique par où commencer.', fontSize: 10, color: C.texte, margin: [0, 0, 0, 14] });
      }
      if (sansObjet.length) {
        contenu.push({ text: 'Points sans objet pour cette page', bold: true, fontSize: 11, color: C.nuit, margin: [0, 6, 0, 6] });
        contenu.push({ ul: sansObjet.map(function (c) { return c.label + (c.detail ? ' : ' + c.detail : ''); }), fontSize: 9, color: C.gris, lineHeight: 1.35, markerColor: C.gris });
      }
    }

    /* Lexique : seuls les termes présents dans le rapport */
    var texteRapport = JSON.stringify(contenu);
    var termes = LEXIQUE.filter(function (l) { return l.m.test(texteRapport); });
    if (termes.length) {
      contenu.push({ text: '', pageBreak: 'before' });
      contenu.push(titrePartie(String(Number(num) + (valides.length || sansObjet.length ? 1 : 0)), 'Les mots du rapport'));
      contenu.push({ text: 'Les termes techniques employés dans ce rapport, expliqués simplement.', fontSize: 10, color: C.gris, margin: [0, 0, 0, 12] });
      contenu.push({ table: { widths: [130, '*'], body: termes.map(function (l) { return [{ text: l.t, bold: true, fontSize: 9.5, color: C.nuit }, { text: l.d, fontSize: 9.5, color: C.texte, lineHeight: 1.35 }]; }) },
        layout: { hLineWidth: function (i, n) { return i === 0 || i === n.table.body.length ? 0 : 0.6; }, vLineWidth: function () { return 0; }, hLineColor: function () { return C.bord; }, paddingTop: function () { return 8; }, paddingBottom: function () { return 8; } } });
    }

    /* Suite */
    contenu.push({ unbreakable: true, margin: [0, 26, 0, 0], stack: [encadre([
      { text: 'ET MAINTENANT ?', color: C.orange, bold: true, fontSize: 8, characterSpacing: 1.8, margin: [0, 0, 0, 8] },
      { text: 'Passer de la page analysée à tout le site', color: '#fff', bold: true, fontSize: 15, margin: [0, 0, 0, 8] },
      { text: 'Ce rapport couvre les signaux techniques de base d’une page. Un audit complet examine l’ensemble du site : contenus, requêtes visées, citations de votre marque par les IA et plan d’action chiffré.', color: '#CBD5E1', fontSize: 10, lineHeight: 1.4, margin: [0, 0, 0, 12] },
      { text: 'Demander un audit complet', link: SITE + '/devis', color: '#fff', bold: true, fontSize: 10.5, decoration: 'underline' },
      { text: 'contact@techrepaircontent.com   ·   techrepaircontent.com', color: '#93C5FD', fontSize: 8.5, margin: [0, 10, 0, 0] }
    ], C.nuit, null, [22, 20, 22, 20])] });
    contenu.push({ text: 'Rapport généré automatiquement le ' + date + ' à partir de l’analyse de ' + url + '. Les résultats sont indicatifs et dépendent de la page telle qu’elle était servie au moment de l’analyse.', fontSize: 7.5, color: C.gris, margin: [0, 12, 0, 0], lineHeight: 1.3 });

    return {
      pageSize: 'A4', pageMargins: [48, 64, 48, 56],
      info: { title: 'Rapport de préparation IA – ' + url, author: 'TechRepair Content', subject: 'Rapport de préparation aux moteurs de réponse IA' },
      defaultStyle: { font: 'Manrope', fontSize: 10, color: C.texte },
      background: function (page) {
        if (page === 1) return { canvas: [{ type: 'rect', x: 0, y: 0, w: 595.28, h: 841.89, color: C.nuit }, { type: 'rect', x: 0, y: 0, w: 595.28, h: 5, color: C.orange }] };
        return { canvas: [{ type: 'rect', x: 0, y: 0, w: 595.28, h: 4, color: C.bleu }] };
      },
      header: function (page) {
        if (page === 1) return null;
        return { margin: [48, 24, 48, 0], columns: [
          { text: [{ text: 'TechRepair Content', bold: true, color: C.nuit }, { text: '   ·   Rapport de préparation IA', color: C.gris }], fontSize: 8 },
          { text: url, fontSize: 8, color: C.gris, alignment: 'right' }] };
      },
      footer: function (page, total) {
        if (page === 1) return null;
        return { margin: [48, 16, 48, 0], columns: [
          { text: 'techrepaircontent.com', link: SITE, fontSize: 8, color: C.bleu },
          { text: 'Page ' + page + ' sur ' + total, fontSize: 8, color: C.gris, alignment: 'right' }] };
      },
      content: contenu
    };
  }

  /* ── Chargement à la demande ── */
  var BASE = (function () { var s = document.currentScript; return s ? s.src.replace(/[^/]*$/, '') : '/js/rapport/'; })();
  var chargement = null;
  function charger(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.charset = 'utf-8'; s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  function pret() {
    if (!chargement) {
      chargement = (window.pdfMake ? Promise.resolve() : charger(BASE + 'pdfmake.min.js'))
        .then(function () { return window.RAPPORT_VFS ? null : charger(BASE + 'polices-rapport.js'); })
        .then(function () {
          window.pdfMake.vfs = window.RAPPORT_VFS;
          window.pdfMake.fonts = {
            Manrope: { normal: 'Manrope-400.ttf', bold: 'Manrope-800.ttf', italics: 'Manrope-400.ttf', bolditalics: 'Manrope-800.ttf' },
            Mono: { normal: 'JetBrainsMono-400.ttf', bold: 'JetBrainsMono-400.ttf', italics: 'JetBrainsMono-400.ttf', bolditalics: 'JetBrainsMono-400.ttf' }
          };
        });
    }
    return chargement;
  }
  function nomFichier(url) {
    var h = ''; try { h = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { h = 'site'; }
    return 'Rapport preparation IA - ' + h.replace(/[^a-z0-9.-]/gi, '') + '.pdf';
  }

  window.RapportAuditIA = {
    precharger: function () { return pret(); },
    document: construire,
    /* Crée le PDF et renvoie { url, nom } : url est une adresse locale (blob) à mettre sur un lien <a download> */
    creer: function (donnees) {
      return pret().then(function () {
        return new Promise(function (ok, ko) {
          try { window.pdfMake.createPdf(construire(donnees)).getBlob(function (blob) { ok({ url: URL.createObjectURL(blob), nom: nomFichier(donnees.url) }); }); }
          catch (e) { ko(e); }
        });
      });
    },
    telecharger: function (donnees) {
      return this.creer(donnees).then(function (f) {
        var a = document.createElement('a'); a.href = f.url; a.download = f.nom; document.body.appendChild(a); a.click(); a.remove(); return f;
      });
    }
  };
})();
