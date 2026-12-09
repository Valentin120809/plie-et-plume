# Construit morceaux.js à partir des partitions (MIDI compilés par LilyPond)
import json
from analyse import notes
T = 48  # finesse : 48 pas par temps compté

def prendre(fichier, segments, pistes=None, rotation=0.0, roles=None):
    ns, _ = notes(f"midi/{fichier}.mid")
    out, pos = [], 0.0
    for a, b in segments:
        for s, m, d, v, tr, nom in ns:
            if a <= s < b and (pistes is None or tr in pistes):
                role = (roles or {}).get(tr, "m" if tr == min(t[4] for t in ns) else "a")
                out.append([s - a + pos, m, d, v / 127, role])
        pos += b - a
    L = pos
    if rotation:
        for e in out: e[0] = (e[0] - rotation) % L
    return out, L

def accords_de(fichier, piste, a, b):
    ns, _ = notes(f"midi/{fichier}.mid")
    groupes = {}
    for s, m, d, v, tr, nom in ns:
        if tr == piste and a <= s < b: groupes.setdefault(s, []).append((m, d))
    return [(s - a, max(d for _, d in g), sorted(m for m, _ in g)) for s, g in sorted(groupes.items())]

def voicing(hauteurs):
    pcs = []
    for m in hauteurs:
        if m % 12 not in pcs: pcs.append(m % 12)
    basse = min(hauteurs) % 12 + 36
    if basse < 38: basse += 12
    tons = sorted(next(x for x in range(55, 67) if x % 12 == pc) for pc in pcs)
    return basse, tons

def accompagner(spans, style):
    ev = []
    for s, d, h in spans:
        basse, tons = voicing(h)
        if style == "canon":
            ev.append([s, basse, 2, .55, "a"])
            tierce = next(t for t in tons if (t - basse) % 12 in (3, 4))
            for k, n in enumerate([basse + 7, basse + 12, tierce + (12 if tierce < basse + 12 else 0)]):
                ev.append([s + .5 * (k + 1), n, .6, .34, "a"])
            continue
        i = 0
        while i < d - 1e-6:
            t = s + i
            if style == "pizz":
                if round(t) % 2 == 0: ev.append([t, basse, .45, .55, "a"])
                else: ev += [[t, n, .4, .33, "a"] for n in tons]
            elif style == "arpege":
                if round(t) % 2 == 0: ev.append([t, basse, 2, .52, "a"])
                else: ev.append([t, basse + 7, 1, .38, "a"])
                ev.append([t + .5, tons[int(round(t)) % len(tons)] + (12 if tons[int(round(t)) % len(tons)] < 60 else 0), .5, .32, "a"])
            i += 1
    return ev

def varier(ev, L, haut=12, douceur=0.88):
    """Une 2e fois : la mélodie une octave plus haut, un peu plus légère (comme une pianiste qui reprend la phrase)."""
    deux = [[e[0] + L, e[1] + (haut if e[4] == "m" and e[1] + haut <= 96 else 0), e[2], e[3] * douceur, e[4]] for e in ev]
    return ev + deux, 2 * L

M = []
VOLUMES = {"bach": 2.68, "hymne": 3.7, "canon": 3.63, "fee": 3.29, "schubert": 1.67, "soldats": 2.81, "napolitaine": 2.21, "chopin": 2.94, "berceuse": 2.21, "valse": 2.22, "elise": 4.47, "gymnopedie": 2.74, "priere": 2.77, "janvier": 2.06, "chanson": 2.94, "fevrier": 1.97}  # mesurés pour que tous les morceaux sonnent aussi fort
def morceau(id, titre, auteur, oeuvre, mesure, tempo, pour, ev, L, unite=1.0, licence="Domaine public", source="Mutopia Project"):
    b = {"2/4": 2, "3/4": 3, "4/4": 4}[mesure]
    comptes = L / unite
    assert abs(comptes - round(comptes)) < 1e-6 and round(comptes) % (8 if b != 3 else 24) == 0, (id, comptes)
    flat = []
    for s, m, d, v, role in sorted(ev):
        v = min(1, v * (1.0 if role == "m" else 0.78))
        flat += [round(s / unite * T), m, max(1, round(d / unite * T)), round(v * 100)]
    M.append({"id": id, "volume": VOLUMES[id], "titre": titre, "auteur": auteur, "oeuvre": oeuvre, "mesure": mesure, "tempo": tempo,
              "pour": pour, "longueur": round(comptes), "licence": licence, "source": source, "notes": flat})

# 4/4
ev, L = prendre("wtk1-prelude1", [(0, 132), (136, 140)], roles={1: "m", 2: "a"})
morceau("bach", "Prélude en do", "Bach", "Le Clavier bien tempéré, prélude n° 1", "4/4", [50, 60, 76], "pliés, adage", ev, L)
ev, L = prendre("hymne", [(0, 64)], pistes=[1])
ev += accompagner(accords_de("hymne", 2, 0, 64), "arpege")
ev, L = varier(ev, L)
morceau("hymne", "Hymne à la joie", "Beethoven", "Symphonie n° 9", "4/4", [60, 72, 96], "relevés, pliés", ev, L, source="arrangement de Plié et Plume")
ev, L = prendre("CanonInD", [(0, 176)])
cycle = [[62, 66, 69], [57, 61, 64], [59, 62, 66], [54, 57, 61], [55, 59, 62], [50, 54, 57], [55, 59, 62], [57, 61, 64]]
ev += accompagner([(2 * i, 2, cycle[i % 8]) for i in range(88)], "canon")
morceau("canon", "Canon", "Pachelbel", "Canon en ré", "4/4", [50, 66, 84], "échauffement, adage, port de bras", ev, L,
        licence="CC BY 3.0 (Mutopia Project, d'après Jim Paterson)")
