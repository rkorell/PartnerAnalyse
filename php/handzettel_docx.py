#!/usr/bin/env python3
"""
  DATEI: php/handzettel_docx.py
  Zweck: Baut aus dem JSON der Analysemaske den Partner-Handzettel als DOCX.
         Liest das JSON von stdin, schreibt die DOCX-Bytes auf stdout.
         Kein Datenbankzugriff, kein Schreiben ins Dateisystem — die Zahlen
         kommen aus der Anwendung, die sie ohnehin schon geladen hat.
  (c) - Dr. Ralf Korell, 2025/26

  # Created: 2026-10-20 18:30 - Handzettel-Generator (ein Blatt je Partner, Vorlage cpqi.docx)
  # Modified: 2026-10-20 19:05 - Logo statt Namens-Ueberschrift, Kapitelnummern unterdrueckt, Umsatz-Tabelle durch Kasten ersetzt, Kommentare ergaenzt
  # Modified: 2026-10-20 19:45 - Vorlage cpqi_ohne_zahlen, Bereichsverteilung, Mini-Vergleichsgrafik, drei Anhaenge
  # Modified: 2026-10-20 20:05 - Bilder ohne Beschriftung, Umsaetze nur mit Absatzmarke, Abschnitt heisst Potenzial
  # Modified: 2026-10-20 20:25 - Abschnitte abwaehlbar (Staerken und Potenzial bleiben fest)
  # Modified: 2026-10-22 09:40 - Umsaetze-Block und NPS entfernt, Anmerkungen ohne Kasten, keine K-Nummern in der Punktgrafik
  # Modified: 2026-10-22 10:20 - Kennzahlenzeile nur noch mit der Antwortenzahl (Kriterienzahl ist fast immer 24)
  # Modified: 2026-10-22 10:40 - Bereichsgrafik auf die volle Satzbreite (A4 minus Raender) statt fester 130 mm
  # Modified: 2026-10-22 11:15 - Drei Gespraechsbloecke: Termin, Meine drei Botschaften, Wrap-up (je abwaehlbar)
  # Modified: 2026-10-22 11:40 - Botschaften direkt unter den Terminkopf, vor die Grafiken
  # Modified: 2026-10-22 11:50 - Termin und Botschaften vor die Kennzahlenzeile, Datenteil bleibt zusammen
  # Modified: 2026-10-22 12:00 - Seitenumbruch vor den Kriterienlisten und vor den Kommentaren
"""

import base64
import io
import json
import os
import sys
from typing import NoReturn

sys.path.insert(0, "/mnt/gdrive/raspi_documents/tools")

import docx_manager as dm  # noqa: E402
from docx.enum.text import WD_ALIGN_PARAGRAPH  # noqa: E402
from docx.oxml import parse_xml  # noqa: E402
from docx.oxml.ns import nsdecls, qn  # noqa: E402
from docx.shared import Mm, Pt, RGBColor  # noqa: E402

VORLAGE = "cpqi_ohne_zahlen"
LOGO_DIR = "/var/www/html/img/partnerlogo"
LOGO_SUFFIXES = (".png", ".jpg", ".jpeg", ".gif")
GRAFIK_BREITE_MM = 115
VERGLEICH_BREITE_MM = 110
LOGO_BREITE_MM = 32


def fehler(text) -> NoReturn:
    sys.stderr.write(text + "\n")
    sys.exit(2)


def logo_pfad(logo_file):
    """Loest den Logo-Dateinamen auf. Nur Dateinamen aus dem Logo-Verzeichnis,
    keine Pfadanteile — sonst landet eine beliebige Datei im Dokument."""
    if not logo_file:
        return None
    name = os.path.basename(str(logo_file))
    if name in ("", ".", ".."):
        return None
    if not name.lower().endswith(LOGO_SUFFIXES):
        return None
    pfad = os.path.join(LOGO_DIR, name)
    if os.path.realpath(os.path.dirname(pfad)) != os.path.realpath(LOGO_DIR):
        return None
    return pfad if os.path.isfile(pfad) else None


def ohne_nummer(absatz):
    """Hebt die Kapitelnummerierung fuer diesen Absatz auf (die Vorlage nummeriert
    Ueberschrift 1-3 ueber den Style). Formatierung und Gliederungsebene bleiben."""
    pPr = absatz._p.get_or_add_pPr()
    for alt in pPr.findall(qn("w:numPr")):
        pPr.remove(alt)
    pPr.append(parse_xml(
        f'<w:numPr {nsdecls("w")}>'
        '<w:ilvl w:val="0"/>'
        '<w:numId w:val="0"/>'
        "</w:numPr>"
    ))
    return absatz


