/* All shaders. Shared chunks first, then one program per step of a frame:
   SIM moves the beads (transform feedback), SHADOW drops them on the floor, worlds.js paints what is behind them,
   BEAD, HALO and STAR draw them, FLOW is the liquid the pointer stirs, GLASS finishes the picture, TYPE letters the headlines. */
const H = `#version 300 es
precision highp float;precision highp int;
#define F ${FLOOR.toFixed(3)}
#define TILE ${TILE.toFixed(3)}
// the wave that runs up the beach: 0 out at sea, 1 at its highest. The sand fort and the painted water both follow it
float surf(float T){float p=fract(T/11.);return smoothstep(0.,.22,p)*(1.-smoothstep(.34,.70,p));}
// in the stadium: how far the latest ring of light has travelled from the red bead
float sent(float T){return mod(T*1.55,6.4);}
`;
const NOISE = `
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float ridge(float a,float k){return .022+.085*vn(vec2(a*2.1+k*7.,k))+.05*vn(vec2(a*6.+k*3.,k+4.))+.018*vn(vec2(a*21.,k+9.))+.006*vn(vec2(a*70.,k+2.));}
`;

const SIM_VS = H + `
layout(location=0) in vec4 aA;layout(location=1) in vec4 aC;layout(location=2) in vec4 aB;layout(location=3) in vec4 aR;layout(location=4) in vec3 aO;layout(location=5) in vec3 aV;
uniform ivec3 uK;uniform vec3 uSz,uRd;uniform float uMat[48],uPa,uPb;uniform vec3 uPal[48];
uniform float uT,uH,uTime,uDt,uAmp,uTier,uAsp,uLag,uN,uTan;uniform mat4 uVP;uniform vec3 uCr,uCu,uCf;uniform vec4 uPtr;uniform vec2 uPv;
uniform float uHop,uGlow;uniform float uRun;uniform float uWheel,uBikeS,uBikeZ,uRide,uStop[6];uniform vec3 uBikeP,uPin[6];uniform mat3 uBikeM;
out vec4 oP;out vec3 oO;out vec3 oV;out vec4 oC;out float oM;out vec3 oT;
vec3 TAIL=vec3(0.); // where a fast bead was a moment ago
void un(float w,out int c,out int g,out float s){float q=floor(w);s=w-q;int i=int(q+.5);c=i&15;g=i>>4;}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
// the storm's swell: four waves added up; xyz of a point on the water, and its height for the painted sea
vec3 swell(vec2 q,float T){vec3 p=vec3(q.x,0.,q.y);for(int i=0;i<4;i++){float f=float(i),k=.85+f*.62,a=(.235-.048*f),th=.35+f*.9-f*f*.25;vec2 d=vec2(cos(th),sin(th));float s=k*dot(d,q)*1.05+T*(1.35+.28*f)+f*1.7;p.y+=a*sin(s);p.xz-=d*a*.62*cos(s);}return p;}
float PAR; // which version of the sculpture: sand or stone, parked or at speed
// air in a wind tunnel: line ln of 108, bent around the car and unsettled behind it
vec3 air(float x,float ln,float T){float i=mod(ln,27.),k=floor(ln/27.),a=3.1416*mix(.27,1.,(i+.5)/27.),r0=.10+.42*k+.10*sin(ln*2.4),R=1.0*smoothstep(3.3,1.2,x)*smoothstep(-3.9,-1.6,x),r=sqrt(r0*r0+R*R),w=smoothstep(-1.8,-6.,x);
  vec3 q=vec3(x,F+.05+r*sin(a)*(.94+.08*cos(a*2.)),r*cos(a)*1.10);q.y+=w*.20*sin(x*2.1+T*7.+ln*1.7);q.z+=w*.20*cos(x*1.7+T*6.+ln*2.3);q.y=max(q.y,F+.03);return q;}
vec3 wheels(vec3 p,int g){if(g==1||g==2){vec2 o=vec2(g==1?-1.28:1.32,F+.69);p.xy=o+rot(-uWheel)*(p.xy-o);}else p.y+=.010*sin(uTime*11.)+.012*sin(uTime*1.7+p.x);return p;}
vec3 anim(int k,vec3 p,int g,int c,inout float z){
  float T=uTime,G=float(g);bool me=c==15;
  if(k==1){p.z+=.11*sin(p.x*1.5-T*1.25)+.04*sin(p.y*3.+T);p.y+=.04*sin(p.x*1.1+T*.85);}
  else if(k==2){float a=atan(1.2-p.z,p.x);if(a<-1.5)a+=6.2832;float s=3.9-mod(T*.85,6.4);if(!me){float q=length(p.xz-vec2(0.,1.25))-sent(T);p.y+=.2*exp(-pow((a-s)*3.6,2.))+.085*exp(-q*q*14.);}else p.y+=.05*abs(sin(T*2.4));}
  else if(k==3){ // first class: steam off the chai, a fan, students who raise a hand
    if(g==1){float s=hash1(p.x*31.+p.z*17.+p.y*7.),h=fract(T*(.16+.06*s)+s);p.y=F+1.62+h*.95;p.x+=.10*h*sin(T*1.3+s*9.+h*5.);p.z+=.05*h*cos(T+s*20.);z*=(.45+.9*h)*smoothstep(1.,.55,h)*smoothstep(0.,.12,h);}
    else if(g==2){vec2 o=vec2(-.55,-1.1);p.xz=o+rot(T*5.2)*(p.xz-o);}
    else if(g>=40){z=.150;p.y+=.012*sin(T*1.4+G)+.30*pow(max(0.,sin(T*.62+G*2.399)),26.);}if(me)p.y+=.07*abs(sin(T*2.1));}
  else if(k==4){if(g==3){float u=(p.x+3.5)/7.1,a=max(0.,F+3.55-.75*u-2.1*u*(1.-u)-p.y)/.27,w=T*4.6-p.x*3.4;p.z+=a*(.075*sin(w)+.030*sin(w*2.3+p.x*9.));p.x+=a*.050*sin(w*.8+1.);p.y+=a*.055*(.5+.5*sin(w*.55+p.x));}else if(g<3)p=wheels(p,g);}
  else if(k==17){ // the ride: road beads appear behind the bike, landmarks stand up as it reaches them
    if(g>=1000){float s=(G-1000.)/999.;z=.0135*smoothstep(s-.001,s+.006,uRide);}
    else if(g>=100){vec3 q=wheels(p,g-100)-vec3(.02,F,0.);if(me)q.y+=(1.-uBikeS)*.2;else z=uBikeZ;p=uBikeP+uBikeM*(q*uBikeS);}
    else if(g>0){float e=uStop[g-1];p=uPin[g-1]+(p-uPin[g-1])*vec3(min(e,1.),e,min(e,1.));z=.0245*min(1.,e*1.4);}
  }
  else if(k==18){if(me)p.y+=.05*abs(sin(T*1.6));}
  else if(k==21){vec3 n=vec3(0.,.497,.868);if(g==1){p.x+=.055*sin(T*1.7);p.y+=.05*sin(T*1.23+1.);}else if(g==2){p.x+=.05*sin(T*1.1+2.);p.y+=.045*cos(T*1.9);}
    else if(g>2)p-=n*.055*pow(max(0.,sin(T*2.2+G*2.1)),6.);if(me)p-=n*.06*pow(max(0.,sin(T*2.2)),6.);p.y+=.05*sin(T*.9);}
  else if(k==22){if(g==1){float a=clamp(F+3.85-p.y,0.,1.3);p.x+=.13*a*sin(T*1.5-a*2.);p.z+=.06*a*cos(T*1.2);}else if(g>1){p.x+=.11*sin(T*.45+G*1.7);p.y+=.035*sin(T*.7+G*2.3);}}
  else if(k==20){ // the tree: it sways, loses petals, and grows its gold fruits one by one as PAR goes from 0 to 1
    float a=max(0.,p.y-F-1.)*.014;
    if(g==2){float s=hash1(p.x*7.+p.z*13.);p.y=F+.03+mod(p.y-F-T*(.22+.18*s),5.2);p.x+=.30*sin(T*(.7+.5*s)+s*40.+p.y*1.6);p.z+=.20*cos(T*.6+s*20.+p.y*1.2);z*=smoothstep(5.2,4.6,p.y-F);}
    else if(g==9){float s=F+3.1-p.y;p.x+=.026*sin(T*.62+p.z*.5+1.5)+.045*s*sin(T*.8+p.x*3.);p.z+=.03*s*cos(T*.7+p.x*5.);} // roots in the air swing a little
    else if(g!=3&&g!=4){p.x+=a*sin(T*.62+p.y*.5+p.z*.5);p.z+=a*.6*cos(T*.51+p.x*.6);if((g==1||g==5||g==8)&&!me)p.y+=.010*sin(T*2.1+p.x*7.+p.z*6.);
      if(g>=10){float i=G-10.,b=smoothstep(i,i+.7,2.+25.*PAR);p.x+=.014*sin(T*1.7+i*2.);z*=b*(1.+2.4*b*(1.-b));}}}
  else if(k==23||k==24){ // the bridge. Every part has a moment when it is put in place; until then its beads drift down the canyon as a river. PAR sends the people across
    float q=5.-uTier,D=F+1.90,kind=floor(G/1000.),L=4.86,tip=q<1.?-L+clamp((q-.45)/.55,0.,1.)*(L-.15):-.15+clamp((q-2.05)/.65,0.,1.)*(L+.15);
    if(me){float hop=.045*abs(sin(T*2.4)),done=smoothstep(2.74,2.96,q);vec3 a=vec3(q<.45?mix(-5.02,-L,q/.45):tip,0.,0.);a.x=mix(a.x,0.,done);a.y=D+.10*(1.-min(1.,a.x*a.x/(L*L)))+.18+hop;p=mix(a,vec3(-5.42,D+.18+hop,.98),ease(PAR));}
    else if(kind==2.){float id=mod(G,1000.),i=floor(id*.5),head=mod(id,2.),row=floor(i/8.),col=mod(i,8.)-3.5,r1=hash1(i*7.3+1.),r2=hash1(i*3.1+5.);
      vec2 w=vec2(-5.36-.27*row+.10*(r1-.5),col*.215+.10*(r2-.5));w.y*=mix(.52,1.,smoothstep(-5.3,-5.7,w.x));float s=fract(i/64.+.31*r1/64.+T*.0125),x=mix(-7.6,7.6,s),bob=.030*abs(sin(T*5.+i*2.));
      vec2 g2=vec2(x,(mod(i,3.)-1.)*.215+.03*sin(T*.7+i));float go=ease(clamp(PAR*1.7-.7*fract(i*.618),0.,1.));vec2 h=mix(w,g2,go);float hi=.10*(1.-min(1.,h.x*h.x/(L*L)))+mix(.05*pow(max(0.,sin(T*2.1+i*1.7)),9.),bob,go);
      p=vec3(h.x,D+hi+(head>.5?.185:.075),h.y);z*=(head>.5?1.75:2.45)*mix(1.,smoothstep(0.,.025,s)*smoothstep(1.,.975,s),go);}
    else{float S=mod(G,1000.)/200.,n1=hash1(p.x*17.3+p.z*41.7+p.y*9.1),n2=hash1(p.x*5.9+p.y*23.1+p.z*71.3);
      if(kind==1.){float u=mod(abs(p.x),2.9)*1.0-.03;p.z+=.12*u*sin(T*5.-u*9.);p.y+=.05*u*cos(T*4.1-u*7.)-.10*u*u;}
      else if(kind==0.)p.x+=.006*sin(T*1.1+p.y);
      if(S>0.&&k==23){float b=ease(clamp((q-S+.24)/.24,0.,1.));if(b<1.){float u=fract(n1+T*.011),zz=mix(6.8,-30.,u);vec3 r=vec3(.55*sin(zz*.42+.8)+(n2-.5)*(1.5+.05*abs(zz)),F-1.72+.05*sin(zz*2.3+n2*6.28+T*1.7)+.05*sin(zz*.9-T*.8),zz);
        float up=b*(1.-b);z*=mix((.80+.35*n2)*smoothstep(0.,.14*(.3+n2),u)*smoothstep(1.,.72,u),1.,b);p=mix(r,p,b);p.y+=2.2*up;p.x+=1.1*up*sin(n1*6.28+T);p.z+=1.6*up*(n2-.3);}}}}
  else if(k==6){ // the fort: a wave takes the sand one apart, and it is built again; the stone one stays
    float u=fract(T/11.),s1=hash1(p.x*37.+p.z*11.+p.y*5.),s2=hash1(p.z*41.+p.y*19.),hh=clamp((p.y-F)/3.2,0.,1.),hit=.012+.17*clamp((p.z+2.9)/5.1,0.,1.);
    if(g==2){p.z+=.05*sin(T*6.-p.x*11.);p.y+=.018*sin(T*5.2-p.x*9.);}
    if(g==3){float t=(u-hit-.008*s1)*11.,v=1.6+2.3*s2*(.6+.5*PAR);z*=t>0.?1.:0.;p.y=F+.05+v*t-2.9*t*t;p.x+=(s1-.5)*1.5*t;p.z+=(.25+.9*s2)*t;z*=step(F,p.y)*(.7+.9*s1);}
    else if(!me){float c=smoothstep(hit+.030*hh,hit+.075+.055*hh+.02*s1,u)*(1.-smoothstep(.70+.17*hh,.765+.19*hh+.02*s2,u))*(1.-PAR);float dr=smoothstep(.34,.70,u);
      vec3 q=vec3(p.x*(1.22+.25*s1)+.5*(s2-.5),F+.015+.05*s1,p.z*1.1+.75+.8*s2-dr*(1.2+1.9*s2));p=mix(p,q,c);p.y+=.42*s1*sin(3.1416*c)*(1.-dr);}
    if(me){p.y+=.16*surf(T)+.025*sin(T*2.3)*surf(T);p.z+=.35*surf(T);}}
  else if(k==7){ // the ship rides the swell; the sea is beads too, with foam at the crests and spray off the bow
    vec3 a=swell(vec2(-1.3,0.),T),b=swell(vec2(1.3,0.),T),l=swell(vec2(0.,-.6),T),r=swell(vec2(0.,.6),T);float pit=atan(b.y-a.y,2.6)*.95,rol=atan(r.y-l.y,1.2)*.42,hv=(a.y+b.y+l.y+r.y)*.25;
    if(g==3){float e=length(p.xz/vec2(1.18,1.));vec3 w=swell(p.xz,T);float n=hash1(p.x*3.1+p.z*7.7);p=vec3(w.x,F+.42+w.y+.030*sin(n*40.+T*3.),w.z);z*=1.60*smoothstep(3.78,3.1,e)*(.86+.3*n);}
    else if(g==4){float n=hash1(p.x*91.+p.z*37.),m=hash1(p.z*53.+p.x*17.),t=fract(T*.55+n)*1.5,amp=.45+.75*max(0.,sin(T*1.35+1.2));vec3 o=vec3(1.75+.35*(m-.5),F+.55+b.y,(n>.5?1.:-1.)*(.10+.22*m));vec3 v=vec3(-.35+1.1*(m-.4),(1.5+1.3*m)*amp,(n>.5?1.:-1.)*(.45+.95*fract(m*7.)));p=o+v*t;p.y-=1.9*t*t;p.x-=.55*t;z*=(.55+.7*m)*smoothstep(1.5,.7,t)*step(F+.2,p.y);}
    else{if(g==2){float u=(p.x-.16)/.62;p.z+=.12*u*sin(T*9.-u*7.);p.y+=.05*u*cos(T*7.-u*6.);}vec3 c=vec3(0.,F+.78,0.),q=p-c;q.yz=rot(rol)*q.yz;q.xy=rot(pit)*q.xy;p=q+c+vec3(0.,hv*.85-.06,0.);}}
  else if(k==8){ // the station: wings follow the sun, an arm docks a new module, an astronaut floats on a tether
    float u=fract(T/12.),off=.92*(1.-smoothstep(.05,.45,u))+.92*smoothstep(.88,1.,u);
    if(g==1){float a=.62+.26*sin(T*.16+(p.x>0.?.5:0.));vec2 o=vec2(.34,0.);p.yz=o+rot(a)*(p.yz-o);}
    else if(g==3)p.x-=off;
    else if(g==5){float m=clamp((-.5-p.x)/.77,0.,1.);p.x-=off*m;p.y-=.34*(off/.92)*sin(3.1416*m);}
    else if(g==4||me){float m=me?1.:clamp((-.05-p.x)/.69,0.,1.);p+=m*vec3(.10*sin(T*.5),.09*sin(T*.37+1.),.10*cos(T*.43));}
    p.xz=rot(.10*sin(T*.13))*p.xz;p.xy=rot(.035*sin(T*.21))*p.xy;p.y+=.05*sin(T*.4);}
  else if(k==12){ // the race. PAR 0: parked on the grid, lights coming on. PAR 1: flat out, and the other cars' 5,400 beads are requests: all 5,400 of them cross the 13 units in 0.54 s, which makes 10,000 a second
    float h1=hash1(p.x*37.1+p.y*91.7+p.z*17.3),h2=hash1(p.x*11.3+p.y*47.9+p.z*83.1),h3=hash1(p.x*71.9+p.y*23.3+p.z*7.7);
    if(g>=1000){float m=ease(clamp(PAR*1.7-.7*h1,0.,1.));z*=1.45;if(m>0.){float id=G-1000.,ln=mod(id,108.),x=6.5-mod((floor(id/108.)+.8*h1)*.26+T*24.0741,13.);vec3 q=air(x,ln,T);TAIL=m*(air(x+.10+.52*h3,ln,T)-q);p=mix(p,q,m);z=mix(z,.0095+.0085*h3,m);}}
    else if(g==5){p.x-=60.*PAR*PAR;z*=.95;}
    else if(g>=20){float t=mod(T,9.);z*=1.7*step(G-19.4,t)*step(t,6.4)*(1.-smoothstep(0.,.12,PAR));}
    else if(g==6){float t=fract(T*1.9+h1),q=t*.62;vec3 v=vec3(-7.-5.*h2,.7+2.1*h3,(p.z-.5)*2.6);p=vec3(-1.5,F+.07,(h2-.5)*.7)+v*q;p.y-=2.6*q*q;TAIL=-(v-vec3(0.,5.2*q,0.))*.030;z*=(.22+.4*h3)*(1.-t)*smoothstep(.6,1.,PAR)*step(F,p.y)*step(.45,sin(T*2.1)*.5+.5+h3*.3);}
    else{if(g==1||g==2){vec2 o=vec2(g==1?1.65:-1.65,F+(g==1?.36:.385));p.xy=o+rot(-uRun*.9)*(p.xy-o);}
      else p.y+=(.0025*sin(T*71.)+.0018*sin(T*53.+p.x))*(1.-PAR)+PAR*(.012*sin(T*31.+p.x*1.7)+.008*sin(T*47.));}
    p.z+=PAR*.05*sin(T*.9)*(g>=1000?0.:1.);}
  else if(k==13){if(me)p.y+=.07*abs(sin(T*1.7));}
  return p;
}
float hash1(float n){return fract(sin(n*12.9898)*43758.5453);}
float ease(float t){return t*t*t*(t*(t*6.-15.)+10.);}
void main(){
  float od=float(gl_VertexID)/uN,D=.9,del=od*.78+aR.x*.22;
  float h=ease(clamp(uH*(1.+D)-D*del,0.,1.)),t=ease(clamp(uT*(1.+D)-D*del,0.,1.));
  int ca,cc,cb,ga,gc,gb;float sa,sc,sb;un(aA.w,ca,ga,sa);un(aC.w,cc,gc,sc);un(aB.w,cb,gb,sb);
  bool me=ca==15;bool ride=uK.x==4&&uK.z==17&&gb>=100&&gb<1000;if(me){h=ease(clamp(uH,0.,1.));t=ease(clamp(uT,0.,1.));}
  float za=me?uRd.x:uSz.x,zc=me?uRd.y:uSz.y,zb=me?uRd.z:uSz.z;
  PAR=uPa;vec3 a=anim(uK.x,aA.xyz,ga,ca,za),p=a,ta=TAIL;TAIL=vec3(0.);
  if(ride){t=uT>0.?1.:0.;h=0.;} // the small bike is the big one, shrinking
  if(uK.x==23&&ga>=2000&&ga<4000)h=0.;if(uH>0.)p=mix(a,anim(uK.y,aC.xyz,gc,cc,zc),h);
  PAR=uPb;vec3 b=p;if(uT>0.)b=anim(uK.z,aB.xyz,gb,cb,zb);oT=uT>0.?mix(ta,TAIL,t):ta;
  if(me){float k=uHop*(uK.x==17||uK.z==17?.2:1.);p.y+=k;b.y+=k;} // with the sound on, the red bead hops on the beat
  float mid=max(h*(1.-h)*uAmp*1.6,t*(1.-t)*4.*uAmp);bool small=ride||(uK.x==17&&ga>=100&&ga<1000);
  // in flight the beads travel as ribbons: neighbours share a path, a few stray
  float ph=od*9.+aR.x*.5;vec3 sw=vec3(sin(p.y*1.3+ph+uTime*.4),.55+cos(p.x*1.1+ph*.8),sin(p.x*.8+p.y*.9+ph*1.3));
  p=mix(p,b,t);if(!me){p+=sw*mid*(.34+.5*aR.w*aR.w*aR.w);p.xz=rot(mid*.55*(od-.35))*p.xz;}else p+=vec3(0.,.55,.5)*mid;
  float z=mix(mix(za,zc,h),zb,t)*(me?1.:(.88+.24*aR.y)*(1.-.28*min(mid,1.)));
  // what the pointer and the scrolling do to it
  vec4 q=uVP*vec4(p+aO,1.);vec2 d=q.xy/max(q.w,.01)-uPtr.xy;d.x*=uAsp;float l=length(d),f=exp(-l*l/(uPtr.w*uPtr.w))*uPtr.z*(me?.25:1.);
  vec2 dir=d/max(l,.02);float k=q.w*uTan;
  vec3 acc=(uCr*(dir.x*f*22.+uPv.x*f*30.)+uCu*(dir.y*f*22.+uPv.y*f*30.)-uCf*f*16.*(aR.z-.2))*k;
  acc.y+=uLag*(.3+aR.w)*(me?.4:1.)*k*.38;if(small)acc*=.08;
  acc+=-aO*58.-aV*8.5;
  vec3 v=aV+acc*uDt,o=aO+v*uDt;if(uDt<=0.||dot(o,o)>40.){o=vec3(0.);v=vec3(0.);}
  oO=o;oV=v;oP=vec4(p+o,z);
  vec3 A=mix(uPal[ca],uPal[16+cc],h);oC=vec4(mix(A,uPal[32+cb],t),mix(mix(sa,sc,h),sb,t)+(me?2.:0.));
  oM=me?-uGlow*.30:mix(uMat[ca],uMat[32+cb],t);
  if(!me&&(uK.x==7&&ga==3||uK.z==7&&gb==3)){float k=mix(uK.x==7&&ga==3?1.:0.,uK.z==7&&gb==3?1.:0.,t),y=(p.y-F-.42)/.62,n=hash1(float(gl_VertexID)*.37);vec3 w=mix(vec3(.012,.085,.115),vec3(.05,.30,.34),smoothstep(-.7,.55,y));w=mix(w,vec3(.62,.86,.84),smoothstep(.52,.98,y+.35*(n-.5)));w=mix(w,vec3(.93,.98,.97),smoothstep(.95,1.25,y+.4*(n-.5)));oC.rgb=mix(oC.rgb,w,k);oC.a=mix(oC.a,.94,k);}
  if(!me){bool B_=uT>=.5;int k=B_?uK.z:uK.x,g=B_?gb:ga;float s=0.; // 6 anything close-packed, 8 petals and fruit, 10 foliage; added to the shade for FILL to read
    if(k==20)s=g==4?6.:g==1||g>=10?8.:g==8?10.:0.;else if(k==23||k==24){float q=5.-uTier;if((g<1000||g>=3000&&g<4000)&&(k==24||q>=mod(float(g),1000.)/200.-.002))s=6.;}
    oC.a=min(oC.a,.99)+s;}
  if(!me&&uK.x==6&&ga==3)oM=0.;
  if(!me&&(uK.x==2||uK.z==2)){float w=uK.x==2?(uK.z==2?1.:1.-t):t,q=length(p.xz-vec2(0.,1.25))-sent(uTime),i=float(gl_VertexID),fl=step(.9982,hash1(i*.713+floor(uTime*5.)*3.1));oC.rgb*=mix(1.,.64+.72*exp(-q*q*9.)+.42*exp(-max(-q,0.)*1.5)*step(q,0.)+5.*fl,w);oM=mix(oM,min(oM,-.5*fl),w);} // the ring lights up each row as it passes, and here and there a camera flashes
}`.replace('vec3 anim(', 'float hash1(float n);float ease(float t);\nvec3 anim(');
const NULL_FS = H + `out vec4 o;void main(){o=vec4(0.);}`;

