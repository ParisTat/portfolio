// A lensed grid, an accretion disk and a photon ring in one full-screen fragment shader.
// Uniforms: R canvas size, C black hole centre (both in device pixels, y up), M eased pointer,
// T time in seconds, S radius of the shadow in pixels.
export const VERTEX_SHADER = `attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}`;

export const FRAGMENT_SHADER = `precision highp float;
uniform vec2 R,C,M;
uniform float T,S;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 disk(vec2 q){
  float d=length(q);
  if(d<1.45||d>4.3)return vec3(0);
  float a=atan(q.y,q.x)+T*.9/pow(d,1.5);
  float s=n(vec2(d*9.,cos(a)*2.2+3.))*.55+n(vec2(d*24.,sin(a)*3.+9.))*.45;
  float e=smoothstep(1.45,1.75,d)*smoothstep(4.3,1.9,d);
  float dop=1.-.55*q.x/d;
  vec3 c=mix(vec3(1.,.34,.07),vec3(1.,.83,.56),smoothstep(3.4,1.5,d));
  return c*e*(.28+1.25*s)*dop;
}
void main(){
  vec2 p=(gl_FragCoord.xy-C)/S;
  float t=-.2+M.x*.07;
  p=mat2(cos(t),-sin(t),sin(t),cos(t))*p;
  float r=length(p);
  vec2 g=p*(1.-2.5/max(r*r,.6))+M*.5;
  vec2 w=abs(fract(g*.62)-.5);
  float px=.62/S*(1.+2.5/max(r*r,.6));
  float l=max(smoothstep(.5-px*1.6,.5,w.x),smoothstep(.5-px*1.6,.5,w.y));
  vec3 c=vec3(.027,.031,.047)+vec3(.30,.40,.58)*l*.5*smoothstep(.95,2.2,r)*smoothstep(9.5,2.,r);
  float tilt=.2+M.y*.05;
  vec3 back=disk(vec2(p.x,p.y/tilt));
  float hr=(r-1.)/.55;
  vec3 halo=vec3(0);
  if(r>1.){halo=vec3(1.,.66,.33)*exp(-hr*hr*3.2)*(.5+.5*n(vec2(atan(p.y,p.x)*5.+T*.25,r*14.)))*(1.-.42*p.x/r)*(p.y>0.?1.:.5);}
  c+=halo;
  if(p.y>0.)c+=back*smoothstep(.98,1.06,r);
  c*=smoothstep(.985,1.01,r);
  c+=vec3(1.,.87,.66)*exp(-pow((r-1.03)*34.,2.))*.95;
  c+=vec3(1.,.45,.13)*.10/(r*r+.4)*step(1.,r);
  if(p.y<=0.)c+=back;
  gl_FragColor=vec4(1.-exp(-c*1.35),1.);
}`;
