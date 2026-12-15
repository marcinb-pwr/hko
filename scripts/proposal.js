'use strict';

// Stage one change in an isolated index. Use the same validators, depth
// calculation and lesson planner that the published catalog uses.
const core=require('../lib/core');
const {assert}=core;
const Concepts=require('../lib/concepts');
const Graph=require('../lib/graph');
const Routes=require('../lib/routes');
const Learner=require('../lib/profile');
const {compute}=require('./connect');
const schema=require('../schema/teaching.schema.json');
const dependencies=require('../data/dependencies.json');

function fields(value,allowed,label) {
  assert(value && typeof value==='object' && !Array.isArray(value) &&
    Object.keys(value).every(k=>allowed.includes(k)), 'Unexpected shape for '+label);
}
function native(value,key) {
  core.validateShape(schema,value,key,schema.properties[key].items);
  return value;
}
function stage(db,draft) {
  fields(draft,['target','dependency','practice','check'],'proposal');
  const {target:id,dependency,practice,check:quiz}=draft;
  const bank=db.reference, source=bank.concepts.byId.get(id);
  assert(source,'Choose one existing source ID as target.');
  assert(['dependency','practice','check'].some(k=>Object.hasOwn(draft,k)),'Empty proposal');
  const edits=[], data=structuredClone(bank.teaching.data);
  const old=bank.graph.nodes.get(id);
  // Rebuild the concept closures so exercises and depth cannot leak back
  // into the cached reference library after a preview or a rejected draft.
  const ref={...bank}, preview={...db,reference:ref};
  ref.concepts=Concepts.index(ref,ref.concepts.references,db.domains,ref.concepts.comparisons,ref.concepts.notes);
  let rows=bank.graph.nodes;
  if(dependency!==undefined) {
    fields(dependency,['requires','scope','why'],'dependency');
    assert(!Object.hasOwn(dependencies,id),'An explicit mapping exists. Review it separately.');
    assert(Array.isArray(dependency.requires) && dependency.requires.every(k=>typeof k==='string' &&
      bank.graph.nodes.has(k)),'Use existing source IDs for prerequisites.');
    rows=compute(preview,{...dependencies,[id]:dependency});
    edits.push({file:'data/dependencies.json',key:id,add:dependency});
  }
  ref.graph=Graph.index(ref,db.domains,rows.values(),bank.graph.bridges);
  if(practice!==undefined) {
    fields(practice,['method','task','answer','transfer'],'practice');
    const record=native({entries:[id],...practice},'practice');
    const prior=data.practice.find(p=>p.entries.includes(id));
    if(prior) {
      assert(prior.entries.length===1,'This exercise is shared across meanings. Review the group before adding a variant.');
      (prior.variants ||= []).push(practice);
      edits.push({file:'data/teaching.json',key:'practice',variantOf:id,add:practice});
    } else {
      data.practice.push(record);
      edits.push({file:'data/teaching.json',key:'practice',add:record});
    }
  }
  if(quiz!==undefined) {
    fields(quiz,['id','question','options'],'check');
    const record=native({entries:[id],...quiz},'checks');
    data.checks.push(record);
    edits.push({file:'data/teaching.json',key:'checks',add:record});
  }
  ref.teaching=Routes.index(preview,data);
  return {preview,edits,old};
}

function check(db,draft) {
  core.guard(JSON.stringify(draft));
  const result={status:'draft',structurallyValid:true,reviewRequired:true};
  if(draft?.status==='draft') {
    const preview=core.preview(db,draft);
    assert(draft.goals.length===1 && draft.goals[0].method,'Use a single classified goal.');
    const goal=draft.goals[0];
    const levels=goal.levels.map(({outcome},i)=>{
      const {steps}=core.plan(preview,[{id:goal.id,level:i+1}]);
      return {outcome,skills:steps.map(s=>s.skill.id)};
    });
    return {...result,kind:'pack',id:goal.id,method:goal.method,levels};
  }
  const {preview,edits,old}=stage(db,draft);
  const {target:id,practice}=draft;
  const plan=profile=>Routes.plan(preview,id,profile,{method:practice?.method});
  const route=plan();
  const first=route.recommendation;
  // Simulate two specific kinds of evidence without opening a real profile.
  const requires=preview.reference.graph.nodes.get(id).requires;
  const prior=plan({...Learner.empty(),study:Object.fromEntries(requires.map(k=>[k,1]))});
  assert(prior.recommendation.id===id,'Direct parent knowledge must unlock this meaning.');
  const scenarios={priorRecall:{known:requires,first:prior.recommendation.id,skipped:prior.skipped}};
  if(route.check) {
    const passed=plan({...Learner.empty(),checkedTerms:{[id]:route.check}});
    assert(passed.recommendation?.id===id && passed.recommendation.stage===3,
      'A check must leave the application open.');
    scenarios.afterQuiz={first:id,stage:3,task:passed.recommendation.task};
  }
  if(practice) {
    const last=route.sessions.flat().at(-1);
    assert(route.worked && last?.task===practice.task && last.transfer?.task===practice.transfer.task,
      'The route does not reach the proposed task.');
  }
  return {...result,kind:'concept',id,source:db.reference.concepts.byId.get(id).url,
    before:{depth:old.depth,basis:old.basis},
    after:{depth:route.depth,basis:route.basis,available:route.availableMethods,quickCheck:route.check,
      first:{id:first.id,term:first.term,task:first.task,why:first.why},
      order:route.steps.map(x=>({id:x.id,state:x.state}))},scenarios,edits};
}

// Construct from a positive list. Never forward a draft with answer keys
// deleted in place. Quiz feedback and links to remediation can leak answers.
function blind(draft) {
  const question=q=>({question:q.question,options:q.options.map(o=>o.text)});
  if(draft.status==='draft') return {tasks:draft.skills.map(s=>({task:s.check,
    ...(s.quiz?{quiz:question(s.quiz)}:{})}))};
  assert(draft.practice || draft.check,'A dependency alone has no exercise to solve.');
  const result={};
  if(draft.practice) result.tasks=[draft.practice.task,draft.practice.transfer.task];
  if(draft.check) result.quiz=question(draft.check);
  return result;
}
module.exports={check,blind};
