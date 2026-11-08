import {test} from 'node:test';
import assert from 'node:assert/strict';
import Parser from '../shared/log-parser.cjs';
import M from '../src/models/analytics.js';
const raw='[2025-07-08 00:22:00 | user_ssafy | INFO | Speed=68.8 km/h Accel=2.2 m/s² Brake=  Dist=226.7 km EngTemp=91.4 °C FuelEff=15.5 km/L]';
test('empty brake does not consume the following distance field',()=>{
 const row=Parser.parse(raw);assert.equal(row.metrics.brake,null);assert.equal(row.metrics.distance,226.7);assert.equal(row.metrics.engineTemperature,91.4);assert.deepEqual(row.issues,['Brake']);assert.equal(row.raw,raw);
});
test('consecutive and trailing empty values remain separate',()=>{
 const row=Parser.parse('[2025-07-08 00:22:00 | user | INFO | Speed= Accel= Brake= ON Dist=]');assert.deepEqual(row.metrics,{speed:null,acceleration:null,brake:'ON',distance:null});assert.deepEqual(row.issues,['Speed','Accel','Dist']);
});
test('raw logs correct previously stored parsing results for display',()=>{
 const row=M.normalize({raw,metrics:{brake:'Dist=226.7 km'},issues:[]});assert.equal(row.metrics.brake,null);assert.equal(row.metrics.distance,226.7);assert.deepEqual(row.issues,['Brake']);
});
