import {processAirbrush} from './airbrushPixels.js';
self.onmessage=event=>{const {id,pixels,width,height,options}=event.data;try{const result=processAirbrush(new Uint8ClampedArray(pixels),width,height,options);self.postMessage({id,pixels:result.buffer},[result.buffer]);}catch(error){self.postMessage({id,error:error.message});}};
