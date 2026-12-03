// Extracted from the Alpha 1.08 development branch. No production race state or saves.
import * as THREE from 'three';
import {decorateTrack3D,buildStripBuildings} from '../world.js';
import {StreetAtmosphere} from '../streetScene.js';
import {RaceStarter} from '../raceStarter.js';
import {batchStaticScenery} from '../staticBatching.js';
import {QUARTER_MILE} from '../racePhysics.js';
import {buildVenue,disposeVenue,venueById} from '../trackVenues.js';
const METERS_TO_WORLD=1;
export class PreviewScene{
 constructor(scene){this.scene=scene;this.track=new THREE.Group();scene.add(this.track);this.makeTrack();}
  object(geometry,material,x,y,z) {
    const obj=new THREE.Mesh(geometry,material);
    obj.position.set(x,y,z);this.track.add(obj);return obj;
  }
  makeTrack() {
    const asphalt=new THREE.MeshStandardMaterial({color:0x252c32,roughness:.86});
    const grass=new THREE.MeshStandardMaterial({color:0x475344,roughness:1});
    const white=new THREE.MeshBasicMaterial({color:0xf3f0dd,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    const gold=new THREE.MeshBasicMaterial({color:0xdcb45e});
    const silver=new THREE.MeshStandardMaterial({color:0xc2cdd1,roughness:.3,metalness:.76});
    const metal=new THREE.MeshStandardMaterial({color:0x566b77,roughness:.62,metalness:.42});
    const far=106;
    const courseZ=4-QUARTER_MILE*METERS_TO_WORLD;
    this.groundMaterial=grass;
    const earth=this.object(new THREE.PlaneGeometry(800,1500),grass,0,-.02,-600);earth.rotation.x=-Math.PI/2;
    const road=this.object(new THREE.PlaneGeometry(12,1260),asphalt,0,.02,-600);road.rotation.x=-Math.PI/2;
    for(const x of [-5.65,0,5.65]){
      const line=this.object(new THREE.PlaneGeometry(.22,1260),x===0?gold:white,x,.095,-600);
      line.rotation.x=-Math.PI/2;
    }
    for(let z=5;z>-1220;z-=10){
      for(const x of [-2.8,2.8]){
        const marking=this.object(new THREE.PlaneGeometry(.22,3),white,x,.095,z);
        marking.rotation.x=-Math.PI/2;
      }
    }
    // Start/finish stripes are painted ON the actual road, at real quarter-mile positions.
    for(const z of [4]){
      for(let x=-5.5;x<5.5;x+=.55){
        const check=this.object(new THREE.PlaneGeometry(.55,.55),Math.round((x+5.5)/.55)%2===0?white:asphalt,x,.095,z);
        check.rotation.x=-Math.PI/2;
      }
    }
    // Barriers and visible roadside motion cues.
    for(const x of [-6.2,6.2]){
      this.object(new THREE.BoxGeometry(.17,.2,1260),silver,x,.52,-600);
      for(let z=8;z>-1220;z-=6)
        this.object(new THREE.BoxGeometry(.14,.88,.14),metal,x,.44,z);
    }
    this.treeBulbs=[];
    this.object(new THREE.CylinderGeometry(.10,.13,3.7,10),metal,7.35,1.85,2.4);
    for(let n=0;n<3;n++){
      const mat=new THREE.MeshStandardMaterial({color:n===2?0x0c4b28:0x56360c,emissive:0x0d110c,emissiveIntensity:1.5});
      this.treeBulbs.push(this.object(new THREE.SphereGeometry(.18,14,10),mat,7.35,3.25-n*.55,2.3));
    }
    batchStaticScenery(this.track);
    this.streetWorld=decorateTrack3D(this.track);
    const surface=this.streetWorld.getObjectByName('VenueRoadSurface');if(surface)this.track.add(surface);
    batchStaticScenery(this.streetWorld);
    this.streetBuildings=buildStripBuildings(this.track);batchStaticScenery(this.streetBuildings);
    this.atmosphere=new StreetAtmosphere(this.track,this.scene);
    batchStaticScenery(this.atmosphere.homes.homes);const lamps=this.track.getObjectByName('StreetLights');if(lamps)batchStaticScenery(lamps);
    this.venue=venueById('street');
    this.starter=new RaceStarter(this.track);
    // Active finish gate is movable, so build it after batching static scenery.
    this.finishGate=new THREE.Group();
    this.finishGate.name="ActiveFinishGate";
    const gatePart=(geometry,material,x,y,z=0,flat=false)=>{
      const mesh=new THREE.Mesh(geometry,material);
      mesh.position.set(x,y,z);if(flat)mesh.rotation.x=-Math.PI/2;
      this.finishGate.add(mesh);
    };
    const paint=new THREE.MeshBasicMaterial({color:0xf3f0dd,polygonOffset:true,polygonOffsetFactor:-4});
    const darkPaint=new THREE.MeshBasicMaterial({color:0x20282e,polygonOffset:true,polygonOffsetFactor:-4});
    for(let row=0;row<2;row++)for(let col=0;col<20;col++)
      gatePart(new THREE.PlaneGeometry(.55,.55),(row+col)%2?darkPaint:paint ,-5.225+col*.55,.095,(row-.5)*.55,true);
    gatePart(new THREE.BoxGeometry(12,.5,.45),metal,0,5.1);
    for(const x of [-5.8,5.8])gatePart(new THREE.BoxGeometry(.22,5,.22),silver,x,2.5);
    batchStaticScenery(this.finishGate);
    this.finishGate.position.z=courseZ;this.track.add(this.finishGate);

  }

  setVenue(id){const venue=venueById(id);if(this.venue?.id!==venue.id){disposeVenue(this.venueScenery);this.venueScenery=buildVenue(venue.id);if(this.venueScenery)this.track.add(this.venueScenery);this.venue=venue;}const street=venue.id==='street';if(this.streetWorld)this.streetWorld.visible=street;if(this.streetBuildings)this.streetBuildings.visible=street;if(this.atmosphere?.homes?.homes)this.atmosphere.homes.homes.visible=street;this.groundMaterial?.color.set(venue.ground);const label=document.getElementById?.('race-venue-title');if(label)label.textContent=venue.name;}
}
