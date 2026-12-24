// sort toutes les phrases dites, par langue
const fs=require("fs"),vm=require("vm");const out={};
for(const l of ["fr","en","es","it","de"]){
 const c={console,performance,setTimeout,navigator:{},matchMedia:()=>({matches:false}),localStorage:{getItem:k=>k==="langue"?l:null,setItem(){}},MutationObserver:class{observe(){}}};
 c.window=c;c.document={write(){},documentElement:{},querySelector(){},addEventListener(){}};vm.createContext(c);
 if(l!=="fr")vm.runInContext(fs.readFileSync(`lang-${l}.js`,"utf8"),c);
 for(const f of ["i18n.js","enchainements.js","seances.js"])vm.runInContext(fs.readFileSync(f,"utf8"),c);
 out[l]=JSON.parse(vm.runInContext(`(()=>{const C=Object.values(SEANCES.CATALOGUE);const u=a=>[...new Set(a.filter(Boolean))];return JSON.stringify({
 chiffres:["un","deux","trois","quatre","cinq","six","sept","huit"].map(x=>t(x)),
 mots:u([...Object.values(ENCHAINEMENTS).flatMap(e=>e.phrases.flat()),...C.flatMap(c=>c.annonces||[]),t("côté"),t("à la seconde")]),
 phrases:u([t("Premier exercice"),t("Dernier exercice"),t("Exercice suivant"),t("Pour commencer : {debut}."),...C.map(c=>c.nom),t("jambe droite"),t("jambe gauche"),...C.flatMap(c=>c.cotesNoms||[]),...[2,3,4].map(n=>t("{n}e série",{n})),t("Plie, et relève. Tends devant, et ferme. Cinq, six, sept, huit.")])})})()`,c));
}
fs.writeFileSync("textes.json",JSON.stringify(out,null,1));for(const l in out)console.log(l,out[l].mots.length,out[l].phrases.length,out[l].phrases.filter(x=>/debut|\d|série/.test(x)),out[l].chiffres.join());console.log(out.fr.mots.join("|"),out.en.phrases.join("|"),out.de.phrases.join("|"))
