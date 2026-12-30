// The harbor town from the Macro app. Every few right answers add a building.
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const TOWN=[[0,.04,13,8,'home','#f0a57a','#a4475a'],[0,.585,13,8,'home','#f3c98b','#5f7f6a'],[25,.16,13,12,'shop','#e98a7d','#fff0d2'],[60,.275,21,12,'fact','#b96f5c','#8f4e42'],[110,.71,12,20,'flat','#e59a86','#c4705f'],[170,.455,11,31,'flat','#6fa3a8','#4f7f86'],[240,.93,6,24,'light','#fff0dc','#e4606c'],[310,.82,11,27,'flat','#e8a06e','#c97a5a'],[390,.375,11,38,'back','#7d9db0','#5f8096'],[480,.655,10,44,'back','#9ab0a0','#7a9484'],[560,.12,24,30,'wheel']];
let cv,x,W,H,P,hy,line=null,keep=null,N=false,back,born={},lastF=0,on=false,grown=()=>0;
const R=(c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h))},mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const grad=(s,t)=>{const n=Math.min(s.length-2,Math.floor(t*(s.length-1)));return mix(s[n],s[n+1],t*(s.length-1)-n)};
function disc(cx,cy,r,c){for(let y=-r;y<=r;y++){const w=Math.floor(Math.sqrt(r*r-y*y+r*.6));R(c,cx-w,cy+y,w*2+1,1)}}
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;N=document.documentElement.dataset.theme==='dark';P=Math.max(3,Math.round(Math.min(h/130,w/200)));W=cv.width=Math.ceil(w/P);H=cv.height=Math.ceil(h/P);hy=Math.round(line?line()/P:H*.76);
 for(let y=0;y<hy;y+=3)R(grad(N?['#101a26','#14212f','#1a2c3d','#234052','#34596a','#52767a']:['#9fd0de','#b4dade','#cfe5d8','#efe2bd','#fbcf9c','#ffc488'],y/hy),0,y,W,3);
 const sx=Math.round(W*.76);if(N){for(let i=0;i<W/2;i++){const u=Math.abs(Math.sin(i*12.9898)*43758.5453)%1,v=Math.abs(Math.sin(i*78.233)*12543.123)%1,a=Math.round(u*W),b=Math.round(v*hy*.66);if(b*P>76&&!(keep&&a*P<keep()[0]&&b*P<keep()[1]))R(i%4?'#6f8799':'#efe3c8',a,b,1,1)}disc(sx,Math.round(hy*.36),8,'#f6e6bd');disc(sx+4,Math.round(hy*.36)-2,7,grad(['#101a26','#14212f','#1a2c3d','#234052','#34596a','#52767a'],.33))}else{disc(sx,hy-26,20,'#ffb870');disc(sx,hy-26,16,'#ffdd98');disc(sx,hy-26,11,'#fff3cb')}
 const hill=(b,am,f,ph,c)=>{for(let i=0;i<W;i++){const h=b+am*Math.sin(i/f+ph)+am*.5*Math.sin(i/f*2.3+ph*2);R(c,i,hy-h,1,h)}};hill(17,7,27,1,N?'#2a4c54':'#8fbfa8');hill(9,5,17,3.4,N?'#1c383f':'#559189');
 for(let y=hy;y<H;y+=2)R(grad(N?['#24505f','#1c4150','#173543','#142c38']:['#6bb0b4','#4f9aa6','#3f8598','#35768a'],Math.min(1,(y-hy)/Math.max(1,H-hy)*1.25)),0,y,W,2);
 R('#6b5040',0,hy,W,2);R('#553d31',0,hy+2,W,3);for(let i=3;i<W;i+=9)R('#3f2d25',i,hy+4,2,3);
 for(let i=0;i<W;i+=7)if((i*13)%5<2){R('#3f6a5c',i,hy-4,4,3);R('#57876b',i+1,hy-5,2,2);R('#6b5040',i+1,hy-1,1,1)}
 back=x.getImageData(0,0,W,H);frame(performance.now(),1)}
