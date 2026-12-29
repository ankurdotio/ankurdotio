/* The worlds. Each one is a small fragment shader that paints everything behind the beads: vec3 world(eye, direction).
   Some add a veil, painted over the beads: light beams, mist, rain. Backdrops in img/ are panoramas and carved walls
   rendered once ahead of time; water, light, weather and shadows on top of them are live. */
const WORLD_HEAD = H + NOISE + `in vec2 vN;out vec4 o;
uniform vec3 uE,uCr,uCu,uCf,uTop,uHor,uFlo,uSunC,uSunD;uniform vec2 uSh;uniform float uAsp,uTan,uSunR,uTime,uS,uCloud,uShA,uSea,uPix,uMixT,uP;uniform vec2 uHave;uniform float uRun;uniform float uStar,uPulse,uOn,uBand[8]; // what the music is doing: the beat, whether it plays, and eight bands from low to high
uniform vec4 uPn;uniform sampler2D uShT,uPano,uAux;
float shade(vec2 h,float k){vec2 q=h/uS*.5+.5;if(q.x<=0.||q.y<=0.||q.x>=1.||q.y>=1.)return 0.;vec2 v=smoothstep(vec2(0.),vec2(.08),q)*smoothstep(vec2(0.),vec2(.08),1.-q);return (1.-exp(-texture(uShT,q).r*k))*v.x*v.y;} // the beads' shadow on the floor
vec3 pano(vec3 d){float l=length(d.xz);vec2 q=vec2((atan(d.x,-d.z)+uPn.w)/uPn.x+.5,(uPn.z-d.y/max(l,.02))/(uPn.z-uPn.y));return mix(mix(uHor,uTop,smoothstep(0.,.5,d.y)),textureLod(uPano,clamp(q,.002,.998),0.).rgb,uHave.x);}
`;
const WORLD_MAIN = `
void main(){vec2 n=vN-uSh;vec3 d=normalize(uCf+uCr*n.x*uAsp*uTan+uCu*n.y*uTan),c=world(uE,d);float a=1.;
  if(uMixT<1.){vec2 q=vN*vec2(uAsp,1.);float z=length((vN-uSh)*vec2(uAsp,1.))/(length(vec2(uAsp,1.))*1.45)*.72+.18*vn(q*2.1+3.)+.10*vn(q*6.3+9.);a=smoothstep(0.,.24,uMixT*1.26-z);c+=a*(1.-a)*.9*uHor;} // one world opens through the other
  o=vec4(c+(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)/160.,a);}`;
const VEIL_MAIN = `
uniform float uVeil;void main(){vec2 n=vN-uSh;vec3 d=normalize(uCf+uCr*n.x*uAsp*uTan+uCu*n.y*uTan);o=veil(uE,d)*uVeil;}`;