const SHADOW_VS = H + `layout(location=0) in vec4 aP;uniform vec3 uL;uniform float uS,uRes;out float vA;
void main(){float h=max(aP.y-F,0.);vec2 q=aP.xz-uL.xz*h/uL.y;float R=aP.w*1.7+.035+h*.085;vA=min(.85,1.15*aP.w*aP.w/(R*R));gl_Position=vec4(q/uS,0.,1.);gl_PointSize=max(1.5,R*uRes/uS*1.35);}`;
const SHADOW_FS = H + `in float vA;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=vA*(1.-r)*(1.-r);o=vec4(a);}`;

const QUAD_VS = H + `out vec2 vN;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vN=p;gl_Position=vec4(p,0.,1.);}`;

const BEAD_VS = H + `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;layout(location=2) in float aM;uniform mat4 uVP;uniform float uPx,uFlip,uMax,uRip,uTime;uniform vec2 uRefl;out vec3 vC;out float vS,vR,vA,vM;
void main(){vec3 p=aP.xyz;vA=1.;if(uFlip>.5){float h=p.y-F;vA=uRefl.x*exp(-h*uRefl.y);p.x+=uRip*sin(h*8.-uTime*2.3+p.z*2.)*(.25+h*.22);p.y=2.*F-p.y;if(h<0.)vA=0.;}
gl_Position=uVP*vec4(p,1.);float s=2.*aP.w*uPx/max(gl_Position.w,.1);gl_PointSize=min(max(s+1.,1.5),uMax);if(aP.w<.002||vA<.045)gl_Position=vec4(2.,2.,2.,1.);
float f=aC.a;if(f>3.5)f=fract(f);vC=aC.rgb;vR=step(1.5,f);vS=vR>.5?1.:f;vM=aM;}`;

