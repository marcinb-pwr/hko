'use strict';
// A teaching diagram. Each sticker has a lattice position and a face normal.
// Faces are stored in reading order as seen from outside the puzzle.
const CubeLesson=(()=>{
  const axes={
    U:[[0,1,0],[1,0,0],[0,0,1]], R:[[1,0,0],[0,0,-1],[0,-1,0]],
    F:[[0,0,1],[1,0,0],[0,-1,0]], D:[[0,-1,0],[1,0,0],[0,0,-1]],
    L:[[-1,0,0],[0,0,1],[0,-1,0]], B:[[0,0,-1],[-1,0,0],[0,-1,0]]
  };
  const faces=Object.keys(axes);
  const solved='YOGWRB'.split('').map(v=>v.repeat(9)).join('');
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const slots=faces.flatMap(f=>{
    const [normal,right,down]=axes[f];
    return Array.from({length:9},(_,j)=>[
      normal.map((v,i)=>v+(j%3-1)*right[i]+(Math.floor(j/3)-1)*down[i]),normal]);
  });
  const lookup=new Map(slots.map((s,i)=>[String(s),i]));
  const permutations={};
  for(const name of [...faces,'x','y']) {
    const axis=axes[name==='y'?'U':name==='x'?'R':name][0];
    const rotate=v=>axis.map((a,i)=>a*dot(axis,v)+v[(i+1)%3]*axis[(i+2)%3]-v[(i+2)%3]*axis[(i+1)%3]);
    permutations[name]=slots.map(([p,n],i)=>faces.includes(name) && dot(axis,p)!==1 ?
      i : lookup.get(String([rotate(p),rotate(n)])));
  }
  function turn(state,move) {
    if(!/^[URFDLBxy][2′']?$/.test(move)) throw Error('Unknown turn '+move);
    const perm=permutations[move[0]];
    const count=move.length===1?1:move[1]==='2'?2:3;
    for(let n=0;n<count;n++){
      const target=[];
      perm.forEach((dest,src)=>{target[dest]=state[src];});
      state=target.join('');
    }
    return state;
  }
  const parse=s=>s.trim().replaceAll("'",'′').split(/\s+/).filter(Boolean);
  const run=(s,moves)=>parse(moves).reduce(turn,s);
  const face=(s,f)=>s.slice(9*faces.indexOf(f),9*faces.indexOf(f)+9);
  // One continuous, reproducible example. The two whole-cube rotations
  // change the viewer's reference frame along with all six centers.
  const setup="F2 U L2 U2 L2 F2 U′ B2 U′ L2 R2 U2 R D U B′ U′ B2 D U′ B′ L′";
  const insert='R U R′ U′';
  const scenes=[
    ['cross','Find a white edge','R',
      'Find the white sticker at the right edge of the green face. Its green partner is on the orange side. Follow both stickers as the edge moves up.',
      'White now faces up, next to the yellow center. Green faces you. You have two white petals, including the one at the back.',
      'Look for a piece with two colors. For an edge in the middle row, turn the neighboring side that can lift white onto the top. Turn the top first to leave an empty space for it.'],
    ['cross','Complete the daisy','F2 L′',
      'The next white sticker faces down, under the green center. A half turn brings it to the top. Then lift the white edge on the left.',
      'Four white edges surround the yellow center. Ignore the corner stickers.',
      'White underneath? Turn its side halfway. White facing sideways in the top or bottom row? Turn that side a quarter turn to bring the edge into the middle row. Protect finished petals by moving them out of the way first.'],
    ['cross','Align the white cross','U F2 R2 B2 L2',
      'Turn the top once to bring green above green. In this example all four pairs now match. Turn each matching side halfway to send its white edge down.',
      'Look underneath for a white plus sign. On each side the lower middle sticker must also match its center.',
      'Match one petal at a time. Turn the top until its other color sits above its own center, then turn that side halfway. Repeat for the remaining petals.'],
    ['first-layer','First white corner',insert,
      'The white, green and orange corner sits above its home at the top front right. Keep the green center facing you for all four turns.',
      'The front right corner now shows white underneath and matches both side centers. The cross has returned.',
      'Keep white down. Turn the whole cube to put the target slot at front right. Use U turns to bring its corner directly above it. Repeat all four turns until the corner fits. A wrong corner in the slot comes out with one group.'],
    ['first-layer','Finish the white layer','y2 '+insert,
      'Turn the whole cube so blue faces you. The other unsolved white corner is above the front right slot. Use the same four turns.',
      'The bottom is white and all four lower side rows match their centers.',
      'A white face with a mismatched side row means a corner is in the wrong slot. Bring it to the top with a full group, then find its home using all three colors.'],
    ['middle','Middle edge · right','U R U′ R′ U′ F′ U F',
      'The top edge above the blue center shows blue toward you and red above. The red center is on the right, so the edge belongs on the right.',
      'The front right edge now joins the blue and red centers. The white layer is intact.',
      'Choose a top edge without yellow. Match its side color to the center below it and face that center. The sticker facing up tells you which way to insert.'],
    ['middle','Middle edge · left','y2 U′ L′ U L U F U′ F′',
      'Turn the whole cube until green faces you. Red on the top of the green edge now points to the left slot. Use the mirrored group.',
      'All four side faces have two matching lower rows. White is still complete.',
      'If every top edge contains yellow, use the appropriate insertion to put a temporary edge into a wrong middle slot. The trapped edge will come out on top.'],
    ['top-cross','Make the yellow cross','F R U R′ U′ F′',
      'Look at the four edge positions around the yellow center. In this example the yellow edges form a horizontal line. Keep it left to right.',
      'Yellow forms a plus sign. The side colors of the plus may still be out of order.',
      'Only the center is yellow? Start from any front. For an L, put its yellow arms at the back and left. For a line, hold it horizontally. Complete the group, check the new pattern and repeat if needed.'],
    ['top-cross','Align yellow edges','R U R′ U R U2 R′ U',
      'Check the upper middle sticker of each side. The two matching sides here are at the back and right. Keep those positions while you turn.',
      'All four upper middle stickers now match the centers below them.',
      'Turn U until two or four edge colors match their centers. With four, skip this group. With opposite matches, do one group, find the new pair and place adjacent matches at back and right.'],
    ['finish','Place yellow corners','U R U′ L′ U R′ U′ L',
      'The top front right corner belongs between yellow, green and orange. Keep it there. The group cycles the other three corners.',
      'The three colors of every top corner match the three neighboring centers, even where yellow faces sideways.',
      'Look at all three stickers of each corner. Hold one correctly placed corner at top front right. If none are home, run the group from any side and check again. Stop as soon as all are home.'],
    ['finish','Twist the first corner','x2 '+insert+' '+insert,
      'Flip the entire cube so yellow faces down. The first twisted corner is at bottom front right. Work in complete groups of four turns, twice here.',
      'That corner now shows yellow underneath. The disturbed upper layers are expected.',
      'Hold the cube still after the flip. Always finish the fourth turn, even if yellow appeared on turn three. Check the bottom front right sticker after each group.'],
    ['finish','Twist the next corner','D '+insert+' '+insert+' '+insert+' '+insert,
      'Turn only the bottom layer to bring the next twisted corner to bottom front right. Repeat the group four times in this example.',
      'All the yellow stickers now face down. Only the bottom row needs realignment.',
      'Use only D turns between corners. Keep the same front center and finish each four-turn group before checking the corner. Continue until yellow is complete.'],
    ['finish','Align the last row','D′',
      'Look at the side centers. A final bottom turn brings the last row home.',
      'Six solid faces. Try a different scramble and choose the moves from the patterns you see.',
      'Turn the bottom layer until its colors line up with the centers. If other rows remain broken, check for a missed fourth turn or a change of front during the corner twists.']
  ];
  let state=run(solved,setup);
  const lessons=scenes.map(([skill,title,sequence,watch,check,help])=>{
    const moves=parse(sequence);
    const states=[state];
    for(const move of moves) states.push(state=turn(state,move));
    return {skill,title,moves,states,watch,check,help};
  });
  return {faces,solved,turn,parse,run,face,setup,lessons};
})();
if(typeof module!=='undefined') module.exports=CubeLesson;
