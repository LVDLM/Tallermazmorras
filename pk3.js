/* Lectura de PK3 (un ZIP con las imágenes en carpetas). Se convierten en la misma lista de entradas
   que saldría de un WAD; cada una se descomprime solo cuando hace falta. */

/* PNG -> {w,h,d:Uint32Array RGBA}; los píxeles transparentes quedan a 0 */
function decodePng(u){
  const v=new DataView(u.buffer,u.byteOffset,u.byteLength),idat=[];
  let w=0,h=0,depth=8,type=0,lace=0,plte=null,trns=null,anchor=null;
  for(let o=8;o+8<=u.length;){
    const len=v.getUint32(o),tag=String.fromCharCode(...u.subarray(o+4,o+8)),d=u.subarray(o+8,o+8+len);o+=len+12;
    if(tag=='IHDR'){w=v.getUint32(16);h=v.getUint32(20);depth=d[8];type=d[9];lace=d[12]}
    else if(tag=='PLTE')plte=d;else if(tag=='grAb')anchor=[v.getInt32(o-len-4),v.getInt32(o-len)];else if(tag=='tRNS')trns=d;else if(tag=='IDAT')idat.push(d);else if(tag=='IEND')break;
  }
  if(!w||!h||w>2048||h>2048)throw Error('Imagen con un tamaño no válido.');
  const all=new Uint8Array(idat.reduce((n,d)=>n+d.length,0));idat.reduce((at,d)=>(all.set(d,at),at+d.length),0);
  const raw=fflate.unzlibSync(all),ch=[1,0,3,1,2,0,4][type],bpp=Math.max(1,ch*depth>>3),out=new Uint32Array(w*h);
  const sample=(line,i)=>depth==8?line[i]:depth==16?line[i*2]:line[i*depth>>3]>>(8-depth-(i*depth&7))&((1<<depth)-1);
  const gray=s=>depth<8?Math.round(s*255/((1<<depth)-1)):s,key=trns&&type!=3?Array.from({length:trns.length/2},(_,i)=>depth==16?trns[i*2]:trns[i*2+1]):null;
  let at=0;
  /* una pasada normal, o las siete del entrelazado Adam7 */
  for(const [x0,y0,dx,dy] of lace?[[0,0,8,8],[4,0,8,8],[0,4,4,8],[2,0,4,4],[0,2,2,4],[1,0,2,2],[0,1,1,2]]:[[0,0,1,1]]){
    const pw=Math.ceil((w-x0)/dx),ph=Math.ceil((h-y0)/dy);if(pw<1||ph<1)continue;
    const size=Math.ceil(pw*ch*depth/8);let prev=new Uint8Array(size);
    for(let j=0;j<ph;j++){
      const filter=raw[at++],line=raw.slice(at,at+size);at+=size;
      for(let i=0;i<size;i++){
        const a=i>=bpp?line[i-bpp]:0,b=prev[i],c=i>=bpp?prev[i-bpp]:0;
        if(filter==1)line[i]+=a;else if(filter==2)line[i]+=b;else if(filter==3)line[i]+=(a+b)>>1;
        else if(filter==4){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);line[i]+=pa<=pb&&pa<=pc?a:pb<=pc?b:c}
      }
      prev=line;
      for(let i=0;i<pw;i++){
        let r,g,b,a=255;
        if(type==3){const s=sample(line,i);r=plte[s*3];g=plte[s*3+1];b=plte[s*3+2];if(trns&&s<trns.length)a=trns[s]}
        else if(type==0||type==4){const s=sample(line,i*ch);r=g=b=gray(s);if(type==4)a=sample(line,i*ch+1);else if(key&&s==key[0])a=0}
        else{const s=[0,1,2].map(k=>sample(line,i*ch+k));[r,g,b]=s;if(type==6)a=sample(line,i*ch+3);else if(key&&s.every((x,k)=>x==key[k]))a=0}
        if(a>=128)out[(y0+j*dy)*w+x0+i*dx]=(255<<24|b<<16|g<<8|r)>>>0;
      }
    }
  }
  return anchor?{w,h,d:out,left:anchor[0],top:anchor[1]}:{w,h,d:out};
}
const isPng=d=>d.length>8&&d[0]==137&&d[1]==80&&d[2]==78&&d[3]==71;

/* entradas de un ZIP, leídas de su índice final */
function unzip(buffer){
  const u=new Uint8Array(buffer),v=new DataView(buffer);
  let end=u.length-22;while(end>=0&&v.getUint32(end,true)!=0x06054b50)end--;
  if(end<0)throw Error('El PK3 está incompleto o no es un archivo ZIP.');
  const list=[];
  for(let i=0,n=v.getUint16(end+10,true),o=v.getUint32(end+16,true);i<n;i++){
    const method=v.getUint16(o+10,true),packed=v.getUint32(o+20,true),size=v.getUint32(o+24,true),nl=v.getUint16(o+28,true),local=v.getUint32(o+42,true);
    const path=new TextDecoder().decode(u.subarray(o+46,o+46+nl));o+=46+nl+v.getUint16(o+30,true)+v.getUint16(o+32,true);
    if(!size||path.endsWith('/'))continue;
    let cache;
    list.push({path,method,get data(){
      if(cache)return cache;
      if(size>64e6)throw Error('Un archivo del PK3 es demasiado grande.');
      const from=local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true),body=u.subarray(from,from+packed);
      return cache=method==0?body:fflate.inflateSync(body,{out:new Uint8Array(size)});
    }});
  }
  return list;
}

