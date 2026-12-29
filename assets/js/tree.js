/* Three drawings made of the same fifteen threads. They move only with the scroll, both ways.
   Home: a tangle loosens into a rising stream, and the stream opens into a tree.
   What a session is like: incense, silence, sound, one full breath, then sound, silence, incense.
   Bracing to embracing: a tight coil unrolls into open arms. */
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
/* One session. up: standing like smoke. ring: sounding. air: the long breath in the middle. Between them the threads lie still: silence */
var session=function(s,ax,ay,p){var up=1-ss(.07,.23,p)+ss(.79,.95,p),ring=ss(.25,.34,p)*(1-ss(.38,.5,p))+ss(.58,.67,p)*(1-ss(.7,.79,p)),air=ss(.38,.5,p)*(1-ss(.56,.68,p)),t=up*P/2,L=mix(ax,ay,up)*.96,A=Math.min(ay,1)*.86,o=[];
  for(var j=0;j<=N;j++){var u=j/N,e=sin(P*u),y=s*.024+up*(s*.24*Math.pow(u,1.7)+(.17*sin(u*4.2+s*.55)+.05*sin(u*9+p*7+s))*Math.pow(u,1.1))+ring*s*A*.8*Math.pow(e,1.3)*sin(P*7*u)+air*(s*A*Math.pow(e,1.7)+.1*sin(2*P*u)*e),x=(2*u-1)*L;
    o.push([x*cos(t)+y*sin(t),y*cos(t)-x*sin(t)])}return o};
/* Bracing to embracing: one real length of thread, wound tight, that loses its curl until it stands as two open arms */
var arms=function(s,ax,ay,p){var z=Math.min(ax/1.28,ay*1.1,1.3),still=ss(.06,.82,p),turn=mix(2.4,0,still),len=mix(1.72,1.42,still),home=ss(.3,.9,p);
  var wind=function(s){var a=[],H=N/2;[-1,1].forEach(function(d){var x=0,y=0,f=turn,b=[];for(var j=0;j<=H;j++){var u=j/H,v=(d*u+1)/2,g=ss(.06+.2*(1-v),.64+.2*(1-v),p),n=s*.022;
    b.push([x+sin(f)*n,y+cos(f)*n]);f+=d*mix((2.3+6.6*Math.pow(v,1.7))*(1-.085*s*(1-.6*v)),1.63-1.42*u+s*.7*u,g)*len/H;x+=d*cos(f)*len/H;y-=d*sin(f)*len/H}a=d<0?b.reverse():a.concat(b)});return a};
  var m=wind(0),mx=0,my=0;m.forEach(function(q){mx+=q[0]/m.length;my+=q[1]/m.length});
  return wind(s).map(function(q){return[(mx*(1-home)-q[0])*z,(q[1]-mix(my,-.56,home))*z]})};
var SHAPES={session:session,arms:arms};
[].forEach.call(D.querySelectorAll('.grow'),function(sec){
var cv=sec.querySelector('canvas'),stage=sec.querySelector('.grow__stage'),late=[].slice.call(sec.querySelectorAll('[data-at]')),kind=sec.dataset.draw,shape=SHAPES[kind],rest=+(sec.dataset.still||1);
var c=cv.getContext('2d'),w=0,h=0,p=-1,shown=-1,busy=0,was=0,under=0;
var line=function(pts,rgb,a,thin){if(pts.length<2)return;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length-1;i++)c.quadraticCurveTo(pts[i][0],pts[i][1],(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2);
  c.lineTo(pts[i][0],pts[i][1]);[[5,.05],[1.25*thin,.66]].forEach(function(l){c.lineWidth=l[0];c.strokeStyle='rgba('+rgb+','+(l[1]*a).toFixed(3)+')';c.stroke()})};
var draw=function(p){if(!w||!h)return;c.clearRect(0,0,w,h);c.lineCap=c.lineJoin='round';
  var m=Math.min(w,h)/2*.96,ax=w/2/m,ay=h/2/m,grown=ss(.8,1,p);
  var soft=kind==='arms'?0:kind?1-ss(.07,.2,p)+ss(.82,.95,p):1-ss(.5,.72,p);
  /* bracing is blue and embracing is gold, as in his headline */
  var warm=kind==='arms'?mix(-.85,.75,ss(.2,.8,p)):0;
  if(shape)for(var i=0;i<S;i++){var e=i/(S-1)*2-1;line(shape(e,ax,ay,p).map(function(q){return[w/2+m*q[0],h/2+m*q[1]]}),colour(e+warm),.8,1)}
  else for(var k=0;k<S;k++){var s=k/(S-1)*2-1,pts=[],d=.05*(s+1)/2,f=ss(.06+d,.42+d,p),rgb=colour(s);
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
  p=p<0||!near||Math.abs(g-p)<.001?g:mix(p,g,1-Math.exp(-dt/95));if(p!==shown&&near){draw(p);shown=p}
  late.forEach(function(e){e.classList.toggle('is-waiting',!calm&&sec.classList.contains('is-held')&&p<+e.dataset.at)});if(p!==g)ask()};
var ask=function(){if(!busy){busy=1;requestAnimationFrame(frame)}};
var lastW=0,again=function(){if(innerWidth!==lastW){lastW=innerWidth;var put=function(n,v){sec.style.setProperty(n,v)};
  under=0;put('--under','0px');put('--hold','100svh');sec.classList.add('is-held');
  var room=stage.clientHeight,wide=innerWidth>=1280,hold=room,over;
  /* a scene that opens its page is held where the page opened, or just under the menu on a phone */
  if(kind==='arms'){under=parseFloat(getComputedStyle(D.documentElement).getPropertyValue('--header-h'))+14;
    if(wide)under=Math.round(Math.max(under,Math.min(sec.getBoundingClientRect().top+scrollY,room-stage.querySelector('.grow__words').offsetHeight-24)));hold=room-under}
  put('--under',under+'px');put('--hold',hold+'px');over=stage.scrollHeight-stage.clientHeight;
  /* on a short phone the scene is a little taller than the screen: its heading passes, then the rest is held */
  if(kind&&over>2&&over<=110&&!wide){under-=over;put('--under',under+'px');put('--hold',hold+over+'px');over=0}
  sec.classList.toggle('is-held',!calm&&innerHeight>=480&&over<=2);
  /* how far down the scene its first words stand: the page lifts the scene by this, so the space above it is the same as above every section */
  if(kind!=='arms')put('--rise',Math.round(stage.querySelector('.grow__words').firstElementChild.getBoundingClientRect().top-stage.getBoundingClientRect().top)+'px')}size();p=shown=-1;ask()};
again();addEventListener('scroll',ask,{passive:true});addEventListener('resize',again);addEventListener('load',function(){lastW=0;again()});
if(D.fonts&&D.fonts.ready)D.fonts.ready.then(function(){lastW=0;again()});
});
})();