// what fills a thing out: a flat, darker disc under each bead of a petal or a tower, so there are no gaps to see through; and the clumps of foliage on the big tree
const FILL_VS = H + `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;uniform float uPx,uMax,uFill;out vec3 vC;out float vS;flat out int vK;flat out float vI;
void main(){float f=aC.a;int k=int(floor((f-4.)*.5));vK=k;vS=fract(f);vC=aC.rgb;vI=float(gl_VertexID);float R=aP.w*(k==1?1.62:k==2?1.85:14.)*uFill;
  vec4 q=uVP*vec4(aP.xyz,1.);float w=max(q.w,.2);q.z=(1.00167-.20017/(w+(k==3?.17:.045)))*q.w;gl_Position=q;gl_PointSize=min(2.*R*uPx/w+1.,uMax);if(f<3.5||aP.w<.002||uFill<.03)gl_Position=vec4(2.,2.,2.,1.);}`;
const FILL_FS = H + NOISE + `in vec3 vC;in float vS;flat in int vK;flat in float vI;out vec4 o;uniform vec3 uL,uFlo,uKey;uniform float uAmb;
void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r2=dot(p,p);vec3 amb=mix(uFlo,vec3(1.),.45)*.50*uAmb;
  if(vK<3){float r=sqrt(r2),al=clamp((1.-r)/max(fwidth(r),1e-3)+.15,0.,1.);if(al<.02)discard;vec3 n=normalize(vec3(p*.55,1.));float d=smoothstep(-.3,1.,dot(n,uL));
    o=vec4(vC*(vK==1?.52:.86)*(amb+uKey*d*.66*mix(.35,1.,vS)),al);return;}
  float a=atan(p.y,p.x),ed=.80+.13*sin(a*5.+vI*1.7)+.09*sin(a*9.-vI*2.3);if(r2>ed*ed)discard;
  vec2 g=p*7.4+vec2(sin(vI),cos(vI*1.3));float row=floor(g.y/.866+.5),odd=.5*mod(row,2.);vec2 id=vec2(floor(g.x-odd+.5)+odd,row*.866);float h=hash(id*7.1+vI),h2=hash(id*3.7+vI+5.);vec2 f=(g-id-(vec2(h2,hash(id+9.+vI))-.5)*.16)/(.38+.10*h2);float q=dot(f,f);
  if(r2>ed*ed*.62&&(h<.30||q>1.))discard;vec3 np=vec3(p,sqrt(max(0.,1.-r2))),c;float lit=mix(.38,1.25,smoothstep(-.55,.95,dot(np,uL)))*mix(.60,1.08,vS);
  if(q>1.||h<.10)c=vC*.15;else{vec3 n=vec3(f,sqrt(1.-q));float d=smoothstep(-.3,1.,dot(n,uL)),sp=pow(max(dot(n,normalize(uL+vec3(0.,0.,1.))),0.),40.);vec3 k=h>.93?vec3(.93,.62,.22):vC*mix(.66,1.50,h2);c=k*(amb+uKey*d*.84)+uKey*sp*.34;}
  o=vec4(c*lit,1.);}`;

