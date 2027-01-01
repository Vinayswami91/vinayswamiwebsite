/* Four drawings made of fine blue and gold threads. They move with the scroll, both ways; the people, the lotus and the door also breathe while they are in view.
   Home: a tangle loosens into a rising stream, and the stream opens into a tree.
   What a session is like: two people, incense, a bowl, and something heavy that is heard until it opens.
   Bracing to embracing: a lotus held shut opens over still water.
   Why welcome life?: a door made of threads opens, and its light falls towards The Work. */
(function(){'use strict';
var D=document,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var P=Math.PI,N=190,LIMB=5,TWIG=3,S=LIMB*TWIG,sin=Math.sin,cos=Math.cos;
var mix=function(a,b,t){return a+(b-a)*t},cl=function(v){return v<0?0:v>1?1:v},ss=function(a,b,v){v=cl((v-a)/(b-a));return v*v*(3-2*v)};
/* s: which thread, -1 to 1. u: along it, 0 to 1. ax, ay: half the width and height of the drawing, its short side being 1 */
var knot=function(s,u,ax,ay){var e=ss(0,.19,u)*ss(0,.19,1-u),t=(u-.5)*2*P*2.15+s*.3,r=.52+.19*sin(t*1.5+s*1.15);
  return[mix(s*.03,(r*cos(t)+.16*sin(3*t+s*1.5))*Math.min(1,ax*1.2),e),mix(mix(ay,-ay,u),r*.88*sin(t*1.18+.5)+.17*cos(4*t-s*1.2),e)]};
var river=function(s,u,ax,ay){return[s*.25+.13*sin(u*P*2.1+s*.5),mix(ay,-ay,u)]};
/* A tree: roots, one trunk, five limbs that leave it one after another and arch outward, three branches on each */
var tree=function(s,u,ax,ay,k){var l=Math.floor(k/TWIG),t=k%TWIG-1,L=(l-2)/2,w=Math.min(ax*.96,.98),a=Math.abs(L),d=L<0?-1:1;
  var foot=Math.pow(1-ss(0,.32,u),2.4),top=(-.95+.5*Math.pow(a,1.9))*ay+(L?t*d*.15:Math.abs(t)*.05),b=cl((u-.36-.06*(1-a))/(.64-.06*(1-a))),far=cl((u-.58)/.42);
  return[s*.045+s*.4*foot+L*w*(.88-.06*t*d*a)*Math.pow(b,1.55)+t*(L?.075:.2)*Math.pow(far,1.5),
         mix(.96*ay,top,L?1-Math.pow(1-u,1.12+.3*a):u)]};
var colour=function(s){var t=ss(-.6,.6,s);return Math.round(mix(104,216,t))+','+Math.round(mix(186,176,t))+','+Math.round(mix(236,112,t))};
/* What a session is like: two people sit down together. You arrive bowed around something heavy; it is heard, comes out between you, opens,
   and you leave upright with a little of its light. p is how far through (0 to 1), t is seconds, for the breath that never stops */
var two=(function(){
var P=Math.PI,sin=Math.sin,cos=Math.cos,mix=function(a,b,t){return a+(b-a)*t},cl=function(v){return v<0?0:v>1?1:v},ss=function(a,b,v){v=cl((v-a)/(b-a));return v*v*(3-2*v)};
var BLUE=[104,186,236],GOLD=[216,176,112],rgb=function(k){k=cl(k);return BLUE.map(function(b,i){return Math.round(mix(b,GOLD[i],k))}).join(',')};
/* one soft thread: a faint wide glow under a fine line */
var line=function(c,pts,col,a,wd){if(a<=.004||pts.length<2)return;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length-1;i++)c.quadraticCurveTo(pts[i][0],pts[i][1],(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2);
  c.lineTo(pts[i][0],pts[i][1]);[[5,.06],[1.25*(wd||1),.72]].forEach(function(l,i){if(!i&&wd<.9)return;c.lineWidth=l[0];c.strokeStyle='rgba('+col+','+(l[1]*a).toFixed(3)+')';c.stroke()})};
var glow=function(c,x,y,r,col,a){if(a<=.004||r<=0)return;var g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+col+','+a.toFixed(3)+')');g.addColorStop(.35,'rgba('+col+','+(a*.38).toFixed(3)+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
/* a smooth line through a few points */
var through=function(q,n,loop){var o=[],m=q.length-1;for(var i=0;i<m;i++){var a=i?q[i-1]:q[loop?m-1:0],b=q[i],d=q[i+1],e=i+2<=m?q[i+2]:q[loop?1:m];for(var j=0;j<n;j++){var u=j/n,v=u*u,w=v*u;o.push([0,1].map(function(k){return .5*(2*b[k]+(d[k]-a[k])*u+(2*a[k]-5*b[k]+4*d[k]-e[k])*v+(3*b[k]-a[k]-3*d[k]+e[k])*w)}))}}o.push(q[m]);return o};
/* incense: threads that stand up out of one ember and let go as they climb */
var smoke=function(c,x,y,H,t,a,sway,n){for(var i=0;i<n;i++){var s=n>1?i/(n-1)*2-1:0,pts=[];for(var j=0;j<=60;j++){var u=j/60;pts.push([x+H*(s*.13*Math.pow(u,1.8)+sway*(.075*sin(u*5.2-t*.55+s*.7)+.03*sin(u*11-t*.8+s*1.9))*Math.pow(u,1.15)),y-H*u])}
  c.save();var g=c.createLinearGradient(0,y,0,y-H);g.addColorStop(0,'rgba('+rgb(.75+s*.25)+','+(.75*a).toFixed(3)+')');g.addColorStop(.55,'rgba('+rgb(.5+s*.5)+','+(.42*a).toFixed(3)+')');g.addColorStop(1,'rgba('+rgb(.5+s*.5)+',0)');c.strokeStyle=g;c.lineWidth=1.15;c.beginPath();pts.forEach(function(q,k){k?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.stroke();c.restore()}};

/* a seated figure from the side, facing right: ground 0, crown about .95. Bowed when we arrive, upright when we leave */
var LEGS=[[.15,.215],[.3,.2],[.425,.14],[.45,.075],[.38,.022],[.15,.006],[-.08,.002],[-.2,.03]];
var BOWED=[[-.2,.03],[-.238,.12],[-.232,.28],[-.215,.42],[-.155,.55],[-.055,.632],[.0,.685],[.012,.77],[.062,.842],[.148,.856],[.214,.806],[.228,.748],[.24,.7],[.205,.668],[.178,.646],[.122,.628],[.1,.575],[.112,.5],[.1,.4],[.1,.3]].concat(LEGS);
var RISEN=[[-.2,.03],[-.228,.115],[-.17,.27],[-.172,.42],[-.165,.56],[-.098,.664],[-.066,.728],[-.096,.8],[-.076,.884],[.005,.94],[.083,.9],[.104,.846],[.124,.803],[.1,.765],[.082,.735],[.03,.706],[.036,.645],[.086,.55],[.08,.43],[.085,.31]].concat(LEGS);
var figure=function(rise,breath){return through(BOWED.map(function(b,i){var r=RISEN[i],x=mix(b[0],r[0],rise),y=mix(b[1],r[1],rise),k=y>.24&&y<.7?sin((y-.24)/.46*P):0;return[x+(x>-.06?1:-1)*.02*breath*k,y+.01*breath*ss(.2,.9,y)]}),7,1)};
/* a tangle that opens into a calm, slowly turning globe of the same threads */
var knot=function(c,x,y,R,t,open,a,n,tone){for(var i=0;i<n;i++){var s=i/(n-1)*2-1,m=sin(i*P/n+t*.12),pts=[];for(var j=0;j<=150;j++){var u=j/150*2*P,q=u+s*.5+t*.05;
  pts.push([x+R*mix((.6+.36*sin(2*q+s*2.1))*cos(3*q+s*2.4),m*cos(u),open),y+R*mix((.6+.36*cos(5*q-s*1.3))*sin(4*q+s*1.1),sin(u),open)])}line(c,pts,rgb(tone+s*.12),a*mix(1,.62,open))}
  if(open>0){var g=c.createRadialGradient(x,y,R*.2,x,y,R);g.addColorStop(0,'rgba('+rgb(tone)+','+(.2*a*open).toFixed(3)+')');g.addColorStop(.85,'rgba('+rgb(tone)+','+(.09*a*open).toFixed(3)+')');g.addColorStop(1,'rgba('+rgb(tone)+',0)');c.fillStyle=g;c.beginPath();c.arc(x,y,R,0,7);c.fill()}};
var two=function(c,w,h,p,t){
  var U=Math.min(w/1.8,h/1.2),cx=w/2,gy=Math.min(h-U*.07,h*.5+U*.66),B=sin(t*2*P/11);
  var seen=ss(-.02,.1,p),ring1=ss(.1,.24,p),came=ss(.17,.3,p),work=ss(.36,.5,p),look=ss(.58,.7,p),keep=ss(.7,.8,p),ring2=ss(.79,.92,p),out=ss(.88,1,p),rise=ss(.42,.74,p),deep=work*(1-ss(.6,.72,p));
  var near=.56-.03*ss(.2,.45,p)*(1-ss(.74,.88,p)),warm=ss(.44,.74,p),heart=function(r){return[mix(-.045,-.06,r),mix(.45,.51,r)]};
  var place=function(q,d,x0){return[cx+d*(q[0]*U)+x0*U,gy-q[1]*U]};
  /* the ground they share */
  line(c,[[cx-1.02*U,gy+2],[cx,gy+4],[cx+1.02*U,gy+2]],rgb(.6),.16*seen);
  /* each person: the same outline, again and again towards the middle */
  var person=function(d,x0,r,br,lit,tone,inner,reach){var o=figure(r,br),H=heart(r),hx=mix(.125,.012,r),hy=mix(.752,.83,r),nk=mix(.655,.72,r),n=7;for(var k=0;k<n;k++){var z=k/(n-1),f=Math.pow(z,1.2)*.72,pts=o.map(function(q){var up=ss(nk-.05,nk+.05,q[1]),dn=ss(.27,.17,q[1]),mx=mix(mix(H[0]+.01,hx,up),cl((q[0]+.1)/.5)*.32,dn),my=mix(mix(q[1]*.86+.07,hy,up),.1,dn);return place([mix(q[0],mx,f),mix(q[1],my,f)],d,x0)});
      line(c,pts,rgb(tone+(inner-tone)*z),lit*mix(1,.16,Math.pow(z,.6)),k?.8:1.3)}
    /* the arm: resting on the knee, or held out, open */
    var S=[mix(.01,-.055,r),mix(.545,.6,r)],E=[mix(.03,.0,r),mix(.33,.37,r)],F=[.27,.232],hand;E=[mix(E[0],.13,reach),mix(E[1],.4,reach)];F=[mix(F[0],.47,reach),mix(F[1],.47,reach)];
    for(var k=0;k<3;k++){var v=(k-1)*.016,q=through([[S[0]-v*.4,S[1]+v],[E[0]-v*1.3,E[1]-v],[mix(E[0],F[0],.6),mix(E[1],F[1],.55)-v],[F[0],F[1]-v*.5]],14).map(function(q){return place(q,d,x0)});line(c,q,rgb(tone),lit*(k===1?.45:.8),.95)}
    return{heart:place(H,d,x0),hand:place(F,d,x0)}};
  var give=ss(.4,.52,p)*(1-ss(.72,.82,p));
  var you=person(1,-near,rise,mix(.35,1.6,deep)*B,seen*mix(.5,1,came),mix(0,.12,warm),mix(0,1,warm),.92*ss(.66,.72,p)*(1-ss(.76,.84,p))),hy=you.heart;
  var me=person(-1,near,mix(.86,.97,ss(.2,.35,p)),.5*B,seen*mix(.5,.95,came),1,1,give),hm=me.heart;
  /* incense between them */
  var st=1-ss(.13,.25,p)+out;line(c,[[cx,gy],[cx,gy-.13*U]],rgb(.9),.55*seen);glow(c,cx,gy-.13*U,.075*U,'236,190,120',.75*seen*mix(.45,1,cl(st)));
  smoke(c,cx,gy-.14*U,Math.min(gy-.14*U-4,1.5*U),t,cl(st)*seen,1,7);
  /* the bowl: one ring that reaches them both, at the start and at the end */
  [ring1,ring2].forEach(function(r,i){for(var k=0;k<3;k++){var v=cl(r*1.35-k*.16);if(v>0&&v<1){var R=v*1.12*U,a=sin(P*v)*.55*(1-k*.25),pts=[];for(var j=0;j<=64;j++){var g=P*j/64;pts.push([cx+R*cos(g),gy-.1*U-R*.92*sin(g)])}line(c,pts,rgb(i?.9:.35),a)}}});
  /* listening: fine threads from your chest to theirs */
  var hear=came*(1-ss(.72,.86,p));for(var k=0;k<3;k++){var g=ss(.2+.03*k,.36+.03*k,p),pts=[];for(var j=0;j<=40;j++){var u=j/40;if(u>g)break;pts.push([mix(hy[0],hm[0],u),mix(hy[1],hm[1],u)-sin(P*u)*U*(.05+.055*k+.012*B)])}line(c,pts,rgb(.15+.8*work),.3*hear)}
  /* what you came with: a knot in the chest. It comes out between you both, opens, and a little of it goes home as light */
  var K=came*(1-ss(.76,.85,p)),go=ss(.43,.6,p)*(1-ss(.72,.82,p)),kx=mix(hy[0],cx,go),ky=mix(hy[1],gy-.66*U,go),R=U*mix(.1,mix(.16,.185,look),go)*(1+.05*B),open=ss(.47,.66,p);
  knot(c,kx,ky,R,t,open,K*mix(.62,.8,open),7,mix(.02,.95,open));glow(c,kx,ky,R*2.1,rgb(open),mix(.14,.42,open)*K);
  /* what you take with you */
  glow(c,hy[0],hy[1],U*(.2+.02*B),'236,196,128',.62*ss(.76,.88,p));glow(c,hy[0],hy[1],Math.min(U*(.5+.04*B),hy[0]),rgb(1),.16*ss(.76,.9,p));
};
return two})();
/* Bracing to embracing: a lotus held shut, its petals wound around each other. They let go from the outside in, over still water. t is seconds, for the breath that never stops */
var lotus=(function(){
var BLUE=[104,186,236],GOLD=[216,176,112],rgb=function(k){k=cl(k);return BLUE.map(function(b,i){return Math.round(mix(b,GOLD[i],k))}).join(',')};
var path=function(c,q){c.beginPath();c.moveTo(q[0][0],q[0][1]);for(var i=1;i<q.length-1;i++)c.quadraticCurveTo(q[i][0],q[i][1],(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2);c.lineTo(q[q.length-1][0],q[q.length-1][1])};
var line=function(c,q,col,a,wd){if(a<=.004||q.length<3)return;path(c,q);wd=wd||1;if(wd>=.9){c.lineWidth=5;c.strokeStyle='rgba('+col+','+(.05*a).toFixed(3)+')';c.stroke()}c.lineWidth=1.25*wd;c.strokeStyle='rgba('+col+','+(.7*a).toFixed(3)+')';c.stroke()};
var glow=function(c,x,y,r,a,col){if(a<=.004||r<=0)return;col=col||'236,196,128';var g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+col+','+a.toFixed(3)+')');g.addColorStop(.35,'rgba('+col+','+(a*.36).toFixed(3)+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
var flower=function(c,w,h,p,t){var B=sin(t*2*P/11),U=Math.min(w/2.02,h/1.5)*mix(1.34,.92,ss(.1,.75,p)),cx=w/2,cy=h/2+U*mix(.46,.27,ss(.2,.9,p)),rings=[[8,1.02,.0,0],[8,.90,.39,.10],[6,.72,.1,.20],[5,.52,.5,.29]],all=[],tilt=mix(.30,.50,ss(.2,.9,p)),ct=cos(tilt),si=sin(tilt);
  rings.forEach(function(R,ri){var o=ss(.10+R[3],.66+R[3],p),lift=ri/3;for(var k=0;k<R[0];k++){var th=k/R[0]*2*P+R[2]+mix(.9,0,o)*(1-lift*.4)+t*.012,L=R[1]*mix(.90,1,o),n=26,a0=mix(.62-.08*ri,1.52-.30*ri,o)+.02*B,a1=mix(-.78,mix(1.02,.20,lift),o)+.05*B*o,r=.035,z=0,sp=[];
      for(var i=0;i<=n;i++){var u=i/n,a=mix(a0,a1,Math.pow(u,1.05));sp.push([r,z,u]);r=Math.max(.012,r+sin(a)*L/n);z+=cos(a)*L/n}
      for(var s=-2;s<=2;s++){var S=s/2,pts=[],dep=0;sp.forEach(function(q){var wd=S*mix(.30,.25,o)*R[1]*Math.pow(sin(P*Math.pow(q[2],mix(.62,.80,o))),.8),an=th+mix(1.9,0,o)*q[2]*.55+Math.atan2(wd,Math.max(q[0],.07)),rr=Math.hypot(q[0],wd*o*.9),x=rr*cos(an),y=rr*sin(an),Z=q[1]+Math.abs(S)*Math.abs(S)*.07*o*sin(P*q[2]);dep+=y/n;pts.push([cx+x*U,cy+(y*si-Z*ct)*U])});
        all.push([dep,pts,rgb(ss(.14,.74,p)*1.0-.18+.42*lift*ss(.3,.9,p)+.10*S+.16*(1-o)*lift),mix(.80,.66,o)*mix(1,Math.abs(s)===2?1:.5,1)*mix(.62,1,ss(-.7,.6,dep)),Math.abs(s)===2?1:.8])}}});
  /* water under it: rings that spread as it opens */
  for(var i=0;i<5;i++){var f=((t/16+i/5)%1+1)%1,R=mix(.25,1.25,f),q=[];for(var j=0;j<=70;j++){var g=j/70*2*P;q.push([cx+R*U*cos(g),cy+U*.02+R*U*si*.92*sin(g)])}line(c,q,rgb(.15+.5*p),.22*sin(P*f)*mix(.35,1,ss(.3,.9,p)),.8)}
  glow(c,cx,cy-U*.12,U*(.62+.03*B),.50*ss(.42,.95,p));all.sort(function(a,b){return a[0]-b[0]}).forEach(function(l){line(c,l[1],l[2],l[3],l[4])});glow(c,cx,cy-U*.17,U*.17,.75*ss(.55,1,p),'250,222,168')};
return flower})();
[].forEach.call(D.querySelectorAll('.grow'),function(sec){
var cv=sec.querySelector('canvas'),stage=sec.querySelector('.grow__stage'),late=[].slice.call(sec.querySelectorAll('[data-at]')),kind=sec.dataset.draw,rest=+(sec.dataset.still||1),lives=!!kind&&!calm,drawn=0;
var c=cv.getContext('2d'),w=0,h=0,p=-1,shown=-1,busy=0,was=0,under=0;
var line=function(pts,rgb,a,thin){if(pts.length<2)return;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length-1;i++)c.quadraticCurveTo(pts[i][0],pts[i][1],(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2);
  c.lineTo(pts[i][0],pts[i][1]);[[5,.05],[1.25*thin,.66]].forEach(function(l){c.lineWidth=l[0];c.strokeStyle='rgba('+rgb+','+(l[1]*a).toFixed(3)+')';c.stroke()})};
var draw=function(p){if(!w||!h)return;c.clearRect(0,0,w,h);c.lineCap=c.lineJoin='round';
  if(kind)return (kind==='lotus'?lotus:two)(c,w,h,p,calm?0:performance.now()/1000);
  var m=Math.min(w,h)/2*.96,ax=w/2/m,ay=h/2/m,grown=ss(.8,1,p);
  var soft=1-ss(.5,.72,p);
  for(var k=0;k<S;k++){var s=k/(S-1)*2-1,pts=[],d=.05*(s+1)/2,f=ss(.06+d,.42+d,p),rgb=colour(s);
    for(var j=0;j<=N;j++){var u=j/N,g=ss(.5+d+.1*u,.74+d+.1*u,p),q=g<1?[0,0]:null,a,b;if(q){a=f<1?knot(s,u,ax,ay):[0,0];b=river(s,u,ax,ay);q=[mix(a[0],b[0],f),mix(a[1],b[1],f)]}
      if(g>0){var z=tree(s,u,ax,ay,k);q=q?[mix(q[0],z[0],g),mix(q[1],z[1],g)]:z}pts.push([w/2+m*q[0],h/2+m*q[1]])}
    line(pts,rgb,.8,1);
    /* small branches come last, once the tree is standing */
    if(grown>0)for(var n=0;n<3;n++){var at=Math.round(N*(.7+.1*n)),o=pts[at],o2=pts[at+4],ang=Math.atan2(o2[1]-o[1],o2[0]-o[0])+((n+k)%2?1:-1)*(.5+.07*n),len=m*(.2-.035*n)*ss(.1*n,.7+.1*n,grown),tw=[];
      for(var i=0;i<=14;i++){var v=i/14,bend=ang-((n+k)%2?1:-1)*.38*v;tw.push(i?[tw[i-1][0]+cos(bend)*len/14,tw[i-1][1]+sin(bend)*len/14]:o)}line(tw,rgb,.62*grown,.8)}}
  /* the threads come from nowhere and go nowhere until they take root: soft at both ends */
  if(soft>0){c.globalCompositeOperation='destination-out';[[0,1],[h,-1]].forEach(function(e){var g=c.createLinearGradient(0,e[0],0,e[0]+e[1]*h*.2);g.addColorStop(0,'rgba(0,0,0,'+soft+')');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,e[1]>0?0:h*.8,w,h*.2)});c.globalCompositeOperation='source-over'}};
var size=function(){var d=Math.min(devicePixelRatio||1,2);w=cv.clientWidth;h=cv.clientHeight;cv.width=Math.round(w*d);cv.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0)};
var goal=function(){if(calm)return rest;if(sec.classList.contains('is-held')){var r=sec.getBoundingClientRect();return cl(((under-r.top)/Math.max(1,r.height-stage.offsetHeight)+.06)/.96)}
  var q=cv.getBoundingClientRect();return cl((innerHeight*.9-q.top)/(innerHeight*.8))};
var frame=function(now){busy=0;var g=goal(),r=cv.getBoundingClientRect(),near=r.bottom>-80&&r.top<innerHeight+80,dt=Math.min(64,now-was||16);was=now;
  p=p<0||!near||Math.abs(g-p)<.001?g:mix(p,g,1-Math.exp(-dt/95));
  /* only breathing, nobody scrolling: half the pictures are enough */
  if(near&&(p!==shown||lives&&now-drawn>30)){draw(p);shown=p;drawn=now}
  late.forEach(function(e){e.classList.toggle('is-waiting',!calm&&sec.classList.contains('is-held')&&p<+e.dataset.at)});if(p!==g||lives&&near)ask()};
var ask=function(){if(!busy){busy=1;requestAnimationFrame(frame)}};
var lastW=0,again=function(){if(innerWidth!==lastW){lastW=innerWidth;var put=function(n,v){sec.style.setProperty(n,v)};
  under=0;put('--under','0px');put('--hold','100svh');sec.classList.add('is-held');
  var room=stage.clientHeight,wide=innerWidth>=1280,hold=room,over;
  /* a scene that opens its page is held where the page opened, or just under the menu on a phone */
  if(kind==='lotus'){under=parseFloat(getComputedStyle(D.documentElement).getPropertyValue('--header-h'))+14;
    if(wide)under=Math.round(Math.max(under,Math.min(sec.getBoundingClientRect().top+scrollY,room-stage.querySelector('.grow__words').offsetHeight-24)));hold=room-under}
  put('--under',under+'px');put('--hold',hold+'px');over=stage.scrollHeight-stage.clientHeight;
  /* on a short phone the scene is a little taller than the screen: its heading passes, then the rest is held */
  if(kind&&over>2&&over<=110&&!wide){under-=over;put('--under',under+'px');put('--hold',hold+over+'px');over=0}
  sec.classList.toggle('is-held',!calm&&innerHeight>=480&&over<=2);
  /* how far down the scene its first words stand: the page lifts the scene by this, so the space above it is the same as above every section */
  if(kind!=='lotus')put('--rise',Math.round(stage.querySelector('.grow__words').firstElementChild.getBoundingClientRect().top-stage.getBoundingClientRect().top)+'px')}size();p=shown=-1;ask()};
again();addEventListener('scroll',ask,{passive:true});addEventListener('resize',again);addEventListener('load',function(){lastW=0;again()});
if(D.fonts&&D.fonts.ready)D.fonts.ready.then(function(){lastW=0;again()});
});
/* Why welcome life? (Home), behind its words. Shut, the door is a curtain of blue threads; it opens into a frame of gold, with light behind it that falls towards The Work */
(function(){var sec=D.getElementById('why'),cv=sec&&sec.querySelector('.why__art');if(!cv)return;
var c=cv.getContext('2d'),words=sec.querySelector('.why'),w=0,h=0,p=-1,was=0,drawn=0,seen=false,busy=0,rgb=function(k){k=cl(k);return[104,186,236].map(function(b,i){return Math.round(mix(b,[216,176,112][i],k))}).join(',')};
var stroke=function(a,col,wd){c.lineWidth=5;c.strokeStyle='rgba('+col+','+.05*a+')';c.stroke();c.lineWidth=wd||1.2;c.strokeStyle='rgba('+col+','+.66*a+')';c.stroke()};
var glow=function(x,y,rx,ry,a){c.save();c.translate(x,y);c.scale(1,ry/rx);var g=c.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,'rgba(236,196,128,'+a+')');g.addColorStop(.4,'rgba(236,196,128,'+a*.36+')');g.addColorStop(1,'rgba(236,196,128,0)');c.fillStyle=g;c.fillRect(-rx,-rx,rx*2,rx*2);c.restore()};
var door=function(p,t){var B=calm?0:sin(t*2*P/11),r=words.getBoundingClientRect(),s=sec.getBoundingClientRect(),cx=w/2,W=Math.min(w/2-14,300),top=Math.max(16,r.top-s.top-W*(w<700?.62:.55)),foot=r.bottom-s.top+(w<700?54:70),o=ss(.12,.85,p),n=13;
  var g;
  for(var i=0;i<n;i++){var u=i/(n-1),shut=W*(.05+.95*u),open=W*(1-.115*(1-u)),d=ss(.0,1,cl(o*1.35-.35*(1-u))),X=mix(shut,open,d)*(1+.004*B*(1-u)),T=top+(W-X)*mix(.35,1,d);c.beginPath();c.moveTo(cx-X,foot);c.lineTo(cx-X,T+X);c.arc(cx,T+X,X,P,2*P);c.lineTo(cx+X,foot);stroke(mix(.55,mix(.34,1,u*u),d)*ss(-.05,.1,p),rgb(d*1.15-.1+.1*u))}
  c.save();c.globalCompositeOperation='destination-out';g=c.createLinearGradient(0,foot-90,0,foot);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.92)');c.fillStyle=g;c.fillRect(cx-W-8,foot-90,2*W+16,92);c.restore();
  glow(cx,top+W*1.35,W*1.25,(foot-top)*.72,(.30+.03*B)*o);
  glow(cx,foot+20,W*1.7,150,.13*o);};
var size=function(){var d=Math.min(devicePixelRatio||1,2);w=cv.clientWidth;h=cv.clientHeight;cv.width=Math.round(w*d);cv.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0);c.lineCap=c.lineJoin='round'};
var frame=function(now){busy=0;if(!seen)return;var re=w!==cv.clientWidth||h!==cv.clientHeight;if(re)size();
  var q=words.getBoundingClientRect(),g=calm?1:cl((innerHeight*.98-(q.top+q.bottom)/2)/(innerHeight*.46)),dt=Math.min(64,now-was);was=now;
  p=p<0||calm||Math.abs(g-p)<.001?g:mix(p,g,1-Math.exp(-dt/140));
  /* only breathing, nobody scrolling: half the pictures are enough */
  if(re||p!==g||now-drawn>30){c.clearRect(0,0,w,h);door(p,now/1000);drawn=now}
  if(!calm)ask()};
var ask=function(){if(!busy){busy=1;requestAnimationFrame(frame)}};
new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;if(seen)ask()},{rootMargin:'80px'}).observe(cv);
addEventListener('resize',ask);if(D.fonts&&D.fonts.ready)D.fonts.ready.then(ask)})();
})();