# 2/4
ev, L = prendre("fee", [(8, 72)], pistes=[1])
ev += accompagner(accords_de("fee", 2, 8, 72), "pizz")
ev, L = varier(ev, L)
morceau("fee", "Danse de la Fée Dragée", "Tchaïkovski", "Casse-Noisette", "2/4", [72, 92, 112], "battements tendus, dégagés", ev, L,
        source="lead sheet de neonscribe (domaine public), accompagnement de Plié et Plume")
ev, L = prendre("MomentsNo3", [(4, 100)], roles={1: "m", 2: "a"})
morceau("schubert", "Moment musical n° 3", "Schubert", "Moments musicaux, op. 94", "2/4", [80, 96, 116], "battements tendus", ev, L)
ev, L = prendre("05MarchOfTheWoodenSoldiers", [(0, 64)], roles={1: "m", 2: "a"})
ev, L = varier(ev, L)
morceau("soldats", "Marche des soldats de bois", "Tchaïkovski", "Album pour enfants, op. 39", "2/4", [88, 104, 126], "petits sauts, marche", ev, L)
ev, L = prendre("dansenapolitaine", [(0, 32)], pistes=[1, 3, 4], roles={1: "m", 3: "a", 4: "a"})
ev, L = varier(ev, L)
morceau("napolitaine", "Danse napolitaine", "Tchaïkovski", "Le Lac des cygnes", "2/4", [96, 112, 132], "petits sauts, allegro", ev, L)
# 3/4
ev, L = prendre("chopin_prelude_op28_no7", [(0, 48)], rotation=1, roles={1: "m", 2: "a"})
ev, L = varier(ev, L)
morceau("chopin", "Prélude n° 7", "Chopin", "Préludes, op. 28", "3/4", [60, 72, 90], "port de bras, pliés lents", ev, L)
ev, L = prendre("Wiegenlied_piano_SATB", [(5.5, 53.5)], pistes=[1, 5, 6], rotation=1, roles={1: "m", 5: "a", 6: "a"})
ev, L = varier(ev, L)
morceau("berceuse", "Berceuse", "Brahms", "Wiegenlied, op. 49 n° 4", "3/4", [66, 84, 100], "port de bras, adage", ev, L)
ev, L = prendre("w10-h-moll-cfi", [(0, 144)], rotation=1, roles={1: "m", 2: "a"})
morceau("valse", "Valse en si mineur", "Chopin", "Valse op. 69 n° 2", "3/4", [100, 120, 156], "ronds de jambe", ev, L)
ev, L = prendre("fur_Elise_WoO59", [(0, 12), (22, 58)], rotation=0.5, roles={1: "m", 2: "a"})
morceau("elise", "Lettre à Élise", "Beethoven", "Für Elise", "3/4", [96, 120, 150], "ronds de jambe, port de bras", ev, L, unite=0.5)
ev, L = prendre("gymnopedie_1", [(0, 120)], roles={1: "m", 2: "a"})
morceau("gymnopedie", "Gymnopédie n° 1", "Satie", "Trois Gymnopédies", "3/4", [60, 76, 92], "étirements, retour au calme", ev, L)

# Ajouts de la version 18 (Mutopia Project, domaine public : Tchaïkovski)
ev, L = prendre("01MorningPrayer", [(0, 72)], roles={1: "m", 2: "a"})
morceau("priere", "Prière du matin", "Tchaïkovski", "Album pour enfants, op. 39 n° 1", "3/4", [54, 66, 80], "port de bras, adage, étirements", ev, L)
ev, L = prendre("Tschaikowsky-op37.1", [(0, 72)], roles={1: "m", 2: "a"})
morceau("janvier", "Janvier : au coin du feu", "Tchaïkovski", "Les Saisons, op. 37a n° 1", "3/4", [60, 72, 90], "fondus, développés, port de bras", ev, L)
ev, L = prendre("16OldFrenchSong", [(0, 64)], roles={1: "m", 2: "a"})
ev, L = varier(ev, L)
morceau("chanson", "Vieille chanson française", "Tchaïkovski", "Album pour enfants, op. 39 n° 16", "2/4", [72, 88, 104], "battements tendus, fondus", ev, L)
ev, L = prendre("Tschaikowsky-op37.2", [(0, 48)], roles={1: "m", 2: "a"})
morceau("fevrier", "Février : carnaval", "Tchaïkovski", "Les Saisons, op. 37a n° 2", "2/4", [88, 104, 126], "petits sauts, allegro", ev, L)

entete = "// Plié et Plume : les morceaux de piano (fichier fabriqué par un script, ne pas modifier à la main)\n" \
         "// Partitions du domaine public (Mutopia Project ; Casse-Noisette : lead sheet de neonscribe), sauf mention.\n" \
         f"// notes = suite de [début, note MIDI, durée, force 0-100] ; début et durée en 1/{T} de temps compté.\n"
open("../morceaux.js", "w").write(entete + "window.MORCEAUX = " + json.dumps(M, ensure_ascii=False, separators=(",", ":")) + ";\n")
for m in M:
    n = m["notes"]; hs = n[1::4]
    print(f'{m["id"]:12s} {m["mesure"]} {m["longueur"]:3d} temps {len(n)//4:4d} notes  {min(hs)}-{max(hs)}')
