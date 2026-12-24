# Assemble les clips d'une voix en un seul fichier : 4 octets (taille de l'index), l'index JSON, puis les MP3 à la suite.
import json,struct,subprocess,sys,os,numpy as np,soundfile as sf
SORTIE=sys.argv[1]; SR=44100
def mp3(wav):
    return subprocess.run(["ffmpeg","-v","error","-i",wav,"-ac","1","-ar","44100","-c:a","libmp3lame","-b:a","64k","-map_metadata","-1","-f","mp3","-"],capture_output=True,check=True).stdout
x=np.zeros(int(.3*SR),np.float32); n=int(.02*SR); x[int(.1*SR):int(.1*SR)+n]=.8*np.sin(2*np.pi*1000*np.arange(n)/SR+np.pi/2); sf.write("repere.wav",x,SR); REP=mp3("repere.wav")
for nom in sys.argv[2:]:
    idx=json.load(open(f"clips/{nom}.json")); mots={"*repere":[0,len(REP),0,.3]}; corps=REP
    for k,v in idx.items():
        d=mp3(v[0]); mots[k]=[len(corps),len(d),v[1],v[2]]; corps+=d
    j=json.dumps({"mots":mots},ensure_ascii=False,separators=(",",":")).encode()
    open(f"{SORTIE}/{nom}.bin","wb").write(struct.pack("<I",len(j))+j+corps); print(nom,len(mots),round((len(j)+len(corps))/1e6,2),"Mo")
