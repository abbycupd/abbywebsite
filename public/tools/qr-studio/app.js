"use strict";
const $=id=>document.getElementById(id);
const types={
 url:{label:"Website",title:"Website URL",fields:[["url","Website URL","https://abbybrennan.co.uk","url"]]},
 text:{label:"Text",title:"Plain text",fields:[["text","Message","Hello from QR Studio!","textarea"]]},
 wifi:{label:"Wi-Fi",title:"Wi-Fi network",fields:[["ssid","Network name","","text"],["password","Password","","password"],["security","Security","WPA","select"]]},
 email:{label:"Email",title:"Email message",fields:[["email","Email address","","email"],["subject","Subject","","text"],["body","Message","","textarea"]]},
 phone:{label:"Phone",title:"Telephone",fields:[["phone","Phone number","","tel"]]},
 contact:{label:"Contact",title:"Contact card",fields:[["name","Full name","","text"],["company","Company","","text"],["phone","Phone number","","tel"],["email","Email address","","email"],["website","Website","","url"]]}
};
let selected="url", values={}, logo=null,current=null,batch=[];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const wifiEscape=s=>String(s).replace(/[\\;,":]/g,"\\$&");
const vcardEscape=s=>String(s).replace(/\\/g,"\\\\").replace(/\r?\n/g,"\\n").replace(/[;,]/g,"\\$&");
function initFields(){Object.entries(types).forEach(([key,t])=>{values[key]=Object.fromEntries(t.fields.map(([id,_,val])=>[id,val]));});}
function selectType(key){selected=key;document.querySelectorAll(".type").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.type===key)));$("fields").innerHTML="";
 for(const [id,label,placeholder,type] of types[key].fields){let l=document.createElement("label"),input=document.createElement(type==="textarea"?"textarea":type==="select"?"select":"input");l.textContent=label;input.id="field-"+id;
 if(type==="select"){for(const [val,name] of [["WPA","WPA/WPA2/WPA3"],["WEP","WEP"],["nopass","Open network"]])input.add(new Option(name,val));}else if(type!=="textarea")input.type=type;
 input.value=values[key][id]||"";input.placeholder=placeholder;input.addEventListener("input",()=>{values[key][id]=input.value;update()});l.append(input);$("fields").append(l);}
 update();}
function payload(){const v=values[selected];switch(selected){
 case "url":{const s=v.url.trim();if(!s)return "";try{const u=new URL(/^[a-z][a-z0-9+.-]*:/i.test(s)?s:"https://"+s);if(!["http:","https:"].includes(u.protocol)||!u.hostname)return "";return u.href;}catch{return "";}}
 case "text":return v.text;
 case "wifi":return v.ssid.trim()?"WIFI:T:"+v.security+";S:"+wifiEscape(v.ssid)+";"+(v.security==="nopass"?"":"P:"+wifiEscape(v.password)+";")+";":"";
 case "email":return v.email.trim()?"mailto:"+v.email.trim()+"?subject="+encodeURIComponent(v.subject)+"&body="+encodeURIComponent(v.body):"";
 case "phone":return v.phone.trim()?"tel:"+v.phone.trim().replace(/[\s()-]/g,""):"";
 case "contact":return v.name.trim()?["BEGIN:VCARD","VERSION:3.0","FN:"+vcardEscape(v.name),...(v.company?["ORG:"+vcardEscape(v.company)]:[]),...(v.phone?["TEL:"+vcardEscape(v.phone)]:[]),...(v.email?["EMAIL:"+vcardEscape(v.email)]:[]),...(v.website?["URL:"+vcardEscape(v.website)]:[]),"END:VCARD"].join("\r\n"):"";}}