def ueberschrift(doc, text, level=2):
    dm.add_heading(doc, text, level=level)
    return ohne_nummer(doc.paragraphs[-1])


def kleiner_absatz(doc, text, kursiv=False):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(0x66, 0x66, 0x66)
    run.italic = kursiv
    return p


def kpi_absatz(doc, partner):
    teile = []
    if partner.get("antworten") is not None:
        teile.append(f"Antworten: {partner['antworten']}")
    if not teile:
        return
    p = doc.add_paragraph()
    run = p.add_run("   ·   ".join(teile))
    run.bold = True


def schreiblinie(doc, label=None):
    """Beschriftete Linie zum Ausfuellen von Hand: Label links, darunter eine
    duenne Linie ueber die Satzbreite."""
    p = doc.add_paragraph()
    if label:
        run = p.add_run(label)
        run.bold = True
        run.font.size = Pt(9)
    pPr = p._p.get_or_add_pPr()
    pPr.append(parse_xml(
        f'<w:pBdr {nsdecls("w")}>'
        '<w:bottom w:val="single" w:sz="4" w:space="3" w:color="BFBFBF"/>'
        "</w:pBdr>"
    ))
    p.paragraph_format.space_after = Pt(10)
    return p


def termin_block(doc):
    ueberschrift(doc, "Termin", level=2)
    schreiblinie(doc, "Datum / Uhrzeit")
    schreiblinie(doc, "Teilnehmer des Partners")


def botschaften_block(doc):
    ueberschrift(doc, "Meine drei Botschaften", level=2)
    for nummer in (1, 2, 3):
        schreiblinie(doc, f"{nummer}.")


def wrapup_block(doc):
    ueberschrift(doc, "Wrap-up — was ist vereinbart, bis wann?", level=2)
    for _ in range(3):
        schreiblinie(doc)


def logo_absatz(doc, pfad):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    try:
        p.add_run().add_picture(pfad, width=Mm(LOGO_BREITE_MM))
    except Exception:
        p.add_run("")
    return p


def bild_aus_base64(doc, b64, breite_mm):
    """Setzt ein vom Browser geliefertes PNG ohne Beschriftung ein.
    Liefert True, wenn es geklappt hat."""
    if not b64:
        return False
    try:
        rohdaten = base64.b64decode(b64, validate=True)
    except Exception:
        return False
    if not rohdaten:
        return False
    absatz = doc.add_paragraph()
    try:
        absatz.add_run().add_picture(io.BytesIO(rohdaten), width=Mm(breite_mm))
    except Exception:
        return False
    return True


def satzbreite_mm(doc):
    """Nutzbare Breite der Seite (A4 minus Seitenraender) in Millimetern."""
    abschnitt = doc.sections[0]
    return abschnitt.page_width.mm - abschnitt.left_margin.mm - abschnitt.right_margin.mm


def gewuenscht(abschnitte, name):
    """Abschnitt ist dabei, solange er nicht ausdruecklich abgewaehlt wurde."""
    if not isinstance(abschnitte, dict):
        return True
    return abschnitte.get(name, True) is not False


def grafik(doc, partner, abschnitte):
    if gewuenscht(abschnitte, "bereiche"):
        # Die Bereichsgrafik laeuft ueber die volle Satzbreite; ihre Breite richtet
        # sich nach der einzeiligen Legende, die Skalierung also nach der Seite.
        bild_aus_base64(doc, partner.get("bereiche_png_b64"), satzbreite_mm(doc))

    if gewuenscht(abschnitte, "matrix"):
        if bild_aus_base64(doc, partner.get("grafik_png_b64"), GRAFIK_BREITE_MM):
            hinweis = partner.get("grafik_hinweis")
            if hinweis:
                kleiner_absatz(doc, hinweis, kursiv=True)

    if gewuenscht(abschnitte, "vergleich"):
        bild_aus_base64(doc, partner.get("vergleich_png_b64"), VERGLEICH_BREITE_MM)


