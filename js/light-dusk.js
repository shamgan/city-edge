// The sky after sunset, in scene light: orange low in the west, a mauve band opposite, deep blue above; the clouds of the afternoon picture turn dark, with a warm lower edge in the west.
// d direction, p the picture there (as on the screen), st 1 = with stars. lk = light-look.js; hazeCol comes from HAZE, so that far land and sky meet in one colour.
export const DUSK = `
vec3 dusk(vec3 d,vec3 p,float st){ float y=max(d.y,0.), s=max(0.,dot(normalize(d.xz+1e-5),vec2(-.963,.268))), s2=s*s;
  vec3 c=mix(vec3(.050,.105,.230),vec3(.017,.036,.105),smoothstep(.04,.72,y));
  c+=vec3(.90,.27,.045)*s2*s2*s2*exp(-y*15.)+vec3(.30,.18,.080)*s2*s2*exp(-y*6.5)+vec3(.030,.012,.022)*(1.-s)*exp(-(y-.12)*(y-.12)*90.);
  // cloud cover without a hard rim: how little blue is left, in three soft steps
  float l=dot(p,vec3(.3,.5,.2)), b=(p.b-p.r)/max(p.b,.02), k=(smoothstep(.46,.02,b)*.75+smoothstep(.30,.0,b)*.25)*smoothstep(.06,.24,y);
  vec3 w=mix(vec3(.028,.040,.088),vec3(.62,.19,.085),s2*s*exp(-y*3.2)*.8)*(.62+.75*l*l); c=mix(c,w,k*.66);
  if(st>.5&&y>.2&&k<.3){ vec3 q=d*90., i=floor(q), f=fract(q)-.5; float h=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.5); if(h>.985) c+=vec3(.55,.62,.80)*smoothstep(.22,.02,length(f))*smoothstep(.2,.5,y)*(h-.985)*60.; }
  return mix(hazeCol(d,1.),c,smoothstep(-.005,.085,d.y)); }`;
