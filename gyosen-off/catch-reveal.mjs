const timings=Object.freeze({cue:.22,reveal:.84,fade:2.45,end:2.74});
const specimens={
  'アジ':['01','HORSE MACKEREL','scad'], 'サバ':['02','MACKEREL','mackerel'],
  'カツオ':['03','SKIPJACK','skipjack'], 'ブリ':['04','YELLOWTAIL','yellowtail'],
  'キハダマグロ':['05','YELLOWFIN TUNA','yellowfin'], 'メバチマグロ':['06','BIGEYE TUNA','bigeye'],
  'クロマグロ':['07','BLUEFIN TUNA','bluefin'], '巨大クロマグロ':['08','GIANT BLUEFIN','giant'],
  'リュウグウノツカイ':['09','GIANT OARFISH','oarfish'],
};
export function catchSpecimen(name){
  const [no,latin,art]=specimens[name]??['—','OFFSHORE CATCH','bluefin'];
  return {no,label:latin,art};
}
export function createCatchSequence(){
  let age=0, current=null, stage=-1;
  const beats=['cue','reveal','fade','end'];
  return {
    get active(){return current!==null;},
    start(name){
      if(!name)return null;
      age=0;stage=-1;return current={name,...catchSpecimen(name)};
    },
    step(dt){
      if(!current)return [];
      age+=Math.max(0,Number.isFinite(dt)?dt:0);
      const events=[];
      while(stage<3&&age>=timings[beats[stage+1]]-1e-9){
        stage++;events.push({...current,beat:beats[stage]});
      }
      if(stage===3)current=null;
      return events;
    },
    reset(){current=null;age=0;stage=-1;}
  };
}
export function playCatchCue(ctx,beat){
  if(!ctx||ctx.state!=='running'||!(beat==='cue'||beat==='reveal'))return;
  const t=ctx.currentTime;
  const voice=(freq,end,offset,attack,decay,vol,type='sine')=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),s=t+offset;
    o.type=type;
    o.frequency.setValueAtTime(freq,s);o.frequency.exponentialRampToValueAtTime(end,s+attack+decay);
    g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(vol,s+attack);
    g.gain.exponentialRampToValueAtTime(.0001,s+attack+decay);
    o.connect(g);g.connect(ctx.destination);o.start(s);o.stop(s+attack+decay+.015);
    o.onended=()=>{o.disconnect();g.disconnect();};
  };
  if(beat==='cue'){
    voice(97,202,0,.28,.19,.058,'triangle');
    voice(390,690,.025,.31,.17,.042);
    voice(580,1110,.09,.30,.13,.025);
    voice(1175,1810,.18,.25,.12,.024,'triangle');
    return;
  }
  voice(122,57,0,.015,.46,.18,'triangle');
  [523.25,659.25,783.99,1046.50,1318.51,1567.98].forEach((f,i)=>{
    const at=i*.081;
    voice(f,f*.998,at,.012,.58,.068,'triangle');
    voice(f*2.005,f*2.002,at+.008,.011,.34,.023);
  });
  [261.63,392,523.25].forEach((f,i)=>voice(f,f,.39+i*.014,.055,.57,.036));
}
