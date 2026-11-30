import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, serverTimestamp, doc, updateDoc, deleteDoc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { firebaseConfig, ADMIN_EMAILS } from "./firebase-config.js";

const $ = s => document.querySelector(s);
const statusEl = $("#status"), appEl=$("#app"), view=$("#view"), tabs=$("#tabs");
const modules = [
 ["dashboard","मुख्य पृष्ठ"],["members","सभासद"],["receipts","पावत्या"],["expenses","खर्च"],
 ["bank","बँक / OD"],["fds","मुदत ठेवी (FD)"],["shops","गाळे / भाडे / टॅक्स"],
 ["staff","कर्मचारी / उचल / पगार"],["messages","सभासद संदेश"],["reports","अहवाल"],["backup","बॅकअप"]
];
let db, auth, currentUser, active="dashboard";
const labels = {
 members:["सभासद क्रमांक","नाव","गाळा / दुकान","मोबाईल","टीप"],
 receipts:["पावती क्रमांक","सभासदाचे नाव / क्रमांक","प्रकार","रक्कम","पेमेंट पद्धत","तारीख","तपशील"],
 expenses:["खर्च प्रकार","तपशील","रक्कम","पेमेंट पद्धत","तारीख"],
 bank:["बँक / खाते","व्यवहार प्रकार","रक्कम","तारीख","तपशील"],
 fds:["बँक","FD क्रमांक","मूळ रक्कम","व्याजदर (%)","ठेव तारीख","मुदतपूर्ती तारीख","मुदतपूर्ती रक्कम","प्रत्यक्ष मिळालेले व्याज","स्थिती","टीप"],
 shops:["गाळा क्रमांक","भाडेकरू","मोबाईल","वार्षिक भाडे","वार्षिक म्युनिसिपल टॅक्स","भाडे जमा","टॅक्स जमा","सुरक्षा ठेव","स्थिती","टीप"],
 staff:["कर्मचारी नाव","मोबाईल","मासिक पगार","उचल रक्कम","उचल तारीख","कारण","मासिक कपात","एकूण कपात","उर्वरित उचल","या महिन्याचा एकूण पगार","कपात","प्रत्यक्ष दिलेला पगार","तारीख"]
};
const keys = {
 members:["number","name","shop","mobile","note"],
 receipts:["receiptNo","member","type","amount","method","date","details"],
 expenses:["category","details","amount","method","date"],
 bank:["account","kind","amount","date","details"],
 fds:["bank","fdNo","principal","rate","depositDate","maturityDate","maturityAmount","interestReceived","state","note"],
 shops:["shopNo","tenant","mobile","annualRent","annualTax","rentPaid","taxPaid","deposit","state","note"],
 staff:["name","mobile","salary","advance","advanceDate","reason","monthlyDeduction","totalDeducted","balance","grossSalary","deduction","netPaid","date"]
};
const selectOptions = {
 receipts:{type:["वार्षिक वर्गणी","संघ निधी","गाळे भाडे","म्युनिसिपल टॅक्स","इतर"],method:["रोख","चेक","NEFT"]},
 expenses:{category:["कर्मचारी पगार","सफाई","जाहिरात","बँक व्याज","इतर"],method:["रोख","चेक","NEFT"]},
 bank:{account:["श्री सिद्धेश्वर सहकारी बँक बचत खाते","श्री सिद्धेश्वर सहकारी बँक OD","इतर"],kind:["जमा","खर्च / पैसे काढणे","OD वापर","OD परतफेड","व्याज"]},
 fds:{bank:["श्री सिद्धेश्वर सहकारी बँक","महेश सहकारी बँक"],state:["चालू","मुदत पूर्ण","नूतनीकरण","बंद"]},
 shops:{state:["भाड्याने दिलेला","रिकामा"]},
};
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function money(n){return "₹"+(Number(n)||0).toLocaleString("en-IN",{maximumFractionDigits:2});}
function field(label,key,type="text",opts=[]){let html=opts.length?`<select name="${key}"><option value="">निवडा</option>${opts.map(x=>`<option>${esc(x)}</option>`).join("")}</select>`:`<input name="${key}" type="${type}" ${type==="number"?'step="0.01"':''}>`;return `<div class="field"><label>${esc(label)}</label>${html}</div>`;}
function formFor(mod){return `<form id="entryForm" class="panel"><h3>नवीन नोंद</h3><div class="formgrid">${labels[mod].map((l,i)=>{let k=keys[mod][i],t=/amount|principal|rate|maturityAmount|interestReceived|annualRent|annualTax|rentPaid|taxPaid|deposit|salary|advance|monthlyDeduction|totalDeducted|balance|grossSalary|deduction|netPaid/.test(k)?"number":/date/i.test(k)?"date":"text";return field(l,k,t,selectOptions[mod]?.[k]||[])}).join("")}</div><p><button type="submit">नोंद जतन करा</button></p></form>`;}
async function getRows(mod){let snap=await getDocs(query(collection(db,mod),orderBy("createdAt","desc")));return snap.docs.map(d=>({id:d.id,...d.data()}));}
function tableFor(mod,rows){let cols=labels[mod],ks=keys[mod];return `<div class="panel"><h3>नोंदी (${rows.length})</h3><div class="tablewrap"><table><thead><tr>${cols.map(x=>`<th>${esc(x)}</th>`).join("")}<th>कृती</th></tr></thead><tbody>${rows.map(r=>`<tr>${ks.map(k=>`<td>${esc(r[k]??"")}</td>`).join("")}<td><button class="danger small" data-del="${r.id}">हटवा</button></td></tr>`).join("")}</tbody></table></div></div>`;}
async function render(){
 tabs.innerHTML=modules.map(([id,n])=>`<button data-tab="${id}" class="${active===id?'active':''}">${n}</button>`).join("");
 tabs.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{active=b.dataset.tab;render();});
 if(active==="dashboard"){let [m,r,e,f,s]=await Promise.all(["members","receipts","expenses","fds","shops"].map(getRows));view.innerHTML=`<div class="grid">${[["सभासद",m.length],["एकूण पावत्या",r.length],["खर्च नोंदी",e.length],["FD नोंदी",f.length],["गाळे",s.length]].map(([a,b])=>`<div class="card"><div>${a}</div><div class="metric">${b}</div></div>`).join("")}</div><div class="panel"><h3>महत्त्वाच्या सूचना</h3><p>वर्गणी ₹२५० वार्षिक. संघ निधी = पोत्यांची संख्या × ₹०.१० किंवा किमान ₹१,२५० (यापैकी जास्त रक्कम).</p><p>आर्थिक वर्ष: १ एप्रिल ते ३१ मार्च.</p><p>सर्व नोंदींच्या रकमा प्रत्यक्ष पावत्या व बँक स्टेटमेंटशी पडताळा.</p></div>`;return;}
 if(active==="messages"){let members=await getRows("members");view.innerHTML=`<div class="panel"><h3>सभासदांना WhatsApp संदेश</h3><p class="muted">मोबाईल क्रमांक देशकोडासह नोंदवा. प्रत्येक संदेश WhatsApp मध्ये उघडेल; पाठवण्यासाठी Send दाबा.</p><div class="field"><label>संदेश</label><textarea id="msgText" placeholder="नमस्कार {नाव}, आपल्या संस्थेची वर्गणी / संघ निधी बाकी आहे..."></textarea></div><div class="row"><button id="sendAll">सर्व सभासदांना संदेश तयार करा</button></div><hr>${members.map(m=>`<div class="row card"><span>${esc(m.name)} (${esc(m.mobile)})</span><button data-msg="${esc(m.id)}" data-phone="${esc(m.mobile)}" data-name="${esc(m.name)}">संदेश तयार करा</button></div>`).join("")}</div>`;
 $("#sendAll").onclick=()=>{let t=$("#msgText").value;members.forEach((m,i)=>setTimeout(()=>wa(m.mobile,t.replaceAll("{नाव}",m.name||"सभासद")),i*800));};
 view.querySelectorAll("[data-msg]").forEach(b=>b.onclick=()=>wa(b.dataset.phone,$("#msgText").value.replaceAll("{नाव}",b.dataset.name)));return;}
 if(active==="reports"){let [r,e,fd,sh,st]=await Promise.all(["receipts","expenses","fds","shops","staff"].map(getRows));let sum=(a,k)=>a.reduce((v,x)=>v+(Number(x[k])||0),0);view.innerHTML=`<div class="grid">${[["पावत्यांची एकूण रक्कम",sum(r,"amount")],["खर्चाची एकूण रक्कम",sum(e,"amount")],["FD मूळ रक्कम",sum(fd,"principal")],["FD मिळालेले व्याज",sum(fd,"interestReceived")],["वार्षिक गाळे भाडे",sum(sh,"annualRent")],["वार्षिक म्युनिसिपल टॅक्स",sum(sh,"annualTax")],["कर्मचारी उचल शिल्लक",sum(st,"balance")]].map(([a,b])=>`<div class="card"><div>${a}</div><div class="metric">${money(b)}</div></div>`).join("")}</div><div class="notice">हा प्राथमिक एकत्रित अहवाल आहे. दिनांकानुसार आर्थिक वर्षाचे अचूक विवरण, थकबाकी व बँक जुळवणीसाठी नोंदी पूर्ण व पडताळलेल्या असाव्यात.</div>`;return;}
 if(active==="backup"){view.innerHTML=`<div class="panel"><h3>डेटा बॅकअप / पुनर्संचयित</h3><p>बॅकअप फाईल सुरक्षित ठेवा. Import करताना आधीचा डेटा बदलू शकतो; आधी बॅकअप घ्या.</p><button id="export">JSON बॅकअप डाउनलोड</button> <label class="secondary">JSON Import <input id="importFile" type="file" accept=".json,application/json"></label><div id="backupMsg"></div></div>`;$("#export").onclick=exportBackup;$("#importFile").onchange=importBackup;return;}
 if(labels[active]){let rows=await getRows(active);view.innerHTML=formFor(active)+tableFor(active,rows);$("#entryForm").onsubmit=async ev=>{ev.preventDefault();let fd=new FormData(ev.target),obj={};for(let [k,v] of fd.entries())obj[k]=v;for(let k of ["amount","principal","rate","maturityAmount","interestReceived","annualRent","annualTax","rentPaid","taxPaid","deposit","salary","advance","monthlyDeduction","totalDeducted","balance","grossSalary","deduction","netPaid"])if(k in obj)obj[k]=Number(obj[k]||0);if(active==="receipts"&&obj.type==="वार्षिक वर्गणी"&&!obj.amount)obj.amount=250; if(active==="receipts"&&obj.type==="संघ निधी"&&!obj.amount)obj.amount=1250;await addDoc(collection(db,active),{...obj,createdAt:serverTimestamp(),createdBy:currentUser.email});render();};view.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{if(confirm("ही नोंद कायमची हटवायची?")){await deleteDoc(doc(db,active,b.dataset.del));render();}});return;}
}
function wa(phone,msg){let p=String(phone||"").replace(/\D/g,"");if(p.length===10)p="91"+p;if(!p){alert("मोबाईल क्रमांक उपलब्ध नाही.");return;}location.href=`https://wa.me/${p}?text=${encodeURIComponent(msg||"नमस्कार")}`;}
async function exportBackup(){let out={exportedAt:new Date().toISOString(),collections:{}};for(let m of ["members","receipts","expenses","bank","fds","shops","staff"]){out.collections[m]=(await getRows(m)).map(({id,...x})=>x);}let a=document.createElement("a"),u=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:"application/json"}));a.href=u;a.download="bhusar-sangh-backup.json";a.click();URL.revokeObjectURL(u);}
async function importBackup(ev){let f=ev.target.files[0];if(!f)return;try{let data=JSON.parse(await f.text());if(!confirm("Import मुळे विद्यमान नोंदींमध्ये भर पडेल. पुढे जायचे?"))return;for(let [m,rows] of Object.entries(data.collections||{})){if(!["members","receipts","expenses","bank","fds","shops","staff"].includes(m))continue;for(let x of rows)await addDoc(collection(db,m),{...x,createdAt:serverTimestamp(),createdBy:currentUser.email,imported:true});}$("#backupMsg").textContent="Import पूर्ण."; }catch(e){$("#backupMsg").textContent="फाईल वाचता आली नाही: "+e.message;}}
$("#loginBtn").onclick=async()=>{try{await signInWithPopup(auth,new GoogleAuthProvider());}catch(e){statusEl.textContent="Login अयशस्वी: "+e.message;}};
$("#logoutBtn").onclick=()=>signOut(auth);
try{
 if(firebaseConfig.apiKey==="YOUR_API_KEY"||firebaseConfig.projectId==="YOUR_PROJECT_ID")throw new Error("firebase-config.js मध्ये तुमची Firebase config भरणे आवश्यक आहे.");
 const fb=initializeApp(firebaseConfig);auth=getAuth(fb);db=getFirestore(fb);
 onAuthStateChanged(auth,async user=>{currentUser=user;if(!user){appEl.classList.add("hidden");$("#loginBtn").classList.remove("hidden");$("#logoutBtn").classList.add("hidden");statusEl.textContent="अधिकृत Google खात्याने Login करा.";return;}
 if(!ADMIN_EMAILS.includes((user.email||"").toLowerCase())){await signOut(auth);statusEl.textContent="या ईमेलला प्रवेश परवानगी नाही.";return;}
 statusEl.textContent="Login यशस्वी: "+user.email;appEl.classList.remove("hidden");$("#loginBtn").classList.add("hidden");$("#logoutBtn").classList.remove("hidden");render();
 });
}catch(e){statusEl.innerHTML=`<span class="error">${esc(e.message)}</span>`;}
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