const WORLDS = {
  // open sky over a plain floor, or over a bright sea
  day: { glsl: `
vec3 day(vec3 d){
  float y=max(d.y,0.);vec3 c=mix(uHor,uTop,1.-exp(-y*2.6));
  float a=acos(clamp(dot(d,uSunD),-1.,1.)),w=.0022;
  if(uCloud>.01){vec2 q=d.xz/(d.y+.16);float f=fbm(q*vec2(.55,1.1)+vec2(uTime*.012,0.));c=mix(c,mix(uHor,vec3(1.),.55),uCloud*smoothstep(.46,.86,f)*smoothstep(.0,.16,d.y));}
  c=mix(c,uSunC,exp(-max(a-uSunR,0.)*5.5)*.38);
  return mix(c,uSunC,(1.-smoothstep(uSunR-w,uSunR+w,a))*step(.001,uSunR));
}
vec3 world(vec3 e,vec3 d){vec3 c=day(d);
  if(d.y<0.){float t=(F-e.y)/d.y;vec2 h=e.xz+d.xz*t;float far=1.-exp(-max(t-9.,0.)*.036);vec3 f=mix(uFlo,uHor,far);
    f=mix(f,pow(f,vec3(1.7))*.62,min(1.,uShA*1.5)*shade(h,1.5));
    if(uSea>.01){vec2 w=h*1.25;float r=1.-2.*abs(vn(w*vec2(1.,1.35)+vec2(uTime*.22,uTime*.13))+vn(w*2.1-vec2(uTime*.17,-uTime*.2))-1.);f+=uSea*(vec3(.085,.105,.10)*pow(max(r,0.),6.)-vec3(.06,.045,.015)*vn(h*.5+4.))*exp(-t*.012);}
    vec3 rf=vec3(d.x,-d.y,d.z);float a=acos(clamp(dot(rf,uSunD),-1.,1.));f=mix(f,uSunC,.30*exp(-max(a-uSunR*.6,0.)*4.)*far);
    c=mix(c,f,smoothstep(0.,-.012,d.y));}
  return c;}` },

  // ink on paper: ranks of steep peaks that dissolve into mist, and a red sun
  ink: { glsl: `
vec3 paper(vec3 d){return mix(vec3(.965,.940,.890),vec3(.890,.855,.800),smoothstep(0.,.95,abs(d.y)))+(vn(d.xy*190.)-.5)*.018;}
vec3 inkwash(vec3 d){
  float y=max(d.y,0.),a=atan(d.x,-d.z);vec3 p=paper(d),c=p;
  float s=acos(clamp(dot(d,uSunD),-1.,1.))+(vn(d.xy*34.)-.5)*.004,f=mix(2.1,1.,smoothstep(.5,1.3,uAsp)),low=mix(.40,1.,smoothstep(uSunR*.8,uSunR*2.3,abs(a-atan(uSunD.x,-uSunD.z)))); // near ranks dip in front of the sun
  for(int i=0;i<5;i++){float k=float(i),x=a*f*(3.1+k*.95)+k*7.7+2.4,amp=i<2?.34-.06*k:(.235-.045*k)*low;
    if(i==2&&uSunR>.001&&s<uSunR+.003)c=mix(c,uSunC*mix(1.04,.84,vn(d.xy*22.)),1.-smoothstep(uSunR-.0025,uSunR+.0025,s)); // the sun hangs between the far ranks and the near ones
    if(d.y>.022+amp*1.9)continue; // above this rank's highest peak
    float q=vn(vec2(x,k*3.1));q=q*q*q*1.6+.22*pow(vn(vec2(x*3.1,k+3.)),2.)+.055*vn(vec2(x*11.,k+6.))+.018*vn(vec2(x*37.,k+8.));
    float h=.014+amp*q,w=.0014+.0010*k,m=smoothstep(h+w,h-w,d.y),up=clamp(y/max(h,.001),0.,1.);
    if(m<.002)continue;
    float tone=(.17+.13*k)*pow(up,1.4)*(.72+.56*vn(vec2(a*46.+k*9.,d.y*90.)));
    c=mix(c,mix(p,vec3(.105,.105,.120),tone),m*(i<2?.55:.62+.38*up));}
  c=mix(p,c,smoothstep(-.002,.035,d.y));return c;}
vec3 world(vec3 e,vec3 d){if(d.y>=0.)return inkwash(d);float t=(F-e.y)/d.y;vec2 h=e.xz+d.xz*t;
  float r=vn(vec2(h.x*.9,h.y*3.4)+vec2(uTime*.10,uTime*.24));vec3 m=normalize(vec3(d.x+(r-.5)*.02,-d.y+(r-.5)*.05,d.z)),k=paper(d)*.985;float w=.34*exp(d.y*5.);if(w>.004)k=mix(k,inkwash(m),w);k*=1.-.05*smoothstep(.62,.9,r);
  return mix(k,vec3(.42,.41,.42),min(1.,uShA*1.4)*shade(h,1.4));}` },

  // a round hall: velvet hung in folds, a floor of burgundy and beige marble
  hall: { glsl: `
float wall(vec3 e,vec3 d){float a=dot(d.xz,d.xz),b=dot(e.xz,d.xz),q=b*b-a*(dot(e.xz,e.xz)-100.);return q<0.?-1.:(-b+sqrt(q))/a;}
vec3 velvet(vec3 p){
  float th=atan(p.x,-p.z),u=th*mix(10.,17.,uStar),y=p.y-F,a=u*(4.6+.05*y)+1.5*sin(u*.9)+.9*sin(u*2.2+2.)+.16*sin(uTime*.4+u*.5);
  float n=sin(a),l=.5+.5*sin(a+.95);
  vec3 c=mix(vec3(.085,.004,.020),vec3(.56,.030,.105),pow(l,1.7));
  c+=vec3(.75,.16,.22)*pow(1.-abs(n),6.)*.20*l;
  c*=.93+.14*vn(vec2(u*26.,y*3.));
  c*=mix(1.2,.30,smoothstep(.3,9.,y))*mix(.42,1.,smoothstep(-.1,1.1,y))*mix(1.18,.42,smoothstep(.05,1.25,abs(th+.10)));
  return c;}
vec3 marble(vec2 h,vec2 fw){
  vec2 q=h/TILE+.5,w=fw/TILE+.001,i=2.*(abs(fract((q-.5*w)*.5)-.5)-abs(fract((q+.5*w)*.5)-.5))/w;float ck=.5-.5*i.x*i.y,far=clamp(1.3-max(w.x,w.y)*5.,0.,1.);
  vec2 m=h*1.15+hash(floor(q))*37.;float b=vn(m*.9),n=vn(m*1.5+b*1.6)+.5*vn(m*3.4+7.)+.22*vn(m*8.);
  float v=(1.-smoothstep(.0,.085,abs(n-.86)))*far,v2=(1.-smoothstep(.0,.05,abs(n-1.05)))*far;
  vec3 beige=vec3(.93,.835,.715)+(b-.5)*.10-v*vec3(.20,.27,.29)-v2*vec3(.10,.13,.14);
  vec3 red=vec3(.37,.026,.080)*(.86+.32*b)+v*vec3(.30,.13,.12)+v2*vec3(.16,.05,.05);
  vec3 c=mix(red,beige,ck);vec2 g=abs(fract(q)-.5);float e=max(w.x,w.y)*.7+.005;c*=1.-.42*far*smoothstep(.5-e*1.6,.5-e*.4,max(g.x,g.y));
  return c;}
vec3 hall(vec3 e,vec3 d){
  float tw=wall(e,d),tf=d.y<0.?(F-e.y)/d.y:1e6;if(tw<0.)return vec3(.03,.002,.008);if(tf>tw)return velvet(e+d*tw);
  vec2 h=e.xz+d.xz*tf;float gr=mix(1.,2.,uStar);vec3 c=marble(h*gr,gr*tf*uPix*(vec2(1.)+abs(normalize(d.xz))/max(.03,-d.y))); // under the big tree the squares are small
  c=mix(c,c*c*vec3(.34,.20,.22),min(1.,uShA*1.5)*shade(h,1.7));
  vec3 p=vec3(h.x,F,h.y),r=vec3(d.x,-d.y,d.z);float t2=wall(p,r),fr=.05+.62*pow(1.-max(0.,-d.y),4.5);c*=mix(.26,1.10,exp(-dot(h,h)*.040));
  return t2>0.?mix(c,velvet(p+r*t2)*1.15,fr):c;}
vec3 world(vec3 e,vec3 d){vec3 c=hall(e,d);if(uStar>.01){float a=atan(d.x,-d.z)+.05,b=exp(-pow(a/(.20+.55*max(0.,.55-d.y)),2.));c+=uStar*b*vec3(.150,.052,.036)*smoothstep(-.35,.45,d.y);}return c;}` }, // a soft light falls on the big tree

  // the Milky Way over the mountains of the ride, doubled in a lake; stars fall now and then
  night: { img: ['night'], pn: [2.6, -.04, 1.26, 0], glsl: `
vec4 np(vec3 d){vec2 q=vec2((atan(d.x,-d.z)+uPn.w)/uPn.x+.5,(uPn.z-asin(clamp(d.y,-1.,1.)))/(uPn.z-uPn.y));return textureLod(uPano,clamp(q,.002,.998),0.);}
vec3 sky(vec3 d){vec4 p=np(d);vec3 c=mix(mix(uHor,uTop,smoothstep(0.,.6,d.y)),p.rgb,uHave.x);float m=mix(1.,p.a,uHave.x);
  float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z)*cos(el);
  for(int i=0;i<2;i++){vec2 g=vec2(az,el)*(i==0?130.:235.),id=floor(g);float h=hash(id+float(i)*19.);if(h>.72){vec2 o=(vec2(hash(id+3.),hash(id+7.))-.5)*.62,f=fract(g)-.5-o;float b=pow((h-.72)/.28,5.);c+=mix(vec3(.72,.82,1.),vec3(1.,.84,.66),hash(id+11.))*(.10+.95*b)*(.75+.25*sin(uTime*(1.5+3.*h)+h*90.))*exp(-dot(f,f)*(i==0?95.:70.))*m;}}
  float T=uTime/6.5,k=floor(T),s=fract(T)*6.5;if(s<1.1){vec2 a=vec2(mix(-.35,.75,hash(vec2(k,1.))),mix(.55,.95,hash(vec2(k,2.)))),v=normalize(vec2(hash(vec2(k,3.))-.62,-.42));vec2 q=vec2(az,el)-a-v*s*.62;float u=dot(q,-v),w=dot(q,vec2(-v.y,v.x)),L=.26*smoothstep(0.,.35,s);if(u>0.&&u<L)c+=vec3(1.,.95,.88)*exp(-w*w*5e5)*pow(1.-u/L,2.)*(1.-smoothstep(.7,1.1,s))*1.5*m;}
  return c;}
vec3 world(vec3 e,vec3 d){if(d.y>=0.)return sky(d);float t=(F-e.y)/d.y;vec2 h=e.xz+d.xz*t;float s=1./(1.+t*.09);
  vec2 w=vec2(vn(h*vec2(1.1,3.2)+vec2(uTime*.22,uTime*.5))-.5,vn(h*vec2(1.7,4.6)-vec2(uTime*.3,uTime*.36)+9.)-.5);
  vec3 r=normalize(vec3(d.x+w.x*.05*s,max(.0015,-d.y+w.y*.11*s),d.z));float fr=pow(1.-max(-d.y,0.),4.);
  return sky(r)*mix(.62,.95,fr)+uHor*(.10*(1.-fr)+.10*pow(max(0.,w.x+w.y+.12),2.)*4.*s);}` },

  // a lake at sunrise: hills in mist, a flock crossing the sun, lily pads close by
  lake: { img: ['dawn'], pn: [2.1, -.03, .572, 0], glsl: `
vec3 world(vec3 e,vec3 d){
  if(d.y>=0.){vec3 c=pano(d);vec2 q=vec2(atan(d.x,-d.z)+uPn.w,d.y/length(d.xz));
    if(q.y>.12&&q.y<.36){float X=mod(uTime*.021+.95,2.4)-1.2;for(int i=0;i<11;i++){float k=float(i)-5.;vec2 b=vec2(X-abs(k)*.030-.006*hash(vec2(k,1.)),.235+k*.0085+.004*sin(uTime*.7+k*1.3)),r=(q-b)/(.0125+.003*hash(vec2(k,3.)));
      if(abs(r.x)<1.&&abs(r.y)<1.){float x=abs(r.x),y=(.10+.62*sin(uTime*(4.4+.5*hash(vec2(k,5.)))+k*1.9))*(x-.42*x*x)-.05,w=.150*(1.-x*.86)+.10*smoothstep(.16,.0,x);c=mix(c,vec3(.13,.035,.085),smoothstep(w+.05,w-.03,abs(r.y-y)));}}}
    return c;}
  float t=(F-e.y)/d.y;vec2 h=e.xz+d.xz*t;float s=1./(1.+t*.050),fr=pow(1.-max(-d.y,0.),3.);
  vec2 w=vec2(vn(h*vec2(.8,2.4)+vec2(uTime*.16,uTime*.40))+.5*vn(h*vec2(2.1,5.6)-vec2(uTime*.28,uTime*.52)+9.)-.75,vn(h*vec2(1.2,3.6)-vec2(uTime*.22,uTime*.34)+5.)+.5*vn(h*vec2(3.1,7.)+vec2(uTime*.30,uTime*.60))-.75);
  vec3 r=normalize(vec3(d.x+w.x*.070*s,max(.003,-d.y+w.y*.13*s),d.z)),c=pano(r)*mix(.50,.96,fr)+vec3(.055,.014,.040)*(1.-fr);
  float az=atan(d.x,-d.z)+uPn.w,g=vn(h*vec2(3.,9.)+vec2(0.,uTime*1.1))*vn(h*vec2(5.,13.)-vec2(uTime*.6,uTime*1.4)+4.);
  c+=vec3(1.,.64,.24)*smoothstep(.26,.62,g)*exp(-pow(az/(.11+.30*max(-d.y,0.)),2.))*1.25*smoothstep(-.42,-.12,d.y);c*=mix(.30,1.,smoothstep(-.27,-.07,d.y));
  c*=1.-.42*shade(h,1.2);
  vec2 cg=h*.92,id=floor(cg);float pr=hash(id+17.),cl=smoothstep(.50,.60,vn(h*.20+11.));
  if(t<15.&&pr<.72*cl){vec2 q=fract(cg)-.5-(vec2(hash(id+3.),hash(id+5.))-.5)*.44;float R=.17+.17*hash(id+9.),l=length(q),a=abs(mod(atan(q.y,q.x)+pr*40.+.06*sin(uTime*.6+pr*30.)+3.1416,6.2832)-3.1416),aa=t*uPix*2.+.004;
    float m=smoothstep(R+aa,R-aa,l)*smoothstep(.10,.10+aa*6.,a+(1.-smoothstep(0.,.05,l))*0.);vec3 lf=mix(vec3(.035,.060,.050),vec3(.115,.130,.060),l/R)*(1.+.35*cos(a*9.));lf+=vec3(.95,.40,.12)*smoothstep(R-.045,R,l)*(.35+.65*max(0.,-q.y/max(l,.01)));lf+=pano(normalize(vec3(d.x,-d.y+.08,d.z)))*.16;
    c=mix(c*(1.-.35*smoothstep(R+.10,R,l)),lf,m);}
  return mix(c,uHor,.50*exp(d.y*24.));}`,
  veil: `
vec4 veil(vec3 e,vec3 d){float y=d.y;if(y>.07||y<-.10)return vec4(0.);float az=atan(d.x,-d.z);float n=vn(vec2(az*5.+uTime*.03,y*30.))*.6+vn(vec2(az*13.-uTime*.05,y*70.))*.4;float a=.42*smoothstep(.30,.85,n)*exp(-pow((y+.012)/.030,2.));return vec4(uHor*a,a);}` },

  // the first classroom. Morning comes through a window on the left; the headline is written on the board
  class: { img: ['class'], glsl: `
#define WZ -3.6
const vec3 LS=normalize(vec3(-.86,.27,.44));
float pane(vec3 p){float t=(p.x+7.)/-LS.x;vec3 q=p-LS*0.+vec3(0.,LS.y,LS.z)*t;float s=.012+.012*t,z=mod(q.z+1.15,2.55)-1.275,y=q.y-1.95;float w=smoothstep(.86+s,.86-s,abs(z))*smoothstep(1.55+s,1.55-s,abs(y));float b=smoothstep(.030-s,.030+s,abs(abs(z)-.29))*smoothstep(.030-s,.030+s,abs(abs(y)-.52));return w*mix(1.,b,smoothstep(.16,.05,s));}
vec3 wallc(vec3 p){float xo=uAsp<.95?-1.35:3.70;vec2 q=vec2((p.x-xo+6.)/12.,1.-(p.y-F)/6.);vec3 c=mix(vec3(.80,.74,.64),textureLod(uPano,clamp(q,.001,.999),0.).rgb,uHave.x);return c;}
vec3 world(vec3 e,vec3 d){
  float tw=(WZ-e.z)/d.z,tf=d.y<0.?(F-e.y)/d.y:1e6;vec3 warm=vec3(1.,.80,.52);
  if(tw<tf){vec3 p=e+d*tw;vec3 c=wallc(p);float l=pane(p),fl=smoothstep(3.2,-.4,p.y-F);return c*vec3(.86,.82,.76)*(.92+.10*fl)+c*warm*l*.50+warm*l*.03;}
  vec3 p=e+d*tf;vec2 h=p.xz;float l=pane(p)*(1.-.92*shade(h,1.8));
  float bw=.46,ix=floor(h.x/bw),v=vn(vec2(h.x*9.+ix*7.,h.y*.9+hash(vec2(ix,3.))*30.)),g=vn(vec2(h.x*46.,h.y*2.4+ix*5.));vec3 c=mix(vec3(.205,.092,.042),vec3(.36,.175,.080),v*.7+g*.3)*(.82+.30*hash(vec2(ix,1.)));
  float fx=abs(fract(h.x/bw)-.5)*bw,ln=smoothstep(bw*.5-.012-tf*uPix,bw*.5-.002,fx);c*=1.-.55*ln;c*=(.50+l*1.55*mix(vec3(1.),warm,.5))*(1.-.45*shade(h,1.6));
  vec3 r=normalize(vec3(d.x+(v-.5)*.02,-d.y,d.z));float t2=(WZ-p.z)/r.z,fr=.10+.60*pow(1.-max(0.,-d.y),4.);vec3 q=p+r*t2;c+=wallc(q)*(.62+.6*pane(q))*fr*(1.-.6*ln);return c;}`,
  veil: `
const vec3 LS=normalize(vec3(-.86,.27,.44));
float pane(vec3 p){float t=(p.x+7.)/-LS.x;vec3 q=p+vec3(0.,LS.y,LS.z)*t;float s=.03+.014*t,z=mod(q.z+1.15,2.55)-1.275,y=q.y-1.95;return smoothstep(.86+s,.86-s,abs(z))*smoothstep(1.55+s,1.55-s,abs(y));}
vec4 veil(vec3 e,vec3 d){float tw=min((-3.6-e.z)/d.z,d.y<0.?(F-e.y)/d.y:1e6),j=hash(gl_FragCoord.xy+fract(uTime)*53.),s=0.;for(int i=0;i<9;i++){float t=mix(tw*.45,tw,(float(i)+j)/9.);s+=pane(e+d*t);}
  float m=0.;for(int i=0;i<3;i++){float z=3.2-float(i)*2.1,t=(z-e.z)/d.z;vec3 p=e+d*t;vec2 q=p.xy*2.3+vec2(uTime*.05,-uTime*.035)*(1.+float(i)*.4)+float(i)*7.,id=floor(q);vec2 f=fract(q)-.5-(vec2(hash(id),hash(id+4.))-.5)*.7;m+=smoothstep(.030,.0,length(f))*(.4+.6*sin(uTime*.9+hash(id+8.)*40.))*pane(p);}
  vec3 c=vec3(1.,.84,.60)*(s/9.*.115+max(0.,m)*.55);return vec4(c,0.);}` },

  // a high pass at golden hour: gravel, old snow, and the range beyond the valley
  pass: { img: ['pass'], pn: [2.1, -.04, .45, .47], glsl: `
vec3 world(vec3 e,vec3 d){
  float az=atan(d.x,-d.z)+uPn.w;vec3 far=pano(vec3(d.x,max(d.y,-.030),d.z));far=mix(far,mix(vec3(.93,.80,.80),vec3(.80,.76,.88),smoothstep(-.5,.6,az)),smoothstep(.016,-.030,d.y)*.94);if(d.y>=-.002)return far;
  float t=(F-e.y)/d.y;vec2 h=e.xz+d.xz*t;float lod=clamp(1.25-t*.055,0.,1.),rz=h.y-.10-.45*sin(h.x*.19+.4),wob=vn(h*1.6)*.35,road=smoothstep(1.62,1.18,abs(rz)+wob);
  float n1=vn(h*2.7),n2=vn(h*9.),n3=vn(h*31.),n4=vn(h*83.);vec2 L=vec2(-.10,.03);
  float bump=(vn(h*6.)-vn(h*6.-L*5.))*.9+(n3-vn(h*31.-L*16.))*.65*lod+(n4-vn(h*83.-L*26.))*.42*lod*lod;
  vec3 dirt=mix(vec3(.235,.170,.140),vec3(.52,.400,.310),n1*.42+n2*.30+n3*.28);dirt=mix(dirt,dirt*vec3(1.16,1.08,1.0),road);
  float tr=smoothstep(.17,.06,abs(abs(rz)-.46)+.05*n2)*road;dirt*=1.-.22*tr;bump*=1.-.55*tr;
  vec2 g=h*5.2,id=floor(g),q=fract(g)-.5-(vec2(hash(id+2.),hash(id+6.))-.5)*.5;float rs=hash(id+9.),R=(.10+.20*rs*rs)*step(.58,hash(id+13.))*(1.-.75*road),l=length(q*vec2(1.,1.25));
  if(R>.02&&t<22.){float m=smoothstep(R,R-.05,l);float sd=smoothstep(R+.13,R-.02,length((q-vec2(.10,-.03))*vec2(1.,1.25)))*(1.-m);dirt*=1.-.42*sd;vec3 st=mix(vec3(.30,.26,.25),vec3(.62,.54,.48),rs)*(.62+.75*clamp(dot(normalize(vec3(q/R,.8)),normalize(vec3(-.8,-.1,.5))),0.,1.));dirt=mix(dirt,st,m);bump*=1.-m;}
  float sn=smoothstep(.47,.57,vn(h*.42+5.)*.60+vn(h*1.5+2.)*.27+n2*.13+.10*smoothstep(1.3,3.4,abs(rz))-.30*road);vec3 c=mix(dirt,vec3(.90,.92,.98)*(.95+.06*n3),sn);bump*=1.-.78*sn;bump+=sn*(vn(h*1.3)-vn(h*1.3+vec2(.16,-.05)))*1.1;
  float sh=shade(h,1.7);vec3 sun=vec3(1.30,.90,.60),amb=vec3(.36,.42,.66);c*=amb*.72+sun*(.60+1.25*bump)*(1.-.86*sh);
  c=mix(c,far*1.02+vec3(.05,.035,.03),smoothstep(9.,30.,t)*.82);float ed=h.y+10.5+1.6*vn(vec2(h.x*.33,2.))+.5*vn(vec2(h.x*1.7,8.));return mix(far,c,smoothstep(-.4,.5,ed));}`,
  veil: `
vec4 veil(vec3 e,vec3 d){float az=atan(d.x,-d.z),y=d.y,s=0.;for(int i=0;i<3;i++){float k=float(i);vec2 q=vec2(az*(9.+k*6.)-uTime*(.95+k*.45),y*(13.+k*8.)+uTime*(.10+.05*k)+.35*sin(az*7.+uTime*.6+k)),id=floor(q),f=fract(q)-.5-(vec2(hash(id+k),hash(id+5.))-.5)*.7;s+=smoothstep(.075,.0,length(f*vec2(.55,1.)))*step(.50,hash(id+21.))*(.75-.18*k);}
  float m=.26*exp(-pow((y+.018)/.028,2.))*smoothstep(.25,.8,vn(vec2(az*4.+uTime*.04,y*22.))),hz=.20*exp(-pow((az+1.15)/.42,2.));vec3 c=vec3(1.,.95,.92)*s*.62+vec3(.94,.84,.86)*m+vec3(1.,.58,.28)*hz;return vec4(c,m+s*.35);}` },

  // a canyon of red and white rock, full of morning mist. The bridge crosses it; uStar says how much of the bridge has been built, so its two stone piers can rise first
  gorge: { glsl: `
#define BD (F+1.90)
#define YC (F-2.0)
const float XA=4.55,ZF=1.60;
vec3 hz(vec3 d){float a=atan(d.x,-d.z),g=exp(-a*a*3.4);return mix(vec3(.880,.790,.800),vec3(1.,.885,.715),g);} // the colour things fade to, warmer towards the sun
vec3 band(float k){float h=hash(vec2(k,3.7));return h<.30?vec3(.33,.030,.070):h<.55?vec3(.58,.085,.095):h<.70?vec3(.94,.85,.75):h<.84?vec3(.74,.27,.19):vec3(.99,.935,.86);}
float crag(vec2 q){return vn(q)*.58+vn(q*2.7+3.)*.28+vn(q*6.3+7.)*.14;}
vec3 rock(vec2 q,float nl,float k0,float px){ // q: along the face, and height
  float w=.50*vn(vec2(q.x*.33+k0,q.y*.42))+.12*vn(vec2(q.x*1.7,q.y*1.2+k0)),s=(q.y+w)*2.05+k0,k=floor(s),f=s-k,lod=clamp(1.3-px*26.,0.,1.);
  vec3 c=mix(band(k),band(k+1.),smoothstep(.86,1.,f));c*=1.-.13*smoothstep(.55,.95,.5+.5*sin(f*25.+9.*w+3.*vn(q*vec2(1.3,3.))));
  vec2 g=vec2(q.x*2.9+k0*3.,q.y*.40+k*.27),g2=g*vec2(3.3,2.6)+5.,g3=q*vec2(15.,5.5)+k*1.7;float a=vn(g),b=vn(g2),h=vn(g3),l=a-vn(g+vec2(.26,0.))+.50*(b-vn(g2+vec2(.42,0.)))+.42*lod*(h-vn(g3+vec2(.5,-.3)));
  float cr=smoothstep(.050,.0,abs(vn(vec2(q.x*1.55+k0+.5*vn(q*3.),q.y*.55+k*.6))-.5))*.55;
  c*=(.78+.30*a+.16*b+.14*lod*(h-.5))*(1.-.42*smoothstep(.22,.0,f)*smoothstep(-.01,.02,f))*(1.-.45*cr*lod);return c*nl*(1.+1.35*l);}
// the sea of cloud below: three sheets, each lit along its edges and shading the one underneath
vec3 cloud(vec3 e,vec3 d){vec3 c=mix(vec3(.62,.40,.45),hz(d),.35);float far=0.;for(int i=2;i>=0;i--){float k=float(i),t=(YC-.62*k-e.y)/d.y;vec2 h=e.xz+d.xz*t,dr=vec2(uTime*(.040+.012*k),-uTime*.055),q=h*(.46+.05*k)+dr+k*7.3,L=vec2(-.22,.13);
    q+=.55*vec2(vn(q*.9+3.),vn(q*.9+9.));float a=vn(q)*.52+vn(q*2.2+4.)*.28+vn(q*4.9-dr*2.+8.)*.14+vn(q*11.+2.)*.06,b=vn(q+L)*.52+vn(q*2.2+4.+L*1.6)*.28+vn(q*4.9-dr*2.+8.+L*2.2)*.14;
    float m=smoothstep(.34-.05*k,.58-.03*k,a),sh=clamp(.56+(a-b)*3.0+(a-.52)*.8,0.,1.);vec3 s=mix(vec3(.800,.560,.590),vec3(1.,.972,.940),sh)*(1.-.10*k);c=mix(c,s,m);far=t;}
  return mix(c,hz(d)*1.03,1.-exp(-max(far-8.,0.)*.034));}
vec3 heaven(vec3 d){float y=max(d.y,0.),a=atan(d.x,-d.z);vec3 c=mix(hz(d),mix(vec3(.930,.800,.790),vec3(.300,.440,.690),smoothstep(.05,.58,y)),smoothstep(0.,.19,y));
  vec2 q=vec2(a*2.3+uTime*.007,y*8.5);q+=.5*vec2(vn(q*1.4),vn(q*1.4+5.));float f=fbm(q),f2=fbm(q+vec2(-.16,.13));c=mix(c,mix(vec3(.80,.62,.68),vec3(1.,.955,.905),clamp(.55+(f-f2)*3.2,0.,1.)),smoothstep(.42,.70,f)*smoothstep(.02,.15,y)*.86);
  float s=acos(clamp(dot(d,uSunD),-1.,1.));c=mix(c,vec3(1.,.900,.700),.80*exp(-s*4.6));c+=vec3(.30,.20,.10)*exp(-s*13.);c=mix(c,vec3(1.,.990,.950),smoothstep(uSunR+.004,uSunR-.004,s));
  for(int i=0;i<3;i++){float k=float(i),x=a*(3.4+k*1.3)+k*5.1+1.7,h=.020+(.115-.022*k)*pow(vn(vec2(x,k)),1.6)*(.35+.65*smoothstep(.02,.42+.1*k,abs(a)))+.020*vn(vec2(x*3.7,k+4.));h=floor(h*46.)/46.*.55+h*.45; // tables of rock, far away
    float m=smoothstep(h+.0022,h-.0022,d.y);if(m>.001){vec3 r=mix(vec3(.70,.33,.32),vec3(.92,.76,.68),smoothstep(.35,.65,vn(vec2(k*3.+x*.4,d.y*62.))));c=mix(c,mix(mix(r,vec3(.50,.14,.18),.25+.2*k),hz(d),.66-.20*k+.34*smoothstep(.045,.0,d.y)),m);}}
  return c;}
vec3 world(vec3 e,vec3 d){float T=1e5,dl=length(d.xz),gz=smoothstep(.04,.34,abs(d.x)/dl),gf=.95*smoothstep(.06,.42,abs(d.z)/dl); // rock seen edge-on is kept smooth
 vec3 c;vec3 N=vec3(0.);vec3 P;bool top=false;
  // the front of the two cliffs, and the walls that face each other
  if(d.z<0.){float t=(ZF-e.z)/d.z;vec3 p=e+d*t;for(int i=0;i<2;i++){t=(ZF+gf*(crag(vec2(p.x*.62,p.y*.55))-.5)-e.z)/d.z;p=e+d*t;}if(t>0.&&p.y<BD&&p.y>YC-.5&&abs(p.x)>XA+gz*.95*(crag(vec2(ZF*.62+9.*sign(p.x),p.y*.55))-.5)){T=t;P=p;N=vec3(0.,0.,1.);}}
  if(abs(d.x)>1e-4){float s=sign(d.x),t=(s*XA-e.x)/d.x;vec3 p=e+d*t;for(int i=0;i<2;i++){float o=gz*(.95*(crag(vec2(p.z*.62+9.*s,p.y*.55))-.5)+1.5*smoothstep(-2.,-9.,p.z)*sin(p.z*.31+s));t=(s*(XA+o)-e.x)/d.x;p=e+d*t;}
    float up=BD+smoothstep(-2.7,-2.9,p.z)*(1.7+1.5*vn(vec2(p.z*.33,s*4.))+.5*vn(vec2(p.z*1.7,2.)));if(t>0.&&t<T&&p.z<ZF+gf*(crag(vec2(s*XA*.62,p.y*.55))-.5)&&p.y<up&&p.y>YC-.5){T=t;P=p;N=vec3(-s,0.,0.);}}
  // a second step of rock behind the road
  if(d.z<0.){float t=(-2.8-e.z)/d.z;vec3 p=e+d*t;t=(-2.8+gf*(crag(vec2(p.x*.55+4.,p.y*.5))-.5)-e.z)/d.z;p=e+d*t;float x=abs(p.x),up=BD+1.5+1.9*vn(vec2(p.x*.36+2.,1.))+.45*vn(vec2(p.x*1.6,5.));if(t<T&&p.y<up&&p.y>YC-.5&&x>XA+.35){T=t;P=p;N=vec3(0.,0.,1.);}}
  // the ground the road runs on
  if(d.y<0.){float t=(BD-e.y)/d.y;vec3 p=e+d*t;float x=abs(p.x);if(t<T&&p.z<ZF+gf*(crag(vec2(p.x*.62,BD*.55))-.5)&&p.z>-2.9&&x>XA+gz*.95*(crag(vec2(p.z*.62+9.*sign(p.x),BD*.55))-.5)){T=t;P=p;top=true;}}
  if(T<1e4){
    if(top){vec2 h=P.xz;float n=vn(h*1.7),m=vn(h*6.),px=T*uPix*2.;c=mix(vec3(.90,.76,.64),vec3(.985,.915,.82),n*.6+m*.4);c=mix(c,vec3(.74,.38,.30),.30*smoothstep(.55,.8,vn(h*3.1+7.)));
      float z=abs(h.y);c=mix(c,vec3(.93,.70,.36),smoothstep(.40+px,.40-px,z));c=mix(c,vec3(.52,.030,.095)*(.85+.3*vn(h*vec2(3.,14.))),smoothstep(.345+px,.345-px,z)); // the carpet
      float sh=shade(h+vec2(.622,-.662)*1.90,1.5);c*=1.-.55*sh;c*=.80+.20*smoothstep(-2.9,-1.6,h.y);}
    else{float nl=N.z>.5?.96:N.x<-.5?1.10:.50;vec2 q=N.z>.5?vec2(P.x,P.y):vec2(P.z+20.,P.y);c=rock(q,nl,N.z>.5?(P.z<-1.8?5.:0.):N.x*2.+3.,T*uPix);if(N.x>.5)c+=vec3(.10,.03,.04);
      c+=vec3(.16,.10,.06)*smoothstep(.10,.0,abs(P.y-BD))*step(-2.6,P.z);}
    float mist=smoothstep(YC+1.75,YC+.05,P.y+1.1*(vn(vec2(P.x*.7+P.z*.7+uTime*.05,P.y*1.1))-.5));mist*=mist*(3.-2.*mist);if(mist>.004)c=mix(c,d.y<-.01?cloud(e,d):hz(d),mist);c=mix(c,hz(d),1.-exp(-max(T-13.,0.)*.036));}
  else if(d.y<0.)c=cloud(e,d);else c=heaven(d);
  // two piers of white stone
  for(int i=0;i<2;i++){float X=i==0?-2.90:2.90,rise=i==0?smoothstep(.02,.40,uStar):smoothstep(1.02,1.42,uStar),y1=mix(YC-.4,BD-.02,rise);if(rise<.001)continue;vec3 a=(vec3(X-.33,YC-.5,-.80)-e)/d,b=(vec3(X+.33,y1,.80)-e)/d,lo=min(a,b),hi=max(a,b);float t0=max(lo.x,max(lo.y,lo.z)),t1=min(hi.x,min(hi.y,hi.z));
    if(t0>0.&&t0<t1&&t0<T){vec3 p=e+d*t0;float y=BD-p.y,u=lo.z>=t0-1e-4?p.x-X:p.z,W=lo.z>=t0-1e-4?.33:.80,nl=lo.y>=t0-1e-4?1.05:lo.z>=t0-1e-4?.97:d.x>0.?1.04:.55,px=t0*uPix*2.;float r=floor(y/.34),j=min(abs(fract(y/.34)-.5),.5),v=abs(fract(u/.44+.5*mod(r,2.))-.5);
      vec3 s=mix(vec3(.90,.83,.75),vec3(.99,.955,.90),hash(vec2(r,floor(u/.44+.5*mod(r,2.))+X)))*(.93+.12*vn(vec2(u*9.,y*9.)));s*=1.-.30*max(smoothstep(.46-px*3.,.485,j),smoothstep(.465-px*2.,.49,v));if(y<.42)s=y<.10||y>.34?vec3(.86,.60,.26):vec3(.47,.035,.095);s*=nl*(1.-.25*smoothstep(W-.05,W,abs(u)));
      float mist=smoothstep(YC+1.5,YC+.05,p.y+.9*(vn(vec2(u*1.4+X+uTime*.06,p.y*1.2))-.5));mist*=mist*(3.-2.*mist);if(mist>.004)s=mix(s,d.y<-.01?cloud(e,d):hz(d),mist);c=mix(s,hz(d),1.-exp(-max(t0-15.,0.)*.03));T=t0;}}
  return c;}`,
  veil: `
vec4 veil(vec3 e,vec3 d){float s=0.; // mist that drifts in front of the piers
  for(int i=0;i<2;i++){float zz=i==0?1.1:-1.6,t=(zz-e.z)/d.z;if(t<0.)continue;vec3 p=e+d*t;float y=(p.y-(F-1.75+.35*float(i)))/.95,n=vn(vec2(p.x*.42+uTime*.085*(1.+float(i)),p.y*.9))*.65+vn(vec2(p.x*1.1+uTime*.13,p.y*2.1+3.))*.35;s+=exp(-y*y)*smoothstep(.32,.82,n)*.55;}
  s=min(s,.8);return vec4(vec3(1.,.955,.92)*s,s);}` },

  // a beach at sunset. The same wave runs up here and through the sand fort
  beach: { img: ['sunset'], pn: [2.1, -.03, .572, .47], glsl: `
vec3 world(vec3 e,vec3 d){
  if(d.y>=0.)return mix(pano(d),uHor,.35*exp(-d.y*26.));float t=(F-e.y)/d.y;vec2 h=e.xz+d.xz*t;float s=1./(1.+t*.045),T=uTime,fr=pow(1.-max(-d.y,0.),4.),az=atan(d.x,-d.z)+uPn.w-.22;
  float wob=.55*(vn(vec2(h.x*.55,2.+floor(T/11.)*3.))-.5)+.20*(vn(vec2(h.x*2.1,T*.12))-.5),zf=mix(-2.9,2.15,surf(T))+wob,dp=zf-h.y,run=mix(2.2,2.2,1.)+wob; // dp: how far inside the water
  float n1=vn(h*2.3),n2=vn(h*9.),n3=vn(h*43.),wet=smoothstep(.35,-.25,h.y-run+.25*n1);
  vec3 sand=mix(vec3(.70,.485,.320),vec3(.92,.705,.490),n1*.45+n2*.30+n3*.25);float rip=vn(vec2(h.x*1.3+n1,h.y*7.));sand*=1.+(.16*(rip-.5)+.20*(n3-.5))*clamp(1.4-t*.08,0.,1.)*(1.-.75*wet);sand=mix(sand,sand*vec3(.56,.50,.50),wet);
  float sh=shade(h,1.8);sand*=1.-.52*sh;sand*=mix(vec3(1.10,.92,.82),vec3(1.),wet);
  vec3 r0=normalize(vec3(d.x+(n2-.5)*.035,max(.004,-d.y+(n1-.5)*.05),d.z));vec3 c=mix(sand,pano(r0)*(1.-.45*sh),wet*(.16+.62*fr));
  // open water with swell lines, then breakers, then a thin sheet over the sand
  vec2 w=vec2(vn(h*vec2(.7,2.2)+vec2(T*.12,-T*.55))+.5*vn(h*vec2(2.3,6.)+vec2(-T*.25,-T*.9))-.75,vn(h*vec2(.9,3.1)+vec2(-T*.1,-T*.65)+5.)+.5*vn(h*vec2(3.1,8.)+vec2(T*.2,-T*1.1))-.75);
  float swell=sin(h.y*1.05-T*.95+2.6*vn(vec2(h.x*.22,h.y*.10))),deep=smoothstep(.4,5.5,dp);
  vec3 r=normalize(vec3(d.x+w.x*.09*s,max(.004,-d.y+w.y*.15*s+.05*swell*deep*s),d.z)),wa=pano(r)*mix(.62,.97,fr)+vec3(.02,.055,.075)*(1.-fr);wa=mix(mix(sand*vec3(.92,.94,.94),wa,.46+.40*fr),wa,smoothstep(.1,3.2,dp));wa*=1.-.30*sh;
  float g=vn(h*vec2(3.2,10.)+vec2(0.,-T*1.2))*vn(h*vec2(5.4,14.)+vec2(T*.6,-T*1.5)+4.);wa+=vec3(1.,.74,.42)*smoothstep(.26,.62,g)*exp(-pow(az/(.085+.30*max(-d.y,0.)),2.))*1.15;
  vec2 q=h*vec2(1.7,2.3)+vec2(.25*w.x,-T*.10);float la=1.-abs(2.*vn(q+vn(q*1.9)*.8)-1.),lb=1.-abs(2.*vn(q*2.3+7.)-1.),lace=smoothstep(.70,.96,la)*.75+smoothstep(.74,.98,lb)*.55;
  float edge=smoothstep(.34,.02,dp)*smoothstep(-.02,.03,dp),fo=edge*(.55+.6*n2)+lace*exp(-max(dp-.1,0.)*.62)*(.35+.65*surf(T));
  float br=smoothstep(.72,.98,swell+.25*w.x)*smoothstep(1.6,3.2,dp)*smoothstep(15.,5.,dp)*(.35+.9*vn(vec2(h.x*1.1,floor((h.y*1.05-T*.95)/6.2832)*7.))*n2*1.8);fo+=br;
  wa=mix(wa,vec3(1.,.955,.93)*(.86+.18*n2),clamp(fo,0.,1.));c=mix(c,wa,smoothstep(-.015,.035,dp));
  c*=1.-.30*smoothstep(0.,-.22,dp)*smoothstep(-.02,-.05,dp)*0.;return mix(c,uHor,.42*exp(d.y*30.));}`,
  veil: `
vec4 veil(vec3 e,vec3 d){float y=d.y;if(y>.09||y<-.12)return vec4(0.);float az=atan(d.x,-d.z),n=vn(vec2(az*4.+uTime*.02,y*26.));float a=.30*smoothstep(.25,.85,n)*exp(-pow((y+.008)/.030,2.));return vec4(uHor*a,a);}` },

  // a storm at sea: towering cloud, lightning inside it, rain in front. uP is unused; the flash comes from the clock
  storm: { img: ['storm'], pn: [2.1, -.03, .572, -.12], glsl: `
float flash(float T,out float id){id=floor(T/3.7);float t=fract(T/3.7)*3.7,h=hash(vec2(id,7.));if(h<.25)return 0.;float a=exp(-t*7.)+.7*exp(-max(t-.16,0.)*9.)*step(.16,t)+.35*exp(-max(t-.42,0.)*6.)*step(.42,t);return a*smoothstep(0.,.02,t);}
vec3 haze(vec3 d){float az=atan(d.x,-d.z);return pano(vec3(d.x,.030*length(d.xz),d.z))*(.84+.16*vn(vec2(az*4.+uTime*.05,3.)));} // sea and sky meet in rain, without a line
vec3 sky(vec3 d,bool sharp){vec3 c=pano(vec3(d.x,max(d.y,.0),d.z));float y=d.y/length(d.xz),az=atan(d.x,-d.z),id,f=flash(uTime,id);
  float n=vn(vec2(az*3.+uTime*.02,y*7.))*.6+vn(vec2(az*8.-uTime*.03,y*17.))*.4;c*=.80+.42*n;
  float ax=mix(-.62,.34,hash(vec2(id,3.))),k=exp(-pow((az-ax)/.30,2.)-pow((y-.26)/.20,2.));c+=(c*2.6+vec3(.20,.26,.34)*(.4+n))*k*f;
  c=mix(haze(d),c,smoothstep(.002,.060,y));
  if(sharp&&f>.05&&y<.34&&y>0.){float w=0.,u=y*9.+id*7.;w=(vn(vec2(u,1.))-.5)*.105+(vn(vec2(u*3.1,2.))-.5)*.040+(vn(vec2(u*9.,3.))-.5)*.013;float x=abs(az-ax-w*smoothstep(.34,.16,y)*1.6);c+=vec3(.80,.90,1.)*(smoothstep(.0030,.0004,x)*2.2+.0011/(x+.004))*f*smoothstep(.34,.28,y);
    float b2=abs(az-ax-w*1.2-(.20-y)*.55*step(y,.20)-(vn(vec2(u*4.+9.,5.))-.5)*.03);c+=vec3(.75,.86,1.)*smoothstep(.0018,.0002,b2)*f*step(y,.20)*step(.07,y);}
  return c;}
vec3 world(vec3 e,vec3 d){if(d.y>=0.)return sky(d,true);float lv=F+.42,t=(lv-e.y)/d.y;vec2 h=e.xz+d.xz*t;float s=1./(1.+t*.05),T=uTime,id,f=flash(T,id);
  float a=0.;vec2 g=vec2(0.);for(int i=0;i<4;i++){float q=float(i),k=.85+q*.62,am=.235-.048*q,th=.35+q*.9-q*q*.25;vec2 v=vec2(cos(th),sin(th));float x=k*dot(v,h)*1.05+T*(1.35+.28*q)+q*1.7;a+=am*sin(x);g+=v*am*k*cos(x);}
  g+=.9*vec2(vn(h*2.1+vec2(T*.7,0.))-.5,vn(h*2.3+vec2(4.,T*.8))-.5)+.5*vec2(vn(h*6.3+T)-.5,vn(h*6.9-T)-.5)*s;g*=mix(.30,1.,s);
  vec3 n=normalize(vec3(-g.x,1.35,-g.y)),r=reflect(d,n);r.y=.10+abs(r.y)*.9;float fr=.04+.96*pow(1.-max(dot(-d,n),0.),5.);vec3 c=mix(vec3(.010,.060,.078)+vec3(.02,.13,.14)*smoothstep(-.2,.5,a),sky(normalize(r),false),clamp(fr,0.,1.)*.9);
  float fo=smoothstep(.34,.62,a+.30*(vn(h*3.1+T*.3)-.5)+.12*(vn(h*11.)-.5))*(.35+.65*vn(h*7.+T*.5));c=mix(c,vec3(.80,.90,.88)*(.55+.5*f),fo*.75*mix(.4,1.,s));c+=vec3(.25,.32,.38)*f*.18;
  return mix(c,haze(d),1.-exp(-max(t-8.,0.)*.042));}`,
  veil: `
vec4 veil(vec3 e,vec3 d){vec2 n=vN*vec2(uAsp,1.);float s=0.;for(int i=0;i<3;i++){float k=float(i),z=7.+k*6.;vec2 q=vec2(n.x+n.y*.20,n.y)*z;q.x*=3.2;q.y=q.y*.42+uTime*(6.5-k*.9);vec2 id=floor(vec2(q.x,0.));q.y+=hash(id+k*3.)*17.;float h=hash(vec2(id.x,floor(q.y))+k);s+=smoothstep(.42,.0,abs(fract(q.x)-.5))*step(.62,h)*smoothstep(0.,.25,fract(q.y))*smoothstep(1.,.45,fract(q.y))*(.30-.075*k);}
  float y=d.y,m=.34*exp(-pow((y+.02)/.045,2.))*smoothstep(.2,.8,vn(vec2(atan(d.x,-d.z)*5.-uTime*.15,y*20.)));return vec4(vec3(.74,.85,.90)*s*.62+vec3(.52,.60,.58)*m,m+s*.12);}` },

  // low orbit at dusk: day to the west, India's city lights to the east. Land and lights are NASA maps; the clouds are mine
  orbit: { img: ['earth', 'earthfx'], pn: [1, 0, 1, 0], glsl: `
const float D=1.46;
vec3 stars(vec3 d){vec3 c=vec3(0.);vec2 a=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
  for(int i=0;i<3;i++){float k=i==0?46.:i==1?96.:190.;vec2 q=a*k,id=floor(q),f=fract(q)-.5;float h=hash(id+float(i)*31.);if(h>.86){vec2 o=(vec2(hash(id+3.),hash(id+7.))-.5)*.7;float r=length(f-o)/(k*uPix),m=pow((h-.86)*7.14,4.);c+=mix(vec3(.72,.83,1.),vec3(1.,.84,.66),hash(id+11.))*(exp(-r*r*.9)*(.18+1.5*m)+.05*m*exp(-r*.35));}}
  float b=dot(d,normalize(vec3(.42,.80,.34)))+.10*(fbm(a*3.)-.5);c+=mix(vec3(.10,.09,.13),vec3(.20,.15,.13),vn(a*4.))*exp(-b*b*38.)*smoothstep(.25,.85,fbm(a*6.+2.))*.85;return c;}
vec3 air(float s,float h){vec3 day=mix(vec3(1.,.46,.17),vec3(.34,.62,1.),smoothstep(-.06,.26,s+h*9.));return mix(vec3(.012,.030,.045),day,smoothstep(-.20,.12,s));} // the colour of the air where the sun stands s above the ground
vec3 world(vec3 e,vec3 d0){
  float cy=cos(uPn.w),sy=sin(uPn.w),ro=mix(-.10,-.17,smoothstep(.6,1.3,uAsp));vec3 d=vec3(d0.x*cy-d0.z*sy,d0.y,d0.z*cy+d0.x*sy);d.xy=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*d.xy;
  float b=asin(1./D)+mix(.10,.20,smoothstep(.6,1.3,uAsp));vec3 C=D*vec3(0.,-sin(b),-cos(b)),S=normalize(vec3(-.90,mix(-.11,-.03,smoothstep(.6,1.3,uAsp)),.12));
  float q=dot(d,C),k=q*q-(D*D-1.);
  if(q<0.||k<0.){float h=q<0.?1.:sqrt(max(D*D-q*q,0.))-1.;vec3 P=normalize(d*q-C);float s=dot(P,S);vec3 c=stars(d)*(1.-exp(-h/.010)*.0)*smoothstep(0.,.05,h);
    c+=air(s,h)*(exp(-h/.0085)*1.05+exp(-h/.030)*.30*smoothstep(-.25,.2,s));c+=vec3(.10,.34,.20)*exp(-pow((h-.021)/.0045,2.))*(1.-smoothstep(-.35,-.02,s))*.55;return c;}
  float t=q-sqrt(k);vec3 N=normalize(d*t-C),U=vec3(0.,sin(b),cos(b)),Y=vec3(0.,cos(b),-sin(b));
  float la0=-.115,lo=79.5+3.*sin(uTime*.021),u=dot(N,U),n=dot(N,Y);vec3 g=vec3(u*cos(la0)-n*sin(la0),N.x,u*sin(la0)+n*cos(la0));
  float la=degrees(asin(clamp(g.z,-1.,1.))),ln=lo+degrees(atan(g.y,g.x));vec2 w=vec2((ln-20.)/120.,(60.-la)/95.);
  vec4 fx=textureLod(uAux,clamp(w,.002,.998),0.);float n1=fbm(w*vec2(260.,206.)),n2=vn(w*vec2(1300.,1030.)),sd=fx.b-.5+(n1-.47)*.030,wat=smoothstep(-.006,.006,sd);
  float s=dot(N,S),dy=smoothstep(-.05,.30,s),nv=max(dot(N,-d),0.);vec3 sun=mix(vec3(1.,.40,.16),vec3(1.,.96,.90),smoothstep(.0,.30,s));
  vec3 land=textureLod(uPano,clamp(w,.002,.998),0.).rgb;land=pow(land,vec3(1.25))*(.74+.55*n1)*(.90+.20*n2)*1.25;
  vec3 sea=mix(vec3(.010,.040,.100),vec3(.020,.185,.255),exp(-max(sd,0.)*15.))+.012*(n1-.5);float gl=pow(max(dot(reflect(d,N),S),0.),24.);sea+=sun*gl*.55;
  vec3 c=mix(land,sea,wat);
  float cl=fx.g,ck=smoothstep(.12,.74,cl+(n1-.47)*.62*smoothstep(.02,.30,cl)+(n2-.5)*.10*smoothstep(.1,.4,cl)),cs=textureLod(uAux,clamp(w-vec2(.0042,-.0010),.002,.998),0.).g;
  c*=1.-.55*smoothstep(.15,.7,cs)*(1.-ck);c=mix(c,vec3(.93,.96,1.)*(.78+.30*n1),ck);
  vec3 o=c*sun*dy*(.30+1.25*max(s,0.)+.55*smoothstep(0.,.2,s));
  float li=pow(fx.r,1.25)*(.55+.9*n2)*(1.-dy);o+=(vec3(1.,.66,.28)*li*3.4+vec3(1.,.93,.78)*pow(fx.r,2.4)*2.4*(1.-dy))*(1.-.72*ck);
  o+=vec3(.036,.050,.080)*(1.-dy)*(ck*1.3+.45+.5*(1.-wat));
  {float pop=exp(-pow((ln-79.)/8.,2.)-pow((la-21.)/8.5,2.))+.30*smoothstep(.02,.4,fx.r);vec2 q=w*vec2(1500.,1188.),i=floor(q),k=fract(q)-.5;float h=hash(i);o+=vec3(1.,.72,.36)*step(.895,h)*exp(-dot(k,k)*13.)*(.25+1.3*hash(i+7.))*pop*(1.-wat)*(1.-dy)*(1.-ck)*.85;} // small towns
  float a=pow(1.-nv,2.6);o=mix(o,air(s,0.)*mix(.55,1.,a),clamp(a*1.15,0.,1.)*mix(.55,.96,smoothstep(-.2,.1,s)));o+=air(s,0.)*.05*dy;
  return o;}` },

  // a night race. uP is speed, 0 to 1; uRun how far the car has gone
  track: { glsl: `
#define ZB 9.0
vec3 lamp(vec2 q,float b){float x=mod(q.x+5.,10.)-5.;vec2 a=vec2(max(abs(x)-.75-b*2.5,0.),max(abs(q.y-7.3)-.34,0.));float d=length(a),n=mix(1.,.42,b)*(.78+.22*smoothstep(.1,.4,abs(fract(q.x*3.4)-.5))*smoothstep(.1,.4,abs(fract(q.y*3.4)-.5)));return vec3(.92,.96,1.)*(smoothstep(.06,0.,d)*2.2*n+exp(-d*1.15)*.38+exp(-d*.32)*.15);}
vec3 crowd(vec2 q){vec3 c=vec3(.022,.026,.044); // people in rows, a little out of focus
  for(int l=0;l<2;l++){float L=float(l);vec2 g=vec2(.215,.25),p=q+vec2(L*.107,L*.125),id=floor(p/g);float h=hash(id+L*17.),h2=hash(id+9.+L*5.),h3=hash(id*1.7+3.);vec2 f=fract(p/g)-.5-(vec2(h2,h3)-.5)*.46;float r=length(f*vec2(.92,1.12));
    vec3 pe=(h<.20?vec3(.60,.12,.17):h<.36?vec3(.72,.66,.58):h<.50?vec3(.17,.27,.52):h<.60?vec3(.64,.43,.17):vec3(.22,.22,.31))*(.34+.80*h2);c=mix(c,pe,smoothstep(.44,.20,r)*step(.12,h3));}
  return c;}
vec3 stand(vec2 p,float rough){ // everything on the far side of the track, seen on one upright plane
  float X=p.x+uRun,b=smoothstep(.05,.8,uP),y=p.y;vec3 c=mix(vec3(.050,.070,.125),vec3(.008,.014,.036),smoothstep(2.,13.,y));
  vec3 st=vec3(.055,.050,.075);if(b>.01)st+=vec3(1.,.70,.46)*pow(vn(vec2(X*.10,y*13.)),4.5)*1.7+vec3(.46,.66,1.)*pow(vn(vec2(X*.13+7.,y*17.)),5.)*1.7+vec3(.75,.10,.18)*pow(vn(vec2(X*.09+3.,y*9.)),4.)*.8; // at speed the lights run into lines
  if(y<1.05){float k=floor(X/3.2),f=fract(X/3.2),s=mix(step(.5,fract(k*.5)),.5,b);c=mix(vec3(.50,.49,.50),vec3(.34,.018,.066),s)*(.36+.26*y);c*=1.-.35*smoothstep(.02,.0,min(f,1.-f))*(1.-b);c=mix(c,vec3(.36,.10,.13)*(.35+.9*vn(vec2(X*.12,y*11.))),b*.8);c+=vec3(1.,.20,.16)*(exp(-pow((y-.93)/.032,2.))*1.5+exp(-abs(y-.93)*5.)*.20);}
  else if(y<1.85){c=vec3(.034,.044,.074);float m=max(smoothstep(.10,.0,abs(fract((X+y)*7.)-.5)),smoothstep(.10,.0,abs(fract((X-y)*7.)-.5)));c+=vec3(.06,.075,.10)*m*(1.-b)*(1.-rough);c+=vec3(.20,.22,.28)*mix(smoothstep(.04,.0,abs(fract(X/2.4)-.5)),.06,b);c=mix(c,st*.7,b);}
  else if(y<5.35){float li=.16+.70*smoothstep(1.9,5.2,y);li*=.62+.55*vn(vec2(X*.35,y*.8));float aisle=mix(smoothstep(.03,.07,abs(fract(X/5.2)-.5)),.94,b);
    float mx=max(b,rough);c=mix(vec3(.17,.145,.175),st,b);if(mx<.99)c=mix(crowd(vec2(X,y))*mix(.25,1.,aisle),c,mx);c*=li*mix(1.,1.5,b);if(mx<.5){vec2 k=vec2(X/.215,y/.25),q=fract(k)-.5;c+=vec3(.9,.95,1.)*step(.9978,hash(floor(k)+floor(uTime*6.)))*exp(-dot(q,q)*9.)*2.2*(1.-b);}}
  else if(y<5.95){c=vec3(.045,.052,.075)+vec3(.86,.92,1.)*exp(-pow((y-5.46)/.05,2.))*1.5*mix(step(.12,fract(X/2.3)),.88,b);}
  float m=mix(smoothstep(.09,.05,abs(mod(X+5.,10.)-5.)),.02,b)*step(5.95,y)*step(y,7.2);c=mix(c,vec3(.03,.035,.05),m);
  return c+lamp(vec2(X,y),b)*(y>1.05?1.:.55);}
vec3 world(vec3 e,vec3 d0){float cy=cos(uPn.w),sy=sin(uPn.w);vec3 d=d0; // the scenery stays square to the track
  float tw=(-ZB-e.z)/min(d.z,-.02),tf=d.y<0.?(F-e.y)/d.y:1e5;
  if(tw<tf)return stand(vec2(e.x+d.x*tw,e.y+d.y*tw-F),0.);
  vec2 h=e.xz+d.xz*tf;float X=h.x+uRun,b=smoothstep(.05,.8,uP),s=1./(1.+tf*.05);
  float g=vn(h*vec2(9.,9.)+vec2(uRun,0.)*9.)*.5+vn(h*23.)*.5,sk=vn(vec2(X*.22,h.y*7.))*.55+vn(vec2(X*.09,h.y*19.))*.45;g=mix(g,sk,b);
  vec3 c=vec3(.052,.058,.076)*(.70+.60*g);c*=1.-.40*smoothstep(.34,.10,abs(abs(h.y)-.80))*smoothstep(.35,.7,vn(vec2(X*.13,h.y*5.+3.)));
  // white lines, the kerb and the grass behind it
  float ed=smoothstep(.055,.035,abs(h.y+3.45))+smoothstep(.055,.035,abs(h.y-3.9))*(1.-b);c=mix(c,vec3(.80),min(ed,1.)*.8);c+=vec3(.50,.58,.75)*pow(vn(vec2(X*.10,h.y*23.)),6.)*b*.9;
  float kb=smoothstep(-3.50,-3.53,h.y)*smoothstep(-4.22,-4.19,h.y),ks=mix(step(.5,fract(X/1.7)),.5,b);c=mix(c,mix(vec3(.72),vec3(.62,.030,.060),ks)*(.62+.38*g),kb);if(h.y<-4.2)c=mix(vec3(.018,.050,.030)*(.6+.9*g),c*.7,.12);
  // grid boxes, and the start line further on; they slide away as the car leaves
  float gx=h.x+70.*uP*uP;for(int i=0;i<3;i++){vec2 q=vec2(gx,h.y)-(i==0?vec2(2.95,0.):i==1?vec2(-.95,-2.35):vec2(-4.65,0.));float a=smoothstep(.07,.05,abs(q.x))*step(abs(q.y),1.12)+step(abs(abs(q.y)-1.07),.05)*step(q.x,0.)*step(-.75,q.x);c=mix(c,vec3(.86),min(a,1.)*.85*(1.-.35*g));}
  {vec2 q=vec2(gx-4.9,h.y);if(q.x>0.&&q.x<.9&&abs(q.y)<3.45){vec2 k=floor(q/.30);c=mix(c,vec3(mod(k.x+k.y,2.)*.84+.03),.9);}}
  c*=.62+.38*vn(h*.25);c=mix(c,c*.18,min(1.,uShA)*shade(h,1.7));
  // damp tarmac: the lights stretch towards us
  vec3 R=vec3(d.x+(vn(vec2(X*1.3,h.y*2.7))-.5)*.05*(1.-b),-d.y,d.z);float t2=(-ZB-h.y)/min(R.z,-.02),fr=.05+.72*pow(1.-max(-d.y,0.),4.5);vec3 rf=vec3(0.);
  if(h.y>-4.2)for(int i=0;i<4;i++){float k=(float(i)+.5+(hash(gl_FragCoord.xy+float(i)*7.+fract(uTime)*31.)-.5))/4.,m=mix(.55,1.65,k);rf+=stand(vec2(h.x+R.x*t2,max(R.y*t2*m,0.)),1.);}
  rf*=.25;c+=rf*fr*mix(.55,1.,g)*(1.-.7*min(1.,uShA)*shade(h,1.2));
  return c;}`,
  veil: `
vec4 veil(vec3 e,vec3 d){float t=(-9.-e.z)/min(d.z,-.02);vec2 p=vec2(e.x+d.x*t+uRun,e.y+d.y*t-F);float x=mod(p.x+5.,10.)-5.,b=smoothstep(.05,.8,uP),y=7.3-p.y,w=.6+y*.34;float c=y>0.?exp(-pow(x/w,2.)*1.5)*exp(-y*.24)*.16*mix(1.,.5,b):0.;c*=.7+.5*vn(p*.5+uTime*.1);return vec4(vec3(.75,.85,1.)*c,c*.35);}` },

  // blue hour on the waterfront
  city: { img: ['city'], pn: [2.1, -.02, .431, .10], glsl: `
vec3 world(vec3 e,vec3 d){float T=uTime,ly=d.y/length(d.xz),az=atan(d.x,-d.z);vec3 mist=vec3(.36,.20,.34)*exp(-abs(ly)/.020)*(.35+.65*vn(vec2(az*9.+T*.05,ly*40.)));
  if(d.y>=0.){vec3 c=pano(d);return c+mist*.55;}
  float t=(F-e.y)/d.y;vec2 h=e.xz+d.xz*t;float s=1./(1.+t*.05);
  vec2 g=vec2(vn(h*vec2(1.3,3.4)+vec2(T*.25,T*.4))-.5,vn(h*vec2(1.5,3.9)-vec2(T*.2,T*.35)+7.)-.5)+.6*vec2(vn(h*vec2(5.,14.)+T*.6)-.5,vn(h*vec2(5.,14.)-T*.5+3.)-.5);
  vec3 c=vec3(0.);for(int i=0;i<7;i++){float k=(float(i)+.5+(hash(gl_FragCoord.xy+float(i)*5.)-.5)*.8)/7.;vec3 r=vec3(d.x+g.x*.050*s,0.,d.z);r.y=max(.004,-d.y*mix(.55,1.75,k)+g.y*.085*s)*1.;c+=pano(r);}
  c/=7.;c*=mix(.42,.98,pow(1.+d.y,5.))*vec3(.86,.90,1.02);c+=vec3(.004,.010,.040);c+=vec3(.30,.36,.62)*pow(max(0.,1.-abs(g.y-.36)*5.),3.)*.16*s;
  c=mix(c,c*.45,min(1.,uShA)*shade(h,1.3));return c+mist*.8;}` },

  // a royal atlas: burgundy lacquer for a sea, gold laid into it, and ripples of gold that leave the coast
  atlas: { img: ['', 'coast'], glsl: `
float ln(float x,float w,float p){return smoothstep(w+p,w*.5,abs(x));}
vec3 world(vec3 e,vec3 d){float T=uTime,t=(F-e.y)/min(d.y,-.02);vec2 h=e.xz+d.xz*t;float px=t*uPix*1.25,r=length(h),L=uHave.y>.01?textureLod(uAux,h/10.4+.5,0.).r:9.;if(max(abs(h.x),abs(h.y))>5.1)L=9.;
  vec2 g=vec2(vn(h*1.1+vec2(T*.10,T*.06)),vn(h*1.1+vec2(7.-T*.08,T*.09)))-.5;g+=.45*(vec2(vn(h*3.1+vec2(T*.22,0.)),vn(h*3.1+vec2(3.,T*.25)))-.5);
  vec3 n=normalize(vec3(-g.x*.17,1.,-g.y*.17)),c=mix(vec3(.330,.016,.078),vec3(.115,.004,.036),smoothstep(.8,6.8,r))*(.80+.40*vn(h*.6+3.));
  float s=max(dot(reflect(d,n),uSunD),0.);c+=vec3(.95,.34,.32)*pow(s,14.)*.10+vec3(1.,.72,.50)*pow(s,120.)*.34;
  float sw=.5+.5*sin(h.x*1.15-h.y*.8-T*.55+g.x*3.),far=smoothstep(9.,3.5,r),A=0.;vec3 gold=mix(vec3(.80,.42,.17),vec3(1.,.86,.58),sw)*(.55+.80*sw); // a band of light wanders over the gold
  if(L<4.){float k=1.+L*2.1,u=log(k)*4.4+.35*(g.x+g.y)-T*.20,w=px*9.2/k;A=smoothstep(.060+w,.018,abs(fract(u)-.5))*exp(-L*1.05)*smoothstep(.0,.07,L)*.95/(1.+w*3.);}
  vec2 q=abs(fract(vec2(h.x/.92,h.y+.02)+.5)-.5)*vec2(.92,1.);A+=(ln(q.x,.0022,px)+ln(q.y,.0022,px))*.20*smoothstep(.10,.5,L)*far; // every five degrees
  {vec2 Q=h-vec2(2.98,1.52);float R=.60,o=length(Q),a=atan(Q.x,-Q.y)+.05*sin(T*.6);A+=ln((fract(a*16./6.2832+.5)-.5)*6.2832/16.*o,.0018,px)*.15*smoothstep(.10,.5,L)*far*smoothstep(R*1.1,R*1.5,o); // lines of bearing from the compass
    if(o<R*1.3){float p=px/R;o/=R;A+=ln(o-1.,.011,p)+.8*ln(o-.92,.005,p)+.7*ln(o-.46,.006,p)+.7*step(.92,o)*step(o,1.)*ln((fract(a*36./6.2832+.5)-.5)*6.2832/36.*o,.007,p);
      for(int i=1;i>=0;i--){float m=i==0?1.17:.80,b=mod(a+(i==0?.7854:0.),1.5708)-.7854,x=o*sin(b),y=o*cos(b),W=i==0?.155:.12,k=min(W*(m-y)/(m-W),y)-abs(x),f=smoothstep(-p,p,k)*step(0.,y);vec3 z=x>0.?gold*1.05:vec3(.32,.030,.075);if(i==0&&abs(a)<.7854)z=x>0.?vec3(1.,.20,.22):vec3(.62,.04,.09);c=mix(c,z,f);A*=1.-f;A+=f*.9*smoothstep(p*1.6,0.,abs(k)-.004);}}}
  vec2 j=floor(h*7.),v=fract(h*7.)-.5-(vec2(hash(j),hash(j+9.))-.5)*.7;float z=hash(j+3.);A+=step(.86,z)*exp(-dot(v,v)*260.)*pow(max(0.,sin(T*(.8+z)+z*90.)),6.)*1.5*far*smoothstep(.05,.3,L);
  c+=vec3(1.,.44,.16)*exp(-L*6.5)*.42;c=mix(c,gold,clamp(A,0.,1.)*.92);c+=gold*max(A-.5,0.)*.30*sw;
  c*=1.-.80*min(1.,uShA)*shade(h,1.7);return mix(c,vec3(.075,.004,.022),smoothstep(5.5,15.,r)*.85);}`,
  veil: `
vec4 veil(vec3 e,vec3 d){float y=-.62,t=(y-e.y)/min(d.y,-.02);vec2 h=e.xz+d.xz*t,o=e.xz+uCf.xz*(y-e.y)/min(uCf.y,-.02);float f=fbm(h*.62+vec2(uTime*.034,uTime*.013)),q=fbm(h*2.1-vec2(uTime*.02,3.)),a=smoothstep(.50,.86,f+.30*(q-.5))*.26*smoothstep(.8,2.7,length((h-o)*vec2(.8,1.)));return vec4(mix(vec3(1.,.72,.68),vec3(1.,.95,.90),smoothstep(.45,.85,f))*a,a);}` },
  // the live class: a stage at night, a wall of lights that dances to the music, and rings that go out from the red bead to every seat
  arena: { glsl: `
const vec2 C0=vec2(0.,1.25);
vec3 lampAt(int i){float a=i==0?.60:i==1?1.24:i==2?1.90:i==3?2.54:2.98;return vec3(cos(a)*7.4,F+(i==0||i==3?4.55:i==4?4.1:4.95),1.2-sin(a)*7.4);}
vec3 lampCol(int i){return i==1||i==4?vec3(1.,.50,.42):i==2?vec3(1.,.80,.52):vec3(1.,.88,.70);}
vec2 aim(int i,float T){float k=float(i);return C0+vec2(cos(T*(.31+.05*k)+k*2.1),.55*sin(T*(.27+.04*k)+k*1.3))*vec2(1.9,1.2);}
// lamps on their masts, with the flare a lens gives them
vec3 lamps(vec3 e,vec3 d,float soft){vec3 s=vec3(0.);for(int i=0;i<5;i++){vec3 P=lampAt(i),w=P-e;float t=dot(w,w)/max(dot(d,w),.001);vec3 X=e+d*t-P;float u=dot(X,uCr),v=dot(X,uCu)/soft,r=length(vec2(u,v)),g=0.;
    if(soft<1.5){if(r<.75){vec2 q=vec2(u/.16,v/.16),j=clamp(floor(q+.5),vec2(-2.,-1.),vec2(2.,1.));g=exp(-dot(q-j,q-j)*11.);}if(abs(v)<.24)g+=.8*exp(-abs(v)*26.-abs(u)*1.25);if(abs(u)<.2)g+=.30*exp(-abs(u)*30.-abs(v)*3.);}
    s+=lampCol(i)*(g*1.15+.50*exp(-r*2.6)+.16*exp(-r*.85))*(.86+.28*uPulse);}return s;}
float level(float k,float col,float T){float s=k*7.,i=floor(s);float b=mix(uBand[int(i)],uBand[min(7,int(i)+1)],smoothstep(0.,1.,s-i)),q=.30+.20*sin(col*.23-T*1.4)*sin(col*.071+T*.6)+.16*vn(vec2(col*.35,T*1.6));return mix(q,.06+1.02*b*(.78+.44*hash(vec2(col,floor(T*9.)))),uOn);}
vec3 wall(float a,float y,float px,float T){if(a<.12||a>3.02)return vec3(0.);
  const float N=118.,S=.072;float u=a/3.14159*N,col=floor(u),f=fract(u)-.5,v=y/S,row=floor(v),g=fract(v)-.5,w=5.25*3.14159/N,H=floor(level(min(.999,abs(col+.5-N*.5)/(N*.5)),col,T)*19.),m;
  float ax=px/w,ay=px/S;m=smoothstep(.40+ax,.40-ax,abs(f))*smoothstep(.36+ay,.36-ay,abs(g));m=mix(m,.58,smoothstep(.35,.9,max(ax,ay))); // little square lamps; far away they melt into a glow
  float k=clamp(row/19.,0.,1.),lit=step(row,H)*step(0.,row);vec3 c=mix(mix(vec3(.70,.03,.16),vec3(1.,.36,.14),smoothstep(0.,.22,k)),vec3(1.,.80,.40),smoothstep(.14,.58,k));if(row==H)c=vec3(1.,.96,.84)*1.3;
  return (c*lit*m*(1.05+.35*uPulse)+vec3(.13,.035,.07)*m*step(0.,row)*step(row,19.)*(1.-lit))*smoothstep(.12,.42,a)*smoothstep(3.02,2.72,a);}
vec3 world(vec3 e,vec3 d){float T=uTime;vec2 o=e.xz-vec2(0.,1.2);float A=dot(d.xz,d.xz),B=dot(o,d.xz),D=B*B-A*(dot(o,o)-27.56),tw=D>0.?(-B+sqrt(D))/A:1e4,tf=d.y<-.001?(F-e.y)/d.y:1e4;
  vec3 night=mix(vec3(.105,.020,.075),vec3(.020,.006,.034),smoothstep(-.10,.42,d.y+.12)),c;float up=e.y+d.y*tw-F;
  bool W=tw<tf&&up<3.62;float az=W?atan(1.2-(e.z+d.z*tw),e.x+d.x*tw):0.,s=W?smoothstep(.10,.62,az)*smoothstep(3.04,2.52,az):0.;c=night;
  if(s<.999&&tf<1e3){vec2 h=e.xz+d.xz*tf,v=h-C0;float r=length(v),a=atan(-v.y,v.x),px=tf*uPix;
    c=mix(vec3(.170,.034,.082),vec3(.062,.014,.050),smoothstep(.6,7.5,r))*(.80+.40*vn(h*1.3));
    vec3 n=normalize(vec3((vn(h*9.)-.5)*.022,1.,(vn(h*9.+5.)-.5)*.022)),R=reflect(d,n);c+=lamps(vec3(h.x,F,h.y),R,3.4)*vec3(.62,.34,.34)*.22*(.25+.75*pow(1.+d.y,3.));
    for(int i=0;i<5;i++){vec2 q=h-aim(i,T);c+=lampCol(i)*exp(-dot(q,q)*2.3)*vec3(.42,.20,.22);} // pools of light where the beams land
    c+=vec3(1.,.78,.55)*exp(-r*r*5.)*.42;
    float R0=sent(T),q=r-R0,k=exp(-q*q*150.)*1.3+.34*exp(-max(-q,0.)*2.1)*step(q,0.),far=exp(-r*.30);c+=mix(vec3(1.,.20,.16),vec3(1.,.70,.36),smoothstep(.3,3.6,r))*k*far*.62; // the class going out live
    float w=px*1.3;k=smoothstep(.010+w,.002,abs(r-.62))+.8*smoothstep(.008+w,.001,abs(r-1.06))+.5*smoothstep(.006+w,.001,abs(r-.70));for(int i=0;i<4;i++){float o=5.0+1.35*float(i);k+=(.34-.06*float(i))*(smoothstep(.012+w,.003,abs(r-o))+.5*smoothstep(.008+w,.002,abs(r-o-.10))+step(o+.10,r)*step(r,o+.22)*smoothstep(.5,.2,abs(fract(a*(120.+24.*float(i))/6.28318)-.5))*.35*smoothstep(.06,.0,w));} // rings inlaid in the floor
    k+=step(.70,r)*step(r,.80)*smoothstep(.5,.2,abs(fract(a*72./6.28318)-.5))*.8*smoothstep(.05,.0,w);c+=vec3(1.,.62,.32)*k*.55*(.8+.4*uPulse);
    c*=1.-.86*min(1.,uShA*1.2)*shade(h,1.5);c=mix(c,night,smoothstep(7.,17.,r));
  }
  if(W){ // the back wall, seen over the last row; it fades into the dark at both ends
    float q=up-2.02;c=mix(c,mix(vec3(.055,.012,.040),vec3(.120,.028,.066),smoothstep(-1.6,.2,q)),s);c+=wall(az,q,tw*uPix*.7,T);c+=s*(vec3(.75,.16,.14)*exp(-abs(q-.25)*2.2)*.20+vec3(1.,.62,.34)*(smoothstep(.026,.0,abs(up-3.60))*.75+exp(-abs(up-3.60)*16.)*.16));
  }
  if(d.y>-.42){vec2 q=vec2(atan(d.x,-d.z)*3.1+T*.02,d.y*5.-T*.012);float f=.62*vn(q)+.38*vn(q*2.7+3.);c+=vec3(.30,.075,.105)*f*f*.55*smoothstep(-.42,-.05,d.y);}
  return c+lamps(e,d,1.);}`,
  veil: `
const vec2 C0=vec2(0.,1.25);
vec3 lampAt(int i){float a=i==0?.60:i==1?1.24:i==2?1.90:i==3?2.54:2.98;return vec3(cos(a)*7.4,F+(i==0||i==3?4.55:i==4?4.1:4.95),1.2-sin(a)*7.4);}
vec3 lampCol(int i){return i==1||i==4?vec3(1.,.50,.42):i==2?vec3(1.,.80,.52):vec3(1.,.88,.70);}
vec2 aim(int i,float T){float k=float(i);return C0+vec2(cos(T*(.31+.05*k)+k*2.1),.55*sin(T*(.27+.04*k)+k*1.3))*vec2(1.9,1.2);}
float beam(vec3 e,vec3 d,vec3 P,vec3 Q,float w0,float w1){vec3 b=Q-P;float L=length(b);b/=L;vec3 w=e-P;float k=dot(d,b),n=max(1.-k*k,.02),s=clamp((dot(b,w)-k*dot(d,w))/n,0.,L),t=dot(P+b*s-e,d),q=length(e+d*t-P-b*s),r=mix(w0,w1,s/L);return exp(-q*q/(r*r)*1.6)*(w0/r+.22)*(1.-.55*s/L)/sqrt(n);}
vec4 veil(vec3 e,vec3 d){float T=uTime;vec3 s=vec3(0.);for(int i=0;i<5;i++){vec2 q=aim(i,T);s+=lampCol(i)*beam(e,d,lampAt(i),vec3(q.x,F,q.y),.07,.74)*(i==4?.34:.50);}
  s+=vec3(1.,.90,.74)*beam(e,d,vec3(0.,F+6.5,1.25),vec3(C0.x,F,C0.y),.10,.62)*.40;
  s*=(.74+.52*vn(vec2(vN.x*uAsp*4.+T*.12,vN.y*5.-T*.05)))*(.85+.45*uPulse);
  return vec4(s*vec3(.86,.62,.60),clamp(dot(s,vec3(.12)),0.,.22));}` },
//NEXT
};
