'use strict';

// GitHub profiles and Agent Skills are the two editable inputs. Keep the
// platform adapters small enough to inspect without any package installs.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
const roles=['librarian','mapper','teacher','solver','reviewer','breadth'];
const skills=['swarm','learn','map','author','review','breadth'];

// The portable subset is intentionally narrow. Reject unsupported metadata
// rather than silently dropping a tool policy when changing hosts.
function profiles() {
  const files=new Map();
  for(const role of roles) {
    const name='hko-'+role;
    const source=read('.github/agents/'+name+'.agent.md');
    const match=/^---\nname: ([a-z-]+)\ndescription: (".*")\ntools: (\[.*\])\n---\n\n([\s\S]+)$/.exec(source);
    assert(match && match[1]===name,'Invalid agent header '+name);
    const [, ,description,tools,body]=match;
    const summary=JSON.parse(description);
    assert(typeof summary==='string' && summary.trim() && summary.length<=500 && body.trim(),name);
    assert.deepEqual(JSON.parse(tools),role==='solver'?[]:['read','search']);
    const toml='name = '+JSON.stringify(name)+'\ndescription = '+description+
      '\ndeveloper_instructions = """\n'+body+'"""\n';
    assert(!/"""|\\/.test(body),'Use plain text in '+name+' for portable TOML');
    files.set('.codex/agents/'+name+'.toml',toml);
    // Claude needs a resolvable tool. The solver is instructed to use none.
    const allowed=role==='solver'?['Read']:['Read','Grep','Glob'];
    const md='---\nname: '+name+'\ndescription: '+description+'\nmodel: inherit\ntools: '+
      JSON.stringify(allowed)+'\n---\n\n'+body;
    files.set('.claude/agents/'+name+'.md',md);
    files.set('.factory/droids/'+name+'.md',md);
  }
  for(const skill of skills) {
    const name='hko-'+skill;
    const source=read('.agents/skills/'+name+'/SKILL.md');
    const match=/^---\nname: ([a-z-]+)\ndescription: (".*")\n---\n\n# [^\n]+\n\n([\s\S]+)$/.exec(source);
    assert(match && match[1]===name && JSON.parse(match[2]).trim() && match[3].trim(),
      'Invalid skill header '+name);
    files.set('.claude/skills/'+name+'/SKILL.md',source);
  }
  return files;
}

function sync(write=false) {
  const files=profiles(),changed=[];
  for(const [file,text] of files) {
    const dest=path.join(root,file);
    if(fs.existsSync(dest) && read(file)===text) continue;
    changed.push(file);
    if(write) {
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      fs.writeFileSync(dest,text);
    }
  }
  assert(write || !changed.length,'Run npm run agents:sync to update '+changed.join(', '));
  return {roles:roles.length,skills:skills.length,adapters:files.size,updated:changed};
}
if(require.main===module) {
  const [cmd='check',...rest]=process.argv.slice(2);
  assert(!rest.length && ['sync','check'].includes(cmd),'Use node scripts/agents.js check or sync');
  console.log(sync(cmd==='sync'));
}
module.exports={roles,skills,profiles,sync};