function settings(){return {fg:$("fg").value,bg:$("bg").value,transparent:$("transparent").checked,style:$("style").value,level:logo?"H":$("level").value,margin:Number($("margin").value),logo};}
function renderSVG(matrix,s){const n=matrix.length,m=s.margin,w=n+2*m;let path="",dots="";
 for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(matrix[row][col]){const x=col+m,y=row+m;const finder=(row<7&&col<7)||(row<7&&col>=n-7)||(row>=n-7&&col<7);if(s.style==="round"&&!finder)dots+='<rect x="'+x+'" y="'+y+'" width="1" height="1" rx=".22"/>';else path+="M"+x+" "+y+"h1v1h-1z";}
 let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+w+'" width="'+w+'" height="'+w+'" role="img" aria-label="QR code">';
 if(!s.transparent)out+='<rect width="'+w+'" height="'+w+'" fill="'+s.bg+'"/>';out+='<g fill="'+s.fg+'"><path d="'+path+'"/>'+dots+'</g>';
 if(s.logo){const size=Math.min(n*.14,7),at=(w-size)/2;out+='<rect x="'+(at-.65)+'" y="'+(at-.65)+'" width="'+(size+1.3)+'" height="'+(size+1.3)+'" rx=".55" fill="'+s.bg+'"/><image href="'+esc(s.logo)+'" x="'+at+'" y="'+at+'" width="'+size+'" height="'+size+'" preserveAspectRatio="xMidYMid meet"/>';}
 return out+"</svg>";}
