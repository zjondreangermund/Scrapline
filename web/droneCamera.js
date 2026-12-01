const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Pure, obstacle-independent orbit inside the street's clear aerial corridor.
export function dronePose({player,opponent,time=0,yaw=0,distance=6,height=1.7}){
 const gap=Math.abs(player.z-(opponent?.z??player.z));
 const together=clamp(1-gap/60,0,1)*.5;
 const x=player.x+((opponent?.x??player.x)-player.x)*together;
 // Keep longitudinal framing on the driver; rival packet corrections must not
 // pull the camera forwards/backwards at speed. Only share lateral framing.
 const z=player.z;
 const angle=yaw+time*.22,radius=clamp(distance+3.5+Math.sin(time*.18)*.9,8,14);
 return {anchor:[player.x,1,player.z],position:[clamp(x+Math.sin(angle)*radius,-11,11),Math.max(8.2,height+6.8+Math.sin(time*.31)*.65),z+Math.cos(angle)*radius],target:[x,.8,z-1.5],fov:58+Math.sin(time*.17)*3};
}
