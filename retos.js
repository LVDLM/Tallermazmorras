/* Retos en orden de aprendizaje, basados en el marco teórico del taller.
   La lección (learned) solo se muestra al superar el reto: antes, el jugador tiene que deducirla. */
const BLOCKS=['Recorrer','Bloquear','Explorar y combatir','Construir mazmorras','Sin reglas'];
const DONE=['El nivel se puede completar',a=>a.solvable];
const MISSIONS=[
{b:0,n:'El camino',l:'Lleva al jugador desde el inicio hasta la salida sin darle explicaciones.',q:'¿Se intuye dónde está la salida antes de verla?',
 g:[DONE,['El recorrido mide al menos 15 pasos',a=>a.len>=15],['Hay al menos 12 muros interiores que den forma',a=>a.inner>=12]],
 tips:['Dibuja primero el recorrido y después las paredes que lo acompañan.','Prueba a marcar tres momentos: el principio, el final y uno intermedio. Luego une los tramos.'],
 learned:'Las paredes son linealidad dura: el jugador va por donde va porque no puede hacer otra cosa. Y planificar los momentos clave antes que los pasillos evita que el nivel parezca improvisado.'},
{b:0,n:'Migas de pan',l:'El jugador duda de si va bien. Sin añadir ni un muro más, ¿cómo se lo confirmarías?',q:'¿Qué pensaría el jugador en un tramo largo sin nada?',
 g:[DONE,['El recorrido mide al menos 15 pasos',a=>a.len>=15],['Hay 5 objetos o más (tesoros o pociones) junto a la ruta',a=>a.crumbs>=5]],
 tips:['Repártelos a distancias parecidas.','Uno al fondo de una esquina invita a doblarla.'],
 learned:'Los coleccionables son un lenguaje de confirmación: dicen «vas bien» y hacen que los demás caminos parezcan secundarios.'},
{b:0,n:'Dos caminos, uno claro',l:'Construye dos rutas hasta la salida y consigue, sin muros invisibles, que casi todos elijan la misma.',q:'¿Qué ruta elegiría alguien que no conoce el nivel? ¿Por qué?',
 g:[DONE,['Hay muros que separan las rutas (18 interiores o más)',a=>a.inner>=18],['Si se corta la ruta corta por el medio, queda otra',a=>a.alternative],['4 adornos o más marcan la ruta corta',a=>a.lights>=4]],
 tips:['Antorchas y lámparas atraen la mirada.','Cambiar la textura o el ancho de una ruta también la distingue.'],
 learned:'Linealidad blanda: hay varias opciones físicas, pero la luz, la composición y el contraste comunican cuál importa. El jugador siente que ha elegido.'},
{b:0,n:'Apretar y soltar',l:'Haz que el jugador se sienta encerrado y después libre, usando solo la forma del espacio.',q:'¿En qué momento exacto cambia la sensación?',
 g:[DONE,['La ruta pasa por 4 casillas o más de pasillo estrecho',a=>a.narrow>=4],['La ruta cruza una estancia amplia (al menos 3 × 3)',a=>a.wide>=3]],
 tips:['Estrecho: una casilla de ancho con muro a los dos lados.','El contraste es mayor si el pasillo está justo antes de la sala.'],
 learned:'Compresión y expansión: el ritmo no depende solo de enemigos. Alternar espacios estrechos y amplios pasa de la tensión al alivio.'},
{b:1,n:'Puertas',l:'Separa el nivel en partes de manera que no se vea todo desde el principio.',q:'¿Qué ve el jugador justo al abrir cada puerta?',
 g:[DONE,['Hay al menos 2 puertas',a=>a.count.d>=2],['Es obligatorio cruzar una puerta',a=>a.needAny]],
 tips:['Pon muro a los dos lados de la puerta.','Cambia algo detrás: el suelo, el ancho o la decoración.'],
 learned:'Una puerta es una transición natural y una pausa: separa espacios y crea expectación sobre lo que viene.'},
{b:1,n:'Cerradura y llave',l:'Haz que el jugador quiera una llave antes de saber dónde está.',q:'¿Pasa el jugador ante la puerta antes de dar con la llave?',
 g:[DONE,['Es obligatorio abrir una puerta con llave',a=>a.needDoor],['La puerta está a menos pasos del inicio que la llave',a=>a.doorFirst]],
 tips:['La llave funciona bien al final de un desvío.','Que la vuelta hasta la puerta sea corta.'],
 learned:'Primero la pregunta y después la respuesta. Un bloqueo que se ha visto convierte un objeto en un descubrimiento.'},
{b:1,n:'Causa y efecto',l:'Un interruptor abre algo que está lejos. El jugador tiene que entender qué ha pasado sin que nadie se lo diga.',q:'¿Cómo sabe el jugador qué acaba de abrir?',
 g:[DONE,['Hay un interruptor y una reja',a=>a.count.I>=1&&a.count.G>=1],['Es obligatorio abrir la reja',a=>a.needGate]],
 tips:['Deja ver la reja antes de llegar al interruptor.','Cuanto más lejos esté el efecto, más clara debe ser la pista.'],
 learned:'El jugador construye un mapa mental de causas y efectos. Ver primero el bloqueo hace que el interruptor tenga sentido.'},
{b:1,n:'Ver antes de llegar',l:'Enseña al jugador un premio, o la salida, mucho antes de que pueda alcanzarlo.',q:'¿Qué hace el jugador cuando ve algo que no puede tocar?',
 g:[DONE,['Una salida o un tesoro se ve en línea recta a través de una reja cerrada',a=>a.preview]],
 tips:['Coloca al jugador, la reja y el premio en la misma fila o columna.','El interruptor puede estar en otra parte del nivel.'],
 learned:'Es una «preview»: genera deseo, expectativa y comprensión del espacio que viene. Lo contrario, mirar atrás hacia un lugar ya recorrido, sirve para orientarse.'},
{b:2,n:'Primer encuentro',l:'Presenta un peligro de forma que, si el jugador pierde, sienta que ha sido justo.',q:'¿Puede ver al enemigo y decidir cómo acercarse?',
 g:[DONE,['Hay al menos 2 enemigos',a=>a.count.m>=2],['Ningún enemigo a 5 pasos o menos del inicio',a=>a.count.m>0&&a.nearFoe>5]],
 tips:['El primero, solo y con espacio para moverse.','Deja un arma o munición a la vista antes del combate.'],
 learned:'Enseñar, practicar y solo después exigir. Un peligro que se ha podido observar se siente justo.'},
{b:2,n:'El camino pequeño',l:'En un cruce, ofrece una ruta principal ancha y una abertura pequeña. ¿Cuál crees que tomará primero un jugador con experiencia? Aprovéchalo.',q:'¿Qué espera encontrar el jugador al fondo de un hueco estrecho?',
 g:[DONE,['Hay un tesoro a 3 pasos o más de la ruta principal',a=>a.treasure>=3],['Ese desvío acaba en un callejón sin salida con premio',a=>a.deadEnd]],
 tips:['Un callejón sin salida es una casilla con un solo lado abierto.','Corto es mejor: se entra, se recoge y se vuelve.'],
 learned:'El jugador experimentado explora primero la vía pequeña: supone que es corta, sin salida y con recompensa, y quiere «limpiarla» antes de seguir.'},
{b:2,n:'Limpio y sucio',l:'Crea una sala que se entienda de un vistazo y otra en la que el jugador dude de haberlo visto todo. Pon una puerta con llave en la primera.',q:'Ante esa puerta, ¿buscará la llave allí o fuera? ¿Y si estuviera en la sala recargada?',
 g:[DONE,['Una sala está recargada: 5 adornos o más',a=>a.dirty],['Una sala sin adornos tiene una puerta con llave',a=>a.cleanLock]],
 tips:['Aquí una «sala» es un espacio separado por puertas o rejas. Pulsa «Ver salas».','Adornos repartidos esconden rincones.'],
 learned:'En una sala limpia el jugador sabe enseguida que la llave está fuera. En una sucia duda, vuelve sobre sus pasos y revisa rincones: la complejidad visual cambia cómo resuelve.'},
{b:2,n:'Partitura',l:'Dibuja un recorrido que suba de intensidad y deje respirar.',q:'¿Dónde descansa el jugador en tu nivel?',
 g:[DONE,['Hay 3 enemigos o más',a=>a.count.m>=3],['Hay pinchos como segundo peligro',a=>a.count['^']>=1],['Hay al menos una poción',a=>a.count.h>=1],['El recorrido mide al menos 25 pasos',a=>a.len>=25]],
 tips:['Calma, reto, descanso, reto mayor.','La curación antes del momento difícil, no después.'],
 learned:'La intensidad es una curva que asciende con valles. La calma hace que la tensión se note.'},
{b:3,n:'El distribuidor',l:'Diseña una sala a la que el jugador tenga que volver, rodeada de otras de las que entra y sale.',q:'Al volver, ¿cómo reconoce el jugador que ya estuvo ahí?',
 g:[DONE,['Una sala tiene 3 conexiones o más',a=>a.hub>=3],['Hay 2 salas terminales (una sola conexión) o más',a=>a.terminals>=2],['Una llave está en una sala terminal',a=>a.keyRoom],['Es obligatorio usar esa llave',a=>a.needDoor]],
 tips:['Dibújalo antes en papel: círculos para salas y líneas para conexiones.','Una conexión es una puerta o una reja. Pulsa «Ver salas» para contarlas.'],
 learned:'Terminal (1 conexión): se entra, se gana algo y se olvida. Tránsito (2): se cruza. Distribuidor (3 o más): es el corazón de la mazmorra y debe ser memorable.'},
{b:3,n:'El embudo',l:'Haz que la gran sala impresione. Lo que venga justo antes importa tanto como la sala.',q:'¿Qué ve el jugador en el primer paso dentro de la sala grande?',
 g:[DONE,['El inicio no está en la gran sala',a=>a.smallStart],['Un pasillo estrecho de 3 casillas o más precede a una sala de 4 × 4',a=>a.funnel],['Desde el inicio, la gran sala ofrece un bloqueo: puerta con llave o reja',a=>a.hallBlock]],
 tips:['Recibidor, embudo y gran estancia.','En la sala grande, deja a la vista lo que todavía no se puede abrir.'],
 learned:'El embudo de escala: un recibidor, un paso estrecho que comprime y una gran estancia que revela los bloqueos y los objetivos lejanos.'},
{b:3,n:'La vuelta',l:'Haz que el jugador regrese a un lugar conocido sabiendo ahora algo que antes no sabía.',q:'¿La segunda visita se siente como avance o como repetición?',
 g:[DONE,['Es obligatorio abrir una puerta con llave',a=>a.needDoor],['La puerta se encuentra antes que la llave',a=>a.doorFirst],['La solución obliga a repetir 6 casillas o más',a=>a.revisit>=6],['Hay 3 adornos o más para reconocer el lugar',a=>a.count.x>=3]],
 tips:['Puerta cerrada en la zona central, llave al final de una rama.','Algo nuevo en la vuelta (un enemigo, un premio) evita el aburrimiento.'],
 learned:'Regresar no es repetir si ha cambiado lo que el jugador sabe. Una estancia memorable convierte la vuelta en la sensación de estar resolviendo.'},
{b:3,n:'La mazmorra',l:'Junta todo lo aprendido en un espacio que sea, él mismo, el problema a resolver.',q:'¿Podrías dibujar tu mazmorra como un esquema de círculos y líneas?',
 g:[DONE,['Una sala tiene 3 conexiones o más',a=>a.hub>=3],['Son obligatorias dos llaves de distinto color',a=>a.twoKeys],['La salida o un tesoro se anuncia a través de una reja',a=>a.preview],['Hay enemigos en los tres tramos y el final no es el más flojo',a=>a.curve],['El recorrido mide al menos 35 pasos',a=>a.len>=35]],
 tips:['Empieza por el grafo: qué sala abre qué.','La reja del anuncio no tiene por qué estar en la ruta obligatoria.'],
 learned:'Una mazmorra resoluble: el espacio es el puzle. Aunque la solución sea lineal, el jugador siente que la ha descubierto.'},
{b:4,n:'Libre',l:'Sin reglas. Pide a otra persona que juegue tu nivel y obsérvala sin darle pistas.',q:'¿Dónde dudó? ¿Era la duda que tú querías?',g:[DONE],
 tips:['Anota dónde duda, muere o se aburre.','Cambia una sola cosa y vuelve a probar.'],learned:'Un nivel se termina de diseñar viendo jugar a otros.'}];

