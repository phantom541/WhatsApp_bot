import test from 'node:test';
import assert from 'node:assert/strict';
import {describeError,isRecoverableSocketError,reportError} from '../lib/error-handler.js';

test('describeError normalizes errors without exposing arbitrary fields',()=>{
 const error=Object.assign(new TypeError('move resolution failed'),{code:'ERR_MOVE',output:{statusCode:422},secret:'do-not-log'});
 const result=describeError(error,{scope:'command',operation:'battlefight'});
 assert.equal(result.scope,'command');
 assert.equal(result.operation,'battlefight');
 assert.equal(result.name,'TypeError');
 assert.equal(result.message,'move resolution failed');
 assert.equal(result.code,'ERR_MOVE');
 assert.equal(result.statusCode,422);
 assert.equal('secret' in result,false);
 assert.ok(Number.isFinite(Date.parse(result.timestamp)));
});

test('describeError handles non-Error values',()=>{
 assert.equal(describeError('unexpected value').message,'unexpected value');
});

test('recoverable socket classification is narrow',()=>{
 assert.equal(isRecoverableSocketError({message:'bad-request',data:400}),true);
 assert.equal(isRecoverableSocketError({message:'bad-request',output:{statusCode:500}}),true);
 assert.equal(isRecoverableSocketError({message:'bad-request',data:401}),false);
 assert.equal(isRecoverableSocketError(new Error('bad-request')),false);
});

test('reportError sends a structured record to the supplied logger',()=>{
 let captured;
 const record=reportError(new Error('safe failure'),{scope:'test',operation:'unit',logger:{error:value=>{captured=value;}}});
 assert.equal(captured,record);
 assert.equal(record.message,'safe failure');
});
