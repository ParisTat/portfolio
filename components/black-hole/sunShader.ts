// The light theme's hero: a sun with granulation, sunspots, a corona and looping prominences over
// the same lensed grid as the black hole. Light cannot be added to paper, so every layer is blended
// over it. Uniforms as in shader.ts, plus K (0 sun .. 1 collapsed), B (the page colour) and F (the
// transition front: its radius in units of S, and 1 while darkness spreads, -1 while light does, 0
// otherwise). The output is premultiplied, so during a transition the black hole shows underneath.
export const SUN_FRAGMENT_SHADER = `precision highp float;
uniform vec2 R,C,M,F;
uniform float T,S,K;
uniform vec3 B;
const float SIZE=1.55;
// The sun and the glow around it, collected separately from the paper behind.
vec3 fg=vec3(0);
float cover=0.;
void lay(vec3 col,float a){a=clamp(a,0.,1.);fg=fg*(1.-a)+col*a;cover=cover*(1.-a)+a;}
// Hashes without sin: cheaper on phones and stable for large coordinates.
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.57+n(p*2.13+7.1)*.29+n(p*4.37+3.7)*.14;}
// Distance to the nearest and second nearest of the slowly churning cell centres.
vec2 cells(vec2 p){
  vec2 i=floor(p),f=fract(p),d=vec2(8);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y),o=h2(i+g);
    o=.5+.38*sin(T*.35+6.283*o);
    float l=length(g+o-f);
    if(l<d.x)d=vec2(l,d.x);else d.y=min(d.y,l);
  }
  return d;
}
vec3 ramp(float v){
  vec3 c=mix(vec3(.30,.03,.0),vec3(.66,.11,.008),smoothstep(-.1,.24,v));
  c=mix(c,vec3(.92,.30,.01),smoothstep(.24,.55,v));
  c=mix(c,vec3(.99,.52,.02),smoothstep(.55,.82,v));
  c=mix(c,vec3(1.,.72,.13),smoothstep(.82,1.08,v));
  return mix(c,vec3(1.,.90,.52),smoothstep(1.08,1.45,v));
}
// centre: longitude and latitude; rad: angular radius of the whole spot.
void spot(inout float v,vec3 s,vec2 centre,float rad,float lon){
  float lo=centre.x+lon;
  vec3 c=vec3(sin(lo)*cos(centre.y),sin(centre.y),cos(lo)*cos(centre.y));
  float d=length(s-c);
  if(d>rad*2.6)return;
  // A ragged, lopsided outline.
  d*=1.+.75*(n(s.xy*21.+centre*9.)-.5)+.35*(n(s.xy*53.+centre)-.5);
  float fil=n(vec2(atan(s.y-c.y,s.x-c.x)*7.+n(s.xy*40.)*3.,d*46.));
  v+=.16*smoothstep(rad*2.4,rad*1.1,d)*smoothstep(.45,.75,n(s.xy*31.));
  v=mix(v,.34+.2*fil,smoothstep(rad*1.35,rad*.7,d));
  v=mix(v,.07+.08*n(s.xy*70.),smoothstep(rad*.66,rad*.28,d));
}
// One prominence slot. Each cycle a new arch appears somewhere in its sector, rises, hangs and
// drains back. Its gas follows many fine field lines: nested arches between the same two feet.
// With flares set, every other cycle erupts instead: a bright foot point, then an arch that tears
// free and fades outward.
void prominence(float r,float ang,float slot,float base,float spread,float period,float offset,float wide,float high,float flares,float curtain){
  float t=(T+offset)/period;
  float cyc=floor(t),life=t-cyc;
  float seed=h(vec2(cyc+slot*13.,7.)),seed2=h(vec2(slot*5.+3.,cyc));
  float flare=flares*step(mod(cyc,2.),.5);
  float grow=1.-pow(1.-min(life/.4,1.),2.);
  float drain=smoothstep(.6,1.,life)*(1.-flare);
  float k=mix(.75+.5*seed2,1.15,flare);
  float w=wide*k*(1.+.4*flare*smoothstep(.2,.9,life));
  float hh=high*k*mix((.3+.7*grow)*(1.-.3*drain),.45+1.3*smoothstep(.04,.75,life),flare);
  float da=mod(ang-base-(seed-.5)*spread+3.14159,6.28318)-3.14159;
  float v=r-1.;
  if(abs(da)>w*1.6+.16||v>hh*1.6+.12||v<-.05)return;
  float u=da*r-(seed2-.5)*1.4*v;
  vec2 warp=vec2(n(vec2(u*11.+seed*9.,v*11.-T*.12)),n(vec2(u*11.+31.,v*11.-T*.1)))-.5;
  vec2 e=vec2(u,v)+warp*.05;
  float top=clamp(e.y/hh,0.,1.);
  // Narrower low down, where the field lines crowd into the feet.
  float wl=w*(.78+.22*top);
  float len=length(vec2(e.x/wl,e.y/hh)),s=len-1.;
  float along=atan(e.y/hh,e.x/wl);
  float band=exp(-pow(s/(.34-.08*top),2.));
  float wander=n(vec2(along*2.6,seed*19.))*1.8;
  float threads=n(vec2(s*14.+seed*40.+wander,along*1.2))*.6+n(vec2(s*33.+seed*17.+wander*2.,along*2.8-T*.05))*.4;
  threads=smoothstep(.36,.78,threads);
  // Knots sliding down both legs; near the top the gas breaks up.
  float knots=n(vec2(abs(along-1.5708)*4.5-T*.45+seed*20.,s*7.+seed));
  knots=mix(1.,smoothstep(.18+.24*top,.66,knots),.2+.6*top);
  // Thin gas fills the arch; the threads are denser gas within it.
  float m=band*(.3+1.05*threads*knots)*(1.3-.55*top);
  // A hedgerow: the low, wide kind is a curtain of upright threads rather than an open arch.
  float streaks=n(vec2(u*75.+n(vec2(v*22.,seed*5.))*2.,v*13.-T*.3+seed*7.));
  m+=curtain*(1.-smoothstep(.45,1.15,len+warp.x*1.2))*smoothstep(.3,.8,streaks)*.8;
  m*=1.+.45*flare;
  m*=1.-smoothstep(.0,1.,drain*(.45+top));
  float fade=smoothstep(0.,.08,life)*(1.-smoothstep(mix(.9,.72,flare),mix(1.,.98,flare),life));
  float foot=exp(-pow(v/.07,2.)-pow((abs(u)-w*.8)/.08,2.));
  // An eruption lets go of the surface from below.
  float cut=flare*(1.5*smoothstep(.4,.9,life)-.55);
  m*=mix(1.,smoothstep(cut,cut+.45,e.y/hh),flare);
  m=(m+foot*.75*(1.-flare*smoothstep(.3,.6,life)))*fade*smoothstep(-.05,.025,v);
  // The foot point: a soft, ragged brightening where the eruption starts.
  float point=flare*exp(-(v*v*2.2+pow(u-w*.8,2.))/.009*(.5+n(vec2(u,v)*55.+T*.2)))*smoothstep(0.,.09,life)*(1.-smoothstep(.25,.6,life));
  float heat=(threads*knots*(1.05-.5*top)+foot*.6)*(.75+.6*flare)+.22*flare;
  vec3 col=mix(vec3(.80,.16,.008),vec3(.99,.45,.01),smoothstep(.15,.75,heat));
  col=mix(col,vec3(1.,.82,.3),smoothstep(.85,1.5,heat));
  lay(col,min(m,.94));
  lay(mix(vec3(1.,.55,.02),vec3(1.,.9,.5),point),point*.92);
}
void main(){
  vec2 p=(gl_FragCoord.xy-C)/S;
  float t=-.2+M.x*.07;
  p=mat2(cos(t),-sin(t),sin(t),cos(t))*p;
  float r=length(p);
  // Around the front the grid already bends as it does around the black hole.
  float moving=abs(F.y);
  float near=moving*exp(-pow((r-F.x)/1.3,2.));
  float lens=mix(.9,2.5,near);
  vec2 g=p*(1.-lens/max(r*r,.6))+M*.5;
  vec2 w=abs(fract(g*.62)-.5);
  float px=.62/S*(1.+lens/max(r*r,.6));
  float l=max(smoothstep(.5-px*1.6,.5,w.x),smoothstep(.5-px*1.6,.5,w.y));
  float reach=smoothstep(.95,2.2,r)*smoothstep(9.5,2.,r);
  vec3 page=mix(B,vec3(.62,.38,.18),l*reach*.3);
  float outside=smoothstep(F.x-.14,F.x+.14,r);
  float paper=mix(1.,F.y>0.?outside:1.-outside,moving);
  if(moving>0.){
    // A warm rim, from pale gold on the paper side to ember on the dark side: never grey.
    float e=(r-F.x)*F.y;
    vec3 rim=mix(vec3(.42,.10,.015),vec3(.98,.46,.05),smoothstep(-.45,.05,e));
    rim=mix(rim,vec3(1.,.77,.38),smoothstep(.0,.55,e));
    lay(rim,exp(-pow(e/(e>0.?.75:.38),2.))*.96*smoothstep(.0,.6,F.x));
  }

  float shrink=smoothstep(0.,.75,K);
  float size=SIZE*mix(1.,.42,shrink);
  float fadeOut=1.-smoothstep(.15,.65,K);
  float body=1.-smoothstep(.6,.96,K);
  float rs=r/size;
  vec2 q=p/size;
  float ang=atan(q.y,q.x);
  vec2 ring=vec2(cos(ang),sin(ang));
  float limb=2.2/(S*size);

  if(rs>.97&&rs<2.7){
    float d=max(rs-1.,0.);
    // Streamers: noise around the circle, so there is no seam.
    float ray=fbm(ring*4.2+vec2(d*.9-T*.035,T*.012));
    float fine=n(ring*17.+vec2(T*.05,d*3.-T*.12));
    float reachOut=mix(.55,1.7,smoothstep(.25,.8,ray));
    float corona=exp(-d*3.4/reachOut)*(.6+.55*fine);
    float fall=smoothstep(1.7,.2,d);
    lay(vec3(1.,.66,.18),clamp(corona*.78,0.,1.)*fall*fadeOut);
    lay(vec3(.97,.43,.03),exp(-d*13.)*.85*fadeOut);
    // The chromosphere: a soft red skin with very fine, uneven spicules.
    if(d<.11){
      float spic=n(ring*170.+vec2(T*.18,0.))*n(ring*63.-vec2(0.,T*.14));
      lay(vec3(.91,.27,.01),exp(-d/(.016+.022*spic))*.8*fadeOut);
    }
  }

  if(rs<1.+limb){
    float z=sqrt(max(1.-rs*rs,0.));
    vec3 s=vec3(q,z);
    if(rs>1.)s=vec3(ring,0.);
    float lon=atan(s.x,max(s.z,.02))+M.x*.12;
    float lat=asin(clamp(s.y,-1.,1.))+M.y*.06;
    float drift=T*.011;
    vec2 uv=vec2(lon-drift,lat);
    float mottle=fbm(uv*3.4+vec2(0.,T*.006));
    vec2 warp=vec2(n(uv*9.),n(uv*9.+5.3))-.5;
    // Granules no smaller than a few pixels, or they would shimmer.
    float freq=clamp(S*SIZE/6.,14.,30.);
    vec2 d=cells(uv*freq+warp*1.6);
    float lane=smoothstep(.0,.42,d.y-d.x);
    float grain=.9+.14*lane+.2*(.5-d.x);
    grain=mix(1.,grain,smoothstep(.1,.55,z));
    // The bright network between supergranules, as in ultraviolet pictures.
    float web=1.-abs(2.*n(uv*8.5+warp*2.4+vec2(T*.012,0.))-1.);
    float limbDark=.34+.66*pow(z,.6);
    float v=limbDark*(.93+.72*(mottle-.5)+.3*(web*web*web-.3))*grain;
    v+=(n(uv*58.+T*.05)-.5)*.13*z;
    // Bright plage in the active latitudes.
    float band=exp(-pow((abs(lat)-.3)/.22,2.));
    v+=.42*band*smoothstep(.58,.82,fbm(uv*7.3+11.))*smoothstep(.36,.6,n(uv*31.))*(.45+z*.55);
    float at=drift-M.x*.12;
    // Every call is compiled in place and Direct3D is slow at it, so the six spots share two: no
    // pixel reaches two large ones or two small ones. Longitude picks which.
    float side=atan(s.x*cos(at)-s.z*sin(at),s.z*cos(at)+s.x*sin(at));
    vec3 big=abs(side+.34)<.45?vec3(-.34,.3,.088):abs(side-.55)<.6?vec3(.55,-.31,.062):side<0.?vec3(-2.4,.2,.09):vec3(2.7,-.25,.08);
    vec3 small=side<.2?vec3(-.12,.25,.04):vec3(.67,-.28,.03);
    spot(v,s,big.xy,big.z,at);
    spot(v,s,small.xy,small.z,at);
    vec3 face=ramp(v);
    face=mix(face,vec3(1.,.9,.6),shrink*shrink*z*.8);
    face=mix(face,vec3(.90,.25,.01),smoothstep(.84,1.,rs)*.65*(1.-shrink));
    lay(face,smoothstep(1.+limb,1.-limb,rs)*body);
  }

  if(rs>.95&&rs<2.5&&fadeOut>0.){
    float before=cover;
    vec3 kept=fg;
    // One large arch and two low ones, never more.
    // One call in a loop, which compiles far faster than three.
    for(int i=0;i<3;i++){
      bool a=i==0,b=i==1;
      prominence(rs,ang,float(i),a?.25:b?2.7:-1.75,a||b?1.3:1.5,a?24.:b?19.:14.5,a?16.:b?8.5:6.5,
        a?.34:b?.11:.25,a?.52:b?.23:.12,a?1.:0.,a||b?0.:1.);
    }
    fg=mix(kept,fg,fadeOut);
    cover=mix(before,cover,fadeOut);
  }

  float alpha=cover+(1.-cover)*paper;
  vec3 c=fg+page*(1.-cover)*paper;
  c+=(h(gl_FragCoord.xy)-.5)/255.*alpha;
  gl_FragColor=vec4(c,alpha);
}`;
