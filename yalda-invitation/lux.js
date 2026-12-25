// Envelope artwork (embossed body, scalloped flaps, gold wax seal) drawn as SVG layers.
// LUX.build(width, height, pixelScale) -> data URLs for body / left / right / seal.
const LUX=(function(){
  const C={body:'#4d131a',flap:'#58171f',motif:'#5f1b24',dark:'#2a060b',hi:'#a85a64'};
  const f=n=>n.toFixed(1);
  const enc=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);

  // sample a chain of quadratic beziers into evenly spaced points
  function curve(segs,step){
    const raw=[];
    segs.forEach(([p0,c,p1],si)=>{for(let i=si?1:0;i<=120;i++){const t=i/120,u=1-t;raw.push([u*u*p0[0]+2*u*t*c[0]+t*t*p1[0],u*u*p0[1]+2*u*t*c[1]+t*t*p1[1]])}});
    const out=[raw[0]];let acc=0;
    for(let i=1;i<raw.length;i++){const d=Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]);acc+=d;if(acc>=step){out.push(raw[i]);acc=0}}
    out.push(raw[raw.length-1]);return out;
  }
  const scallop=(pts,sw)=>pts.slice(1).map((q,i)=>{const p=pts[i],r=Math.hypot(q[0]-p[0],q[1]-p[1])/2+.01;return ` A${f(r)} ${f(r)} 0 0 ${sw} ${f(q[0])} ${f(q[1])}`}).join('');
  function offset(pts,dist,side){ // side: +1 / -1 picks normal direction
    return pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;return [p[0]+side*ty/l*dist,p[1]-side*tx/l*dist]});
  }
  const smooth=pts=>{let d=`M${f(pts[0][0])} ${f(pts[0][1])}`;for(let i=1;i<pts.length-1;i++){const m=[(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2];d+=` Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`}return d};
  const poly=pts=>'M'+pts.map(p=>f(p[0])+' '+f(p[1])).join(' L');

  // ---- motifs (drawn in one colour; the emboss filter gives them relief) ----
  function petal(s){return `M0 0 C${f(-.6*s)} ${f(-.2*s)} ${f(-.55*s)} ${f(-.9*s)} ${f(-.12*s)} ${f(-1.02*s)} Q0 ${f(-.9*s)} ${f(.12*s)} ${f(-1.02*s)} C${f(.55*s)} ${f(-.9*s)} ${f(.6*s)} ${f(-.2*s)} 0 0Z`}
  function flower(x,y,s,r){
    let g=`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})">`;
    for(let i=0;i<5;i++)g+=`<path d="${petal(s)}" transform="rotate(${i*72})" fill-opacity=".5" stroke-width="1.3"/>`;
    for(let i=0;i<14;i++){const a=i/14*Math.PI*2;g+=`<path d="M${f(Math.cos(a)*s*.22)} ${f(Math.sin(a)*s*.22)} L${f(Math.cos(a)*s*.42)} ${f(Math.sin(a)*s*.42)}" fill="none" stroke-width=".9"/>`}
    return g+`<circle r="${f(s*.2)}"/></g>`;
  }
  function leaf(x,y,s,r){return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><path d="M0 0 C${f(.3*s)} ${f(-.32*s)} ${f(.75*s)} ${f(-.3*s)} ${f(s)} 0 C${f(.75*s)} ${f(.3*s)} ${f(.3*s)} ${f(.32*s)} 0 0Z" fill-opacity=".55" stroke-width="1.2"/><path d="M${f(.05*s)} 0 L${f(.9*s)} 0" fill="none" stroke-width=".9"/></g>`}
  function bud(x,y,s,r){return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><path d="M0 ${f(-s)} C${f(.45*s)} ${f(-.6*s)} ${f(.4*s)} 0 0 ${f(.1*s)} C${f(-.4*s)} 0 ${f(-.45*s)} ${f(-.6*s)} 0 ${f(-s)}Z" fill-opacity=".6" stroke-width="1.2"/><path d="M0 ${f(.1*s)} C${f(-.3*s)} ${f(-.2*s)} ${f(-.35*s)} ${f(-.5*s)} ${f(-.25*s)} ${f(-.65*s)} M0 ${f(.1*s)} C${f(.3*s)} ${f(-.2*s)} ${f(.35*s)} ${f(-.5*s)} ${f(.25*s)} ${f(-.65*s)} M0 ${f(.1*s)} L0 ${f(.6*s)}" fill="none" stroke-width="1.1"/></g>`}

  // vine that follows a guide curve with flowers / buds / leaves
  function vine(guide,seed,scale){
    let s=seed;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
    guide=guide.map((p,i)=>{const a=guide[Math.max(0,i-1)],b=guide[Math.min(guide.length-1,i+1)];const tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty)||1,w=Math.sin(i*1.15+seed)*11*scale;return [p[0]+ty/l*w,p[1]-tx/l*w]});
    let g=`<path d="${smooth(guide)}" fill="none" stroke-width="1.8"/>`;
    guide.forEach((p,i)=>{
      if(i%2)return;const a=guide[Math.max(0,i-1)],b=guide[Math.min(guide.length-1,i+1)];
      const ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,side=(i/2)%2?1:-1;
      const k=(i/2)%5;
      if(k===0){g+=flower(p[0]+side*22*scale,p[1],27*scale,rnd()*72);g+=leaf(p[0]+side*7*scale,p[1]+24*scale,18*scale,side<0?150:30)}
      else if(k===2)g+=bud(p[0]+side*12*scale,p[1],12*scale,ang+90+side*35);
      else if(k===3)g+=flower(p[0]+side*15*scale,p[1],14.5*scale,rnd()*72);
      else if(k===4)g+=bud(p[0]-side*10*scale,p[1],9*scale,ang-90-side*30);
      g+=leaf(p[0],p[1],16*scale,ang+side*55+(side<0?180:0));
    });
    return g;
  }

  const EMB=`<filter id="emb" filterUnits="userSpaceOnUse" x="-50" y="-50" width="5000" height="5000">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.35" result="b"/>
      <feSpecularLighting in="b" surfaceScale="2.2" specularConstant=".5" specularExponent="9" lighting-color="${C.hi}" result="s"><feDistantLight azimuth="235" elevation="38"/></feSpecularLighting>
      <feComposite in="s" in2="SourceAlpha" operator="in" result="si"/>
      <feOffset in="SourceAlpha" dx="1.1" dy="1.5" result="o"/><feGaussianBlur in="o" stdDeviation=".9" result="ob"/>
      <feFlood flood-color="${C.dark}" flood-opacity=".6"/><feComposite in2="ob" operator="in" result="sh"/>
      <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="si"/></feMerge></filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7 .9" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .14 0"/></filter>`;

  function build(W,H,S){
    const cx=W/2,cy=H/2,sc=Math.max(.8,Math.min(1.25,W/400));
    const segL=[[[W*.1,-30],[W*.36,H*.27],[cx-3,cy]],[[cx-3,cy],[W*.36,H*.74],[W*.16,H+30]]];
    const segR=[[[W*.9,-30],[W*.64,H*.27],[cx+3,cy]],[[cx+3,cy],[W*.64,H*.74],[W*.84,H+30]]];
    const eL=curve(segL,15),eR=curve(segR,15);
    const head=`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W*(S||1))}" height="${Math.round(H*(S||1))}" viewBox="0 0 ${W} ${H}">`;

    // body: envelope inside, sparse embossed flowers
    const bodyMotifs=flower(cx,H*.13,25*sc,10)+leaf(cx+20*sc,H*.13+24*sc,22*sc,40)+leaf(cx-20*sc,H*.13+24*sc,22*sc,140)+bud(cx,H*.13-46*sc,14*sc,0)
                    +flower(cx,H*.84,25*sc,30)+leaf(cx+20*sc,H*.84-24*sc,22*sc,-40)+leaf(cx-20*sc,H*.84-24*sc,22*sc,-140)+bud(cx,H*.84+46*sc,14*sc,180);
    const body=`${head}<defs>${EMB}</defs><rect width="${W}" height="${H}" fill="${C.body}"/>
      <g filter="url(#emb)" fill="${C.motif}" stroke="${C.motif}" opacity=".9">${bodyMotifs}</g>
      <rect width="${W}" height="${H}" filter="url(#grain)"/></svg>`;

    function flap(edge,sw,side,outer,seed){
      const shape=`M${outer} -40 L${f(edge[0][0])} -40 L${f(edge[0][0])} ${f(edge[0][1])}${scallop(edge,sw)} L${outer} ${H+40}Z`;
      const perf=offset(edge,13,side),perf2=offset(edge,17,side);
      const g1=offset(curve(side<0?segL:segR,34),48*sc,side), g2=offset(curve(side<0?segL:segR,40),120*sc,side);
      return `${head}<defs>${EMB}<clipPath id="c"><path d="${shape}"/></clipPath>
        <filter id="ds" x="-20%" y="-5%" width="140%" height="110%"><feDropShadow dx="${side*-2}" dy="3" stdDeviation="7" flood-color="#160205" flood-opacity=".65"/></filter>
        <linearGradient id="lg" x1="${side<0?0:1}" y1="0" x2="${side<0?1:0}" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
        <path d="${shape}" fill="${C.flap}" filter="url(#ds)"/>
        <g clip-path="url(#c)">
          <g filter="url(#emb)" fill="${C.motif}" stroke="${C.motif}">${vine(g1,seed,sc)}${vine(g2,seed+7,sc*.9)}</g>
          <path d="${poly(perf)}" fill="none" stroke="${C.dark}" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 7.5" opacity=".9"/>
          <path d="${poly(perf2)}" fill="none" stroke="${C.dark}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="0 4" opacity=".55"/>
          <path d="${shape}" fill="url(#lg)"/>
          <rect width="${W}" height="${H}" filter="url(#grain)"/>
        </g>
        <path d="M${f(edge[0][0])} ${f(edge[0][1])}${scallop(edge,sw)}" fill="none" stroke="#7a2a33" stroke-width=".8" opacity=".6"/></svg>`;
    }
    const left=flap(eL,1,-1,-40,11),right=flap(eR,0,1,W+40,23);

    // gold wax seal: organic wax edge, recessed stamp, raised blossom branch
    const R=Math.min(W*.19,86),k=R/80;let blob='';
    for(let i=0;i<=160;i++){const t=i/160*Math.PI*2,r=R*(1+.055*Math.sin(t*5+.7)+.028*Math.sin(t*9+2.1)+.015*Math.sin(t*14+.3));blob+=(i?'L':'M')+f(cx+Math.cos(t)*r)+' '+f(cy+Math.sin(t)*r)}
    blob+='Z';
    const P=s=>`M0 0 C${f(-.62*s)} ${f(-.12*s)} ${f(-.66*s)} ${f(-.86*s)} ${f(-.2*s)} ${f(-1*s)} Q0 ${f(-.9*s)} ${f(.2*s)} ${f(-1*s)} C${f(.66*s)} ${f(-.86*s)} ${f(.62*s)} ${f(-.12*s)} 0 0Z`;
    const L=(x,y,s,r)=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0 C${f(.3*s)} ${f(-.34*s)} ${f(.78*s)} ${f(-.3*s)} ${s} 0 C${f(.78*s)} ${f(.3*s)} ${f(.3*s)} ${f(.34*s)} 0 0Z"/>`;
    const B=(x,y,s,r)=>`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 ${-s} C${f(.5*s)} ${f(-.55*s)} ${f(.42*s)} 0 0 ${f(.12*s)} C${f(-.42*s)} 0 ${f(-.5*s)} ${f(-.55*s)} 0 ${-s}Z"/><path d="M0 ${f(.12*s)} C${f(-.38*s)} ${f(-.15*s)} ${f(-.42*s)} ${f(-.45*s)} ${f(-.3*s)} ${f(-.62*s)} L0 ${f(-.1*s)} L${f(.3*s)} ${f(-.62*s)} C${f(.42*s)} ${f(-.45*s)} ${f(.38*s)} ${f(-.15*s)} 0 ${f(.12*s)}Z" opacity=".9"/></g>`;
    let petals='';for(let i=0;i<5;i++)petals+=`<path d="${P(19)}" transform="rotate(${i*72+8})"/>`;
    let stam='';for(let i=0;i<12;i++){const a=i/12*Math.PI*2;stam+=`<line x1="${f(Math.cos(a)*3.5)}" y1="${f(Math.sin(a)*3.5)}" x2="${f(Math.cos(a)*8.5)}" y2="${f(Math.sin(a)*8.5)}"/><circle cx="${f(Math.cos(a)*9.3)}" cy="${f(Math.sin(a)*9.3)}" r=".9"/>`}
    const motif=`<g transform="translate(${f(cx-4*k)} ${f(cy+5*k)}) scale(${f(k*1.18)})">
        <path d="M-6 30 C2 14 10 2 14 -12 C17 -22 22 -30 30 -36" fill="none" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M13 -8 C20 -10 26 -6 30 -2" fill="none" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M16 -22 C12 -30 12 -36 14 -42" fill="none" stroke-width="1.4" stroke-linecap="round"/>
        ${L(10,-4,17,-20)}${L(18,-24,15,-75)}${L(4,14,16,25)}${L(22,-30,13,10)}
        ${B(31,-38,10,40)}${B(14,-43,8,-10)}${B(31,-1,8,95)}
        <g transform="translate(-14 6)">${petals}<circle r="4.6"/>${stam}</g></g>`;
    const seal=`${head}<defs>
      <radialGradient id="g1" cx="36%" cy="30%" r="85%"><stop offset="0" stop-color="#fcebbb"/><stop offset=".3" stop-color="#e2ba66"/><stop offset=".7" stop-color="#a97b30"/><stop offset="1" stop-color="#6a4815"/></radialGradient>
      <radialGradient id="g2" cx="45%" cy="40%" r="75%"><stop offset="0" stop-color="#ebcb86"/><stop offset=".7" stop-color="#cda05a"/><stop offset="1" stop-color="#a77c38"/></radialGradient>
      <filter id="rim" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="${f(5*k)}" result="b"/>
        <feSpecularLighting in="b" surfaceScale="${f(6*k)}" specularConstant=".9" specularExponent="18" lighting-color="#fff4d6" result="s"><feDistantLight azimuth="230" elevation="48"/></feSpecularLighting>
        <feComposite in="s" in2="SourceAlpha" operator="in" result="si"/>
        <feDiffuseLighting in="b" surfaceScale="${f(6*k)}" diffuseConstant="1" lighting-color="#fff" result="d"><feDistantLight azimuth="230" elevation="55"/></feDiffuseLighting>
        <feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1=".85" k2=".25" result="lit"/>
        <feComposite in="lit" in2="si" operator="arithmetic" k2="1" k3=".7" result="o"/><feComposite in="o" in2="SourceAlpha" operator="in"/></filter>
      <filter id="rel" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="${f(.9*k)}" result="b"/>
        <feSpecularLighting in="b" surfaceScale="${f(2.2*k)}" specularConstant="1" specularExponent="22" lighting-color="#fff6da" result="s"><feDistantLight azimuth="230" elevation="40"/></feSpecularLighting>
        <feComposite in="s" in2="SourceAlpha" operator="in" result="si"/>
        <feOffset in="SourceAlpha" dx="${f(.8*k)}" dy="${f(1.1*k)}" result="o"/><feGaussianBlur in="o" stdDeviation="${f(.7*k)}" result="ob"/>
        <feFlood flood-color="#6b4a17" flood-opacity=".75"/><feComposite in2="ob" operator="in" result="sh"/>
        <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="si"/></feMerge></filter>
      <filter id="sd" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="${f(6*k)}" stdDeviation="${f(8*k)}" flood-color="#120103" flood-opacity=".7"/></filter>
      <filter id="inner" x="-10%" y="-10%" width="120%" height="120%"><feOffset dx="${f(2.2*k)}" dy="${f(3*k)}"/><feGaussianBlur stdDeviation="${f(2.6*k)}" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .19  0 0 0 0 .05  0 0 0 .75 0"/></filter>
      <clipPath id="disc"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R*.7)}"/></clipPath></defs>
      <path d="${blob}" fill="#2a0a05" filter="url(#sd)"/>
      <path d="${blob}" fill="url(#g1)" filter="url(#rim)"/>
      <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R*.7)}" fill="url(#g2)"/>
      <g clip-path="url(#disc)"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R*.7)}" fill="#000" filter="url(#inner)"/></g>
      <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R*.7)}" fill="none" stroke="#fff0c8" stroke-opacity=".6" stroke-width="${f(1.1*k)}" transform="translate(${f(.9*k)} ${f(1.2*k)})"/>
      <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R*.7)}" fill="none" stroke="#8a6427" stroke-opacity=".55" stroke-width="${f(.8*k)}"/>
      <g fill="url(#g2)" stroke="#b08643" stroke-width=".6" filter="url(#rel)">${motif}</g></svg>`;
    return {body:enc(body),left:enc(left),right:enc(right),seal:enc(seal)};
  }
  return {build};
})();
window.LUX=LUX;
