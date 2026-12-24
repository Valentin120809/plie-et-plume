# Ajoute les morceaux de la version 26 à morceaux.js, sans avoir à recompiler les anciens.
# Utilisation : compiler les partitions Mutopia en MIDI dans midi/, puis : python3 ajouter.py
import json, math, re

src = open("construire.py").read()
debut, fin = src.index("T = 48"), src.index("# 4/4\n")
exec("import json\nfrom analyse import notes\n" + src[debut:fin])  # les mêmes fonctions que construire.py

texte = open("../morceaux.js").read()
tete, liste = texte.split("window.MORCEAUX = ")
anciens = json.loads(liste.strip().rstrip(";"))

def energie(m):  # force sonore estimée d'un morceau à son tempo habituel
    n, bpm = m["notes"], m["tempo"][1]
    e = sum((n[i + 3] / 100) ** 2 * min(n[i + 2] / 48 * 60 / bpm, 2) for i in range(0, len(n), 4))
    return e / (m["longueur"] * 60 / bpm)
# volume × √énergie : à peu près constant pour les morceaux déjà mesurés
k = sorted(m["volume"] * math.sqrt(energie(m)) for m in anciens)[len(anciens) // 2]

def ajoute(id, *a, **kw):
    VOLUMES[id] = 1
    morceau(id, *a, **kw)
    M[-1]["volume"] = round(min(4.5, k / math.sqrt(energie(M[-1]))), 2)

ev, L = prendre("anna-magdalena-04", [(0, 96)], roles={1: "m", 2: "a"})
ajoute("menuet", "Menuet en sol", "Petzold", "Petit livre d'Anna Magdalena", "3/4", [80, 100, 120], "ronds de jambe, port de bras", ev, L)
ev, L = prendre("menuet_k2", [(0, 72)], roles={1: "m", 2: "a"})
ev, L = varier(ev, L)
ajoute("mozart", "Menuet en fa", "Mozart", "Menuet K. 2", "3/4", [80, 96, 116], "fondus, port de bras", ev, L)
ev, L = prendre("11RussianSong", [(0, 60)], roles={1: "m", 2: "a"})
ev, L = varier(ev, L)
ajoute("russe", "Chanson russe", "Tchaïkovski", "Album pour enfants, op. 39 n° 11", "2/4", [80, 96, 112], "battements tendus, jetés", ev, L)
ev, L = prendre("bayadere-ombres", [(0, 64)], pistes=[1, 3, 4], roles={1: "m", 3: "a", 4: "a"})
ev, L = varier(ev, L)
ajoute("ombres", "La Bayadère : les Ombres", "Minkus", "La Bayadère (ballet)", "2/4", [60, 72, 90], "développés, arabesques, adage", ev, L)
ev, L = prendre("bayadere-nikya", [(0, 88)], pistes=[1, 3, 4], roles={1: "m", 3: "a", 4: "a"})
ajoute("nikya", "La Bayadère : Nikiya", "Minkus", "La Bayadère (ballet)", "2/4", [66, 80, 96], "fondus, ronds de jambe", ev, L)
ev, L = prendre("bayadere-allegretto", [(0, 64)], roles={1: "m", 2: "a", 3: "a"})
ev, L = varier(ev, L)
ajoute("allegretto", "La Bayadère : allegretto", "Minkus", "La Bayadère (ballet)", "2/4", [72, 92, 108], "tendus, petits sauts", ev, L)
ev, L = prendre("schumann-op68-08-cavalier-sauvage", [(0.5, 96.5)], roles={1: "m", 3: "a"})
ajoute("cavalier", "Le cavalier sauvage", "Schumann", "Album pour la jeunesse, op. 68 n° 8", "2/4", [88, 104, 120], "petits sauts, allegro", ev, L, unite=1.5,
       licence="CC BY-SA 4.0 (Mutopia Project)")

ids = {m["id"] for m in M}
tout = [m for m in anciens if m["id"] not in ids] + M
open("../morceaux.js", "w").write(tete + "window.MORCEAUX = " + json.dumps(tout, ensure_ascii=False, separators=(",", ":")) + ";\n")
for m in M: print(m["id"], m["longueur"], m["volume"], len(m["notes"]) // 4)
