const GAUGE = [
  'float pn(vec2 p,float n){p=abs(p)+1e-5;return pow(pow(p.x,n)+pow(p.y,n),1./n);}',
  'float gauge(vec2 p,float k){',
  ' if(k>1.5&&k<2.5)return pn(p,4.6)*1.1;',
  ' if(k>2.5&&k<3.5){vec3 h=abs(vec3(p.x,p.x*.5+p.y*.866,p.x*.5-p.y*.866))+1e-5;h=pow(h,vec3(11.));return pow(h.x+h.y+h.z,1./11.)*1.07;}',
  ' if(k>3.5&&k<4.5)return pn(p*vec2(1.,1.32),7.);',
  ' return length(p);}'
].join('\n')
const TUBE = 'float tube(float f){float x=fract(f)*2.-1.;return sqrt(max(1.02-x*x,0.));}'
const SURF = [
  'precision highp float;',
  'uniform float A,B,X,T,F,Q,W;uniform vec2 M,D;uniform vec3 K;uniform vec4 G;',
  GAUGE,
  'float gau(vec2 p){float a=1./gauge(p,A);if(X>0.)a=mix(a,1./gauge(p,B),X);return a;}',
  TUBE,
  'float ridges(vec2 p,float k){float r=length(p);',
  ' if(k<.5){float t=mod(atan(p.y,p.x+1e-5)+6.28318,2.0944);return tube(r*sin(min(t,2.0944-t))*6.366+.5);}',
  ' if(k<1.5){float f=sin(p.x*2.1+.9+T*.05)*cos(p.y*1.8-.4)+.62*sin(p.y*2.5+p.x*1.2-T*.06)+.3*sin(p.x*3.4-p.y*1.1);return tube(f*4.3);}',
  ' if(k<2.5)return tube(max(pn(p,4.6)*7.15,.5));',
  ' if(k<3.5)return tube(max(gauge(p,3.)*6.5,.5));',
  ' if(k<4.5){float g=pn(p*vec2(1.,1.32),7.);for(int i=0;i<5;i++)g=pn((p+.3*(1.-min(g,1.))*vec2(1.,.76))*vec2(1.,1.32),7.);return tube(max(g*6.,.5));}',
  ' if(k<5.5){float a=atan(p.y,p.x+1e-5);return tube(max(r*(1.+.17*cos(6.*a+T*.08)*smoothstep(.05,.75,r))*6.5,.5));}',
  ' if(k<6.5)return tube(p.y*(1.+1.15*exp(-dot(p,p)*3.6))*6.+.5);',
  ' if(k<7.5)return tube((p.y+.17*sin(p.x*3.1+T*.16)+.07*sin(p.x*6.3-T*.1+p.y*2.))*6.2+.5);',
  ' float a=atan(p.y,p.x+1e-5);return mix(1.,tube(r*5.4+a*.477465),smoothstep(.02,.24,r));}',
  'float relief(vec2 p){float h=ridges(p,A);if(X>0.)h=mix(h,ridges(p,B),X);return h;}',
  'vec3 surf(vec2 p){float r=length(p);float g=r<1e-4?0.:r/gau(p/r);float edge=clamp((g-.9)/.1,0.,.997);float lip=sqrt(1.-edge*edge);',
  ' float h=relief(p)*smoothstep(1.,.86,g);',
  ' vec2 q=p+F*.26*vec2(sin(p.y*3.1+T*.55)+.45*sin(p.y*5.9-T*.33+p.x),cos(p.x*2.8-T*.45)+.45*cos(p.x*5.2+T*.37-p.y));',
  ' float z=.052*W*h+.13*(lip-1.);z+=F*.3*sin(p.x*2.7+T*.6+1.4*sin(p.y*2.1-T*.3))*(.55+.45*g);',
  ' vec2 d=q-M;float b=exp(-dot(d,d)*4.2);z+=Q*.2*b;q+=Q*b*(D*.34+d*.12);',
  ' float e=length(q-K.xy)-K.z*3.4;float w=K.z<0.?0.:(1.-K.z)*exp(-e*e*34.);z+=.2*w;return vec3(q,z);}',
  'vec3 turn(vec3 v){v=vec3(v.x*G.y+v.z*G.x,v.y,v.z*G.y-v.x*G.x);return vec3(v.x,v.y*G.w+v.z*G.z,v.z*G.w-v.y*G.z);}'
].join('\n');
export const SHAPE_VS = SURF + '\nattribute vec2 a;uniform vec2 V,C;uniform float S;varying vec2 u;varying float z;\nvoid main(){float r=max(abs(a.x),abs(a.y));vec2 d=length(a)<1e-5?vec2(1.,0.):normalize(a);u=d*r*gau(d);vec3 P=turn(surf(u));z=P.z;float w=1.-P.z*.3;vec2 s=C+S*P.xy/w;gl_Position=vec4(s.x/V.x*2.-1.,1.-s.y/V.y*2.,-P.z*.4,1.);}';
const STUDIO = [
  'float slab(vec2 p,vec2 c,vec2 b,float t,float s){p-=c;float a=cos(t),n=sin(t);p=mat2(a,n,-n,a)*p;vec2 q=abs(p)-b;return smoothstep(s,-s,max(q.x,q.y));}',
  'float studio(vec3 r){vec2 s=r.xy/(1.+max(r.z,-.6)+.001);float w=clamp(.7*(fwidth(s.x)+fwidth(s.y)),.018,.3);s+=L*.22;float v=.05+.13*smoothstep(.4,-1.,s.y);',
  ' v+=(.95+.6*smoothstep(.5,-.7,s.x))*(.55+.6*smoothstep(-.2,-.62,s.y))*slab(s,vec2(-.2,-.56),vec2(.95,.2),-.42,w)+.75*slab(s,vec2(-.08,-.245),vec2(.8,.018),-.42,w);',
  ' v+=.8*slab(s,vec2(.74,.1),vec2(.06,.7),.2,w)+.3*slab(s,vec2(-.8,.55),vec2(.05,.3),-.5,w)+1.05*slab(s,vec2(-.6,-.2),vec2(.1,.36),.5,w)+.3*slab(s,vec2(.1,.8),vec2(.8,.07),-.42,w);return v;}'
].join('\n')
export const SHAPE_FS = SURF + [
  '',
  'uniform float H,Y,Z;uniform vec2 V,L;uniform sampler2D N;varying vec2 u;varying float z;',
  STUDIO,
  'void main(){vec2 e=vec2(u.x>0.?-.003:.003,u.y>0.?-.003:.003);vec3 p=surf(u);vec3 n=normalize(cross(surf(u+vec2(e.x,0.))-p,surf(u+vec2(0.,e.y))-p)*sign(e.x*e.y));n=turn(n);if(!gl_FrontFacing&&n.z<0.)n=-n;',
  ' vec3 v=normalize(vec3(-turn(p).xy*.3,1.));vec3 r=reflect(-v,n);float nv=clamp(dot(n,v),0.,1.);float fr=pow(1.-nv,5.);',
  ' float h=relief(u);float ao=mix(1.,smoothstep(-.12,.62,h),.82*W);float env=studio(r);float c;vec3 k=normalize(vec3(-.42+L.x*.25,-.6+L.y*.25,.68));',
  ' if(H<.5){c=.012+env*mix(.82,1.,fr)*mix(.4,1.,ao);c=c/(1.+c*.24);c=mix(c,.03,W*(1.-smoothstep(.16,.42,h))*smoothstep(1.,.93,length(u)/gau(normalize(u+1e-5))));}',
  ' else if(H<1.5){float d=clamp(dot(n,k)*.62+.42,0.,1.);c=mix(.3,.985,pow(d,.85))*mix(.6,1.,ao)+env*(.09+.6*fr)*ao;c=min(c,1.);}',
  ' else {vec2 t=gl_FragCoord.xy/(V*Z);vec2 o=-n.xy*vec2(1.,-1.)*vec2(V.y/V.x,1.);float s=0.;for(int i=0;i<9;i++){float f=float(i);vec2 j=vec2(cos(f*2.4),sin(f*2.4))*sqrt(f/9.)*Y;s+=texture2D(N,clamp(t+o*(.085+.012*f/9.)+j,.002,.998)).r;}',
  '  c=s/9.*.92+.02+env*(.14+.86*fr)*1.15+.05*(1.-nv);c*=mix(.72,1.,ao);}',
  ' float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(vec3(c+g*.008)*vec3(1.,.998,.988),1.);}'
].join('\n');
export const GROUND_VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,.999,1.);}';
export const GROUND_FS = 'precision highp float;uniform vec2 V,C;uniform float S,P,E,U;uniform vec3 K;uniform sampler2D N;void main(){vec2 t=gl_FragCoord.xy/V;vec2 q=(vec2(t.x,1.-t.y)*V/U-C)/S;float c=E>.5?texture2D(N,t).r:P>.5?.886:.0863;if(P>.5)c-=.17*(1.-smoothstep(.55,1.32,length(q-vec2(.05,.13))));float e=length(q-K.xy)-K.z*3.4;if(K.z>=0.){float w=(1.-K.z)*exp(-e*e*34.);vec2 d=normalize(q-K.xy+1e-4);c+=w*e*dot(d,vec2(.6,.8))*(P>.5?1.5:1.1);}float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.008;gl_FragColor=vec4(c,c,c*(P>.5?.979:1.09),1.);}';
const LIB = [
  'float bx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}',
  'float sg(vec2 p,vec2 a,vec2 b){vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}',
  'float sg3(vec3 p,vec3 a,vec3 b){vec3 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}',
  'float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}',
  'float ex(float d,float z,float h,float r){vec2 w=vec2(d+r,abs(z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}'
].join('\n');
const MAP = [
  'float map(vec3 p){p.yz=mat2(.52,-.854,.854,.52)*p.yz;p.xy=mat2(.707,-.707,.707,.707)*p.xy;float o=.05*sin(T*.8);float d=1e3;for(int i=0;i<3;i++){float f=float(i)-1.;d=min(d,ex(bx(p.xy,vec2(.6),.17),p.z-f*(.36+o),.075,.07));}return d;}',
  'float map(vec3 p){vec3 a=vec3(-.1,.04,.05),b=vec3(.5,-.46,-.1),c=vec3(.58,.34,.12),e=vec3(-.6,-.4,.1),f=vec3(-.46,.6,-.08);float d=min(min(sg3(p,a,b),sg3(p,a,c)),min(min(sg3(p,a,e),sg3(p,a,f)),sg3(p,b,c)))-.05;d=sm(d,length(p-a)-.3,.1);d=sm(d,length(p-b)-.21,.1);d=sm(d,length(p-c)-.17,.1);d=sm(d,length(p-e)-.23,.1);return sm(d,length(p-f)-.17,.1);}',
  'float map(vec3 p){float d=min(sg(p.xy,vec2(-.52,.06),vec2(-.14,.44)),sg(p.xy,vec2(-.14,.44),vec2(.6,-.42)))-.2;return ex(d,p.z,.2,.13);}',
  'float map(vec3 p){vec2 g=vec2(.5,-.5);float r=length(p.xy);float d=ex(abs(r-.6)-.2,p.z,.2,.15);d=-sm(-d,length(vec3(p.xy-g,p.z*.4))-.42,.08);return min(d,length(p-vec3(g*(1.04+.05*sin(T)),0.))-.2);}',
  'float map(vec3 p){float d=bx(p.xy-vec2(0.,-.08),vec2(.76,.52),.24);d=sm(d,sg(p.xy,vec2(-.3,.36),vec2(-.46,.7))-.07,.12);float b=ex(d,p.z,.19,.13);float h=1e3;for(int i=0;i<3;i++)h=min(h,length(vec3(p.xy-vec2(float(i)*.36-.36,-.08),(p.z-.2)*.8))-.115);return max(b,-h);}',
  'float map(vec3 p){vec2 q=p.xy-vec2(.08,.1);float r=abs(length(q)-.5);float k=(q.x<0.&&q.y<0.)?min(length(q-vec2(0.,-.5)),length(q-vec2(-.5,0.))):r;float d=k-.13;d=min(d,sg(p.xy,vec2(.08,-.4),vec2(-.34,-.4))-.13);float t=min(sg(p.xy,vec2(-.52,-.4),vec2(-.22,-.7)),sg(p.xy,vec2(-.52,-.4),vec2(-.22,-.1)))-.13;return ex(min(d,t),p.z,.17,.12);}',
  'float map(vec3 p){float b=ex(bx(p.xy-vec2(0.,.28),vec2(.56,.44),.18),p.z,.24,.14);vec2 q=p.xy-vec2(0.,-.24);float s=length(vec2(q.y<0.?length(q)-.33:abs(q.x)-.33,p.z))-.115;s=max(s,p.y-.1);float h=min(length(p.xy-vec2(0.,.22))-.1,sg(p.xy,vec2(0.,.22),vec2(0.,.42))-.05);return min(max(b,-ex(h,p.z,.6,.02)),s);}',
  'float map(vec3 p){vec2 q=abs(p.xy);float a=(q.x<.52&&q.y<.52)?1.:abs(length(q-.52)-.25);float d=min(a,min(sg(q,vec2(.27,0.),vec2(.27,.52)),sg(q,vec2(0.,.27),vec2(.52,.27))));return length(vec2(d,p.z))-.115;}',
  'float map(vec3 p){float d=min(sg(p.xy,vec2(-.62,-.46),vec2(-.12,0.)),sg(p.xy,vec2(-.12,0.),vec2(-.62,.46)))-.15;d=min(d,sg(p.xy,vec2(.14,.46),vec2(.66,.46))-.15);return ex(d,p.z,.18,.13);}',
  'float map(vec3 p){vec3 a=p-vec3(-.2,-.2,-.26),b=p-vec3(.2,.2,.24);float d=ex(bx(a.xy,vec2(.62,.48),.14),a.z,.1,.09);float e=ex(bx(b.xy,vec2(.62,.48),.14),b.z,.1,.09);float t=ex(sg(b.xy,vec2(-.42,-.3),vec2(.42,-.3))-.045,b.z-.1,.05,.03);return min(d,max(e,-t));}'
];
export const GLASS_VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
export const glassFragment = (k: number) => ['precision highp float;', 'uniform vec2 V,C,L;uniform float S,T,P,X;uniform vec4 G;', LIB, MAP[k],
  'vec3 inv(vec3 v){v=vec3(v.x,v.y*G.w-v.z*G.z,v.y*G.z+v.z*G.w);return vec3(v.x*G.y-v.z*G.x,v.y,v.x*G.x+v.z*G.y);}',
  'vec3 fwd(vec3 v){v=vec3(v.x*G.y+v.z*G.x,v.y,v.z*G.y-v.x*G.x);return vec3(v.x,v.y*G.w+v.z*G.z,v.z*G.w-v.y*G.z);}',
  'vec3 nor(vec3 p){vec2 e=vec2(.0025,-.0025);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}',
  'float soft(vec2 p,vec2 c,vec2 b,float t,float s){p-=c;float a=cos(t),n=sin(t);p=mat2(a,n,-n,a)*p;vec2 q=abs(p)-b;return smoothstep(s,-s,max(q.x,q.y));}',
  'float room(vec3 d){d=fwd(d);vec2 s=d.xy/(1.+abs(d.z));s+=L*.16;float w=.1;float v=.22*smoothstep(.75,-1.,s.y+.35*s.x);',
  ' v+=1.35*soft(s,vec2(-.42,-.5),vec2(.5,.13),-.5,w)+.95*soft(s,vec2(.74,-.05),vec2(.09,.55),.16,w)+.55*soft(s,vec2(-.8,.35),vec2(.07,.4),-.3,w)+.4*soft(s,vec2(.15,.8),vec2(.55,.09),.1,w);return v;}',
  'void main(){vec2 f=vec2(gl_FragCoord.x,V.y*X-gl_FragCoord.y)/X;vec2 s=(f-C)/S;float px=1./(S*X);float bg=P>.5?.886:.0863;',
  ' vec3 ro=inv(vec3(0.,0.,5.)),rd=inv(normalize(vec3(s,-5.)));float B=dot(ro,rd),q=B*B-dot(ro,ro)+1.35;float c=bg;',
  ' if(P>.5)c-=.13*(1.-smoothstep(.25,1.15,length((s-vec2(.05,.2))*vec2(1.,1.1))));',
  ' if(q>0.){float t=-B-sqrt(q),e=-B+sqrt(q),m=1e3,d=0.;for(int i=0;i<56;i++){d=map(ro+rd*t);m=min(m,d);if(d<.0012||t>e)break;t+=d*.92;}',
  '  float a=d<.003?1.:clamp(.5-m/(px*1.6)+.5,0.,1.)*step(m,px*1.6);',
  '  if(a>0.){vec3 p=ro+rd*t,n=nor(p);float nv=clamp(-dot(rd,n),0.,1.);float fr=.04+.96*pow(1.-nv,4.);float refl=room(reflect(rd,n));',
  '   vec3 r=refract(rd,n,1./1.42);vec3 o=p-n*.02;float u=.02,k=0.;for(int i=0;i<40;i++){k=-map(o+r*u);if(k<.0015)break;u+=max(k,.004);}',
  '   vec3 h=o+r*u,m2=-nor(h);vec3 x=refract(r,m2,1.42);float tir=0.;if(dot(x,x)<.01){x=reflect(r,m2);tir=1.;}',
  '   float rim=pow(1.-nv,2.2);float rim2=pow(1.-clamp(-dot(r,m2),0.,1.),2.);float in2=room(x);float g;',
  '   vec3 wn=fwd(n);float lit=.5-.5*wn.y+.25*wn.x*-1.;float e2=pow(1.-nv,3.);',
  '   if(P>.5){g=.83+.1*lit*nv-.36*rim2*(1.-.6*in2)-.2*rim*(1.-refl)-.1*tir+.16*in2+.42*refl*(.3+.7*fr);g=mix(g,1.,.55*smoothstep(.9,1.5,refl)*(.35+.65*rim));g-=.05*exp(-u*2.);}',
  '   else{g=0.06+.15*smoothstep(.2,1.1,lit)*(1.-.5*nv)+.8*in2*mix(1.,.8,tir)*(.35+.65*rim2+.2*rim)+.16*rim2+(.2+.8*fr)*refl*1.9+.85*e2*(.35+.65*smoothstep(.1,.9,lit));g=g/(1.+.3*g);}',
  '   c=mix(c,clamp(g,0.,1.),a);}}',
  ' float z=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;c+=z*.008;gl_FragColor=vec4(c,c,c*(P>.5?.982:1.05),1.);}'].join('\n')
