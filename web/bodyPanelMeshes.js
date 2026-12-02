import * as T from 'three';
// Sculpted body panels from curved profiles; air openings are cut in the mesh.
export function bumperShellGeometry(width,height,depth){
 const w=width/2,h=height/2,s=new T.Shape();
 s.moveTo(-w*.92,-h*.72);s.quadraticCurveTo(-w,-h*.45,-w,h*.42);
 s.quadraticCurveTo(-w*.98,h*.88,-w*.84,h*.92);s.quadraticCurveTo(0,h*1.12,w*.84,h*.92);
 s.quadraticCurveTo(w*.98,h*.88,w,h*.42);s.quadraticCurveTo(w,-h*.45,w*.92,-h*.72);
 s.quadraticCurveTo(0,-h*1.12,-w*.92,-h*.72);s.closePath();
 const vent=(x,halfW,halfH,y)=>{const p=new T.Path();p.moveTo(x-halfW,y-halfH);p.quadraticCurveTo(x-halfW*.9,y+halfH,x-halfW*.68,y+halfH);p.lineTo(x+halfW*.68,y+halfH);p.quadraticCurveTo(x+halfW*.9,y+halfH,x+halfW,y-halfH);p.closePath();s.holes.push(p);};
 vent(0,w*.47,h*.29,-h*.37);for(const side of [-1,1])vent(side*w*.72,w*.14,h*.22,-h*.26);
 const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.008,bevelThickness:.007,bevelSegments:2,curveSegments:16});g.translate(0,0,-depth/2);
 const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setZ(i,z-.09*Math.pow(Math.abs(x)/Math.max(w,.01),2)+.012*Math.cos(y/Math.max(h,.01)*Math.PI/2));}
 g.computeVertexNormals();g.computeBoundingBox();return g;
}
// Curved aerofoil section swept along the span, with tapered tips.
export function aerofoilGeometry(span,chord,thickness){
 const s=new T.Shape();s.moveTo(-chord*.50,0);s.quadraticCurveTo(-chord*.27,thickness*.84,chord*.10,thickness*.38);s.quadraticCurveTo(chord*.36,thickness*.15,chord*.50,0);s.quadraticCurveTo(chord*.08,-thickness*.25,-chord*.32,-thickness*.25);s.quadraticCurveTo(-chord*.48,-thickness*.18,-chord*.50,0);
 const g=new T.ExtrudeGeometry(s,{depth:span,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:16});g.translate(0,0,-span/2);g.rotateY(Math.PI/2);
 const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),f=Math.min(1,Math.abs(x)/(span*.5));p.setZ(i,p.getZ(i)*(1-.18*f*f));p.setY(i,p.getY(i)+.015*f*f);}
 g.computeVertexNormals();return g;
}
