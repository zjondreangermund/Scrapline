import {tuningSetup,TUNING_PARTS} from './raceTuning.js';
// Draft values never affect a race, dyno or persisted setup until saved.
export class TuningLock{
 constructor(read,commit,onChange=()=>{}){this.read=read;this.commit=commit;this.onChange=onChange;this.draft=null;}
 get editing(){return this.draft!==null;}
 get value(){return tuningSetup(this.draft??this.read());}
 unlock(){if(this.editing)return false;this.draft=tuningSetup(this.read());this.onChange();return true;}
 set(key,value){if(!this.editing||!Object.hasOwn(TUNING_PARTS,key))return false;this.draft=tuningSetup({...this.draft,[key]:value});this.onChange();return true;}
 setGear(i,value){if(!this.editing||!Number.isInteger(i)||i<0||i>=10)return false;const gearRatios=[...this.draft.gearRatios];gearRatios[i]=value;this.draft=tuningSetup({...this.draft,gearRatios});this.onChange();return true;}
 replace(raw){if(!this.editing)return false;this.draft=tuningSetup(raw);this.onChange();return true;}
 reset(){if(!this.editing)return false;this.draft=tuningSetup({});this.onChange();return true;}
 cancel(){if(!this.editing)return false;this.draft=null;this.onChange();return true;}
 save(){if(!this.editing)return false;const next=tuningSetup(this.draft);this.draft=null;this.commit(next);this.onChange();return true;}
}
