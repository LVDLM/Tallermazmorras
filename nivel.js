/* Convierte la cuadrícula en un mapa de Doom (PWAD) con su propio BSP */
function buildWad(grid,pick,mapName,of){
  const [W,H]={192:[16,12],432:[24,18],768:[32,24],1200:[40,30]}[grid.length],C=128,LO=56,HI=72;
  const at=(x,y)=>x<0||y<0||x>=W||y>=H?undefined:grid[y*W+x];
  const solid=c=>c===undefined||c=='#'||c=='I'||c=='X',door=c=>c!==undefined&&'dDRY'.includes(c),thin=c=>door(c)||c=='G';
  const isWall=(x,y)=>solid(at(x,y));
  const special={d:1,D:26,R:28,Y:27};
  const THINGS={m:[3004,{POSS:3004,SPOS:9,CPOS:65,TROO:3001,SARG:3002,SKUL:3006,HEAD:3005,BOS2:69,BOSS:3003,SKEL:66,FATT:67,PAIN:71,VILE:64,CYBR:16,SSWV:84}],
    k:[5,{BSKU:40}],r:[13,{RSKU:38}],y:[6,{YSKU:39}],h:[2011,{MEDI:2012,BON1:2014}],t:[2015,{ARM1:2018,ARM2:2019,SOUL:2013,BPAK:8,MEGA:83,PSTR:2023,PINV:2022,PINS:2024,PMAP:2026,PVIS:2045,SUIT:2025}],w:[2001,{MGUN:2002,LAUN:2003,PLAS:2004,CSAW:2005,BFUG:2006,SGN2:82}],
    x:[2028,{CBRA:35,CAND:34,ELEC:48,BAR1:2035,COL1:30,COL2:31,COL3:32,COL4:33,TRE1:43,TRE2:54,TBLU:44,TGRN:45,TRED:46,SMBT:55,SMGT:56,SMRT:57,SMIT:47,POL1:25,POL5:24,FCAN:70,COL5:36,COL6:37,CEYE:41,FSKU:42,TLMP:85,TLP2:86,POL2:28,POL3:29,POL4:27,POL6:26,GOR1:49,GOR2:50,GOR3:51,GOR4:52,GOR5:53,HDB1:73,HDB2:74,HDB3:75,HDB4:76,HDB5:77,HDB6:78,POB1:79,POB2:80,BRS1:81}]};
  /* hacia dónde se extiende una puerta, una reja o un interruptor: 'x' de oeste a este, 'y' de norte a sur */
  const axis=(x,y)=>{
    const c=at(x,y),held=(a,b)=>isWall(a,b)||thin(c)&&at(a,b)==c;
    const openNS=!isWall(x,y-1)||!isWall(x,y+1),openWE=!isWall(x-1,y)||!isWall(x+1,y);
    if(thin(c)){const h=held(x-1,y)+held(x+1,y),v=held(x,y-1)+held(x,y+1);return h>v?'x':v>h?'y':openNS?'x':'y'}
    if((isWall(x,y-1)||isWall(x,y+1))&&openWE&&!(isWall(x-1,y)||isWall(x+1,y)))return'y';
    return openNS?'x':'y';
  };
  /* ¿se une un muro con su vecino en esa dirección? */
  const joins=(x,y,dir)=>isWall(x,y)||thin(at(x,y))&&axis(x,y)==dir;
  /* cada puerta, reja o interruptor ocupa lo que mide su imagen, centrada en la casilla */
  const span=i=>{const size=pick.size&&pick.size[of(i)]||[128,128],w=Math.min(size[0],128);return{s:(128-w)/2,e:(128+w)/2,h:Math.max(64,Math.min(size[1],128))}};
  /* rejilla de cortes: cada casilla se divide solo donde hace falta */
  const cx=[...Array(W)].map(()=>new Set([0,LO,HI])),cy=[...Array(H)].map(()=>new Set([0,LO,HI])),frames=[];
  const cut=(sets,i,v)=>{if(v<0){i--;v+=C}else if(v>=C){i++;v-=C}if(sets[i])sets[i].add(v)};
  grid.forEach((c,i)=>{
    if(!thin(c)&&c!='I'&&c!='X')return;
    const x=i%W,y=i/W|0,a=axis(x,y),{s,e,h}=span(i),[along,across,k,m]=a=='x'?[cx,cy,x,y]:[cy,cx,y,x];
    cut(along,k,s);cut(along,k,e);
    if(c=='G')cut(across,m,64);
    if(door(c)&&h<128){cut(across,m,LO-4);cut(across,m,HI+4)}
    if(pick.frames&&pick.frames[c]){
      /* puertas con llave: una franja de color en el muro a cada lado de la hoja */
      cut(along,k,s-8);cut(along,k,e+8);
      for(const [from,to] of [[s-8,s],[e,e+8]])frames.push({a,line:m*C,from:k*C+from,to:k*C+to,tex:pick.frames[c]});
    }
  });
  const coords=sets=>[...sets.flatMap((set,i)=>[...set].sort((a,b)=>a-b).map(v=>i*C+v)),sets.length*C];
  const xs=coords(cx),ys=coords(cy),NX=xs.length-1,NY=ys.length-1;
  const sectors=[],ids={};
  const sector=(key,fp,ceil,light,sp,tag)=>{if(!(key in ids)){ids[key]=sectors.length;sectors.push({f:0,c:ceil,fp,cp:pick.C,l:light,s:sp,t:tag})}return ids[key]};
  const plain=()=>sector('.',pick['.'],128,160,0,0);
  const floorOf=i=>{const c=grid[i];if(c!='^'&&c!='E')return plain();const fp=of(i);return sector(c+fp,fp,128,c=='E'?255:176,c=='^'?7:0,0)};
  /* qué hay en cada pieza: null si es macizo, o el número de su sector */
  const piece=(u,v)=>{
    const x=u/C|0,y=v/C|0,lu=u%C,lv=v%C,c=at(x,y),i=y*W+x,bx=lu<LO?-1:lu<HI?0:1,by=lv<LO?-1:lv<HI?0:1;
    if(solid(c)){
      if(!bx&&!by)return null;
      const sw=c!='#'&&axis(x,y);
      if(sw=='x'&&!by||sw=='y'&&!bx)return null;
      /* dos muros en diagonal se tocan por la esquina para que no haya un atajo entre ellos */
      const diag=(dx,dy)=>isWall(x+dx,y+dy)&&!isWall(x+dx,y)&&!isWall(x,y+dy);
      if(!by){if(joins(x+bx,y,'x')||diag(bx,1)||diag(bx,-1))return null}
      else if(!bx){if(joins(x,y+by,'y')||diag(1,by)||diag(-1,by))return null}
      else if(diag(bx,by)||joins(x+bx,y,'x')&&joins(x,y+by,'y')&&isWall(x+bx,y+by))return null;
      /* el hueco que libera el muro pertenece al suelo de al lado; los pinchos llegan hasta él */
      for(const [dx,dy] of [[bx,0],[0,by],[bx,by]])if((dx||dy)&&at(x+dx,y+dy)=='^')return floorOf((y+dy)*W+x+dx);
      return plain();
    }
    if(!thin(c))return floorOf(i);
    const a=axis(x,y),{s,e,h}=span(i),along=a=='x'?lu:lv,across=a=='x'?lv:lu,inside=along>=s&&along<e,slab=across>=LO&&across<HI;
    if(slab&&!inside)return null;
    if(door(c)){
      if(slab){
        /* dos puertas iguales seguidas se abren a la vez */
        let px=x,py=y;const same=(p,q)=>at(p,q)==c&&axis(p,q)==a;
        if(a=='x')while(same(px-1,py))px--;else while(same(px,py-1))py--;
        return sector('d'+px+','+py,pick['.'],0,160,0,0);
      }
      /* dintel: el hueco mide lo mismo que la imagen de la puerta */
      if(h<128&&inside&&across>=LO-4&&across<HI+4)return sector('L'+h,pick['.'],h,160,0,0);
    }
    return plain();
  };
  const grid2=[...Array(NY)].map((_,j)=>[...Array(NX)].map((_,i)=>piece(xs[i],ys[j])));
  const get=(i,j)=>i<0||j<0||i>=NX||j>=NY?null:grid2[j][i];
  const doorSector=new Set(Object.keys(ids).filter(k=>k[0]=='d').map(k=>ids[k])),doorChar={};
  Object.keys(ids).forEach(k=>{if(k[0]=='d'){const [x,y]=k.slice(1).split(',').map(Number);doorChar[ids[k]]=[at(x,y),y*W+x]}});
  const exit=new Set(Object.keys(ids).filter(k=>k[0]=='E').map(k=>ids[k]));
  const verts=[],vid={},V=(u,v)=>{const k=u+','+v;if(!(k in vid)){vid[k]=verts.length;verts.push([u,H*C-v])}return vid[k]};
  const sides=[],lines=[],hor={},ver={};
  const side=(sector,x,up,mid)=>sides.push({sector,x,up:up||'-',low:'-',mid:mid||'-'})-1;
  /* un tramo de borde entre dos piezas, de (u0,v0) a (u1,v1); "front" queda a su derecha */
  function edge(u0,v0,u1,v1,front,back,solidAt){
    /* sin líneas dentro de una puerta: el motor la tomaría por vecina de sí misma y no subiría */
    if(front===back&&doorSector.has(front))return -1;
    const du=Math.sign(u1-u0),dv=Math.sign(v1-v0),along=u0*du-v0*dv,flat=dv==0,mu=(u0+u1)/2,mv=(v0+v1)/2;
    const L={a:V(u0,v0),b:V(u1,v1),flags:1,special:0,tag:0,front:0,back:-1};
    /* desplazamiento para que una imagen empiece en el borde de su hueco */
    const fit=(cell,s,e)=>(flat?du:dv)>0?(flat?u0:v0)-(cell*C+s):cell*C+e-(flat?u0:v0);
    if(back===null){
      const [pu,pv]=solidAt,x=Math.floor(pu/C),y=Math.floor(pv/C),c=at(x,y),i=y*W+x;
      let tex=c=='#'?of(i):pick['#'],x0=along,sec=front;
      if((c=='I'||c=='X')&&axis(x,y)==(flat?'x':'y')){
        const {s,e}=span(i),p=(flat?mu:mv)%C;
        if(p>s&&p<e){tex=of(i);x0=fit(flat?x:y,s,e);L.special=c=='I'?103:11;L.tag=c=='I'?1:0}
      }
      for(const f of frames){
        const p=flat?mu:mv,q=flat?mv:mu;
        if(f.a==(flat?'x':'y')&&p>f.from&&p<f.to&&(q==f.line+LO||q==f.line+HI))tex=f.tex;
      }
      if(doorSector.has(front)){tex='DOORTRAK';L.flags|=16;x0=along}
      L.front=side(sec,x0,'-',tex);
    }else{
      L.flags=4;L.back=1;
      const hi=sectors[front].c,lo=sectors[back].c;
      let up='-',x0=along;
      if(doorSector.has(back)&&!doorSector.has(front)){
        const [c,i]=doorChar[back],x=i%W,y=i/W|0;
        L.flags|=16;
        if(axis(x,y)==(flat?'x':'y')){
          L.special=special[c];
          const cell=(flat?mu:mv)/C|0,{s,e}=span(flat?y*W+cell:cell*W+x);
          up=of(flat?y*W+cell:cell*W+x);x0=fit(cell,s,e);
        }else up='DOORTRAK';
      }else if(lo<hi)up=pick['#'];
      else if(front==back)L.flags|=128;
      if(exit.has(front)!=exit.has(back))L.special=52;
      L.front=side(front,x0,up);L.back=side(back,along);
    }
    lines.push(L);return lines.length-1;
  }
  /* bordes horizontales (j) y verticales (i) */
  for(let j=0;j<=NY;j++)for(let i=0;i<NX;i++){
    const n=get(i,j-1),s=get(i,j),u0=xs[i],u1=xs[i+1],v=ys[j];
    if(n===null&&s===null)continue;
    if(n===null)hor[i+','+j]=[edge(u0,v,u1,v,s,null,[u0,v-1]),null,0];
    else if(s===null)hor[i+','+j]=[edge(u1,v,u0,v,n,null,[u0,v]),0,null];
    else{
      const south=sectors[s].c>=sectors[n].c,li=south?edge(u0,v,u1,v,s,n):edge(u1,v,u0,v,n,s);
      hor[i+','+j]=[li,south?1:0,south?0:1];
    }
  }
  for(let i=0;i<=NX;i++)for(let j=0;j<NY;j++){
    const w=get(i-1,j),e=get(i,j),v0=ys[j],v1=ys[j+1],u=xs[i];
    if(w===null&&e===null)continue;
    if(w===null)ver[i+','+j]=[edge(u,v1,u,v0,e,null,[u-1,v0]),null,0];
    else if(e===null)ver[i+','+j]=[edge(u,v0,u,v1,w,null,[u,v0]),0,null];
    else{
      const east=sectors[e].c>=sectors[w].c,li=east?edge(u,v1,u,v0,e,w):edge(u,v0,u,v1,w,e);
      ver[i+','+j]=[li,east?1:0,east?0:1];
    }
  }
  /* rejas: una línea en medio del hueco, con la imagen calada a los dos lados */
  const grates={};
  grid.forEach((c,i)=>{
    if(c!='G')return;
    const x=i%W,y=i/W|0,a=axis(x,y),{s,e}=span(i),mid=(a=='x'?y:x)*C+64;
    const list=a=='x'?xs:ys,k=(a=='x'?ys:xs).indexOf(mid);
    for(let n=0;n<list.length-1;n++){
      const p=list[n],q=list[n+1],base=(a=='x'?x:y)*C;
      if(p<base+s||q>base+e)continue;
      /* se sustituye el borde vacío de esa posición por la línea de la reja */
      const map=a=='x'?hor:ver,key=a=='x'?n+','+k:k+','+n,L=lines[map[key][0]],sec=plain(),mu=a=='x';
      L.flags=5;L.tag=2;
      const first=verts[L.a],forward=mu?first[0]==p:H*C-first[1]==p;
      const front=forward?p-base-s:base+e-q,back=forward?base+e-q:p-base-s;
      sides[L.front]={sector:sec,x:front,up:'-',low:'-',mid:of(i)};
      sides[L.back]={sector:sec,x:back,up:'-',low:'-',mid:of(i)};
      grates[a+key]=true;
    }
  });
  /* árbol BSP: rectángulos de un mismo sector, sin macizo ni rejas dentro */
  const segs=[],subs=[],nodes=[];
  const box=(i0,i1,j0,j1)=>[H*C-ys[j0],H*C-ys[j1],xs[i0],xs[i1]];
  function segsOf(list){
    const first=segs.length;
    for(const [li,s] of list){
      const L=lines[li],a=s?L.b:L.a,b=s?L.a:L.b;
      segs.push([a,b,Math.round(Math.atan2(verts[b][1]-verts[a][1],verts[b][0]-verts[a][0])/(2*Math.PI)*65536)&65535,li,s,0]);
    }
    subs.push([segs.length-first,first]);return 0x8000|(subs.length-1);
  }
  function bsp(i0,i1,j0,j1){
    const vx=[],vy=[];let open=false;
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)if(get(i,j)!==null)open=true;
    if(!open)return null;
    for(let i=i0+1;i<i1;i++)for(let j=j0;j<j1;j++)if(get(i,j)!==get(i-1,j)||grates['y'+i+','+j]){vx.push(i);break}
    for(let j=j0+1;j<j1;j++)for(let i=i0;i<i1;i++)if(get(i,j)!==get(i,j-1)||grates['x'+i+','+j]){vy.push(j);break}
    if(!vx.length&&!vy.length){
      const list=[];
      for(let i=i0;i<i1;i++)list.push([hor[i+','+j0][0],hor[i+','+j0][2]],[hor[i+','+j1][0],hor[i+','+j1][1]]);
      for(let j=j0;j<j1;j++)list.push([ver[i0+','+j][0],ver[i0+','+j][2]],[ver[i1+','+j][0],ver[i1+','+j][1]]);
      return segsOf(list.filter(e=>e[0]>=0));
    }
    const byX=vx.length&&(!vy.length||xs[i1]-xs[i0]>=ys[j1]-ys[j0]),at_=byX?vx[vx.length>>1]:vy[vy.length>>1];
    /* derecha de la partición: este (vertical) o sur (horizontal) */
    const right=byX?[at_,i1,j0,j1]:[i0,i1,at_,j1],left=byX?[i0,at_,j0,j1]:[i0,i1,j0,at_];
    const r=bsp(...right),l=bsp(...left);
    if(r===null)return l;
    if(l===null)return r;
    nodes.push([...(byX?[xs[at_],0,0,C]:[0,H*C-ys[at_],C,0]),...box(...right),...box(...left),r,l]);
    return nodes.length-1;
  }
  bsp(0,NX,0,NY);
  /* en mapas grandes, los bordes que ningún sector usa desbordarían los índices de 16 bits */
  {
    const used=[...new Set(segs.map(g=>g[3]))].sort((a,b)=>a-b),to=new Map(used.map((li,n)=>[li,n])),keptSides=[];
    const keptLines=used.map(li=>{const L={...lines[li]};for(const k of ['front','back'])if(L[k]>=0){keptSides.push(sides[L[k]]);L[k]=keptSides.length-1}return L});
    segs.forEach(g=>g[3]=to.get(g[3]));
    lines.length=0;for(const L of keptLines)lines.push(L);
    sides.length=0;for(const s of keptSides)sides.push(s);
    if(Math.max(segs.length,lines.length,sides.length,verts.length)>32000)throw Error('El mapa es demasiado complejo: quita algunos muros o usa un tamaño menor.');
  }
  const things=[];
  grid.forEach((c,i)=>{
    const x=i%W,y=i/W|0,px=x*C+C/2,py=(H-y)*C-C/2;
    if(c=='P'){
      const d=[[1,0,0],[0,1,270],[0,-1,90],[-1,0,180]].find(([dx,dy])=>!solid(at(x+dx,y+dy)));
      things.unshift([px,py,d?d[2]:0,1,7]);
    }else if(THINGS[c])things.push([px,py,270,THINGS[c][1][of(i)]||THINGS[c][0],7]);
  });
  const ser=items=>{const out=[];for(const [type,v] of items){
    if(type=='s')out.push(v&255,v>>8&255);else for(let i=0;i<8;i++)out.push(v.charCodeAt(i)||0)}return new Uint8Array(out)};
  const sh=a=>ser(a.flat().map(v=>['s',v]));
  const cols=W,rows=H,B=128,head=[0,0,cols,rows],offs=[],lists=[];let off=4+cols*rows;
  for(let by=0;by<rows;by++)for(let bx=0;bx<cols;bx++){
    const list=[0];
    lines.forEach((L,i)=>{if(L.flags&128&&!L.special)return;const [x1,y1]=verts[L.a],[x2,y2]=verts[L.b];
      if(Math.max(x1,x2)>=bx*B&&Math.min(x1,x2)<=(bx+1)*B&&Math.max(y1,y2)>=by*B&&Math.min(y1,y2)<=(by+1)*B)list.push(i)});
    list.push(-1);offs.push(off);off+=list.length;lists.push(...list);
  }
  const lumps=[[mapName,new Uint8Array(0)],['THINGS',sh(things)],
    ['LINEDEFS',sh(lines.map(L=>[L.a,L.b,L.flags,L.special,L.tag,L.front,L.back]))],
    ['SIDEDEFS',ser(sides.flatMap(s=>[['s',s.x||0],['s',0],['n',s.up],['n',s.low],['n',s.mid],['s',s.sector]]))],
    ['VERTEXES',sh(verts)],['SEGS',sh(segs)],['SSECTORS',sh(subs)],['NODES',sh(nodes)],
    ['SECTORS',ser(sectors.flatMap(s=>[['s',s.f],['s',s.c],['n',s.fp],['n',s.cp],['s',s.l],['s',s.s],['s',s.t]]))],
    ['REJECT',new Uint8Array(Math.ceil(sectors.length**2/8))],['BLOCKMAP',sh([...head,...offs,...lists])]];
  const total=12+lumps.reduce((n,l)=>n+l[1].length+16,0),out=new Uint8Array(total),v=new DataView(out.buffer);
  const str=(o,s)=>{for(let i=0;i<s.length;i++)out[o+i]=s.charCodeAt(i)};
  let pos=12;const dir=[];
  for(const [name,d] of lumps){out.set(d,pos);dir.push([pos,d.length,name]);pos+=d.length}
  str(0,'PWAD');v.setInt32(4,lumps.length,true);v.setInt32(8,pos,true);
  dir.forEach(([p,n,name],i)=>{v.setInt32(pos+i*16,p,true);v.setInt32(pos+i*16+4,n,true);str(pos+i*16+8,name)});
  return out;
}
