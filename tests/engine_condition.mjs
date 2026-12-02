import assert from 'node:assert/strict';
import {newEngineCondition,advanceEngineCondition,engineConditionFactor} from '../web/engineCondition.js';
const fresh=()=>({...newEngineCondition(),power:1,tune:{idle:1000,limiter:7500},rpm:7500});
const a=fresh(),b=fresh();
for(let i=0;i<600;i++){advanceEngineCondition(a,.05,1);advanceEngineCondition(b,.05,1);}
assert.deepEqual(a,b);assert.ok(a.engineHealth<90);assert.ok(a.enginePeakHeat>108);assert.equal(a.engineBlown,true);assert.equal(a.engineHealth,0);assert.ok(engineConditionFactor(a)<1);
const normal=fresh();normal.rpm=6000;for(let i=0;i<600;i++)advanceEngineCondition(normal,.05,1);assert.equal(normal.engineHealth,100);assert.equal(engineConditionFactor(normal),1);
const before=a.engineHealth;a.rpm=1000;for(let i=0;i<600;i++)advanceEngineCondition(a,.05,0);assert.ok(a.engineHeat<90);assert.ok(a.engineHealth<=before);assert.equal(engineConditionFactor(a),0);
console.log('ENGINE_CONDITION_OK deterministic limiter abuse, heat, cooling, bounded damage and power');
