import {VoiceSampler} from './raceVoiceProtocol.js';
class RaceVoiceCapture extends AudioWorkletProcessor{
 constructor(){super();this.sampler=new VoiceSampler(sampleRate,packet=>this.port.postMessage(packet,[packet.buffer]));}
 process(inputs,outputs){for(const channel of outputs[0]||[])channel.fill(0);const input=inputs[0]?.[0];if(input)this.sampler.push(input);return true;}
}
registerProcessor('crank-race-voice',RaceVoiceCapture);