// the big tree's bark: ribbons that always face the camera, shaded as if they were round. uGrow lets them grow out from the ground
const WOOD_VS = H + `layout(location=0) in vec4 aP;layout(location=1) in vec4 aT;layout(location=2) in vec4 aL;uniform mat4 uVP;uniform vec3 uE;uniform float uTime,uFlip;uniform vec2 uRefl;out vec3 vS,vV;out vec4 vL;out float vU,vR,vA;
void main(){vec3 p=aP.xyz;float T=uTime,a=max(0.,p.y-F-1.)*.014,s=F+3.1-p.y; // the same sway as the beads on it
  if(aL.w>.5){p.x+=.026*sin(T*.62+p.z*.5+1.5)+.045*s*sin(T*.8+p.x*3.);p.z+=.03*s*cos(T*.7+p.x*5.);}else{p.x+=a*sin(T*.62+p.y*.5+p.z*.5);p.z+=a*.6*cos(T*.51+p.x*.6);}
  vA=1.;vec3 t=aT.xyz;if(uFlip>.5){vA=uRefl.x*exp(-(p.y-F)*uRefl.y);p.y=2.*F-p.y;t.y=-t.y;}
  vec3 v=normalize(uE-p),x=cross(t,v);float m=length(x);x=m>1e-3?x/m:vec3(1.,0.,0.);vS=x;vV=v;vU=aT.w;vR=aP.w;vL=aL;gl_Position=uVP*vec4(p+x*aT.w*aP.w,1.);}`;
