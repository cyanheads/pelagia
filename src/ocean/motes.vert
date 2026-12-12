// src/ocean/motes.vert — drifting plankton, with a second population expelled by the bell.
out vec3 tint;
out float blur;
uniform vec3 wake[32];
void main(){
  float id=float(gl_VertexID)+1.;
  float z=hash(id*1.43);
  float k=hash(id+5.49);
  float a=hash(id*2.07)*tau;
  float px=resolution.y/view.y;
  vec2 p;
  if(gl_VertexID<1300){
    vec2 span=view+1.;
    p=mod(vec2(hash(id*2.37),k)*span+vec2(.045*t,.073*t)*(.31+z),span)-.5*span;
    p+=vec2(sin(1.4*p.y+t*.24+a),cos(t*.46+a))*.085;
    p-=trail[0].xy*(z-.41)*.16;
    vec2 offset=p-wave.xy;
    p+=offset/(length(offset)+.01)*.26*pulse(length(offset));
    vec2 pull=trail[0].xy-p;
    p+=charge*(pull*.54+vec2(-pull.y,pull.x)*.26);
    float brightness=(.23+1.13*sq(.5+.5*sin(a+t*(.24+z))))*(1.+charge*1.7);
    blur=smoothstep(.86,1.,z);
    tint=mix(light,fire,step(.81,hash(id+93.)))*brightness*(.36+1.67*pow(k,5.))*(1.-.84*blur);
    gl_PointSize=max(2.,px*(.012+.046*pow(k,5.)+.125*blur*blur));
  } else if(gl_VertexID<1620){
    int i=(gl_VertexID-1300)/10;
    vec3 point=wake[i];
    vec3 older=wake[min(i+1,31)];
    float blend=k*(1.-smoothstep(.05,.12,point.z-older.z));
    float age=t-mix(point.z,older.z,blend);
    p=mix(point.xy,older.xy,blend)*view;
    p+=vec2(cos(a+age),sin(a+age))*(.012+.17*age)*z;
    p.y+=age*age*.16;
    blur=z*.27;
    tint=mix(light,fire,step(.73,z))*(1.-smoothstep(.04,1.,age))*(.22+.92*k);
    gl_PointSize=max(2.,px*(.016+.058*z));
  } else {
    float age=wave.z;
    float r=(.19+2.4*(1.-exp(-age*1.8)))*(.24+z);
    float lobe=a+.067*sin(12.*a+age)*wave.w;
    float angle=lobe+age*(.18+.27*z);
    p=wave.xy+vec2(cos(angle),sin(angle))*r+vec2(0.,age*.28);
    blur=.09;
    tint=mix(light,fire,k)*wave.w*max(0.,1.-age*.54)*2.4;
    gl_PointSize=max(2.,px*(.013+.052*k)*wave.w);
  }
  gl_Position=project(vec3(p,0.));
}
