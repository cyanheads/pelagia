// src/ocean/strands.frag — silk highlights, luminous beads and travelling impulses.
in vec2 uv;
in vec3 ink;
in float power, distanceDown;
flat in float seed;
uniform bool ribbon, pearls;
out vec4 color;
void main(){
  float edge=abs(uv.x*2.-1.);
  float s=distanceDown;
  float signal=pulse(.88+s);
  float d=1.-smoothstep(.56,1.,uv.y);
  float spark=pow(max(0.,cos(103.*s+seed*45.)),14.);
  vec3 c;
  float alpha;
  if(pearls){
    vec2 q=gl_PointCoord*2.-1.;
    float r=dot(q,q);
    float glint=1.9*exp(-r*43.)+.36*exp(-r*7.)+.12*exp(-r*2.7);
    float flicker=sq(.5+.5*cos(t*2.7+seed*120.+s*8.));
    c=mix(ink,mix(fire,vec3(1.,.69,.28),.48),smoothstep(.36,.59,seed));
    c*=glint*(.21+1.83*flicker+signal)*smoothstep(0.,.072,uv.y);
    alpha=0.;
  }else if(ribbon){
    float rim=gauss((edge-1.)*17.);
    float ridge=.5+.5*cos(s*39.+uv.x*9.+seed*273.-phase*2.);
    float comb=sq(.5+.5*sin(uv.x*80.+sin(s*16.+phase)*2.));
    c=ink*(.066+.041*ridge+.043*comb+.3*rim)+silk*.065;
    c+=mix(ink,vec3(1.),.42)*(.17*rim+.073*sq(ridge));
    c+=fire*(.62*rim*spark+.053*sin(uv.x*3.14));
    c+=light*signal*.43;
    alpha=.11+rim*.18;
  } else {
    float core=sq(1.-edge);
    float bead=pow(.5+.5*cos(s*13.-t*1.8+seed*100.),8.);
    float current=pow(sat(cos(s*5.1-phase*2.+seed*42.)),26.);
    c=ink*(.25+.45*seed+spark*.54+bead*.48);
    c+=mix(light,vec3(1.),.55)*(.13+current*.91)+fire*(.61*spark*bead);
    c*=core*(1.06+.25*uv.y+charge+signal*2.7);
    alpha=.085*core;
  }
  color=vec4(c*d*power*(1.+charge*.31+signal),alpha*d);
}