const WOOD_FS = H + NOISE + `in vec3 vS,vV;in vec4 vL;in float vU,vR,vA;out vec4 o;uniform vec3 uL,uFlo,uKey;uniform float uAmb,uGrow;
void main(){if(vL.z>uGrow)discard;float u=clamp(vU,-1.,1.);vec3 n=normalize(vS*u+vV*sqrt(max(0.,1.-u*u)));float a=asin(u)*vR,k=vL.y*7.3,w=a+.05*vn(vec2(vL.x*2.3,k));
  float g=vn(vec2(w*34.+k,vL.x*2.4)),g2=vn(vec2(w*82.+k*2.,vL.x*7.)),d=smoothstep(-.35,1.,dot(n,uL)+(g-.5)*.55+(g2-.5)*.35);
  vec3 c=mix(vec3(.30,.185,.115),vec3(.80,.625,.440),clamp(.15+.75*g+.30*(g2-.4),0.,1.));c*=(mix(uFlo,vec3(1.),.5)*.40*uAmb+uKey*d*.82)*(.70+.30*sqrt(max(0.,1.-u*u)));
  c+=vec3(.95,.55,.25)*.35*smoothstep(.05,.0,uGrow-vL.z)*step(uGrow,1.);o=vec4(c,vA);}`;
const BEAD_FS = H + `in vec3 vC;in float vS,vR,vA,vM;out vec4 o;uniform vec3 uL,uTop,uHor,uFlo,uKey,uRim,uRimD;uniform float uFlip,uAmb;
vec3 env(vec3 r){float y=r.y;vec3 c=y>0.?mix(uHor,uTop,smoothstep(0.,.8,y)):mix(uHor*.72,uFlo*.42,smoothstep(0.,.55,-y));
  float b=smoothstep(.80,.90,dot(r,uL))+.55*smoothstep(.86,.95,dot(r,normalize(vec3(.75,.35,.55))));return c+b*uKey*.95;}
void main(){
  vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r2=dot(p,p),r=sqrt(r2),aa=fwidth(r)*1.1;float al=clamp((1.-r)/max(aa,1e-3)+.15,0.,1.);if(al<=.02)discard;
  float z=sqrt(max(0.,1.-r2));vec3 n=vec3(p.x,uFlip>.5?-p.y:p.y,z);
  float nl=dot(n,uL),dif=smoothstep(-.3,1.,nl),fr=pow(1.-z,3.);
  vec3 amb=mix(mix(uFlo,vec3(1.),.22),mix(uHor,vec3(1.),.74),n.y*.5+.5);
  float ao=mix(.42,1.,vS);
  vec3 c=vC*(amb*.60*uAmb+uKey*dif*.72*mix(.4,1.,vS))*mix(uFlo*.62+.05,vec3(1.),smoothstep(0.,.62,vS));
  vec3 h=normalize(uL+vec3(0.,0.,1.));float sp=pow(max(dot(n,h),0.),vR>.5?180.:46.);
  vec3 rf=reflect(vec3(0.,0.,-1.),n);
  c+=uKey*sp*(vR>.5?1.1:.42*vS);
  c+=(uHor*.5+uTop*.25)*fr*.5*ao;
  if(vR>.5){c=vC*(.34+.72*dif)+env(rf)*(.05+.5*pow(1.-z,2.5))+uKey*sp;}
  if(vM>.01){vec3 m=env(rf);float g=dot(m,vec3(.3,.55,.15));m=mix(m,vec3(g*1.08,g*1.1,g*1.14),.62);m=(m*.55+vec3(.5,.52,.56)*dif)*mix(uFlo*.30+.16,vec3(1.35),smoothstep(0.,.85,vS));c=mix(c,m+uKey*sp*.6*vS,min(vM,1.));if(vM>1.){vec3 e2=env(rf),b2=vC*(.20+.62*dif)*mix(.45,1.1,vS)+vC*e2*(.55+.75*fr)*mix(.35,1.,vS)+mix(vC,vec3(1.),.45)*uKey*sp*1.1*vS;c=mix(c,b2,vM-1.);}}
  c+=uRim*pow(1.-z,1.7)*smoothstep(-.35,.75,dot(n.xy,uRimD.xy)+.25)*mix(.45,1.,vS);if(vM<0.)c=mix(c,vC*(1.15+.5*z)+.10,min(1.,-vM));
  o=vec4(c,al*vA);
}`;

