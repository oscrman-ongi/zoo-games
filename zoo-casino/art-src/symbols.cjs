// Draws the slot symbols and writes dist/art/band.png, band-blur.png and reels.png.
// Run: node art-src/symbols.cjs   (needs playwright)
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const path=require('path'),out=path.join(__dirname,'../dist/art/');
const defs=`<defs>
<linearGradient id="gold" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff9cf"/><stop offset=".24" stop-color="#ffd65a"/><stop offset=".46" stop-color="#d98a16"/><stop offset=".56" stop-color="#ffe898"/><stop offset=".8" stop-color="#f0a827"/><stop offset="1" stop-color="#8d4a0a"/></linearGradient>
<linearGradient id="red" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#ff7d72"/><stop offset=".3" stop-color="#f4142f"/><stop offset=".7" stop-color="#b4001f"/><stop offset="1" stop-color="#62000f"/></linearGradient>
<linearGradient id="fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa50f"/><stop offset=".5" stop-color="#ff6a12"/><stop offset="1" stop-color="#f0220f"/></linearGradient>
<radialGradient id="cherry" cx=".34" cy=".27" r=".82"><stop offset="0" stop-color="#ffb3a6"/><stop offset=".18" stop-color="#ff3b46"/><stop offset=".58" stop-color="#cf0425"/><stop offset="1" stop-color="#5b0014"/></radialGradient>
<radialGradient id="lemon" cx=".36" cy=".27" r=".85"><stop offset="0" stop-color="#fffbd0"/><stop offset=".25" stop-color="#ffec3f"/><stop offset=".68" stop-color="#ffbf00"/><stop offset="1" stop-color="#c46a00"/></radialGradient>
<linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a6f06a"/><stop offset=".5" stop-color="#2aa845"/><stop offset="1" stop-color="#0a5a2c"/></linearGradient>
<linearGradient id="bell" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b96a08"/><stop offset=".2" stop-color="#ffd44d"/><stop offset=".36" stop-color="#fffbd6"/><stop offset=".52" stop-color="#ffc931"/><stop offset=".82" stop-color="#e08a0c"/><stop offset="1" stop-color="#8d4706"/></linearGradient>
<linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#53407c"/><stop offset=".5" stop-color="#1d1238"/><stop offset=".52" stop-color="#0d0720"/><stop offset="1" stop-color="#37215f"/></linearGradient>
<filter id="drop" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#4a1206" flood-opacity=".5"/></filter>
<filter id="soft"><feGaussianBlur stdDeviation="5"/></filter>
${[['h7','#ff5a1f'],['hl','#ffd21a'],['hb','#ffab1c'],['hk','#9a5cff'],['hc','#ff3e63'],['hg','#19bfff']].map(([i,c])=>`<radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity=".62"/><stop offset=".5" stop-color="${c}" stop-opacity=".25"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}
</defs>`;
const star=(x,y,r,o=1)=>`<path transform="translate(${x} ${y}) scale(${r})" opacity="${o}" fill="#fff" d="M0-1Q.09-.09 1 0Q.09.09 0 1Q-.09.09-1 0Q-.09-.09 0-1Z"/>`;
const rays=(c,n=16)=>`<g fill="${c}" opacity=".2">${Array.from({length:n},(_,i)=>`<path transform="rotate(${i*360/n} 112 112)" d="M112 112L104 14H120Z"/>`).join('')}</g>`;
const paw=(x,y,s,f)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${f}"><ellipse cy="7" rx="11" ry="9"/><ellipse cx="-13" cy="-4" rx="4.4" ry="6" transform="rotate(-24 -13 -4)"/><ellipse cx="-5" cy="-11" rx="4.6" ry="6.4"/><ellipse cx="5" cy="-11" rx="4.6" ry="6.4"/><ellipse cx="13" cy="-4" rx="4.4" ry="6" transform="rotate(24 13 -4)"/></g>`;
const seven='M50 46H178V80C150 112 134 146 129 192H81C84 152 100 118 126 88H78V104H50Z';
const flame='M112 212C54 214 16 176 26 128C29 112 40 104 40 86C52 94 56 104 56 114C62 84 56 58 76 26C82 48 96 54 100 72C108 52 108 34 126 10C130 40 152 52 152 80C160 70 162 60 162 48C186 72 182 92 190 108C194 100 196 94 195 86C214 118 210 212 112 212Z';
const art={
seven:`<circle cx="112" cy="112" r="111" fill="url(#h7)"/><path d="${flame}" fill="url(#fire)" filter="url(#soft)" opacity=".75"/><path d="${flame}" fill="url(#fire)" transform="translate(9 11) scale(.92)"/>
 <g filter="url(#drop)" stroke-linejoin="round"><path d="${seven}" fill="#5a0b08" stroke="#5a0b08" stroke-width="22"/><path d="${seven}" fill="url(#gold)" stroke="url(#gold)" stroke-width="15"/><path d="${seven}" fill="url(#red)" stroke="#7b0a10" stroke-width="2"/></g>
 <path d="M57 53H171V66Q112 58 57 72Z" fill="#fff" opacity=".5"/><path d="M130 100Q104 136 98 180" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".42"/>${star(178,44,20)}${star(48,106,12)}`,
lemon:`<circle cx="112" cy="112" r="106" fill="url(#hl)"/>${rays('#f5a800')}<g filter="url(#drop)"><path d="M28 146C20 132 30 124 36 112C52 74 106 48 150 58C166 62 172 54 186 62C200 71 192 82 194 96C200 140 158 184 104 184C84 184 72 176 58 172C44 168 34 158 28 146Z" fill="url(#lemon)" stroke="#a85800" stroke-width="5"/>
 <path d="M138 58C132 30 158 14 196 20C192 48 168 64 138 58Z" fill="url(#leaf)" stroke="#0b4d27" stroke-width="4"/><path d="M142 55Q164 42 186 26" stroke="#d8ffb0" stroke-width="3" fill="none"/></g>
 <path d="M54 118Q78 76 128 72" stroke="#fffde6" stroke-width="13" stroke-linecap="round" fill="none" opacity=".85"/><g fill="#d98a00" opacity=".45">${[[90,140],[120,152],[150,132],[132,116],[166,108],[108,120],[76,154]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.4"/>`).join('')}</g>${star(58,94,17)}`,
bell:`<circle cx="112" cy="112" r="108" fill="url(#hb)"/>${rays('#e88400')}<g filter="url(#drop)"><ellipse cx="112" cy="184" rx="21" ry="19" fill="url(#cherry)" stroke="#5b1a06" stroke-width="4"/><circle cx="112" cy="34" r="15" fill="none" stroke="url(#gold)" stroke-width="10"/>
 <path d="M112 42C150 42 163 74 166 112C168 138 180 152 196 166V178H28V166C44 152 56 138 58 112C61 74 74 42 112 42Z" fill="url(#bell)" stroke="#7c3c05" stroke-width="5" stroke-linejoin="round"/><rect x="24" y="162" width="176" height="20" rx="10" fill="url(#gold)" stroke="#7c3c05" stroke-width="4"/></g>
 ${paw(114,112,1.75,'#9b4f06')}${paw(112,110,1.75,'#fff0a6')}<path d="M82 66Q70 90 70 122" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".8"/>${star(162,60,18)}`,
bar:`<circle cx="112" cy="112" r="108" fill="url(#hk)"/>${rays('#7a3cff')}<g filter="url(#drop)">${[[22,.0],[84,0],[146,0]].map(([y],i)=>`<rect x="${i===1?12:26}" y="${y}" width="${i===1?200:172}" height="56" rx="13" fill="url(#gold)" stroke="#5e2c07" stroke-width="4"/><rect x="${i===1?20:34}" y="${y+8}" width="${i===1?184:156}" height="40" rx="8" fill="url(#ink)"/><text x="112" y="${y+42}" text-anchor="middle" font-family="Georgia,'DejaVu Serif',serif" font-weight="900" font-size="${i===1?43:37}" letter-spacing="5" fill="url(#gold)" stroke="#3b1802" stroke-width="1">BAR</text>`).join('')}</g>${star(196,86,18)}${star(34,26,12)}`,
cherry:`<circle cx="112" cy="112" r="108" fill="url(#hc)"/>${rays('#ff2d55')}<g filter="url(#drop)"><path d="M70 142C74 98 100 62 144 36M156 128C154 92 150 62 144 36" fill="none" stroke="#1d6a2c" stroke-width="9" stroke-linecap="round"/><path d="M72 138C78 98 102 66 142 40" fill="none" stroke="#8fe05b" stroke-width="3"/>
 <path d="M142 40C112 10 70 14 44 42C76 66 116 66 142 40Z" fill="url(#leaf)" stroke="#0b4d27" stroke-width="4"/><path d="M134 40Q94 34 58 42" stroke="#d8ffb0" stroke-width="3" fill="none"/><path d="M144 38C160 16 184 16 202 32C186 54 162 56 144 38Z" fill="url(#leaf)" stroke="#0b4d27" stroke-width="4"/>
 <circle cx="158" cy="154" r="43" fill="url(#cherry)" stroke="#4d0010" stroke-width="4"/><circle cx="68" cy="164" r="46" fill="url(#cherry)" stroke="#4d0010" stroke-width="4"/></g>
 <ellipse cx="50" cy="144" rx="14" ry="9" transform="rotate(-38 50 144)" fill="#fff" opacity=".92"/><ellipse cx="142" cy="136" rx="12" ry="8" transform="rotate(-38 142 136)" fill="#fff" opacity=".88"/>${star(182,122,15)}`,
gem:`<circle cx="112" cy="112" r="110" fill="url(#hg)"/>${rays('#0095ff')}<g filter="url(#drop)" stroke="#063a86" stroke-width="3" stroke-linejoin="round"><path d="M58 38H166L212 92L112 204L12 92Z" fill="#0a63c9" stroke-width="9"/>
 <path d="M58 38L78 92H12Z" fill="#7fe6ff"/><path d="M58 38H112L78 92Z" fill="#dffaff"/><path d="M112 38L146 92H78Z" fill="#55cdfb"/><path d="M112 38H166L146 92Z" fill="#a8f1ff"/><path d="M166 38L212 92H146Z" fill="#2b9cf0"/><path d="M12 92H78L112 204Z" fill="#36b4f6"/><path d="M78 92H146L112 204Z" fill="#8ce9ff"/><path d="M146 92H212L112 204Z" fill="#0d62cf"/></g>
 <path d="M92 100H112L108 176Z" fill="#fff" opacity=".6"/><path d="M66 46H104L82 82Z" fill="#fff" opacity=".65"/>${star(164,50,26)}${star(40,98,14)}${star(140,150,11,.85)}`};
const order=['seven','lemon','bell','bar','cherry','gem','bell','lemon','cherry','bar','gem','cherry'];
const cell=(n,i)=>`<g transform="translate(0 ${i*224})"><rect width="224" height="224" fill="#fff5dc"/><svg width="224" height="224" viewBox="0 0 224 224"><g transform="translate(112 112) scale(.93) translate(-112 -112)">${art[n]}</g></svg></g>`;
(async()=>{
 const b=await pw.chromium.launch(),p=await b.newPage();
 const shoot=async(w,h,body,file)=>{await p.setViewportSize({width:w,height:h});await p.setContent(`<body style="margin:0">${body}`);await p.screenshot({path:out+file})};
 await shoot(224,2688,`<svg width="224" height="2688">${defs}${order.map(cell).join('')}</svg>`,'band.png');
 // Light vertical smear: the symbols must stay readable for a timed stop.
 await shoot(224,2688,`<svg width="224" height="2688">${defs}<filter id="mv" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="0 11"/></filter><g filter="url(#mv)">${[order.at(-1),...order,order[0]].map((n,i)=>cell(n,i-1)).join('')}</g></svg>`,'band-blur.png');
 await shoot(540,240,`<svg width="540" height="240">${defs}<rect width="540" height="240" fill="#fff5dc"/>${[0,1,2].map(i=>`<svg x="${i*180-8}" y="22" width="196" height="196" viewBox="0 0 224 224">${art.seven}</svg>`).join('')}${[180,360].map(x=>`<rect x="${x-2}" width="4" height="240" fill="#4b2014"/>`).join('')}</svg>`,'reels.png');
 await b.close()
})();
