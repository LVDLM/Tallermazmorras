/* Prepara una copia del WAD base: rótulos de la barra en español e imágenes de otro WAD convertidas a su paleta.
   uses: [{c:pieza,name:imagen}]; los nombres con "+" vienen del otro WAD. Devuelve el WAD y, por cada uno, el nombre que debe usar el mapa. */
const HOSTS={m:['POSS','SPOS','TROO','SARG','BOS2','BOSS','HEAD'],k:['BKEY','BSKU'],r:['RKEY','RSKU'],y:['YKEY','YSKU'],h:['STIM','MEDI','BON1'],t:['BON2','ARM1','ARM2','SOUL','BPAK'],w:['SHOT','MGUN','LAUN','PLAS','CSAW','BFUG'],
  x:['COLU','CBRA','CAND','ELEC','COL1','COL2','COL3','COL4','TRE1','TRE2','TBLU','TGRN','TRED','SMBT','SMGT','SMRT','SMIT','POL1','POL5','FCAN']};
/* enemigos de otros juegos que son versiones de uno de Doom */
const SAME={BARO:'BOSS'};
/* como quién actúa un enemigo de fuera si no se elige otra cosa (undefined: el primer tipo libre) */
const hostFor=name=>HOSTS.m.includes(name)?name:SAME[name];
/* letra en la que empieza la muerte violenta de cada enemigo base ('[' si no tiene) */
const GIBS={POSS:'M',SPOS:'M',TROO:'N'};
const FONT={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',H:'101101111101101',I:'111010010010111',L:'100100100100111',M:'101111111101101',N:'110101101101101',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111','.':'000000000000010'};
const BIG={'M':['10001', '11011', '10101', '10001', '10001', '10001'],'U':['10001', '10001', '10001', '10001', '10001', '01110'],'N':['10001', '11001', '10101', '10011', '10001', '10001'],'I':['111', '010', '010', '010', '010', '111'],'C':['01111', '10000', '10000', '10000', '10000', '01111'],'.':['0', '0', '0', '0', '0', '1'],'S':['01111', '10000', '01110', '00001', '00001', '11110'],'A':['01110', '10001', '10001', '11111', '10001', '10001'],'L':['10000', '10000', '10000', '10000', '10000', '11111'],'D':['11110', '10001', '10001', '10001', '10001', '11110'],'R':['11110', '10001', '10001', '11110', '10010', '10001']};
function applySkin(base,skin,uses,like={}){
  const map={},sizes={},busy=[];
  /* primero los que piden un comportamiento concreto, para que otro no les quite el tipo */
  const wanted=u=>u.c=='m'&&u.name[0]=='+'?like[u.name.slice(1)]||hostFor(u.name.slice(1)):undefined;
  uses=[...uses].sort((a,b)=>!wanted(a)-!wanted(b));
  const src=base.files[0],v=new DataView(src.buffer,src.byteOffset,src.byteLength),text=(d,o)=>String.fromCharCode(...d.subarray(o,o+8)).split('\0')[0].toUpperCase();
  const lumps=[];
  for(let i=0,n=v.getInt32(4,true),dir=v.getInt32(8,true);i<n;i++){const o=dir+i*16,p=v.getInt32(o,true);lumps.push({name:text(src,o+8),data:src.subarray(p,p+v.getInt32(o+4,true))})}
  const find=name=>lumps.findLast(l=>l.name==name);
  /* color más parecido de la paleta base */
  const pal=find('PLAYPAL').data,cache=new Map();
  const index=c=>{let i=cache.get(c);if(i===undefined){let best=1e9;for(let k=0;k<256;k++){const r=pal[k*3]-(c&255),g=pal[k*3+1]-(c>>8&255),b=pal[k*3+2]-(c>>16&255),d=2*r*r+4*g*g+3*b*b;if(d<best){best=d;i=k}}cache.set(c,i)}return i};
  /* imagen -> formato "patch" de Doom */
  function patch(img,left,top){
    const w=img.w,h=Math.min(img.h,254),out=[],cols=[];
    for(let x=0;x<w;x++){
      cols.push(8+4*w+out.length);
      for(let y=0;y<h;){
        if(!img.d[y*img.w+x]){y++;continue}
        const run=[];const start=y;while(y<h&&img.d[y*img.w+x])run.push(index(img.d[y++*img.w+x]));
        out.push(start,run.length,run[0],...run,run[run.length-1]);
      }
      out.push(255);
    }
    const d=new Uint8Array(8+4*w+out.length),dv=new DataView(d.buffer);
    [w,h,left,top].forEach((n,i)=>dv.setInt16(i*2,n,true));cols.forEach((o,i)=>dv.setInt32(8+i*4,o,true));d.set(out,8+4*w);return d;
  }
  /* alto de lo que se ve, sin el margen transparente */
  function tall(a){let top=-1,end=-1;for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++)if(a.d[y*a.w+x]){if(top<0)top=y;end=y;break}return top<0?0:end-top+1}
  /* Caída de un enemigo de fuera, como lista de imágenes hasta quedar en el suelo:
     1) las suyas sin rotación, 2) otra secuencia del archivo que empiece de pie y acabe tumbada
     (algunos packs le ponen otro nombre), 3) si no hay ninguna, se aplasta su propia imagen. */
  function deathOf(name,theirs){
    const still=list=>list.filter(l=>l.name[5]=='0').sort((a,b)=>a.name[4]<b.name[4]?-1:1);
    /* se corta cuando la figura vuelve a crecer, porque ahí empieza otra secuencia */
    const fall=list=>{const out=[];let low=0,first=0;for(const l of list){const a=skin.image(l.data),h=tall(a);
      if(!out.length){first=low=h}else if(low<first/2&&h>low*1.5+8)break;low=Math.min(low,h);out.push(a)}return out};
    const walk=theirs.filter(l=>l.name[5]!='0').map(l=>l.name[4]).filter(f=>f<'M').sort().pop()||'@';
    const own=still(theirs),after=own.filter(l=>l.name[4]>walk),mine=fall(after.length?after:own);
    if(mine.length>1)return mine;
    const front=theirs.find(l=>l.name[4]=='A'&&(l.name[5]=='1'||l.name[5]=='0'))||theirs[0],a=skin.image(front.data),stand=tall(a);
    const others=new Map();for(const l of skin.lumps)if(l.zone=='spr'){const k=l.name.slice(0,4);if(k!=name)(others.get(k)||others.set(k,[]).get(k)).push(l)}
    let best=[],score=0;
    for(const [k,list] of others){
      if(list.some(l=>l.name[5]!='0')||list.length<3)continue;
      const seq=still(list),h=tall(skin.image(seq[0].data));if(h<stand*.7||h>stand*1.4)continue;
      const f=fall(seq),points=f.length+(k[0]==name[0]?.5:0);
      if(f.length>=3&&tall(f[f.length-1])<h*.55&&points>score){best=f;score=points}
    }
    if(best.length)return best;
    return[.82,.6,.4,.22].map(k=>{const w=Math.round(a.w*(1+(1-k)*.4)),h=Math.max(4,Math.round(a.h*k)),d=new Uint32Array(w*h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)d[y*w+x]=a.d[(y*a.h/h|0)*a.w+(x*a.w/w|0)];return{w,h,d}});
  }
  translate();
  const used=new Set(uses.map(u=>u.name));
  const free=(list,ok)=>{const n=list.find(n=>!used.has(n)&&ok.test(n));if(!n)throw Error('El WAD base no tiene huecos para injertar imágenes.');used.add(n);return n};
  /* redibuja los rótulos de la barra de estado */
  function translate(){
    const near=(r,g,b)=>index((255<<24|b<<16|g<<8|r)>>>0),light=near(175,175,175),dark=near(12,12,12),color=i=>(255<<24|pal[i*3+2]<<16|pal[i*3+1]<<8|pal[i*3])>>>0;
    /* bold: letra grande de 5x6; si no, la pequeña de 3x5 */
    function write(img,text,cx,y,bold){
      const rows=ch=>bold?BIG[ch]:FONT[ch].match(/.../g),wide=t=>[...t].reduce((n,ch)=>n+rows(ch)[0].length+1,-1);
      let x=Math.round(cx-wide(text)/2);
      for(const ch of text){
        const g=rows(ch);
        for(const [off,col] of [[1,dark],[0,light]])g.forEach((line,j)=>[...line].forEach((bit,i)=>{
          const px=x+i+off,py=y+j+off;if(bit=='1'&&px<img.w&&py<img.h)img.d[py*img.w+px]=color(col)}));
        x+=g[0].length+1;
      }
    }
    /* borra copiando, fila a fila, el fondo limpio de una columna (o franja) vecina */
    const erase=(img,x0,x1,y0,y1,from,width=1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)img.d[y*img.w+x]=img.d[y*img.w+from+(x-x0)%width]};
    const redraw=(name,fn)=>{const l=find(name);if(!l)return;const img=base.image(l.data),d=l.data;if(fn(img)!==false)l.data=patch(img,d[4]|d[5]<<8,d[6]|d[7]<<8)};
    redraw('STBAR',img=>{
      if(img.w<320)return false;
      erase(img,5,43,23,30,3);write(img,'MUNIC.',24,24,true);
      erase(img,52,100,23,30,50);write(img,'SALUD',76,24,true);
      erase(img,187,232,23,30,185);write(img,'ARMAD.',208,24,true);
      /* Freedoom usa dibujos en lugar de palabras para la munición */
      if(find('FREEDOOM'))return;
      erase(img,249,273,3,29,300,14);
      ['BALAS','CARTU.','MISIL','BAT.'].forEach((t,i)=>write(img,t,261,5+i*6,false));
    });
    redraw('STARMS',img=>{erase(img,4,35,23,30,2);write(img,'ARMAS',20,24,true)});
  }
  const pnames=find('PNAMES');let names=[...pnames.data];const count=()=>(names.length-4)/8;
  const added=[];
  function addPatch(data){
    const name='SKIN'+added.length,at=count();added.push({name,data});
    for(let i=0;i<8;i++)names.push(name.charCodeAt(i)||0);return at;
  }
  function redefine(slot,num,w,h){
    for(const t of ['TEXTURE1','TEXTURE2']){
      const l=find(t);if(!l)continue;const d=l.data,dv=new DataView(d.buffer,d.byteOffset,d.byteLength);
      for(let i=0;i<dv.getInt32(0,true);i++){
        const o=dv.getInt32(4+i*4,true);if(text(d,o)!=slot)continue;
        const out=new Uint8Array(d.length+32),ov=new DataView(out.buffer),q=d.length;out.set(d);
        out.set(d.subarray(o,o+8),q);ov.setInt16(q+12,w,true);ov.setInt16(q+14,h,true);ov.setInt16(q+20,1,true);ov.setInt16(q+26,num,true);ov.setInt16(q+28,1,true);
        ov.setInt32(4+i*4,q,true);l.data=out;return;
      }
    }
  }
  const taken=new Set(uses.filter(u=>u.name[0]!='+').map(u=>u.name)),hosted={};let hazard=false;
  for(const {c,name:full} of uses){
    const own=full[0]!='+';
    const type=ROLES[c][1],name=own?full:full.slice(1);
    const piece='dDRYGIX'.includes(c)&&type=='tex';
    if(own&&c!='G'){map[c+'|'+full]=full;if(piece){const t=base.get(type,name);sizes[full]=[t.w,t.h]}continue}
    const img=(own?base:skin).get(type,name);
    if(type=='tex'){
      /* los muros miden 128: las texturas bajas se repiten (las puertas conservan su altura, bajo un dintel) */
      const h=Math.max('dDRY'.includes(c)?64:128,Math.min(img.h,'dDRY'.includes(c)?128:254)),tall={w:img.w,h,d:new Uint32Array(img.w*h)};
      for(let y=0;y<h;y++)tall.d.set(img.d.subarray((y%img.h)*img.w,(y%img.h)*img.w+img.w),y*img.w);
      /* las rejas conservan sus huecos */
      if(c!='G')for(let i=0;i<tall.d.length;i++)if(!tall.d[i])tall.d[i]=0xff000000;
      const slot=free(base.names.tex,c=='I'||c=='X'?/^SW1/:/^(?!SW|SKY|AAS|DOOR)/),num=addPatch(patch(tall,0,0));
      redefine(slot,num,tall.w,tall.h);
      if(piece)sizes[slot]=[img.w,img.h];
      if(c=='I'||c=='X'){
        /* un solo interruptor en el menú: aquí se busca su imagen activada */
        const on=[name.replace(/OFF$/,'ON'),name.replace(/_UP$/,'_DN'),name.replace(/_OFF$/,'_ON'),name.replace(/^SW1/,'SW2')].find(n=>n!=name&&(own?base:skin).names.tex.includes(n));
        let pressed=num,pw=tall.w,ph=tall.h;
        if(on){const a=(own?base:skin).get('tex',on),h2=Math.max(128,Math.min(a.h,254)),b={w:a.w,h:h2,d:new Uint32Array(a.w*h2)};
          for(let y=0;y<h2;y++)b.d.set(a.d.subarray((y%a.h)*a.w,(y%a.h)*a.w+a.w),y*a.w);for(let i=0;i<b.d.length;i++)if(!b.d[i])b.d[i]=0xff000000;
          pressed=addPatch(patch(b,0,0));pw=b.w;ph=h2}
        redefine('SW2'+slot.slice(3),pressed,pw,ph);
      }
      map[c+'|'+full]=slot;
    }else if(type=='flat'){
      const nukage=c=='^'&&!hazard&&!taken.has('NUKAGE1'),slot=nukage?'NUKAGE1':free(base.names.flat,/^(FLOOR|CEIL|FLAT)/),data=new Uint8Array(4096);if(nukage)hazard=true;
      for(let i=0;i<4096;i++)data[i]=index(img.d[i]);
      for(const n of nukage?['NUKAGE1','NUKAGE2','NUKAGE3']:[slot]){const l=find(n);if(l)l.data=data}
      const seq=name.match(/^(.*?)(\d+)$/);
      if(nukage&&seq&&!own)[1,2].forEach(k=>{const next=seq[1]+(+seq[2]+k);if(skin.names.flat.includes(next)){const a=skin.get('flat',next),l=find('NUKAGE'+(k+1));if(l)l.data=Uint8Array.from(a.d,index)}});
      map[c+'|'+full]=slot;
    }else{
      /* cada imagen distinta necesita su propio tipo del juego base */
      const usable=HOSTS[c].filter(h=>lumps.some(l=>l.name.startsWith(h))),done=hosted[c]||(hosted[c]=[]);
      const want=wanted({c,name:full}),free=h=>usable.includes(h)&&!taken.has(h)&&!done.includes(h);
      const host=free(want)?want:usable.find(free);
      if(want&&host!=want)busy.push({name,want,got:host||usable[0]});
      if(!host){map[c+'|'+full]=usable[0];continue}
      done.push(host);map[c+'|'+full]=host;
      const mine=lumps.filter(l=>l.name.startsWith(host)&&/^....[^0-9][0-8]/.test(l.name)&&l.data.length);
      if(c!='m'){const d=patch(img,img.left??img.w>>1,img.top??img.h);mine.forEach(l=>l.data=d);continue}
      /* enemigo: se emparejan los fotogramas con rotación y los de muerte (sin rotación) */
      const theirs=skin.lumps.filter(l=>l.name.startsWith(name)&&l.zone=='spr');
      const frames=(list,dead)=>[...new Set(list.filter(l=>(l.name[5]=='0')==dead).map(l=>l.name[4]))].sort();
      const made=new Map();
      const dies=deathOf(name,theirs);
      for(const l of mine){
        const dead=l.name[5]=='0';let from=frames(mine,dead),to=dead?dies:frames(theirs,false);if(!to.length)to=frames(theirs,true);
        /* el soldado de Doom muere con H-L y revienta con M-U: las dos secuencias deben acabar en el cadáver */
        const gib=GIBS[host]||'[';if(dead)from=from.filter(f=>(f<gib)==(l.name[4]<gib));
        const i=from.indexOf(l.name[4]),f=to[dead||from.length>to.length?Math.round(i*(to.length-1)/Math.max(1,from.length-1)):i];
        if(dead){if(!made.has(f)){const a=f;made.set(f,patch(a,a.left??a.w>>1,a.top??a.h))}l.data=made.get(f);continue}
        let got,flip=false;
        for(const t of theirs){
          if(t.name[4]==f&&(t.name[5]==l.name[5]||t.name[5]=='0')){got=t;flip=false;break}
          if(t.name[6]==f&&t.name[7]==l.name[5]){got=t;flip=true}
        }
        got=got||theirs.find(t=>t.name[4]==f)||theirs[0];
        const key=got.name+flip;
        if(!made.has(key)){
          const a=skin.image(got.data);let m=a;
          if(flip){m={w:a.w,h:a.h,top:a.top,left:a.left==null?undefined:a.w-a.left,d:new Uint32Array(a.w*a.h)};for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++)m.d[y*a.w+x]=a.d[y*a.w+a.w-1-x]}
          made.set(key,patch(m,m.left??a.w>>1,m.top??a.h));
        }
        l.data=made.get(key);
      }
    }
  }
  const nd=new Uint8Array(names);new DataView(nd.buffer).setInt32(0,count(),true);pnames.data=nd;
  const all=[...lumps,...added],size=12+all.reduce((n,l)=>n+l.data.length+16,0),out=new Uint8Array(size),ov=new DataView(out.buffer),put=(o,s)=>{for(let i=0;i<s.length;i++)out[o+i]=s.charCodeAt(i)};
  const shared=new Map();let pos=12;const dir=all.map(l=>{if(!shared.has(l.data)){shared.set(l.data,pos);out.set(l.data,pos);pos+=l.data.length}return[shared.get(l.data),l.data.length,l.name]});
  put(0,'IWAD');ov.setInt32(4,all.length,true);ov.setInt32(8,pos,true);
  dir.forEach(([p,n,name],i)=>{ov.setInt32(pos+i*16,p,true);ov.setInt32(pos+i*16+4,n,true);put(pos+i*16+8,name)});
  return{iwad:out.subarray(0,pos+all.length*16),map,size:sizes,busy};
}
