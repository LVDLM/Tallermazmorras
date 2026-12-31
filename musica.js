/* Toca las pistas del WAD (formatos MUS y MIDI) con un sintetizador sencillo. */
const Music=(()=>{
  let ac=null,out=null,timer=null,noise=null,live=[];
  const isSong=d=>d.length>16&&d[0]==77&&(d[1]==85&&d[2]==83||d[1]==84&&d[2]==104&&d[3]==100);
  function mus(d){
    const ev=[],vol=Array(16).fill(100);let p=d[6]|d[7]<<8,t=0;
    while(p<d.length){
      const b=d[p++],type=b>>4&7,ch=b&15,time=t/140,c=ch==15?9:ch;
      if(type==0)ev.push([time,0,c,d[p++]&127,0]);
      else if(type==1){const n=d[p++];if(n&128)vol[ch]=d[p++]&127;ev.push([time,1,c,n&127,vol[ch]])}
      else if(type==2||type==3)p++;
      else if(type==4){const k=d[p++],v=d[p++];if(k==0)ev.push([time,2,c,v,0])}
      else if(type==6)break;
      if(b&128){let n=0,x;do{x=d[p++];n=n*128+(x&127)}while(x&128);t+=n}
    }
    return{ev,length:t/140};
  }
  function midi(d){
    const u16=o=>d[o]<<8|d[o+1],u32=o=>u16(o)*65536+u16(o+2),division=u16(12),all=[];
    let o=8+u32(4);
    while(o+8<=d.length){
      const end=o+8+u32(o+4);let p=o+8,tick=0,status=0;
      const len=()=>{let n=0,x;do{x=d[p++];n=n*128+(x&127)}while(x&128);return n};
      while(p<end&&p<d.length){
        tick+=len();if(d[p]&128)status=d[p++];
        const type=status>>4,c=status&15;
        if(status==255){const kind=d[p++],n=len();if(kind==81)all.push([tick,3,0,d[p]<<16|d[p+1]<<8|d[p+2]]);p+=n}
        else if(status==240||status==247){const n=len();p+=n}
        else if(type==12){all.push([tick,2,c,d[p++]])}
        else if(type==13)p++;
        else{const a=d[p++],b=d[p++];if(type==9&&b)all.push([tick,1,c,a,b]);else if(type==8||type==9)all.push([tick,0,c,a,0])}
      }
      o=end;
    }
    all.sort((a,b)=>a[0]-b[0]);
    let tempo=500000,last=0,time=0;const ev=[];
    for(const [tick,type,c,a,b] of all){time+=(tick-last)*tempo/1e6/division;last=tick;if(type==3)tempo=a;else ev.push([time,type,c,a,b])}
    return{ev,length:time};
  }
  function voice(e,at,program){
    const [,,ch,note,vel]=e,g=ac.createGain();g.connect(out);
    if(ch==9){
      const s=ac.createBufferSource(),f=ac.createBiquadFilter(),low=note<41;
      s.buffer=noise;f.type=low?'lowpass':'highpass';f.frequency.value=low?220:note<50?1500:6000;
      g.gain.setValueAtTime((low?1.6:.35)*vel/127,at);g.gain.exponentialRampToValueAtTime(.001,at+(low?.18:.07));
      s.connect(f);f.connect(g);s.start(at);s.stop(at+.2);return null;
    }
    const o=ac.createOscillator(),f=ac.createBiquadFilter(),bass=program>=32&&program<40,dirty=program>=24&&program<32;
    o.type=bass?'triangle':dirty?'sawtooth':program>=80?'square':'triangle';
    o.frequency.value=440*2**((note-69)/12);f.type='lowpass';f.frequency.value=dirty?2200:3500;
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime((bass?.7:dirty?.25:.35)*vel/127,at+.01);g.gain.setTargetAtTime((bass?.35:.12)*vel/127,at+.02,.3);
    o.connect(f);f.connect(g);o.start(at);o.stop(at+8);
    return{o,g,id:ch*128+note};
  }
  function stop(){
    clearInterval(timer);timer=null;
    if(out){out.disconnect();out=null}
    live.forEach(v=>{try{v.o.stop()}catch(e){}});live=[];
  }
  function play(data){
    stop();
    const song=data[1]==85?mus(data):midi(data);if(!song.ev.length)return false;
    ac=ac||new AudioContext();ac.resume();
    if(!noise){noise=ac.createBuffer(1,ac.sampleRate*.25,ac.sampleRate);const n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1}
    out=ac.createGain();out.gain.value=.22;out.connect(ac.destination);
    const program=Array(16).fill(0);let i=0,start=ac.currentTime+.1;
    timer=setInterval(()=>{
      while(true){
        if(i>=song.ev.length){i=0;start+=song.length+.5}
        const e=song.ev[i],at=start+e[0];if(at>ac.currentTime+.4)break;i++;
        if(e[1]==2)program[e[2]]=e[3];
        else if(e[1]==1&&live.length<32){const v=voice(e,Math.max(at,ac.currentTime),program[e[2]]);if(v){live.push(v);v.o.onended=()=>live=live.filter(x=>x!==v)}}
        else if(e[1]==0){const v=live.find(v=>v.id==e[2]*128+e[3]&&!v.off);if(v){v.off=true;const t=Math.max(at,ac.currentTime);v.g.gain.setTargetAtTime(0,t,.03);v.o.stop(t+.2)}}
      }
    },100);
    return true;
  }
  return{isSong,play,stop,parse:d=>d[1]==85?mus(d):midi(d),playing:()=>!!timer};
})();
/* Efectos: el motor avisa de cada sonido (8 bits, mono) y aquí se reproduce con volumen y posición. */
function Sounds(){
  const ac=new AudioContext(),cache={},voices=[];ac.resume();
  const set=(v,vol,sep)=>{v.g.gain.value=vol/127*.9;if(v.p)v.p.pan.value=Math.max(-1,Math.min(1,(sep-128)/128))};
  const halt=ch=>{const v=voices[ch];if(v){try{v.s.stop()}catch(e){}voices[ch]=null}};
  return{
    count:0,
    sfx(ch,id,bytes,rate,vol,sep){
      halt(ch);
      let b=cache[id];
      if(!b){const f=Float32Array.from(bytes,x=>(x-128)/128),r=Math.max(rate,8000),k=r/rate,n=Math.max(1,Math.floor(f.length*k));
        b=cache[id]=ac.createBuffer(1,n,r);const d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=f[Math.min(f.length-1,i/k|0)]}
      const s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner?ac.createStereoPanner():null,v={s,g,p};
      s.buffer=b;s.connect(g);if(p){g.connect(p);p.connect(ac.destination)}else g.connect(ac.destination);
      set(v,vol,sep);s.start();voices[ch]=v;this.count++;
    },
    sfxParams(ch,vol,sep){if(voices[ch])set(voices[ch],vol,sep)},
    sfxStop:halt,
    close(){ac.close()}
  };
}
