import sys,json,os,re,time,warnings; warnings.filterwarnings("ignore")
from base import *
import soundfile as sf, espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
from phonemizer.backend import EspeakBackend
from rapidfuzz.distance import Levenshtein as Lv
from scipy.signal import butter,sosfilt,sosfiltfilt
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
ES={"fr":"fr-fr","en":"en-gb","es":"es","it":"it","de":"de"}; bk={}
def ph(t,l):
    if l not in bk: bk[l]=EspeakBackend(ES[l],with_stress=False)
    p=bk[l].phonemize([re.sub(r"[^\w\s'’-]"," ",t.lower())])[0]
    return re.sub(r"[\s\-ː()a-z]{0}|[\sː\-]|\(\w+\)","",p)
def dist(a,b,l):
    x,y=ph(a,l),ph(b,l); return Lv.distance(x,y)/max(1,len(x))
VOIX={"fr":[("lea",4),("jeanne",0),("rose",3),("pierre",9),("hugo",8)],"en":[("emma",4),("cori",3),("george",8)],"es":[("dora",4),("elena",3),("alex",8)],"it":[("sara",4),("nicola",8)],"de":[("ramona",4),("thorsten",8)]}
TX=json.load(open("textes.json")); FR=set(TX["fr"]["mots"]+TX["fr"]["phrases"]); LOCAL={"double","Squats","Demi-pliés"}
# noms français au singulier dans une autre langue : dits en français
ITFR=re.compile(r"^(Battement (tendu|jeté|fondu|frappé)|Grand battement|Rond de jambe à terre|Échappé sauté|Développé|Relevé|Sauté|Plié|Demi-plié|Balancé|Épaulement|Temps lié|Pas de bourrée|Entrechat quatre)s?$")
ORAL={"Pliés profonds en 2e":"Pliés profonds en deuxième","2e série":"Deuxième série","3e série":"Troisième série","4e série":"Quatrième série","Deep pliés in 2nd":"Deep pliés in second","set 2":"Set two","set 3":"Set three","set 4":"Set four","Pliés profundos en 2.ª":"Pliés profundos en segunda","serie 2":{"es":"Serie dos","it":"Serie due"},"serie 3":{"es":"Serie tres","it":"Serie tre"},"serie 4":{"es":"Serie cuatro","it":"Serie quattro"},"Plié profondi in 2ª":"Plié profondi in seconda","Tiefe Pliés in der 2. Position":"Tiefe Pliés in der zweiten Position","Satz 2":"Satz zwei","Satz 3":"Satz drei","Satz 4":"Satz vier"}
def oral(k,l):
    v=ORAL.get(k,k); v=v[l] if isinstance(v,dict) else v
    v=v.split("{debut}")[0].rstrip(" :.").replace("(","").replace(")","")
    return v[0].upper()+v[1:]
hp=butter(2,70,"highpass",fs=SR,output="sos"); bp=butter(2,[250,3000],"bandpass",fs=SR,output="sos")
def env(x,ms=12):
    n=int(SR*ms/1000); return np.sqrt(np.convolve(x*x,np.ones(n)/n,"same")+1e-12)
def coupe(x):
    x=sosfiltfilt(hp,x); e=env(x); a=np.where(e>e.max()*0.025)[0]
    d,f=max(0,a[0]-int(.012*SR)),min(len(x),a[-1]+int(.04*SR)); x=x[d:f].copy()
    n=int(.006*SR); x[:n]*=np.linspace(0,1,n); m=min(len(x)//3,int(.04*SR)); x[-m:]*=np.linspace(1,0,m)**1.5
    return x
def niveau(x):
    e=env(x,30); s=e[e>e.max()*0.2]; r=np.sqrt((s**2).mean()); y=x*(10**(-17.5/20)/r)
    p=np.abs(y).max(); lim=10**(-1.5/20)
    if p>lim*.8: # limiteur doux
        k=lim*.6; a=np.abs(y); y=np.where(a>k,np.sign(y)*(k+(lim-k)*np.tanh((a-k)/(lim-k))),y)
    return y.astype(np.float32)
def attaque(x):
    e=env(sosfiltfilt(bp,x),15); w=e[:int(.45*SR)]; i=int(np.argmax(w>w.max()*.45)); return min(i/SR,.22)
def fabrique(l,nom,sid):
    os.makedirs(f"clips/{l}-{nom}",exist_ok=True); idx={}; mauvais=[]; t0=time.time()
    items=[(k,"m") for k in dict.fromkeys(TX[l]["chiffres"]+TX[l]["mots"])]+[(k,"p") for k in TX[l]["phrases"]]
    refs=[]
    for n,(k,typ) in enumerate(items):
        o=oral(k,l); lg="fr" if l!="fr" and (k in FR or ITFR.match(k)) and k not in LOCAL else l
        P=[("!",1.0,8),(".",.95,8),("!",.9,10),(".",1.05,8)] if typ=="m" else [(".",1.0,8),(".",.93,10),("!",.97,8)]
        best=None; att=.25+.055*len(o)
        for i,(ponct,sp,st) in enumerate(P):
            x=coupe(dire(o+ponct,sid,lg,sp,st)); d=len(x)/SR
            tr=asr(np.concatenate([np.zeros(int(.3*SR)),x,np.zeros(int(.5*SR))]).astype(np.float32),SR,lg); q=dist(o,tr,lg)
            s_=q+max(0,abs(d-att)-.3)*.6
            if best is None or s_<best[0]-.05: best=(s_,q,tr,(0,ponct,sp,st,x))
            if s_<=.2: break
        _,q,tr,c=best
        x=niveau(c[4]); f=f"clips/{l}-{nom}/{n:03d}.wav"; sf.write(f,x,SR)
        idx[k]=[f,round(attaque(x),3),round(len(x)/SR,3),round(q,2),tr,round(c[0],2),lg]
        if q>.34: mauvais.append((k,tr,round(q,2)))
    json.dump(idx,open(f"clips/{l}-{nom}.json","w"),ensure_ascii=False,indent=0)
    print(l,nom,len(items),"en",round(time.time()-t0),"s; mos",round(np.mean([v[5] for v in idx.values()]),2),"duree",round(sum(v[2] for v in idx.values())),"douteux",len(mauvais),mauvais,flush=True)
if __name__=="__main__":
    for a in sys.argv[1:]:
        l,n=a.split("-"); fabrique(l,n,dict(VOIX[l])[n])