export const AGENT_VS = [
  'attribute float rim;varying vec3 o,m,q;varying float k;',
  '#include <morphtarget_pars_vertex>',
  'void main(){',
  '#include <beginnormal_vertex>',
  '#include <morphnormal_vertex>',
  '#include <begin_vertex>',
  '#include <morphtarget_vertex>',
  'o=transformed;m=objectNormal;k=rim;vec4 v=modelViewMatrix*vec4(transformed,1.);q=v.xyz;gl_Position=projectionMatrix*v;}'
].join('\n')
export const AGENT_FS = [
  'uniform float E[6];uniform vec2 L,R[12];uniform mat3 normalMatrix;varying vec3 o,m,q;varying float k;',
  GAUGE,
  TUBE,
  STUDIO,
  'float rails(vec2 p){float v=0.;for(int i=0;i<12;i++){vec2 u=vec2(cos(R[i].x),sin(R[i].x));float t=dot(p,u),x=clamp(length(p-u*clamp(t,.16,R[i].y))/.105,0.,1.),y=(1.-x*x)*(1.-x*x)*(1.-smoothstep(R[i].y-.26,R[i].y+.07,t)),q=y*y*y;v+=q*q;}return pow(v,1./6.)*smoothstep(.2,.46,length(p));}',
  'float disc(vec2 p){float t=mod(atan(p.y,p.x+1e-5)+6.28318,2.0944);return length(p)*sin(min(t,2.0944-t))*6.366+.5;}',
  'float spark(vec2 p){return min(min(abs(p.x),abs(p.y))*7.5+.5,2.5);}',
  'float hexa(vec2 p){return clamp(gauge(p,3.)*6.15,.5,4.5);}',
  'float arrow(vec2 p){p=mat2(.814,-.581,.581,.814)*p;return (abs(p.x)*.909-p.y*.417)*6.366+.3;}',
  'float gem(vec2 p){return max((abs(p.x)*1.45+abs(p.y))*5.5,.5);}',
  'float tips(vec2 p){p=mat2(.814,-.581,.581,.814)*p;float d=min(length(p-vec2(0.,-.98)),length(vec2(abs(p.x),p.y)-vec2(.8,.74)));return 1.-smoothstep(.36,.46,d);}',
  'float ridge(vec2 p){float v=0.;if(E[1]>.001)v+=E[1]*disc(p);if(E[2]>.001)v+=E[2]*spark(p);if(E[3]>.001)v+=E[3]*hexa(p);if(E[4]>.001)v+=E[4]*arrow(p);if(E[5]>.001)v+=E[5]*gem(p);float h=E[0]<.999?tube(v/(1.-E[0])):0.;if(E[4]>.001)h=mix(h,1.,E[4]*tips(p));if(E[0]>.001)h=mix(h,1.25*rails(p),E[0]);return h;}',
  'void main(){vec2 p=vec2(o.x,-o.y);vec2 x=vec2(.004,0.);float h=ridge(p);vec2 s=vec2(ridge(p+x)-ridge(p-x),ridge(p+x.yx)-ridge(p-x.yx))/(2.*x.x);',
  ' float f=k*smoothstep(.9,1.,abs(m.z));float face=mix(f,smoothstep(.9,1.,abs(m.z)),E[0]);float cap=max(1.-dot(o.xy,o.xy)/.2116,0.);vec2 dome=o.xy*E[0]*4.*.11*cap/.2116;vec3 n=normalize(normalMatrix*normalize(normalize(m)+vec3(vec2(-s.x,s.y)*.052+dome,0.)*face));vec3 v=normalize(-q);if(dot(n,v)<0.)n=normalize(n-2.*dot(n,v)*v);',
  ' vec3 r=reflect(-v,n);r.y=-r.y;float fr=pow(1.-clamp(dot(n,v),0.,1.),5.);float groove=f*(1.-E[0]);float ao=mix(1.,smoothstep(-.12,.62,h),.82*groove);float env=studio(r);',
  ' float c=.012+env*mix(.82,1.,fr)*mix(.4,1.,ao);vec3 nm=normalize(normalize(m)+vec3(vec2(-s.x,s.y)*.052+dome,0.)*face);vec3 a=normalMatrix[2];float d=max(dot(nm,normalize(vec3(-.2-.3*a.x,.24-.3*a.y,1.))),0.);float hub=E[0]*face*(1.-smoothstep(.2,.4,length(o.xy)));c=mix(c,.028,hub)+hub*(.11*pow(d,22.)+.75*pow(d,420.));c=c/(1.+c*.24);c=mix(c,.03,groove*(1.-smoothstep(.16,.42,h)));',
  ' float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(vec3(c+g*.008)*vec3(1.,.998,.988),1.);}'
].join('\n')
