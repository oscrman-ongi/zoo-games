// Short, reusable foley plates. A cue is one source, even on a long burst.
export function createStormAudio(ctx) {
  if (!ctx?.createBuffer) return {play(){},step(){},underwater(){}};
  const hz = 24000, tau = 2*Math.PI;
  let seed=2455689;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const sat=x=>Math.max(0,Math.min(1,x));
  const bank=new Map();
  function make(name,seconds,level,score,loop=false){
    const buf=ctx.createBuffer(1,Math.ceil(hz*seconds),hz), a=buf.getChannelData(0);
    // f → g chirp, or a gently swept band of wind, cloth, spray etc.
    function layer(noisy,start,duration,f,g,v,attack=.003,decay=4,width=.48) {
      let q=0,lo=0,hi=0;
      const at=Math.floor(hz*start),n=Math.min(a.length-at,Math.round(hz*duration));
      const aN=Math.max(1,attack*hz),fade=Math.min(n*.18,550);
      const ratio=Math.pow(g/f,1/n), fall=Math.exp(-decay/n);
      let freq=f*tau/hz,amp=v;
      for(let i=0;i<n;i++,freq*=ratio,amp*=fall){
        let y;
        if(noisy){
          const x=rand()*2-1;
          lo+=Math.min(.96,freq*width)*(x-lo);
          hi+=Math.min(.97,freq*1.48)*(x-hi);
          y=(hi-lo)*2.4;
        }else{
          q+=freq;y=Math.sin(q);
        }
        a[at+i]+=y*amp*Math.min(1,i/aN,(n-i)/fade);
      }
    }
    const t=(...args)=>layer(false,...args), w=(...args)=>layer(true,...args);
    const drops=(at,dur,n,f)=>{
      for(let i=0;i<n;i++){
        const b=f*(.53+1.25*rand());
        t(at+rand()*dur,.04+rand()*.10,b,b*(1.55+rand()*.65),.04+rand()*.17,.006,5);
      }
    };
    score(t,w,drops);
    let peak=.001;
    for(let i=0;i<a.length;i++){
      a[i]=a[i]/(1+Math.abs(a[i])*.94);
      peak=Math.max(peak,Math.abs(a[i]));
    }
    for(let i=0;i<a.length;i++)a[i]*=level/peak;
    if(loop){
      // Crossfade excess tail into the loop head. No silence on the join.
      const n=hz/4;
      for(let i=0;i<n;i++)a[i]=a[i]*Math.sin(i/n*Math.PI*.5)+a[a.length-n+i]*Math.cos(i/n*Math.PI*.5);
    }
    bank.set(name,buf);
  }
  make('air',6.25,.17,(t,w)=>{
    w(0,6.25,270,370,.95,.06,0);w(0,6.25,1120,810,.15,.06,0);
    for(const at of [.09,2.53,4.04]){
      w(at,2,660,245,.67,.66,1.6);
      w(at+.43,1.4,1530,875,.25,.3,1.8);
      t(at,1.9,328,395,.036,.58,2);
    }
  },true);
  make('deep',4.25,.20,(t,w,d)=>{
    w(0,4.25,160,110,1.7,.06,0); w(0,4.25,416,288,.32,.02,0);
    t(.18,3.82,78,58,.12,.46,1.3);d(.02,3.94,42,245);d(.55,.4,11,660);d(2.17,.6,16,510);
  },true);
  make('grab',.41,.39,(t,w)=>{
    w(0,.12,2450,680,.53,.014);w(.06,.28,425,168,.78);
    t(.058,.19,169,66,.97); t(.077,.29,346,174,.21);
    w(.14,.21,640,1580,.26,.024,2.9);
  });
  make('steps',.36,.29,(t,w)=>{
    w(0,.1,1320,440,.4);t(.006,.16,125,66,.85);w(.048,.24,397,162,.68);
    t(.042,.27,202,151,.29);t(.076,.24,396,517,.075,.014,3);
  });
  make('throw',.73,.38,(t,w)=>{
    w(0,.41,140,1700,.94,.154,1.3);w(.13,.58,840,106,.97,.106,1.94);
    t(.189,.48,202,44,.51,.028,3);w(.234,.35,1910,401,.39,.013,3);
  });
  make('splash',1.36,.53,(t,w,d)=>{
    w(0,.75,515,92,1.4,.007,3);t(.012,.42,122,29,1.03,.011);
    w(.018,.68,2580,598,.72,.028,3.4);w(.087,.92,820,144,1,.13,3);
    d(.09,.38,60,660);d(.23,.95,42,270);
  });
  make('krakenSlam',1.52,.57,(t,w,d)=>{
    // A short hull impact followed by water breaking over several surfaces.
    w(0,.30,452,110,.94,.018,3);t(.025,.37,95,38,1.1,.012,4.5);
    t(.086,.42,154,72,.31,.021,4);
    w(.015,.58,2870,680,.83,.026,3.2);w(.11,1.19,1340,257,1.08,.092,3.3);
    d(.16,.48,30,740);d(.37,.94,39,347);
  });
  make('krakenStrike',1.74,.69,(t,w,d)=>{
    // Close, wet, heavy contact rather than the distant wave/splash cue.
    w(0,.19,1770,383,1.14,.003,4);w(.003,.35,478,105,1.6,.004,3.6);
    t(.006,.45,108,36,1.58,.008,3.6);t(.024,.76,49,25,.74,.015,3.3);
    for(const at of [.04,.11,.21]){
      w(at,.19,2660,713,.48,.003,4);
      t(at+.013,.24,316,145,.35,.009,3.8);
    }
    w(.074,1.34,2070,275,.93,.060,3.1);d(.19,1.11,28,482);
  });
  make('plunge',1.3,.34,(t,w,d)=>{
    t(.015,1.23,133,43,.38,.075,3.4); w(.01,1.29,498,116,1.6,.07,2.3);
    d(.017,.7,55,238);d(.24,.89,19,504);
  });
  make('crack',.98,.48,(t,w)=>{
    t(0,.49,240,78,.45,.048);t(.06,.68,353,238,.21,.025,3);
    for(const x of [.06,.135,.18,.208,.34,.56]){
      w(x,.16,940+rand()*1400,425,.79); w(x+.014,.22,408,139,.96);
      t(x+.005,.22,186+rand()*76,80,.6);
    }
    t(.204,.729,102,37,.94);
  });
  make('sink',2.55,.44,(t,w,d)=>{
    t(0,2.5,126,29,.51,.16,1.8);t(.06,1.56,203,66,.31,.14,2);
    w(0,2.48,362,76,1.98,.32,1.45);w(.15,1.89,1240,160,.63,.23,2.7);
    d(.42,1.96,58,330);
  });
  make('kiteCast',.67,.29,(t,w)=>{
    w(0,.47,320,2160,.49,.096,2);w(.075,.52,1790,410,.53,.032,2.6);
    t(.065,.36,510,957,.14,.029,4);
    for(let x=.086;x<.55;x+=.012+x*.043)w(x,.029,1820,1080,.18*(1-x),.001);
  });
  make('kiteYank',.52,.32,(t,w)=>{
    w(0,.15,2340,380,.6);t(.007,.24,122,79,.71);
    t(.012,.39,393,797,.24,.019,3.1);t(.03,.36,819,1454,.08,.012,3);
    w(.038,.47,610,1220,.42,.072,2);
  });
  make('gust',1.23,.24,(t,w)=>{
    w(0,.73,290,1380,.86,.38,1.9);w(.29,.94,1160,202,1,.18,2.94);
    t(.26,.73,462,277,.078,.17,2.6);
  });
  make('fire',.26,.42,(t,w)=>{
    // Bright, deliberately exaggerated arcade chord and low "whump".
    t(0,.11,1198,186,.61,.001); t(.005,.155,407,98,.7,.002);
    t(.009,.214,161,49,1.07);w(.001,.091,3050,650,.65,.001);
    w(.027,.21,630,203,.84); t(.042,.152,807,415,.16);
  });
  make('pirateHit',.43,.33,(t,w)=>{
    w(0,.17,2590,720,.62);t(.016,.32,205,60,.73);w(.018,.31,780,189,.59);
    for(const f of [1094,1641,2192])t(rand()*.032,.29,f,f*.87,.125);
    w(.054,.28,1800,415,.31);
  });
  make('pirateDefeat',2.1,.49,(t,w,d)=>{
    for(const x of [0,.13,.355]){
      t(x,.86,148,32,.99);w(x,.84,802,122,1.18);w(x,.48,2660,521,.45);
    }
    w(.19,1.83,421,93,1.74,.19,2);d(.58,.75,37,480);
    [392,494,587,784].forEach((f,i)=>{t(.68+i*.116,.88,f,f,.24,.012,3.6);t(.68+i*.116,.46,2*f,2*f,.08)});
  });

  make('castWater',.37,.27,(t,w,d)=>{
    w(.004,.19,2500,670,.8,.003,4.2);t(.015,.23,240,93,.37,.010,3);d(.01,.20,14,610);
  });
  make('retrieve',.32,.28,(t,w)=>{
    w(.002,.21,1850,740,.65,.01,3);
    for(const k of [.03,.058,.094,.135,.185])t(k,.063,960,520,.27,.002,5.6);
  });
  make('fishBite',.44,.49,(t,w,d)=>{
    t(.002,.25,234,81,.78,.005,4);t(.09,.25,470,218,.34,.013,3);
    w(.008,.27,2900,480,.88,.009,2.9);w(.115,.27,1310,620,.74,.012,3.8);d(.02,.36,29,560);
  });
  make('fishHook',.57,.50,(t,w,d)=>{
    t(.002,.34,238,67,.83,.01,4);w(0,.25,2750,590,.84,.004,4.5);
    t(.036,.34,790,1650,.28,.026,3.4);w(.06,.49,890,181,.79,.03,2.1);d(.055,.36,20,630);
  });
  make('fishDrag',.69,.38,(t,w,d)=>{
    t(0,.36,178,53,.79,.009,4);w(.023,.57,2050,799,.60,.036,2);
    t(.05,.49,870,1510,.38,.038,3);d(.015,.5,28,543);
  });
  make('deepPull',.63,.40,(t,w)=>{
    t(0,.59,171,49,.94,.025,2.7);t(.08,.51,326,184,.39,.025,3.4);w(.009,.60,770,99,.84,.06,1.95);
  });
  make('fishNear',.39,.39,(t,w)=>{
    t(0,.23,501,655,.70,.006);t(.10,.29,704,978,.64,.009);w(.011,.19,1220,420,.29,.019,3);
  });
  make('reelTick',.16,.18,(t,w)=>{
    for(const i of [0,.029,.063]){w(i,.045,2290,644,.5,.002,4.9);t(i,.066,648,357,.19,.002,5);}
  });
  make('lineSnap',.38,.43,(t,w)=>{
    t(0,.21,1440,296,.92,.001,5.4);w(0,.17,3290,535,.72,.003,3.7);
    t(.047,.28,190,63,.28,.01,4.1);
  });
  make('fishLand',.89,.49,(t,w,d)=>{
    w(.015,.38,2360,391,.78,.012,2);t(.017,.42,156,53,.96,.009,3);d(.01,.54,44,550);
    [548,731,983].forEach((f,i)=>t(.29+i*.085,.29,f,f,.39,.009,3.6));
  });

  make('boardStorm',1.40,.52,(t,w)=>{
    w(0,.83,1810,164,.81,.009,2);t(.008,.78,88,28,.93,.018,2.8);w(.22,1.15,340,58,.94,.043,1.8);
  });
  make('boardRail',.94,.56,(t,w)=>{
    w(0,.28,1370,184,.79,.003,4);t(0,.42,128,46,.93,.006,3.2);
    for(const [at,h] of [[.01,613],[.056,951],[.19,748],[.34,481]]){t(at,.28,h,h*.79,.49,.003,4.8);w(at,.14,2530,940,.49,.003,3.3)}
    w(.18,.73,510,96,.72,.065,1.6);
  });
  make('boardBoot',.34,.39,(t,w,d)=>{
    w(0,.20,740,178,.71,.004,4);t(.007,.23,136,62,.79,.006,3.4);d(.03,.20,12,325);
  });
  make('boardSaber',.58,.53,(t,w)=>{
    w(.005,.39,4600,1090,.9,.026,2.6);t(.045,.39,1890,1440,.55,.007,3.3);
    t(.096,.42,2846,2480,.45,.013,3.2);t(.33,.22,570,420,.32,.008,4.7);
  });
  make('boardSwing',.33,.54,(t,w)=>{
    w(0,.32,3180,228,.86,.034,2.55);w(.025,.25,1010,133,.95,.040,3);t(.065,.22,173,54,.57,.012,4);
  });
  make('boardImpact',.63,.61,(t,w)=>{
    t(0,.39,187,51,.97,.003,3.9);w(0,.29,3990,530,.89,.004,4.2);t(.013,.56,1214,910,.32,.003,5);
  });
  make('boardFall',.81,.54,(t,w)=>{
    t(.004,.48,104,32,.92,.004,3.9);w(0,.27,1050,160,.77,.005,3.5);w(.10,.62,490,179,.51,.035,3.3);
  });

  // One baked buffer per fishing gesture. The spool's pawl resonates after
  // each click; winding is deliberately lower and slower than paying out.
  function pawl(t,w,at,p,gain) {
    w(at,.009,3160,1420,gain*.79,.00035,4.2);
    t(at,.014,p,p*.87,gain*.44,.00044,4.7);
    t(at+.0007,.019,p*1.53,p*1.39,gain*.23,.0005,5);
    t(at+.001,.026,p*.39,p*.35,gain*.25,.0007,5.3);
  }
  make('schoolCall',1.25,.31,(t,w,d)=>{
    // Two gulls at different distances; a rising scoop into a falling cry.
    for(const [at,p,v,len] of [[.03,972,.39,.38],[.46,1090,.29,.24],[.81,836,.19,.34]]){
      for(const [ratio,gain] of [[1,1],[2,.31],[3.02,.11]]) {
        const f=p*ratio, a=gain*v;
        t(at,len*.32,.73*f,f,a,len*.22,.19);
        t(at+len*.263,len*.737,f,.67*f,a,len*.047,1.8);
      }
      w(at,len,p*1.7,p,.12,.045,1.8);
    }
    for(const x of [0,.12,.146,.235,.47,.56,.83,.935,1.03]){
      w(x,.125,2170,720,.38,.003,3.3);
      t(x+.009,.056,347+rand()*120,155,.21,.003,3.8);
      d(x,.075,4,750);
    }
  });
  make('tunaRun',.745,.44,(t,w,d)=>{
    // Rapid dry teeth against a sustained metallic whirr and surface spray.
    let i=0;
    for(let x=0;x<.704;i++){
      const speed=1-Math.exp(-8*x), p=1690+360*speed+rand()*124;
      pawl(t,w,x,p,(i%7===0?1.23:.84)+.22*rand());
      x+=(.033-.022*speed)*(.95+rand()*.1);
    }
    t(.009,.694,625,1220,.105,.064,.37); t(.021,.694,306,601,.067,.038,.44);
    w(.002,.731,620,2380,.21,.038,.57);w(.01,.72,250,710,.24,.08,.87);
    d(.03,.53,18,450);
  });
  make('fastWind',.347,.31,(t,w)=>{
    for(const x of [0,.05,.094,.133,.168,.201,.231,.259,.285,.31]){
      pawl(t,w,x,1125+1080*x+rand()*52,.64+rand()*.27);
    }
    w(0,.329,276,612,.34,.032,1.02);t(.014,.303,165,276,.13,.018,1.1);
    w(.196,.14,1320,420,.28,.015,2.1);
  });
  make('tunaBreach',1.15,.56,(t,w,d)=>{
    w(0,.48,280,1490,1.56,.063,2.4);w(.009,.33,2090,720,.66,.014,2.2);
    t(.01,.24,181,57,.6,.008,3.6);d(.017,.28,28,573);
    // Flat tail slap, secondary wall of foam, then sparse falling drops.
    w(.306,.107,3750,943,1.62,.0007,3.5);t(.307,.19,370,74,.72,.001,4.3);
    t(.313,.48,131,36,1.45,.004,3.4);w(.312,.65,601,144,1.77,.014,2.8);
    w(.328,.75,2240,503,.77,.066,3.2);w(.45,.63,780,165,.91,.068,3.4);
    d(.33,.35,60,640);d(.48,.52,29,358);
  });
  make('netLift',.70,.38,(t,w,d)=>{
    // Mesh lifting out of water, tightening fibre, hoop brushing the rail.
    w(0,.38,301,1510,.86,.09,1.6);w(.09,.56,2400,495,.54,.051,2.25);
    t(.067,.312,296,458,.21,.033,1.94);
    for(const x of [.071,.099,.124,.145,.164,.18,.194])w(x,.042,1320,430,.37,.001,4);
    d(.14,.41,44,530);
    t(.41,.25,462,431,.32,.002,5);t(.41,.20,1124,1070,.16,.002,4.7);
    w(.412,.14,1400,390,.7,.002,4);
  });
  make('deckFlop',.75,.53,(t,w,d)=>{
    // A broad wet thud on timber followed by two smaller uneven tail slaps.
    for(const [at,v,p] of [[0,1,134],[.244,.68,193],[.523,.46,217]]){
      t(at,.213,p,52,v,.003,4.5);t(at+.003,.158,238,165,.45*v,.003,4);
      w(at,.137,1110,154,1.23*v,.002,4.5);w(at+.012,.13,2470,795,.68*v,.002,4.4);
      d(at+.014,.05,9,418);
    }
  });
  make('punchAir',.22,.24,(t,w)=>{
    w(0,.119,292,1790,.59,.065,1.29);w(.061,.156,1430,224,.82,.016,2.5);
    w(.028,.183,482,120,.97,.052,2.2);
  });

  make('punchContact',.31,.63,(t,w)=>{
    // A sharp cloth crack followed by a low, short body thud.
    w(0,.092,2710,470,1.38,.0016,6);
    w(.009,.19,655,119,.96,.0028,4.3);
    t(.007,.20,142,51,1.10,.0032,4.3);
    t(.018,.15,239,144,.37,.005,4.1);
    w(.028,.20,1250,408,.45,.013,4);
  });
  make('tvPop',1.12,.76,(t,w,d)=>{
    // CRT gives a sharp electric crack, shatters, and drops little pieces on deck.
    w(0,.07,4820,1180,1.42,.001,4.4);
    w(.013,.27,2340,195,1.50,.0028,4.2);
    t(.02,.49,157,38,1.58,.005,4.2);
    t(.044,.58,78,29,.83,.012,4.2);
    w(.054,.78,720,113,.85,.023,3.2);
    for(const at of [.075,.119,.179,.257,.365,.51]){
      w(at,.102,3350,1120,.53*(1-at),.0016,5);
      t(at+.01,.11,1130,715,.22*(1-at),.002,4.5);
    }
    d(.105,.74,16,1280);
  });

  // Touch confirmations are single, close-up sounds, not status alarms. Keep
  // them under the sustained spool cues so that line tension remains audible.
  make('reelEngage',.135,.187,(t,w)=>{
    // The thumb bar seats with a close click, then the pad catches the spool.
    w(0,.026,2630,1070,.78,.00075,4.6);
    t(.001,.049,939,745,.58,.00095,4.2);
    t(.003,.063,416,301,.30,.0015,4);
    w(.011,.121,620,390,.48,.007,2.9);
  });
  make('reelFree',.108,.163,(t,w)=>{
    // A lower return-spring tick, without the friction tail of pressing.
    w(0,.021,1230,625,.53,.0008,3.5);
    t(.001,.071,603,261,.70,.001,4);
    t(.009,.078,293,212,.38,.0018,4.3);
    w(.014,.079,922,460,.22,.007,3.1);
  });
  make('rodSteer',.206,.165,(t,w)=>{
    // A gust through the line with a barely audible flex in the blank.
    w(0,.119,415,1530,.64,.051,1.6);
    w(.043,.156,1245,563,.57,.034,2.25);
    t(.031,.103,251,357,.29,.028,3.04);
    t(.068,.127,334,199,.19,.017,3.7);
  });

  make('tunaHull',.78,.56,(t,w,d)=>{
    // A wet shoulder against the hull: felt low in the deck but also
    // audible on a phone through the hull's shorter, higher resonances.
    w(0,.112,1410,389,.90,.003,4.2);
    w(.014,.34,502,113,1.25,.007,3.1);
    t(.007,.33,104,57,1.28,.004,4.4);
    t(.015,.306,242,184,.64,.003,4.1);
    t(.019,.22,386,279,.37,.003,4.2);
    // Rail creak and a second small knock as the boat settles. No splintering.
    w(.104,.28,563,795,.44,.036,2.8);
    t(.168,.13,291,243,.21,.019,2.2);
    t(.264,.253,159,99,.49,.003,4.4);
    w(.211,.49,1725,486,.54,.032,2.2);d(.237,.36,28,439);
  });
  make('tunaGlance',.49,.34,(t,w,d)=>{
    // Sliding surface tap; a light spray answers in place of the deck lurch.
    w(0,.098,2920,1670,.92,.004,3.1);
    w(.013,.25,1225,326,.81,.018,2.8);t(.016,.118,213,121,.35,.004,3.6);
    w(.052,.39,2330,675,.64,.057,2.7);d(.046,.28,22,744);
  });
  make('tunaCircle',.90,.31,(t,w,d)=>{
    // Wake makes two uneven arcs around the hull, without a contact transient.
    for(const [x,len,p,a] of [[0,.38,938,.75],[.285,.45,1450,1],[.602,.29,1090,.51]]){
      w(x,len,p,p*.56,a,.084,1.43);
      w(x+.05,len-.06,p*.43,p*.19,.70*a,.057,1.6);
      d(x+.065,len*.67,11,p*.51);
    }
  });
  make('tunaAir',.64,.39,(t,w,d)=>{
    // Outward burst, a short pass in the wind, only a small splash downrange.
    w(0,.25,2130,546,.98,.012,2.8);
    w(.006,.22,488,134,.75,.02,2.9);
    t(.018,.155,211,93,.48,.004,4.3);d(.017,.13,25,632);
    w(.09,.29,736,2200,.35,.083,1.9);
    w(.411,.222,1574,505,.51,.006,3.6);d(.426,.09,13,446);
  });

  // Cloth, wood, metal and cable each have a different attack. The last
  // few high harmonics keep a hook audible over the spray on a phone.
  make('tearSail',.87,.56,(t,w)=>{
    w(0,.56,3300,670,.88,.012,2.8);
    for(const a of [.015,.095,.21,.38])w(a,.31,1490,168,.8,.015,3.2);
    t(.074,.31,341,90,.41);w(.22,.62,540,187,.92,.052,2.5);
  });
  make('breakPlank',.62,.57,(t,w)=>{
    for(const a of [0,.04,.118,.22]){
      t(a,.15,604,130,.73,.002,6);w(a,.16,3080,437,.75,.002,4);
    }
    t(.029,.44,129,62,.8);w(.087,.46,810,321,.65);
  });
  make('hookCast',1.26,.52,(t,w)=>{
    t(0,.24,304,113,.9);w(.018,1.17,720,2690,.6,.24,1.3);
    for(let i=0;i<9;i++)t(.029+i*.071,.2,1210-i*69,680-i*31,.23,.003,6);
    t(.12,1.08,402,806,.15,.27,1.71);
  });
  make('hookSet',.61,.57,(t,w)=>{
    w(0,.104,2630,491,.79);t(.006,.25,170,75,1);
    for(const f of [930,1630,2360])t(.023,.52,f,f*.96,.28,.001,4.6);
    t(.113,.22,622,462,.57);
  });
  make('toteDrag',.62,.40,(t,w)=>{
    w(0,.51,630,192,.92,.032,2.5);w(.07,.3,2210,550,.36,.029,1.77);
    t(.03,.36,225,396,.29,.025,2.5);t(.34,.22,161,79,.7);
  });
  make('towSnap',.68,.54,(t,w)=>{
    w(0,.065,3620,1000,.94);t(.01,.24,1260,147,.74);
    t(.04,.37,711,81,.62);w(.078,.54,1770,314,.73,.022,2.6);
  });

  // A single source keeps the ignition, ascending hiss and aerial burn in sync.
  function flareSound(name,black){
    const k=black?.68:1;
    make(name,2.24,.64,(tone,noise)=>{
      noise(0,.24,2690,370,1.45,.002,3.4);
      tone(.003,.18,316*k,65,.71,.004,4.5);
      noise(.05,.98,540*k,2720*k,.58,.064,1.4);
      tone(.08,.73,370*k,1300*k,.115,.076,2.3);
      noise(.87,.48,3700*k,650,.85,.022,3.4);
      tone(.89,.26,176*k,69,.35,.01,4.8);
      noise(.92,1.31,2450*k,1130*k,.52,.058,2.9);
      for(let i=0;i<12;i++)noise(.95+.072*i+.019*Math.sin(4*i),.065,3300,1020,.18,.002,4);
    });
  }
  flareSound('signalFlare',false);flareSound('blackFlare',true);

  const out=ctx.createGain(), dry=ctx.createGain(), low=ctx.createBiquadFilter();
  out.connect(ctx.destination); dry.connect(low);low.connect(out);
  low.type='lowpass';low.frequency.value=10500;low.Q.value=.24;
  let wet=false,active=true,intensity=-1,air,deep;
  const activeCues=new Set(),last=Object.create(null);
  function loop(name){
    const gain=ctx.createGain(),s=ctx.createBufferSource();gain.gain.value=0;
    s.buffer=bank.get(name);s.loop=true;s.loopEnd=s.buffer.duration-.25;
    s.connect(gain);gain.connect(out);s.start();return gain.gain;
  }
  function mix(){
    if(!air){air=loop('air');deep=loop('deep')}
    const t=ctx.currentTime;
    air.setTargetAtTime(wet?.035:.23+.43*intensity,t,wet?.041:.19);
    deep.setTargetAtTime(wet?.83:0,t,.096);
    low.frequency.setTargetAtTime(wet?620:10500,t,wet?.046:.083);
    out.gain.setTargetAtTime(active?1:0,t,active?.047:.014);
  }
  function step(stormIntensity=.8,engaged=true){
    const value=Math.round(sat(stormIntensity)*20)/20;
    if(value===intensity&&active===!!engaged)return;
    active=!!engaged;intensity=value;mix();
  }
  function underwater(on=true){
    if(!!on===wet)return;
    wet=!!on;if(intensity<0)intensity=.8;mix();if(wet)play('plunge');
  }
  function play(kind){
    if(kind==='wind'||kind==='loop'){step();return}
    if(kind==='underwater'){underwater(true);return}
    if(kind==='step')kind='steps';
    if(!active||!bank.has(kind)||ctx.state==='closed')return;
    const time=ctx.currentTime;
    if(activeCues.size>=16||time-last[kind]<(kind==='fire'||kind==='pirateHit'?.044:.085))return;
    last[kind]=time;
    const s=ctx.createBufferSource();
    s.buffer=bank.get(kind);s.playbackRate.value=kind==='signalFlare'||kind==='blackFlare'?1:.946+rand()*.108;
    s.connect(kind==='plunge'||kind==='splash'||kind==='krakenSlam'?out:dry);
    s.onended=()=>{activeCues.delete(s);s.disconnect()};activeCues.add(s);
    s.start(time+(kind==='pirateHit'?.074:0));
    return s;
  }
  return {play,underwater,step};
}
