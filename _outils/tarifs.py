#!/usr/bin/env python3
"""
tarifs.py — Diffuse les prix de _outils/tarifs.json (source unique) sur tout le site.

    python3 _outils/tarifs.py             réécrit les zones de prix
    python3 _outils/tarifs.py --verifier  n'écrit rien ; sort 1 si une page n'est pas à jour

Zones réécrites (repérées par <!-- tarifs:NOM --> … <!-- /tarifs:NOM -->) :
  - tarifs.html : la grille (tarifs:grille), la FAQ (tarifs:faq), les données structurées (tarifs:jsonld) ;
  - services.html : l'encadré de chaque service (tarifs:box-ID) et deux réponses de sa FAQ ;
  - service-*.html : la ligne de prix au-dessus du bouton final (tarifs:cta) ;
  - faq.html : la réponse « Combien coûte une prestation ? » (zone tarifs:faq-site + données structurées).
Les pages Agents IA et Visibilité IA gardent leur propre présentation : --verifier contrôle
seulement qu'elles affichent les mêmes montants que tarifs.json (champ « verifier »).
"""
import html
import json
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SITE = "https://www.techrepaircontent.com"
T = json.loads((RACINE / "_outils" / "tarifs.json").read_text(encoding="utf-8"))
SERV = {s["id"]: s for s in T["services"]}
e = html.escape


def lignes_html(s, indent="              "):
    out = []
    for l in s["lignes"]:
        d = f"<small>{e(l['detail'])}</small>" if l.get("detail") else ""
        out.append(f'{indent}<div class="price-row"><span>{e(l["libelle"])}{d}</span><strong>{e(l["prix"])}</strong></div>')
        if l.get("avantages"):
            out.append(avantages_html(l["avantages"], "Vos avantages", indent))
    if s.get("avantages_abonnement"):
        out.append(avantages_html(s["avantages_abonnement"]["liste"], s["avantages_abonnement"]["titre"], indent))
    return "\n".join(out)


def avantages_html(liste, titre, indent):
    items = "".join(f"<li>{e(a)}</li>" for a in liste)
    return f'{indent}<div class="price-perks"><p>{e(titre)}</p><ul>{items}</ul></div>'


def box_services(s):
    return (f'          <div class="serv-prices" aria-label="Tarifs">\n            <h4>Tarifs</h4>\n'
            f'{lignes_html(s)}\n            <p class="price-note">{e(s["note"])} '
            f'<a href="/tarifs#{s["id"]}">Tous nos tarifs</a></p>\n          </div>')


def cta_service(s):
    return (f'      <p style="color:#fff;font-weight:700;margin-top:6px">{e(s["cta"])} · '
            f'<a href="/tarifs#{s["id"]}" style="color:#fff;text-decoration:underline">voir les tarifs</a></p>')


def grille():
    cartes = []
    for s in T["services"]:
        cartes.append(f'''    <article class="tarif-card" id="{s["id"]}">
      <div class="tarif-head"><span class="tarif-ico" aria-hidden="true">{s["icone"]}</span><h2>{e(s["nom"])}</h2></div>
      <p class="tarif-resume">{e(s["resume"])}</p>
      <div class="serv-prices">
{lignes_html(s, "        ")}
        <p class="price-note">{e(s["note"])}</p>
      </div>
      <div class="tarif-actions"><a class="btn-primary" href="/devis">Commander</a><a class="btn-outline" href="{s["page"]}">Voir le service →</a></div>
    </article>''')
    return '  <div class="tarifs-grid">\n' + "\n".join(cartes) + "\n  </div>"


def faq_tarifs():
    items = "\n".join(f'''      <div class="faq-item">
        <button class="faq-q">{e(f["q"])}<span class="faq-arrow">▼</span></button>
        <div class="faq-a"><div class="faq-a-inner">{e(f["r"])}</div></div>
      </div>''' for f in T["faq_tarifs"])
    return f'    <div class="faq-grid">\n{items}\n    </div>'