/* PK3 -> {lumps, composed, skipped}; lumps lleva la zona (tex, flat, spr) según la carpeta */
function readPk3(buffer){
  const ZONES={textures:'tex',flats:'flat',sprites:'spr',patches:'',music:''},lumps=[],used=new Set(),defs=[];let skipped=0;
  const clean=s=>s.toUpperCase().replace(/[^A-Z0-9_-]/g,'_');
  /* los nombres de un PK3 pueden ser largos; el motor solo admite 8 letras, siempre asignadas igual */
  const alias=(full,zone)=>{
    const door=zone=='tex'&&/door/i.test(full)&&full.length>8;
    let name=door?'DOOR01':clean(full).slice(0,8),n=1;
    while(used.has(zone+name))name=(door?'DOOR':clean(full).slice(0,6))+String(++n).padStart(2,'0');
    used.add(zone+name);return name;
  };
  const add=(name,zone,entry,full)=>lumps.push({name,zone,full,get data(){return entry.data}});
  for(const e of unzip(buffer).sort((a,b)=>a.path<b.path?-1:1)){
    const parts=e.path.split('/'),file=parts.at(-1),dot=file.lastIndexOf('.'),base=dot>0?file.slice(0,dot):file,ext=dot>0?file.slice(dot+1).toLowerCase():'';
    if(file[0]=='.'||parts[0]=='__MACOSX')continue;
    const k=parts.slice(0,-1).findIndex(p=>p.toLowerCase() in ZONES),zone=k<0?null:ZONES[parts[k].toLowerCase()],folder=k<0?'':parts[k].toLowerCase();
    if(e.method!=0&&e.method!=8){skipped++;continue}
    if(ext=='wad'&&folder!='maps'){
      /* un WAD dentro del PK3: sus entradas se suman tal cual */
      const u=e.data,v=new DataView(u.buffer,u.byteOffset,u.byteLength);let z='';
      for(let i=0,n=v.getInt32(4,true),dir=v.getInt32(8,true);i<n;i++){
        const o=dir+i*16,name=String.fromCharCode(...u.subarray(o+8,o+16)).split('\0')[0].toUpperCase(),data=u.subarray(v.getInt32(o,true),v.getInt32(o,true)+v.getInt32(o+4,true));
        if(/^(F|FF)_START$/.test(name))z='flat';else if(/^(S|SS)_START$/.test(name))z='spr';else if(/^(F|FF|S|SS)_END$/.test(name))z='';
        lumps.push({name,zone:z,data});
      }
    }else if(zone!=null){
      if(/^(jpe?g|tga|dds|pcx|bmp)$/.test(ext)){skipped++;continue}
      if(folder=='sprites')add(file.slice(0,dot<0?8:Math.min(8,dot)).toUpperCase().replace(/\^/g,'\\'),'spr',e,base);
      else add(alias(base,zone),zone,e,parts.slice(k).join('/').replace(/\.[^.]*$/,''));
    }else if(/^[A-Z0-9_]{4}[A-Z\[\]^][0-8]([A-Z\[\]^][0-8])?$/i.test(base)&&(ext=='png'||ext=='lmp'||!ext)){
      /* un ZIP de sprites sueltos, sin carpeta sprites/: se reconocen por el nombre */
      add(base.toUpperCase().replace(/\^/g,'\\'),'spr',e,base);
    }else if(parts.length<=2){
      const name=base.toUpperCase();
      if(name=='TEXTURES')defs.push(e);
      else if(/^(PLAYPAL|PNAMES|TEXTURE[12])$/.test(name))add(name,'',e,base);
    }
  }
  return{lumps,defs:defs.map(e=>new TextDecoder().decode(e.data)),skipped,alias};
}

/* texturas compuestas que se describen en el archivo de texto TEXTURES */
function parseTextures(text){
  const out=[],src=text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,''),head=/\b(walltexture|texture|flat)\s+(?:optional\s+)?"?([^",\s{]+)"?\s*,\s*(\d+)\s*,\s*(\d+)\s*\{/gi;
  let m;
  while((m=head.exec(src))){
    let depth=1,i=head.lastIndex;for(;i<src.length&&depth;i++)depth+=src[i]=='{'?1:src[i]=='}'?-1:0;
    const parts=[...src.slice(head.lastIndex,i).matchAll(/\bpatch\s+"?([^",\s]+)"?\s*,\s*(-?\d+)\s*,\s*(-?\d+)/gi)].map(p=>({patch:p[1],x:+p[2],y:+p[3]}));
    out.push({zone:m[1].toLowerCase()=='flat'?'flat':'tex',name:m[2],w:+m[3],h:+m[4],parts});head.lastIndex=i;
  }
  return out;
}