// a soft light around every bead that glows
const HALO_VS = H + `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;layout(location=2) in float aM;uniform mat4 uVP;uniform float uPx,uMax,uTime,uFlip,uPulse;out vec3 vC;
void main(){vec3 p=aP.xyz;float k=max(0.,-aM)*(1.+.7*uPulse);if(uFlip>.5){k*=.5*exp(-(p.y-F)*.35);p.y=2.*F-p.y;}gl_Position=uVP*vec4(p,1.);float id=float(gl_VertexID),tw=.86+.14*sin(uTime*(2.+fract(id*.37)*3.)+id);gl_PointSize=min(aP.w*uPx*15./max(gl_Position.w,.1),uMax);if(k<.02||aP.w<.002)gl_Position=vec4(2.,2.,2.,1.);vC=aC.rgb*k*tw;}`;
const HALO_FS = H + `in vec3 vC;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float g=1.-r;o=vec4(vC*(g*g*g*.42+g*g*g*g*g*g*.55),0.);}`;

// anything fast enough leaves a streak of light behind it: one thin quad per bead
const STREAK_VS = H + `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;layout(location=2) in float aM;layout(location=3) in vec3 aT;uniform mat4 uVP;uniform vec2 uHalf;uniform float uPx;out vec3 vC;out vec2 vQ;
void main(){vec4 a=uVP*vec4(aP.xyz,1.),b=uVP*vec4(aP.xyz+aT,1.);vec2 p=a.xy/a.w*uHalf,q=b.xy/b.w*uHalf,d=q-p;float l=length(d);vQ=vec2(0.);vC=vec3(0.);if(l<2.||a.w<.2||b.w<.2||aP.w<.0015){gl_Position=vec4(2.,2.,2.,1.);return;}
d/=l;float u=float(gl_VertexID&1),s=float(gl_VertexID>>1)*2.-1.,w=max(1.3,aP.w*uPx/a.w*1.15);vec2 r=mix(p-d*w*.6,q,u)+vec2(-d.y,d.x)*s*w;float W=mix(a.w,b.w,u);gl_Position=vec4(r/uHalf*W,mix(a.z,b.z,u),W);vQ=vec2(u,s);vC=aC.rgb*(aM<0.?.62:.40);}`;
const STREAK_FS = H + `in vec3 vC;in vec2 vQ;out vec4 o;void main(){float k=pow(1.-vQ.x,1.5)*exp(-vQ.y*vQ.y*3.2);o=vec4(vC*k,0.);}`;

const STAR_VS = H + NOISE + `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;uniform vec3 uE;uniform float uDpr,uTime,uFlip,uMax,uHv;uniform sampler2D uPano;out vec3 vC;out float vI,vB;
void main(){vec3 d=normalize(aP.xyz);float a=atan(d.x,-d.z),me=step(1.5,aC.a),id=float(gl_VertexID);
float m=pow(fract(sin(id*78.233)*43758.5453),9.),tw=.72+.28*sin(uTime*(1.+2.*fract(id*.618))+id);
float hide=mix(smoothstep(.10,.16,d.y),textureLod(uPano,vec2(a/2.6+.5,(1.26-asin(clamp(d.y,-1.,1.)))/1.30),0.).a,uHv);if(me>.5)hide=1.; // mountains hide the stars behind them
vI=hide*(me>.5?1.:(.30+.85*m)*tw);float s=me>.5?84.:2.0+m*9.;vB=me;
vec3 p=uE+d*60.;if(uFlip>.5){d.y=-d.y;d.x+=.0035*sin(uTime*1.7+d.y*160.+id);p=uE+d*60.;vI*=.6;s*=.9;}
gl_Position=uVP*vec4(p,1.);gl_PointSize=min(s*uDpr,uMax);if(vI<.01)gl_Position=vec4(2.,2.,2.,1.);
vC=me>.5?vec3(1.,.30,.17):mix(vec3(.78,.87,1.),vec3(1.,.86,.70),fract(id*.377));}`;
const STAR_FS = H + `in vec3 vC;in float vI,vB;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float g=vB>.5?smoothstep(.17,.10,r)*1.1+.32*pow(1.-r,3.5)+.4*pow(1.-r,14.):pow(1.-r,2.2)*1.5;
if(vB>.5){float x=max(0.,1.-abs(p.x)*22.)*pow(1.-abs(p.y),4.)+max(0.,1.-abs(p.y)*22.)*pow(1.-abs(p.x),4.);g+=x*.5;}
o=vec4(vC*g*vI+(vB>.5?vec3(1.,.8,.7)*smoothstep(.12,.0,r)*.7:vec3(0.)),1.);}`;

// sunbeams, broken by whatever stands in front of the sun; drawn at a quarter of the size, since they are soft
const BEAM_FS = H + NOISE + `in vec2 vN;out vec4 o;uniform sampler2D uS;uniform vec2 uSun;uniform float uTime;
void main(){vec2 uv=vN*.5+.5,st=(uSun-uv)/16.,q=uv+st*hash(gl_FragCoord.xy+fract(uTime)*37.);vec3 g=vec3(0.);float w=1.;for(int i=0;i<16;i++){vec3 s=textureLod(uS,q,3.).rgb;g+=s*smoothstep(.74,.98,dot(s,vec3(.5,.45,.05)))*w;w*=.92;q+=st;}o=vec4(g*.0625,1.);}`;