/* ---------- Medidas del nivel ---------- */
const WALL=c=>c===undefined||c=='#'||c=='I'||c=='X';
const at=(g,x,y)=>x<0||y<0||x>=W||y>=H?undefined:g[y*W+x];
const isNarrow=(g,i)=>{const x=i%W,y=i/W|0;return WALL(at(g,x-1,y))&&WALL(at(g,x+1,y))||WALL(at(g,x,y-1))&&WALL(at(g,x,y+1))};
/* ¿pertenece la casilla a un cuadrado abierto de lado n? */
function open(g,i,n){
  const x=i%W,y=i/W|0;
  for(let oy=y-n+1;oy<=y;oy++)for(let ox=x-n+1;ox<=x;ox++){
    let ok=true;for(let j=0;j<n&&ok;j++)for(let k=0;k<n;k++)if(WALL(at(g,ox+k,oy+j))){ok=false;break}
    if(ok)return true;
  }
  return false;
}
/* Salas: zonas separadas por muros, puertas o rejas. Sus conexiones son las puertas y rejas que las tocan. */
function rooms(g){
  const block=c=>'dDRYG'.includes(c),cluster=Array(W*H).fill(-1),seen=Array(W*H).fill(false),list=[];
  const flood=(start,ok,mark)=>{const q=[start];mark(start);for(let n=0;n<q.length;n++)for(const j of nb(q[n]))if(ok(j)){mark(j);q.push(j)}return q};
  g.forEach((c,i)=>{if(block(c)&&cluster[i]<0)flood(i,j=>g[j]==c&&cluster[j]<0,j=>cluster[j]=i)});
  const floor=c=>!WALL(c)&&!block(c);
  g.forEach((c,i)=>{
    if(!floor(c)||seen[i])return;
    const cells=flood(i,j=>floor(g[j])&&!seen[j],j=>seen[j]=true),links=new Set();
    cells.forEach(k=>nb(k).forEach(j=>{if(block(g[j]))links.add(cluster[j])}));
    if(cells.length>=2)list.push({cells,links:[...links],doors:[...links].map(k=>g[k])});
  });
  return list;
}
function measure(a,g,p,e,d){
  const tr=a.trail,off=dist(g,tr),near=ch=>g.filter((c,i)=>ch.includes(c)&&off[i]<=1).length;
  a.crumbs=near('th');a.lights=near('x');
  const inner=tr.slice(1,-1),third=inner.slice(inner.length/3|0,Math.ceil(inner.length*2/3)).filter(i=>i!=p&&i!=e);
  a.alternative=third.length>0&&!!solve(g.map((c,i)=>third.includes(i)?'#':c),p,e);
  a.narrow=tr.filter(i=>isNarrow(g,i)).length;a.wide=tr.filter(i=>open(g,i,3)).length;
  a.revisit=tr.length-new Set(tr).size;
  a.deadEnd=g.some((c,i)=>c=='t'&&off[i]>=3&&nb(i).filter(j=>!WALL(g[j])).length==1&&!!solve(g,p,i));
  /* anuncio: desde un sitio alcanzable sin abrir rejas se ve, a través de una, algo inalcanzable */
  a.preview=g.some((c,i)=>{
    if(!'EXt'.includes(c)||solve(g,p,i,'G'))return false;
    return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{
      let x=i%W,y=i/W|0,grate=false;
      for(;;){x+=dx;y+=dy;const v=at(g,x,y);if(WALL(v)||'dDRY'.includes(v))return false;if(v=='G')grate=true;else if(grate&&solve(g,p,y*W+x,'G'))return true}
    });
  });
  const R=rooms(g);
  a.hub=Math.max(0,...R.map(r=>r.links.length));a.terminals=R.filter(r=>r.links.length==1).length;
  a.keyRoom=R.some(r=>r.links.length==1&&r.cells.some(i=>'kry'.includes(g[i])));
  a.dirty=R.some(r=>r.cells.filter(i=>g[i]=='x').length>=5);
  a.cleanLock=R.some(r=>!r.cells.some(i=>g[i]=='x')&&r.doors.some(c=>'DRY'.includes(c)));
  const hall=tr.findIndex(i=>open(g,i,4));
  a.smallStart=!open(g,p,4);
  let run=0,funnel=false;tr.slice(0,Math.max(0,hall)).forEach(i=>{run=isNarrow(g,i)?run+1:0;if(run>=3)funnel=true});
  a.funnel=funnel&&a.smallStart;
  a.hallBlock=hall>=0&&R.some(r=>r.cells.includes(tr[hall])&&r.doors.some(c=>'DRYG'.includes(c)));
  a.twoKeys=['D','R','Y'].filter(c=>!solve(g,p,e,c)).length>=2;
  const part=[0,0,0];
  g.forEach((c,i)=>{if(c!='m')return;const from=dist(g,[i]);let best=0;tr.forEach((j,n)=>{if(from[j]<from[tr[best]])best=n});part[Math.min(2,best*3/tr.length|0)]++});
  a.curve=part.every(n=>n>0)&&part[2]>=part[0];
}