function luminance(hex){const v=hex.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];}
function update(){const p=payload(),s=settings();$("fgText").textContent=s.fg.toUpperCase();$("bgText").textContent=s.bg.toUpperCase();$("previewType").textContent=types[selected].title;$("payload").textContent=selected==="wifi"?(values.wifi.ssid||""):(p||"No content");$("status").classList.remove("bad");$("warning").textContent="";current=null;$("qr").innerHTML="";$("dimensions").textContent="";
 if(p){try{const matrix=makeQR(p,s.level);current={matrix,svg:renderSVG(matrix,s),payload:p};$("qr").innerHTML=current.svg;$("dimensions").textContent=matrix.length+" × "+matrix.length+" modules";$("status").textContent="Code ready";const l1=luminance(s.fg),l2=luminance(s.bg),ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);let warnings=[];if(ratio<4.5||l1>=l2)warnings.push("Use dark modules on a light background for better scanning.");if(s.transparent)warnings.push("Place on a light, solid background.");if(s.logo)warnings.push("Logo added with maximum error correction; scan-test before sharing.");if(s.style==="round")warnings.push("Rounded modules need a scan test.");$("warning").textContent=warnings.join(" ");}catch(e){$("status").textContent="Content too large";$("status").classList.add("bad");$("warning").textContent="Shorten the content or lower error correction."}}
 else{$("status").textContent="Waiting for content";}
 for(const id of ["png","svg","print"])$(id).disabled=!current;
}
function download(data,name,type){const blob=data instanceof Blob?data:new Blob([data],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function svgFile(){return current.svg.replace(/width="\d+" height="\d+"/, 'width="1024" height="1024"');}
$("svg").onclick=()=>current&&download(svgFile(),"qr-studio.svg","image/svg+xml");
$("png").onclick=async()=>{if(!current)return;const s=Number($("size").value),url=URL.createObjectURL(new Blob([current.svg],{type:"image/svg+xml"}));try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement("canvas");canvas.width=canvas.height=s;const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;c.drawImage(img,0,0,s,s);canvas.toBlob(b=>b&&download(b,"qr-studio-"+s+".png","image/png"),"image/png");}catch{$("warning").textContent="PNG export failed. Try SVG instead."}finally{URL.revokeObjectURL(url);}};
$("print").onclick=()=>{if(!current)return;$("printArea").innerHTML=current.svg+"<p>"+esc($("printLabel").value)+"</p>";window.print();};
$("chooseLogo").onclick=()=>$("logo").click();
$("logo").onchange=async()=>{const f=$("logo").files[0];if(!f)return;if(f.size>3*1024*1024){$("logostatus").textContent="Please choose an image smaller than 3 MB.";return;}try{const bmp=await createImageBitmap(f);const canvas=document.createElement("canvas");const ratio=Math.min(1,256/Math.max(bmp.width,bmp.height));canvas.width=Math.max(1,Math.round(bmp.width*ratio));canvas.height=Math.max(1,Math.round(bmp.height*ratio));canvas.getContext("2d").drawImage(bmp,0,0,canvas.width,canvas.height);logo=canvas.toDataURL("image/png");$("removeLogo").hidden=false;$("logostatus").textContent="Logo added. Maximum correction is used.";$("level").value="H";$("level").disabled=true;update();}catch{$("logostatus").textContent="Could not read image."}};
$("removeLogo").onclick=()=>{logo=null;$("logo").value="";$("removeLogo").hidden=true;$("level").disabled=false;$("logostatus").textContent="";update();};
function parseCSV(s){const rows=[];let row=[],field="",quote=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quote&&s[i+1]==='"'){field+='"';i++;}else quote=!quote;}else if(c===","&&!quote){row.push(field);field="";}else if((c==="\n"||c==="\r")&&!quote){if(c==="\r"&&s[i+1]==="\n")i++;row.push(field);if(row.some(cell=>cell.trim()))rows.push(row);row=[];field="";}else field+=c;}if(quote)throw Error("Unclosed CSV quote");row.push(field);if(row.some(cell=>cell.trim()))rows.push(row);return rows;}
const utf8=new TextEncoder();
function crc32(data){let c=0xffffffff;for(const b of data){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function zip(files){let offset=0,locals=[],centrals=[];for(const f of files){const n=utf8.encode(f.name),d=utf8.encode(f.data),crc=crc32(d);const lh=new Uint8Array(30+n.length);const lv=new DataView(lh.buffer);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint32(14,crc,true);lv.setUint32(18,d.length,true);lv.setUint32(22,d.length,true);lv.setUint16(26,n.length,true);lh.set(n,30);const ch=new Uint8Array(46+n.length);const cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,crc,true);cv.setUint32(20,d.length,true);cv.setUint32(24,d.length,true);cv.setUint16(28,n.length,true);cv.setUint32(42,offset,true);ch.set(n,46);locals.push(lh,d);centrals.push(ch);offset+=lh.length+d.length;}const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,centrals.reduce((a,b)=>a+b.length,0),true);v.setUint32(16,offset,true);return new Blob([...locals,...centrals,end],{type:"application/zip"});}
$("chooseCSV").onclick=()=>$("csv").click();
$("csv").onchange=async()=>{batch=[];$("bulkExport").disabled=true;const f=$("csv").files[0];if(!f)return;try{if(f.size>1024*1024)throw Error("CSV exceeds 1 MB.");let rows=parseCSV((await f.text()).replace(/^\uFEFF/,""));if(rows[0]&&["value","url","text","data","content"].includes(rows[0][0].trim().toLowerCase()))rows.shift();batch=rows.filter(r=>r[0].trim()).map(r=>[r[0],r[1]]);if(batch.length===0||batch.length>100)throw Error("Choose a CSV with 1–100 non-empty rows.");$("csvStatus").textContent=batch.length+" codes ready";$("bulkExport").disabled=false;}catch(e){$("csvStatus").textContent=e.message;batch=[];}};
$("bulkExport").onclick=()=>{try{const s=settings();let files=batch.map(([data,name],i)=>{const safe=(name||"code").replace(/[^a-zA-Z0-9._-]/g,"-").slice(0,60)||"code";const matrix=makeQR(data,s.level);return{name:String(i+1).padStart(3,"0")+"-"+safe+".svg",data:renderSVG(matrix,s)};});download(zip(files),"qr-studio-batch.zip");$("csvStatus").textContent=files.length+" SVGs exported";}catch(e){$("csvStatus").textContent="One or more codes exceed the QR capacity. Shorten the content or lower correction.";}};
initFields();for(const [key,t] of Object.entries(types)){const b=document.createElement("button");b.type="button";b.className="type";b.dataset.type=key;b.textContent=t.label;b.onclick=()=>selectType(key);$("types").append(b);}
for(const id of ["fg","bg","style","level","transparent","margin"])$(id).addEventListener("input",update);
$("reset").onclick=()=>{initFields();$("fg").value="#172943";$("bg").value="#ffffff";$("style").value="square";$("level").value="M";$("margin").value="4";$("transparent").checked=false;$("removeLogo").click();selectType("url");};
selectType("url");
