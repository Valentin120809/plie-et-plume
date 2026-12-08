import mido, sys
N = "C C# D D# E F F# G G# A A# B".split()
def nom(m): return f"{N[m%12]}{m//12-1}"
def notes(path):
    f = mido.MidiFile(path); ppq = f.ticks_per_beat; out = []; ts=[]
    for ti, tr in enumerate(f.tracks):
        t = 0; on = {}; name = ""
        for msg in tr:
            t += msg.time
            if msg.type == "track_name": name = msg.name
            if msg.type == "time_signature": ts.append((t/ppq, msg.numerator, msg.denominator))
            if msg.type == "note_on" and msg.velocity > 0: on[(msg.channel, msg.note)] = (t, msg.velocity)
            elif msg.type in ("note_off", "note_on") and (msg.channel, msg.note) in on:
                t0, v = on.pop((msg.channel, msg.note)); out.append((t0/ppq, msg.note, (t-t0)/ppq, v, ti, name))
    return sorted(out), ts
if __name__ == "__main__":
    for p in sys.argv[1:]:
        ns, ts = notes(p)
        tracks = sorted(set((n[4], n[5]) for n in ns))
        print("##", p, "len(q)=", max(n[0]+n[2] for n in ns), "ts=", ts[:3], "tracks=", [(t, nm, sum(1 for n in ns if n[4]==t)) for t, nm in tracks])