function build(b,g,t){let [,f,w,h,k,c,r]=b;if(N){c=mix(c,'#13202e',.5);r=mix(r,'#13202e',.5)}const X=Math.round(f*(W-w)),y=hy-Math.round(h*g),hh=hy-y,win=(cw,ch)=>{for(let j=y+3;j<hy-3;j+=ch)for(let i=X+2;i<X+w-2;i+=cw){const on=(i*7+j*13+Math.floor(t/2600+i*.37))%5;R(on?'#ffe7a6':'#7a5a4a',i,j,2,2)}};
 if(k==='wheel'){const cy=hy-16,n=8,a=t/5200;if(g<1&&g<.6)return;R('#6b5a4a',X+11,cy,2,16);R('#6b5a4a',X+6,hy-2,12,2);for(let i=0;i<40;i++){const z=i/40*6.283;R('#f5e6d0',X+12+Math.cos(z)*12,cy+Math.sin(z)*12,1,1)}for(let i=0;i<n;i++){const z=a+i/n*6.283;R(['#ffd27a','#ff8f8a','#7fe3ff','#8fe3a0'][i%4],X+11+Math.cos(z)*12,cy-1+Math.sin(z)*12,3,3)}return}
 if(k==='light'){R(c,X+1,y,4,hh);for(let j=y+5;j<hy-2;j+=7)R(r,X+1,j,4,3);R('#6b5040',X,y,6,1);const on=Math.floor(t/900)%3;R(on?'#fff3cb':'#ffb45e',X+1,y-4,4,4);R(r,X+1,y-6,4,2);if(on===1){x.globalAlpha=.3;R('#fff3cb',X-16,y-3,16,2);x.globalAlpha=1}return}
 R(c,X,y,w,hh);R(mix(c,'#3a2a20',.28),X+w-2,y,2,hh);
 if(k==='home'){for(let i=0;i<6;i++)R(r,X-1+i,y-1-i,w+2-i*2,1);R('#ffe7a6',X+2,y+2,3,3);R('#6b3f35',X+7,y+3,3,hh-3)}
 else if(k==='shop'){for(let i=0;i<w;i+=2)R(i%4?r:'#e4606c',X+i,y+4,2,3);R('#ffe7a6',X+2,y+8,4,3);R('#6b3f35',X+8,y+8,3,hh-8);R(mix(c,'#ffffff',.3),X,y,w,1)}
 else if(k==='fact'){for(let i=0;i<3;i++)for(let j=0;j<4;j++)R(r,X+i*5+j,y-1-j,5-j,1);R('#7d4a3a',X+w-5,y-13*g,4,13*g);R('#e4606c',X+w-5,y-13*g,4,2);for(let i=0;i<4;i++)R('#ffe7a6',X+2+i*4,y+4,2,3);if(g===1)for(let i=0;i<5;i++){const z=(t/2600+i/5)%1;x.globalAlpha=.55*(1-z);const q=2+Math.round(z*4);R('#fff0e0',X+w-4-z*13+Math.sin(z*7+i)*1.5,y-15-z*18,q,q);x.globalAlpha=1}}
 else{R(r,X-1,y,w+2,2);if(k==='back')R(r,X+w/2-1,y-5,1,5);win(3,4)}}
function frame(t,force){if(!on&&!force)return;if(!force&&t-lastF<66)return;lastF=t;x.putImageData(back,0,0);const n=grown();
 for(let i=0;i<5;i++){const w=[22,16,26,14,19][i],X=((t/1000*(1.1+i*.45)+i*W*.31)%(W+w*2))-w,y=hy*[.44,.52,.61,.7,.17][i];R(N?'#2b4354':'#fff3e2',X+3,y,w-7,2);R(N?'#345064':'#fffaf0',X,y+2,w,2);R(N?'#22394a':'#f6dcc0',X+1,y+4,w-3,1)}
 {const z=((t+9000)%30000)/11000;if(z<1){const X=-14+z*(W+28),y=hy*.42-z*hy*.2;x.globalAlpha=.5;R('#fff3e6',X-20,y+2,18,1);x.globalAlpha=1;R('#fff8ee',X,y+1,11,3);R('#e4606c',X,y-2,2,3);R('#d0dfe6',X+4,y+3,4,3);R('#3a6a86',X+8,y+1,2,1)}}
 const g=b=>{const i=TOWN.indexOf(b);if(!(i in born))born[i]=t-(b[0]===0||calm.matches?9999:-i*90);const z=Math.min(1,Math.max(0,(t-born[i])/650));return z>=1?1:Math.max(.05,1+Math.sin(z*7)*(1-z)*.25-(1-z)**3)};
 const list=TOWN.filter(b=>n>=b[0]);[...list.filter(b=>b[4]==='back'||b[4]==='wheel'),...list.filter(b=>b[4]!=='back'&&b[4]!=='wheel')].forEach(b=>build(b,g(b),t));
 for(let i=0;i<13;i++){const y=hy+7+i*3,w=Math.max(2,15-i+Math.round(Math.sin(t/500+i*1.7)*4));if(y<H){x.globalAlpha=.75-i*.05;R(i<4?'#ffcf8e':'#e38c86',W*.76-w/2+Math.sin(t/900+i)*2,y,w,1)}}x.globalAlpha=.35;for(let i=0;i<9;i++)R('#bfe0e0',(i*37+t/400)%W,hy+9+(i*11)%26,5,1);x.globalAlpha=1;
 {const X=W+20-((t/1000*2.2+W*.55)%(W+50)),y=hy+8+Math.round(Math.sin(t/900));R('#e4606c',X+1,y+4,22,3);R('#a43f58',X+3,y+7,18,1);R('#fff0dc',X+17,y-1,4,5);['#7fe3ff','#ffd27a','#8fe3a0','#ff8f8a'].forEach((c,i)=>R(c,X+3+i*3.4,y+1+(i%2),3,3-(i%2)))}
 if(n>=560)for(let k=0;k<3;k++){const z=((t+k*700)%2100)/2100,cx=W*(.25+k*.25),cy=hy*(.2+k%2*.12);x.globalAlpha=1-z;for(let i=0;i<12;i++){const a=i/12*6.283;R(['#ffd27a','#8fe3a0','#7fe3ff'][k],cx+Math.cos(a)*z*18,cy+Math.sin(a)*z*18+z*z*6,2,2)}x.globalAlpha=1}}