const GLASS_FS = H + NOISE + `in vec2 vN;out vec4 o;uniform sampler2D uS,uFl,uBeam;uniform vec2 uRes;uniform float uD,uTime,uVig,uDof,uFoc;uniform vec3 uBlob[3],uRay;uniform vec4 uBox,uBp,uBar,uTb,uTc;uniform vec3 uTint;uniform vec2 uInk;
float rb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float map(vec2 p){float d=1e5;if(uBp.y>.002)d=rb(p-uBox.xy,uBox.zw,uBp.x);for(int i=0;i<3;i++)if(uBlob[i].z>1.)d=smin(d,length(p-uBlob[i].xy)-uBlob[i].z,54.*uD);return d;}
vec2 ctr(vec2 p){vec2 s=vec2(0.);float w=0.;for(int i=0;i<3;i++)if(uBlob[i].z>1.){vec2 q=p-uBlob[i].xy;float k=exp(-dot(q,q)/(uBlob[i].z*uBlob[i].z)*1.6)+1e-6;s+=uBlob[i].xy*k;w+=k;}return w>0.?s/w:p;}
vec3 soft(vec2 u,float l){vec2 s=exp2(l)/uRes*.75;vec3 c=textureLod(uS,u,l).rgb*2.;c+=textureLod(uS,u+s*vec2(1.,.4),l).rgb+textureLod(uS,u+s*vec2(-.4,1.),l).rgb+textureLod(uS,u+s*vec2(-1.,-.4),l).rgb+textureLod(uS,u+s*vec2(.4,-1.),l).rgb;return c/6.;}
void main(){
  vec2 p=gl_FragCoord.xy,uv=p/uRes,fl=texture(uFl,uv).xy;vec3 c;if(dot(fl,fl)>1e-6){vec2 q=uv-fl*.050;c=vec3(textureLod(uS,q-fl*.005,0.).r,textureLod(uS,q,0.).g,textureLod(uS,q+fl*.005,0.).b);}else c=textureLod(uS,uv,0.).rgb;
  if(uDof>.01){float k=uDof*smoothstep(.13,.60,abs(uv.y-uFoc));if(k>.01)c=mix(c,soft(uv,k*3.6),smoothstep(0.,.22,k));} // a lens close to a small model: only a band is sharp
  if(uRay.z>.002){vec3 g=textureLod(uBeam,uv,0.).rgb*uRay.z;c+=g*(1.-min(c,1.))*1.1;} // sunbeams
  if(uTc.a>.004){vec2 q=max(abs(p-uTb.xy)-uTb.zw,0.)/(uD*vec2(150.,110.));c=mix(c,uTc.rgb,uTc.a*exp(-dot(q,q)*1.6));} // a soft shade behind the words
  if(uBp.y>.002||uBlob[0].z>1.){
    float d=map(p);
    if(d>0.)c*=1.-.15*exp(-d/(15.*uD))*smoothstep(0.,1.,max(uBp.y,uBlob[0].z/(34.*uD)));
    if(d<1.){
      vec2 e=vec2(1.5*uD,0.),g=vec2(map(p+e.xy)-map(p-e.xy),map(p+e.yx)-map(p-e.yx));g/=max(length(g),1e-4);
      float pn=uBp.y>.002?uBp.y*smoothstep(10.*uD,-10.*uD,rb(p-uBox.xy,uBox.zw,uBp.x)):0.;
      float bz=mix(30.,24.,pn)*uD,t=clamp(1.+d/bz,0.,1.),h=t*t*t;
      vec2 of=-g*h*mix(30.,58.,pn)*uD-(1.-pn)*(p-ctr(p))*.26*(1.-h);
      float l=pn*4.4*(1.-h*.55);vec3 q;
      if(pn>.02)q=soft((p+of)/uRes,l);
      else q=vec3(textureLod(uS,(p+of*.965)/uRes,0.).r,textureLod(uS,(p+of)/uRes,0.).g,textureLod(uS,(p+of*1.035)/uRes,0.).b);
      q=mix(q,uTint,pn*uBp.z);
      float rim=smoothstep(1.-3.2*uD/bz,1.,t),s=dot(g,normalize(vec2(-.55,.83)));
      q+=rim*(.42*pow(max(s,0.),2.5)+.22*pow(max(-s,0.),3.)+.05)+h*.05+.035*pn*max(0.,(p.y-uBox.y)/max(uBox.w,1.));
      c=mix(c,q,clamp(.5-d,0.,1.));
    }
  }
  if(uBar.w>.001){float n=(uRes.y-gl_FragCoord.y)/uD;c=mix(c,uBar.rgb,uBar.w*(1.-smoothstep(34.,96.,n)));} // haze behind the nav
  if(uVig>.3)c=mix(c,vec3(.012,.030,.080),.66*smoothstep(.66,.10,uv.y));
  if(uInk.x>.0005){ // ink runs in from the edges of the paper until everything is dark; then it draws back, and the stars are out
    vec2 q=vN*vec2(uRes.x/uRes.y,1.);float r=length(q)/length(vec2(uRes.x/uRes.y,1.)),n=fbm(q*1.7+1.1*fbm(q*2.3+4.)+vec2(0.,uTime*.02)),t=uInk.x*1.60-(1.-r)*.86-n*.66+min(1.,uInk.x*7.)*smoothstep(130.,10.,(uRes.y-gl_FragCoord.y)/uD),m=smoothstep(0.,.050,t),w=smoothstep(-.15,.02,t)*(1.-m);
    c=mix(c,c*vec3(.58,.58,.64),w*(1.-uInk.y)*(.45+.9*fbm(q*9.)));c=mix(c,vec3(.010,.014,.036)+vec3(.014,.020,.040)*fbm(q*2.4+uTime*.05),m);}

  vec2 v=vN*.5;c*=1.-uVig*dot(v,v);
  o=vec4(c+(hash(p+fract(uTime*.7)*97.)-.5)*.016,1.);
}`;

// the liquid the pointer stirs: a small field of velocities that drifts, spreads and calms down
const FLOW_FS = H + `in vec2 vN;out vec4 o;uniform sampler2D uS;uniform vec2 uM,uV;uniform float uAsp,uKeep,uOn;
void main(){vec2 u=vN*.5+.5,v=texture(uS,u).xy;vec2 e=1./vec2(textureSize(uS,0));vec2 b=u-v*.020;vec4 q=texture(uS,b)*.52+.12*(texture(uS,b+vec2(e.x,0.))+texture(uS,b-vec2(e.x,0.))+texture(uS,b+vec2(0.,e.y))+texture(uS,b-vec2(0.,e.y)));
  q.xy*=uKeep;vec2 c=u-uM;c.x*=uAsp;float f=exp(-dot(c,c)*150.)*uOn;q.xy+=(uV-q.xy)*f*.55;o=q;}`;

