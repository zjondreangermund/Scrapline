import assert from 'node:assert/strict';
import {playlistAllowed} from '../web/phonePlaylist.js';
import {rivalSpatial} from '../web/rivalAudio.js';
const flags={wanted:true,racing:false,testing:false,muted:false,hidden:false};assert.equal(playlistAllowed(flags),true);for(const flag of ['racing','testing','muted','hidden'])assert.equal(playlistAllowed({...flags,[flag]:true}),false);assert.equal(playlistAllowed({...flags,wanted:false}),false);
assert.ok(rivalSpatial({x:-5,y:0,z:-4}).pan<0);assert.ok(rivalSpatial({x:5,y:0,z:-4}).pan>0);assert.equal(rivalSpatial({x:0,y:0,z:-4}).pan,0);assert.ok(rivalSpatial({x:5,y:0,z:80}).gain<rivalSpatial({x:5,y:0,z:4}).gain);assert.equal(rivalSpatial(null,0).gain,1);console.log('PHONE_MUSIC_SPATIAL_OK playback policy and listener-relative positioning');

import {appendTracks} from '../web/phonePlaylist.js';
const song=(name,size=100,lastModified=1)=>({name,size,lastModified});const a=song('a.mp3'),b=song('b.mp3'),c=song('c.mp3');assert.deepEqual(appendTracks([a],[b,c,a]),[a,b,c]);assert.deepEqual(appendTracks(appendTracks([],[a]),[b]),[a,b]);assert.equal(appendTracks([a],[song('a.mp3',200)]).length,2);console.log('ADDITIVE_PLAYLIST_OK');
