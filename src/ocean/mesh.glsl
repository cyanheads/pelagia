// src/ocean/mesh.glsl — normalized coordinates of a vertex on an indexed surface.
uniform ivec2 grid;
vec2 coordinate(){
  int stride=grid.x+1;
  return vec2(gl_VertexID%stride,gl_VertexID/stride)/vec2(grid);
}
