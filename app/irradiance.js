// Sampling contract shared with workshop/bounce.cpp. Twelve horizontal layers,
// 80 cm apart, stored vertically. Clamp to texel centres to avoid layer bleed.
export const irradianceGLSL = `
uniform sampler2D probes;
vec3 probe(vec3 world){
  vec2 uv=clamp(world.xz/48.+.5,vec2(.5/112.),vec2(1.-.5/112.));
  float h=clamp((world.y-.12)*1.25,0.,10.999);
  uv.y=(uv.y+floor(h))/12.;
  vec3 a=texture2D(probes,uv).rgb;
  vec3 b=texture2D(probes,uv+vec2(0.,1./12.)).rgb;
  return mix(a,b,fract(h))*1.565;
}
`
export const brushGLSL = `
uniform sampler2D gouache;
vec3 tilePaint(vec2 uv,vec2 cell) {
  vec2 repeatUV=1.-abs(fract(uv*.5)*2.-1.);
  return texture2D(gouache,cell*.5+repeatUV*.478+.011).rgb;
}
`