def kriterien_tabelle(doc, titel, posten, leer_text, hinweis=None):
    ueberschrift(doc, titel, level=2)
    if not posten:
        dm.add_paragraph(doc, leer_text)
        return
    zeilen = []
    for p in posten:
        bezeichnung = str(p.get("name", "")).strip()
        nr = p.get("nr")
        if nr not in (None, ""):
            bezeichnung = f"{bezeichnung} (K{nr})"
        zeilen.append([bezeichnung, p.get("imp", ""), p.get("perf", "")])
    dm.add_table(doc, ["Kriterium", "Wichtigkeit", "Leistung"], zeilen)
    if hinweis:
        kleiner_absatz(doc, hinweis, kursiv=True)


def kommentar_abschnitt(doc, titel, eintraege):
    """Kommentare als Aufzaehlung. Eintraege sind Strings oder
    {kriterium, texte} fuer kriterienbezogene Kommentare."""
    if not eintraege:
        return
    ueberschrift(doc, titel, level=2)
    for eintrag in eintraege:
        if isinstance(eintrag, dict):
            kriterium = str(eintrag.get("kriterium", "")).strip()
            texte = [t for t in (eintrag.get("texte") or []) if str(t).strip()]
            if not texte:
                continue
            if kriterium:
                p = doc.add_paragraph()
                lauf = p.add_run(kriterium)
                lauf.bold = True
                lauf.font.size = Pt(9)
            dm.add_list(doc, [str(t).strip() for t in texte])
        else:
            text = str(eintrag).strip()
            if text:
                dm.add_list(doc, [text])


def anhang_wichtigkeit(doc, daten, nummer):
    zeilen = daten.get("zeilen") or []
    if not zeilen:
        return False
    dm.add_page_break(doc)
    ueberschrift(doc, f"Anhang {nummer}: Wichtigkeitsverteilung", level=1)
    n = daten.get("n") or 0
    kleiner_absatz(
        doc,
        f"„Wie wichtig ist Dir dieses Kriterium bei einem Partner?“ — {n} Teilnehmer, Skala 1 bis 5. "
        "Sortiert nach dem Anteil der Höchstnote. Die drei rechten Spalten sind Stimmenanteile: "
        "wichtig (5), neutral (3 und 4), unwichtig (1 und 2)."
    )
    tabelle = [[
        z.get("rang", ""),
        f"{z.get('name', '')} (K{z.get('nr')})" if z.get("nr") else z.get("name", ""),
        z.get("avg", ""),
        z.get("pct_wichtig", ""),
        z.get("pct_neutral", ""),
        z.get("pct_unwichtig", ""),
    ] for z in zeilen]
    dm.add_table(doc, ["Rang", "Kriterium", "Ø", "wichtig %", "neutral %", "unwichtig %"], tabelle)
    return True


def anhang_benchmark(doc, daten, nummer):
    zeilen = daten.get("zeilen") or []
    if not zeilen:
        return False
    dm.add_page_break(doc)
    ueberschrift(doc, f"Anhang {nummer}: Leistungs-Benchmark", level=1)
    anzahl = daten.get("n_partner") or 0
    kleiner_absatz(
        doc,
        f"Durchschnittliche Leistung je Kriterium über {anzahl} Partner, mit Standardabweichung. "
        "Die Partner bleiben ungenannt."
    )
    tabelle = [[
        f"{z.get('name', '')} (K{z.get('nr')})" if z.get("nr") else z.get("name", ""),
        f"{z.get('avg', '')} ± {z.get('stddev', '')}",
    ] for z in zeilen]
    dm.add_table(doc, ["Kriterium", "Ø alle Partner"], tabelle)
    return True


def anhang_katalog(doc, kategorien, nummer):
    if not kategorien:
        return False
    dm.add_page_break(doc)
    ueberschrift(doc, f"Anhang {nummer}: Kriterienkatalog", level=1)
    for eintrag in kategorien:
        ueberschrift(doc, str(eintrag.get("kategorie", "Sonstige")), level=2)
        zeilen = [[
            f"K{k.get('nr')}" if k.get("nr") else "",
            k.get("name", ""),
            k.get("beschreibung", ""),
        ] for k in (eintrag.get("kriterien") or [])]
        if zeilen:
            dm.add_table(doc, ["Nr.", "Kriterium", "Beschreibung"], zeilen)
    return True


