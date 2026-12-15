'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {faces,face,solved,turn,run,setup,lessons}=require('../lib/cube');

test('face turns preserve whole sticker identities and follow the outside view',()=>{
  const marked=Array.from({length:54},(_,i)=>String.fromCharCode(i+65)).join('');
  for(const key of [...faces,'x','y']){
    const once=turn(marked,key);
    assert.equal(new Set(once).size,54);
    assert.equal(turn(once,key+'′'),marked);
    assert.equal(turn(turn(marked,key+'2'),key+'2'),marked);
    assert.equal(run(marked,[key,key,key,key].join(' ')),marked);
    if(faces.includes(key)){
      const before=face(marked,key);
      assert.equal(face(once,key),[6,3,0,7,4,1,8,5,2].map(i=>before[i]).join(''));
      for(const f of faces) assert.equal(face(marked,f)[4],face(once,f)[4]);
    }
  }
  assert.equal(face(turn(solved,'R'),'U'),'YYGYYGYYG');
  assert.equal(face(turn(solved,'U'),'F'),'OOOGGGGGG');
  assert.equal(face(turn(solved,'F'),'U'),'YYYYYYRRR');
  assert.throws(()=>turn(solved,'U3'),/Unknown turn/);
});

test('one continuous worked scramble reaches every stated checkpoint',()=>{
  let state=run(solved,setup);
  const end=i=>lessons[i].states.at(-1);
  const sides=['F','B','L','R'];
  const white=s=>assert.equal(face(s,'D'),'WWWWWWWWW');
  const matches=(s,i)=>sides.filter(key=>face(s,key)[i]===face(s,key)[4]);
  const cross=(s,f)=>[1,3,5,7].map(i=>face(s,f)[i]).join('');
  assert.equal(face(state,'F')[5]+face(state,'R')[3],'WG');
  for(const l of lessons){
    assert.equal(l.states[0],state);
    state=run(state,l.moves.join(' '));
    assert.equal(l.states.at(-1),state);
  }
  assert.equal(face(end(0),'U')[5]+face(end(0),'F')[1],'WG');
  assert.equal(cross(end(1),'U'),'WWWW');
  assert.equal(cross(end(2),'D'),'WWWW');
  assert.deepEqual(matches(end(2),7),sides);
  assert.equal(face(end(3),'D')[2],'W');
  for(let i=4;i<=9;i++){
    white(end(i));
    for(let j=i>=6?3:6;j<=8;j++) assert.deepEqual(matches(end(i),j),sides);
  }
  assert.equal(cross(end(6),'U').slice(1,3),'YY');
  assert.equal(cross(end(7),'U'),'YYYY');
  assert.deepEqual(matches(end(7),1),['B','R']);
  assert.deepEqual(matches(end(8),1),sides);
  const corner=(s,k)=>k.map(([f,i])=>face(s,f)[i]).sort().join('');
  for(const k of [['U8','F2','R0'],['U6','L2','F0'],['U2','R2','B0'],['U0','B2','L0']])
    assert.equal(corner(end(9),k),corner(solved,k));
  assert.equal(face(end(10),'D')[2],'Y');
  assert.equal(face(end(11),'D'),'YYYYYYYYY');
  assert.equal(state,turn(solved,'x2'));
});