const loop = (t) => { if (!on) return; if (!document.hidden && !calm.matches) frame(t); requestAnimationFrame(loop); };
export function startScene(canvas, count, at = null, text = null) { line = at; keep = text; cv = canvas; x = cv.getContext('2d'); grown = () => count; born = {}; on = true; size(); requestAnimationFrame(loop); }
export function stopScene() { on = false; }
let rz; addEventListener('resize', () => { if (!on) return; clearTimeout(rz); rz = setTimeout(size, 120); });

// night falls on the town with the dark theme
new MutationObserver(() => on && size()).observe(document.documentElement, { attributeFilter: ['data-theme'] });

// The street on the Learn page after dark. One house for every topic, its window lights up while you learn.
export function street(cv, tones) {
  const c = cv.getContext("2d"), wall = ["#c9805c", "#d9a066", "#5f8f8a", "#b8655a"], roof = ["#7d4238", "#8a5636", "#35595a", "#6e3a3a"];
  const draw = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; const n = tones.length, p = w < 600 ? 2 : 4, Wd = (cv.width = Math.ceil(w / p)), Hd = (cv.height = Math.ceil(h / p)), q = Hd - 6;
    const r = (f, a, b, d, e) => { c.fillStyle = f; c.fillRect(Math.round(a), Math.round(b), Math.round(d), Math.round(e)); };
    const sky = ["#14202e", "#182a3b", "#1e3649", "#274657", "#345a66", "#4a7274"]; for (let y = 0; y < q; y += 2) r(sky[Math.min(5, Math.floor((y / q) * 6))], 0, y, Wd, 2);
    for (let i = 0; i < Wd / 7; i++) if ((i * 53) % Wd > 190 / p + 8 || (i * 29) % Math.max(1, q * 0.45) > 44 / p) r(i % 3 ? "#7f97a8" : "#efe3c8", (i * 53) % Wd, (i * 29) % Math.max(1, q * 0.45), 1, 1);
    for (const [a, b, d, e] of [[0, 1, 7, 5], [1, 0, 5, 7]]) r("#f6e6bd", Wd - 18 + a, 4 + b, d, e);
    for (let i = 0; i < Wd; i++) { const k = 9 + 5 * Math.sin(i / 23) + 2.5 * Math.sin(i / 9 + 1); r("#22404a", i, q - k, 1, k); }
    const step = Math.min(18, (Wd - 8) / n), hw = Math.max(4, Math.floor(step * 0.78)), left = (Wd - step * n) / 2;
    tones.forEach((t, i) => { const a = left + i * step + (step - hw) / 2, k = hw + 2 + ((i * 7) % 5), y = q - k, v = i % 4, lit = t === "y", half = t === "h", s = Math.max(2, Math.round(hw * 0.34));
      r(wall[v], a, y, hw, k); for (let j = 0; j < Math.ceil(hw / 3); j++) r(roof[v], a + j - 1, y - 1 - j, hw + 2 - 2 * j, 1);
      r(lit ? "#ffe09a" : half ? "#c98f5c" : "#2b2320", a + (hw - s) / 2, y + 2, s, s); if (hw > 8) r("#2b2320", a + hw / 2 - 1, q - 4, 2, 4); if (lit) r("#ffd27a77", a + (hw - s) / 2, q + 3, s, 1); });
    r("#2a3436", 0, q, Wd, 2); r("#1c2527", 0, q + 2, Wd, 4);
  };
  const o = new ResizeObserver(draw); o.observe(cv); return () => o.disconnect();
}