def jsonld():
    offres = []
    for s in T["services"]:
        for l in s["lignes"]:
            if "valeur" not in l:
                continue
            o = {"@type": "Offer", "name": f'{s["nom"]} : {l["libelle"]}', "price": l["valeur"], "priceCurrency": "EUR",
                 "url": f'{SITE}/tarifs#{s["id"]}'}
            o["priceSpecification"] = {"@type": "UnitPriceSpecification", "price": l["valeur"], "priceCurrency": "EUR",
                                       "valueAddedTaxIncluded": False}
            if l.get("mensuel"):
                o["priceSpecification"]["unitText"] = "MONTH"
            offres.append(o)
    data = [
        {"@context": "https://schema.org", "@type": "OfferCatalog", "name": "Tarifs TechRepair Content",
         "url": f"{SITE}/tarifs", "itemListElement": offres,
         "provider": {"@type": "Organization", "name": "TechRepair Content", "url": SITE}},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": f["q"], "acceptedAnswer": {"@type": "Answer", "text": f["r"]}} for f in T["faq_tarifs"]]},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Accueil", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Tarifs", "item": SITE + "/tarifs"}]},
    ]
    return "\n".join('<script type="application/ld+json">\n' + json.dumps(d, ensure_ascii=False, indent=1) + "\n</script>" for d in data)


def remplacer_zone(texte, nom, contenu):
    motif = re.compile(r"(<!-- tarifs:%s -->\n).*?(\n[ \t]*<!-- /tarifs:%s -->)" % (re.escape(nom), re.escape(nom)), re.S)
    if not motif.search(texte):
        raise SystemExit(f"zone tarifs:{nom} introuvable")
    return motif.sub(lambda m: m.group(1) + contenu + m.group(2), texte, count=1)


def plan():
    """[(fichier, nouveau texte)]"""
    res = []
    p = RACINE / "tarifs.html"; t = p.read_text(encoding="utf-8")
    t = remplacer_zone(t, "grille", grille()); t = remplacer_zone(t, "faq", faq_tarifs()); t = remplacer_zone(t, "jsonld", jsonld())
    res.append((p, t))
    p = RACINE / "services.html"; t = p.read_text(encoding="utf-8")
    for sid in ("articles", "fiches", "livres-blancs", "ia"):
        t = remplacer_zone(t, f"box-{sid}", box_services(SERV[sid]))
    t = remplacer_zone(t, "faq-contrats", e(T["services_faq_contrats"]))
    t = remplacer_zone(t, "faq-revision", e(T["services_faq_revision"]))
    res.append((p, t))
    for sid in ("articles", "fiches", "livres-blancs", "ia"):
        p = RACINE / (SERV[sid]["page"].lstrip("/") + ".html"); t = p.read_text(encoding="utf-8")
        res.append((p, remplacer_zone(t, "cta", cta_service(SERV[sid]))))
    p = RACINE / "faq.html"; t = p.read_text(encoding="utf-8")
    rep = e(T["faq_site"]).replace("la page Tarifs", '<a href="/tarifs">la page Tarifs</a>')
    t = remplacer_zone(t, "faq-site", "    " + rep)
    t = re.sub(r'("name": "Combien coûte une prestation de rédaction SEO \?","acceptedAnswer": \{"@type": "Answer","text": )"[^"]*"',
               lambda m: m.group(1) + json.dumps(T["faq_site"], ensure_ascii=False), t)
    res.append((p, t))
    return res


def main(args):
    erreurs = []
    for p, neuf in plan():
        if p.read_text(encoding="utf-8") != neuf:
            if "--verifier" in args:
                erreurs.append(f"{p.name} n'est pas à jour")
            else:
                p.write_text(neuf, encoding="utf-8"); print(f"mis à jour : {p.name}")
    for s in T["services"]:
        if s.get("verifier"):
            page = (RACINE / (s["page"].lstrip("/") + ".html")).read_text(encoding="utf-8").replace("&nbsp;", " ").replace(" ", " ").replace(" ", " ")
            for montant in s["verifier"]:
                if montant not in page:
                    erreurs.append(f"{s['page']} n'affiche pas « {montant} » (tarifs.json)")
    if erreurs:
        print("\n".join("✗ " + x for x in erreurs)); sys.exit(1)
    print("✓ prix à jour partout")


if __name__ == "__main__":
    main(sys.argv[1:])