def anhaenge_anfuegen(doc, anhaenge, abschnitte):
    if not isinstance(anhaenge, dict):
        return
    nummer = 1
    if gewuenscht(abschnitte, "anhang_wichtigkeit"):
        if anhang_wichtigkeit(doc, anhaenge.get("wichtigkeit") or {}, nummer):
            nummer += 1
    if gewuenscht(abschnitte, "anhang_benchmark"):
        if anhang_benchmark(doc, anhaenge.get("benchmark") or {}, nummer):
            nummer += 1
    if gewuenscht(abschnitte, "anhang_katalog"):
        anhang_katalog(doc, anhaenge.get("katalog") or [], nummer)


def partner_blatt(doc, partner, erstes, abschnitte=None):
    if not erstes:
        dm.add_page_break(doc)

    # Das Logo tritt an die Stelle der Namens-Ueberschrift; ohne Logo bleibt der Name.
    pfad = logo_pfad(partner.get("logo_file"))
    if pfad:
        logo_absatz(doc, pfad)
    else:
        ueberschrift(doc, str(partner.get("name", "Partner")), level=1)

    # Erst der Orga-Teil zum Ausfuellen, dann geschlossen der Datenteil: die
    # Antwortenzahl gehoert zur Bereichsverteilung und wird nicht davon getrennt.
    if gewuenscht(abschnitte, "termin"):
        termin_block(doc)

    if gewuenscht(abschnitte, "botschaften"):
        botschaften_block(doc)

    kpi_absatz(doc, partner)

    grafik(doc, partner, abschnitte)

    # Eigene Seite fuer die Kriterienlisten
    dm.add_page_break(doc)
    kriterien_tabelle(doc, "Stärken", partner.get("staerken"),
                      "Keine bewerteten Kriterien vorhanden.")
    kriterien_tabelle(doc, "Potenzial", partner.get("verbesserungen"),
                      "Keine Kriterien mit hoher Wichtigkeit bewertet.",
                      hinweis=partner.get("verbesserungen_hinweis"))

    # Eigene Seite fuer die Kommentare — aber nur, wenn welche kommen
    zeigt_allgemein = gewuenscht(abschnitte, "kommentare_allgemein") and partner.get("kommentare_allgemein")
    zeigt_kriterien = gewuenscht(abschnitte, "kommentare_kriterien") and partner.get("kommentare_kriterien")
    if zeigt_allgemein or zeigt_kriterien:
        dm.add_page_break(doc)
    if zeigt_allgemein:
        kommentar_abschnitt(doc, "Allgemeine Kommentare", partner.get("kommentare_allgemein"))
    if zeigt_kriterien:
        kommentar_abschnitt(doc, "Kommentare zu einzelnen Kriterien", partner.get("kommentare_kriterien"))

    if gewuenscht(abschnitte, "anmerkungen"):
        ueberschrift(doc, "Anmerkungen", level=2)
        doc.add_paragraph()

    if gewuenscht(abschnitte, "wrapup"):
        wrapup_block(doc)


def fusszeile_setzen(doc, text):
    if not text:
        return
    footer = doc.sections[0].footer
    p = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
    p.text = ""
    run = p.add_run(text)
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(0x66, 0x66, 0x66)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER


def main():
    rohdaten = sys.stdin.buffer.read()
    if not rohdaten:
        fehler("Kein JSON auf stdin.")

    try:
        daten = json.loads(rohdaten.decode("utf-8"))
    except Exception as e:
        fehler(f"JSON nicht lesbar: {e}")

    partner_liste = daten.get("partner") or []
    if not isinstance(partner_liste, list) or not partner_liste:
        fehler("Keine Partner im JSON.")

    doc, _ = dm.create_document(
        VORLAGE,
        titel=daten.get("titel") or "Partner-Handzettel",
        untertitel=daten.get("untertitel") or "",
        organisation=daten.get("organisation") or None,
    )

    fusszeile_setzen(doc, daten.get("fusszeile"))

    abschnitte = daten.get("abschnitte")

    for i, partner in enumerate(partner_liste):
        if not isinstance(partner, dict):
            continue
        partner_blatt(doc, partner, erstes=(i == 0), abschnitte=abschnitte)

    anhaenge_anfuegen(doc, daten.get("anhaenge"), abschnitte)

    puffer = io.BytesIO()
    doc.save(puffer)
    sys.stdout.buffer.write(puffer.getvalue())


if __name__ == "__main__":
    main()