// headlines. A word is drawn once by the browser, blurred at three sizes into a height map, then lit in the material of its world
const TYPEMAP_FS = H + `in vec2 vN;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uEm;
float bl(vec2 u,float r){float l=max(0.,log2(r*.20)),s=0.,w=0.;for(int i=0;i<72;i++){float k=(float(i)+.5)/72.,q=sqrt(k)*r,a=float(i)*2.39996,g=exp(-k*2.2);s+=g*textureLod(uT,u+vec2(cos(a),sin(a))*q*uPx,l).r;w+=g;}return s/w;}
void main(){vec2 u=vec2(vN.x*.5+.5,vN.y*.5+.5);o=vec4(textureLod(uT,u,0.).r,bl(u,max(2.,uEm*.045)),bl(u,max(3.,uEm*.12)),bl(u,uEm*.46));}`;
const TYPE_VS = H + `uniform vec4 uQ;out vec2 vU;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vU=c;gl_Position=vec4(mix(uQ.xy,uQ.zw,c),0.,1.);}`;
const TYPE_FS = H + NOISE + `in vec2 vU;out vec4 o;uniform sampler2D uT,uS,uFl;uniform vec2 uWH,uRes;uniform float uD,uEm,uTime,uR,uX,uPulse;uniform int uK;uniform vec3 uA,uB,uC,uL;uniform vec4 uSd;uniform vec3 uPt;
vec4 T(vec2 p){return texture(uT,p/uWH);}
void main(){
  vec2 suv=gl_FragCoord.xy/uRes,fl=texture(uFl,suv).xy,p=vU*uWH;
  // they arrive as a liquid front from the left, and the pointer drags them like thick paint
  float w=vU.x*.60+vU.y*.14+vn(p/uEm*1.6)*.24,f=uR*1.42-w,in_=smoothstep(0.,.30,f);
  if(uK!=2&&uK!=3&&uK!=4){float m=1.-smoothstep(0.,.42,f);p.y-=m*uEm*.42;p.x+=m*uEm*.16*sin(p.y/uEm*5.+uTime*5.);}
  p-=vec2(fl.x,-fl.y)*uRes/uD*.085;p.y+=uX*uEm*.18;
  vec4 t=T(p);float e=uEm*.020;
  vec2 g1=vec2(T(p+vec2(e,0.)).g-T(p-vec2(e,0.)).g,T(p-vec2(0.,e)).g-T(p+vec2(0.,e)).g),g2=vec2(T(p+vec2(e*3.,0.)).b-T(p-vec2(e*3.,0.)).b,T(p-vec2(0.,e*3.)).b-T(p+vec2(0.,e*3.)).b);
  vec3 n=normalize(vec3(-g1*1.15-g2*1.05,.62));vec2 pd=(uPt.xy-gl_FragCoord.xy/uD);vec3 pl=normalize(vec3(pd,120.));float pk=uPt.z*exp(-dot(pd,pd)/42000.);
  float df=clamp(dot(n,uL)*.62+.38,0.,1.),sp=pow(max(dot(n,normalize(uL+vec3(0.,0.,1.))),0.),42.),ps=pow(max(dot(n,normalize(pl+vec3(0.,0.,1.))),0.),30.)*pk,fr=1.-n.z;
  vec3 ev=textureLod(uS,clamp(suv+n.xy*vec2(.13,.20),0.,1.),4.).rgb,c=uA,add=vec3(0.);float a=t.r*in_,edge=exp(-pow((f-.12)/.10,2.));
  if(uK==0){float up=smoothstep(.10,.55,n.y),lo=smoothstep(.10,.55,-n.y);c=uA*(.80+.42*df)+ev*fr*.42+uB*up*.34-uA*lo*.25+(sp*.55+ps)*mix(uB,vec3(1.),.5);add=uB*edge*t.g*.9;} // lacquer
  else if(uK==1){ // metal: dark, mid and bright tones of one alloy, reflecting the room
    float band=.5+.5*sin((n.y*5.5+n.x*2.4)+p.x/uEm*.42-p.y/uEm*.9+uTime*.30),lu=dot(ev,vec3(.42,.42,.16)),s=.10+lu*.70+band*.46*(.45+.55*df)+df*.30+(vn(vec2(p.x*.05,p.y*2.6))-.5)*.06;
    c=mix(uA,uB,smoothstep(.12,.62,s));c=mix(c,uC,smoothstep(.60,1.02,s+sp*.55+ps*.9));c+=uC*fr*fr*.35;add=uC*edge*t.g*1.1;}
  else if(uK==2){ // chalk
    float gr=.55*vn(p*.95)+.45*vn(p*2.3),st=vn(vec2(p.x*.05+p.y*.03,p.y*.7));f=uR*1.30-vU.x*.86-vU.y*.18+(hash(floor(p*.7))-.5)*.05;in_=smoothstep(0.,.05,f);
    a=smoothstep(.36,.74,t.r*.50+t.g*.42+(gr-.5)*.95+(st-.5)*.18)*in_*.96;c=uA*(.88+.16*gr);float dust=t.a*.16*vn(p*.045+3.)*in_;a=max(a,dust);}
  else if(uK==3){ // a loaded brush: ink soaks outward, streaks where the bristles run dry
    float wet=smoothstep(0.,1.,uR*1.5-vU.x*.62-vU.y*.12),fb=vn(p*.16)*.5+vn(p*.42)*.32+vn(p*1.1)*.18,m=mix(t.a*1.5,mix(t.b,t.g,.72),wet);
    float dry=smoothstep(.40,.86,vn(vec2(p.x*.018+p.y*.012,p.y*.42-p.x*.10))*.62+vn(p*.9)*.38);a=smoothstep(.44,.60,m+(fb-.5)*.30)*smoothstep(0.,.35,wet);a*=1.-.46*dry*smoothstep(.30,.75,vU.x+.2*fb);
    c=uA*(1.+.9*(fb-.35))+vec3(.02,.03,.05)*fb;a=max(a,smoothstep(.10,.55,t.b+(fb-.5)*.4)*.13*wet);}
  else if(uK==4){ // neon: a bright tube, its colour in the air around it, and an unsteady start
    float x=vU.x*6.+.4*vU.y,i=floor(x),k=floor(uR*40.),on=mix(1.,mix(step(.55,hash(vec2(k,i))),step(.55,hash(vec2(k,i+1.))),smoothstep(.2,.8,x-i))*step(.06,uR),1.-smoothstep(.46,.54,uR)),fk=.965+.035*sin(uTime*47.)*step(.985,hash(vec2(floor(uTime*9.),2.)));on*=fk*(.92+.34*uPulse);
    a=t.r;c=mix(uA*1.05,vec3(1.,.97,.95),smoothstep(.50,.95,t.g))*mix(.16,1.,on);add=(uA*(t.b*.55+pow(t.a,1.15)*1.25)*(1.-.75*t.r)+uB*pow(t.a,2.)*.5)*on;}
  else if(uK==5){ // ice: clear in the middle, snow along the top edges
    vec3 rf=textureLod(uS,clamp(suv-n.xy*vec2(.05,.08),0.,1.),1.8).rgb;float up=smoothstep(.02,.34,n.y);c=mix(rf*vec3(.72,.84,1.)*.55+vec3(.46,.56,.68)*(.35+.75*df),vec3(1.),up*.85);c+=(sp+ps)*.9+fr*fr*.5+step(.9925,hash(floor(p*.8)))*(.5+.5*sin(uTime*3.+p.x))*.8;add=vec3(.8,.9,1.)*edge*t.g*.6;}
  else if(uK==6){ // written into wet sand
    float gr=hash(floor(p*1.3))*.5+vn(p*.8)*.5,sh=clamp(.55-dot(n.xy,uL.xy)*1.5,0.,1.);c=mix(uA,uB,sh)*(.80+.36*gr)+uC*pow(sh,5.)*.35;a=t.r*in_;add=vec3(0.);}
  else if(uK==7){ // starlight
    float z=vn(p*.05+uTime*.05)*.5+vn(p*.14)*.5;c=mix(uA,uB,z)*(.72+.42*df)+ps;vec2 q=p*.30,i=floor(q),k=fract(q)-.5;float h=hash(i);c+=step(.80,h)*exp(-dot(k,k)*22.)*(.4+.6*sin(uTime*(2.+3.*h)+h*60.))*1.1;add=uB*(pow(t.a,1.4)*.50+t.b*.10*(1.-t.r))*in_+uB*edge*t.g;}
  c=clamp(c,0.,1.);a*=1.-uX;add*=1.-uX;float s=smoothstep(.02,.85,T(p+vec2(-.02,-.06)*uEm).a)*uSd.a*in_*(1.-uX)*(1.-a);
  o=vec4(c*a+uSd.rgb*s+add,a+s);
}`;
