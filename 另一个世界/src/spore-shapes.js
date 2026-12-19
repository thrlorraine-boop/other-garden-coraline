// Hand-cut silhouettes for the one botanical point batch. Each glyph has a
// dim fringe and brighter internal detail, rather than a filled bloom blob.
export const sporeShapesGLSL=`
  float soft(float d,float blur){return 1.-smoothstep(-blur,blur,d);}
  float ellipse(vec2 p,vec2 center,vec2 radii,float aa){
    vec2 d=p-center;return soft((length(d/radii)-1.)*min(radii.x,radii.y),aa);
  }
  float thread(vec2 p,vec2 a,vec2 b,float width,float aa){
    vec2 d=b-a,v=p-a;return soft(length(v-d*clamp(dot(v,d)/dot(d,d),0.,1.))-width,aa);
  }
  float grain(vec2 p,vec2 center,float radius){vec2 d=(p-center)/radius;return exp(-dot(d,d));}
  float moteShape(int species,vec2 q,float age,float aa){
    float shape=0.;
    if(species==0){
      // A curved silk filament, split tail and a pearl caught at the tip.
      vec2 p=q; p.x-=.23-.58*p.y*p.y;
      shape=.48*ellipse(p,vec2(0.,.03),vec2(.060,.68),aa)
        +.27*thread(q,vec2(.14,-.34),vec2(.42,-.67),.022,aa)
        +.79*ellipse(q,vec2(.08,.50),vec2(.12,.095),aa)+.16*grain(q,vec2(.08,.50),.31);
    }
    else if(species==1){
      // Several translucent grains in each wisp, never an opaque smoke puff.
      float d=grain(q,vec2(-.23,.10),.21)*.57+grain(q,vec2(.16,.27),.13)*.78
        +grain(q,vec2(.25,-.14),.19)*.49+grain(q,vec2(-.09,-.31),.13)*.41
        +grain(q,vec2(-.46,-.13),.11)*.35;
      shape=d+.12*grain(q,vec2(0.),.59);
    }
    else if(species==2){
      vec2 p=q-vec2(0.,.25);float chip=soft((abs(p.x+.3*p.y)+abs(p.y)*.72)-.21,aa);
      float split=thread(q,vec2(.10,.44),vec2(-.02,.24),.029,aa);
      shape=chip*(.79-.53*split)+.28*grain(q,vec2(0.,.22),.30)
        +.39*thread(q,vec2(.01,.07),vec2(.13,-.58),.033,aa)
        +.30*grain(q,vec2(-.27,-.13),.112);
    }
    else if(species==3){
      // Elliptical broken meniscus; a bright seam races round the ring.
      vec2 p=q*vec2(1.,1.62);float r=length(p),a=atan(p.y,p.x+.0001);
      float gap=smoothstep(-.22,.37,cos(a+.74));
      float shine=.36+.60*pow(max(0.,cos(a-2.1+age*3.5)),3.);
      shape=soft(abs(r-.64)-.035,aa*1.34)*gap*(.46+shine)
        +.34*soft(abs(r-.44)-.025,aa*1.34)*smoothstep(.31,.86,cos(a-1.8))
        +.18*grain(q,vec2(-.05,.04),.29);
    }
    else if(species==4){
      // Two uneven satin lobes meet in a folded tip and stitched crease.
      float lobes=max(ellipse(q,vec2(-.23,.19),vec2(.30,.36),aa),ellipse(q,vec2(.22,.22),vec2(.27,.30),aa));
      float tip=soft((abs(q.x)*1.24-(q.y+.70)*.69),aa)*(1.-smoothstep(.09,.21,q.y));
      float seam=thread(q,vec2(.025,-.53),vec2(-.085,.19),.026,aa);
      shape=max(lobes,tip)*(.38+.31*grain(q,vec2(-.22,.24),.29))+.39*seam+.10*grain(q,vec2(0.),.70);
    }
    else if(species==5){
      float canopy=soft(abs(length((q-vec2(0.,.15))*vec2(1.,1.25))-.47)-.034,aa)*smoothstep(.18,.40,q.y);
      float ribs=thread(q,vec2(0.,-.42),vec2(-.34,.43),.024,aa)+thread(q,vec2(0.,-.42),vec2(.31,.45),.024,aa)
        +thread(q,vec2(0.,-.42),vec2(.015,.53),.021,aa);
      shape=.65*canopy+.21*ribs+.80*ellipse(q,vec2(.01,-.52),vec2(.093,.12),aa)+.13*grain(q,vec2(0.,-.42),.31);
    }
    else if(species==6){
      // Two luminous stitches cross like a tiny X on the sewn lantern pod.
      float stitch=thread(q,vec2(-.34,-.28),vec2(.26,.29),.059,aa)+thread(q,vec2(.31,-.25),vec2(-.22,.31),.049,aa);
      shape=.49*stitch+.43*grain(q,vec2(0.),.23)+.22*grain(q,vec2(-.40,.37),.14)+.14*grain(q,vec2(0.),.51);
    }
    else{
      float width=.42*max(0.,1.-abs(q.y+.03)*1.46);
      float cut=soft(abs(q.x-.17*q.y*q.y)-width,aa)*(1.-smoothstep(.65,.71,abs(q.y)));
      float vein=thread(q,vec2(.07,-.53),vec2(.02,.48),.026,aa)
      +.46*thread(q,vec2(.05,-.09),vec2(-.20,.17),.022,aa)+.42*thread(q,vec2(.04,.08),vec2(.27,.28),.023,aa);
      shape=cut*(.41+.58*vein)+.08*grain(q,vec2(0.),.55);
    }
    return shape;
  }
`;
