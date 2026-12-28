import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
let Klass;
class Node {
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.textContent='';this.listeners={};this.attrs={};this.classList={add:()=>{}};}
 append(...nodes){this.children.push(...nodes);}
 addEventListener(k,v){this.listeners[k]=v;}
 setAttribute(k,v){this.attrs[k]=v;}
 querySelector(tag){for(const c of this.children){if(c.tag===tag)return c;const n=c.querySelector?.(tag);if(n)return n;}return null;}
}
const ctx={HTMLElement:class{attachShadow(){}},customElements:{get(){},define(n,k){Klass=k}},document:{createElement:t=>new Node(t),hidden:false},Intl,Date,Map,Set,Math,Number,JSON};
vm.runInNewContext(fs.readFileSync(new URL('../custom_components/bamlabs_family_hub/frontend/panel.js',import.meta.url),'utf8'),ctx);
const p=new Klass();p._hass={config:{time_zone:'Europe/Vienna'}};
const now=new Date('2026-12-27T23:30:00Z'); // Monday 28th in Vienna.
const today='2026-12-28';
const members=[{id:'a',name:'A',role:'parent',birthday:'1990-12-29'},{id:'b',name:'B',role:'child',birthday:'2015-12-28'}];
const tasks=[
{id:'today',title:'Gemeinsam',due:today,assignees:['a','b'],done_members:['a'],done:false},
{id:'old',title:'Überfällig',due:'2026-12-26',assignees:['a'],done_members:[],done:false},
{id:'old-done',title:'Alt',due:'2026-12-25',assignees:['a'],done_members:['a'],done:true},
{id:'today-done',title:'Erledigt',due:'2026-12-25',assignees:['a'],done_members:['a'],done:true},
{id:'future',title:'Morgen',due:'2026-12-29',assignees:['a'],done_members:[],done:false},
{id:'unassigned',title:'Ohne Person',due:'2026-12-25',assignees:[],done:false}];
const events=[{id:'pa',title:'A Termin',start:today+'T10:00',end:today+'T11:00',members:['a'],repeat:'none'},
{id:'ch',title:'B Termin',start:'2026-12-29T10:00',end:'2026-12-29T11:00',members:['b'],repeat:'none'}];
p.data={_role:'admin',members,tasks,events,task_completions:[{task_id:'today',member_id:'a',date:today},{task_id:'today-done',member_id:'a',date:today},{task_id:'old-done',member_id:'a',date:'2026-12-25'}],routine_checks:[{member_id:'b',date:today}],cockpit_settings:{enabled:true,children:true,cards:{}}};
let d=p.cockpitData(now);
assert.equal(d.iso,today);assert.equal(d.sum.total,4);assert.equal(d.sum.done,2);assert.equal(d.sum.open,2);
assert.equal(d.overdue.length,2);assert.equal(d.birthdays[0].member.id,'b');assert.equal(d.birthdays[0].next.days,0);assert.equal(d.week.tasks,2);assert.equal(d.previous.tasks,1);
d=p.cockpitData(now,'b');assert.equal(d.sum.total,1);assert.equal(d.sum.done,0);assert.equal(d.appointments.length,1);assert.equal(d.appointments[0].event.title,'B Termin');assert.equal(d.week.steps,1);
const parentData=p.data;
p.data={...parentData,_role:'child',_member_id:'b'}; // Even if fixture accidentally contains other profiles, no cockpit leakage.
d=p.cockpitData(now,'a');assert.equal(d.focus,'b');assert.equal(d.perPerson.length,1);assert.equal(d.birthdays.length,1);assert.equal(d.overdue.length,0);assert.equal(d.week.tasks,0);
p.data={...parentData,_role:'child',_member_id:'b',cockpit_settings:{enabled:true,children:false}};
let page=new Node('main');p.renderCockpit(page,true);assert.equal(page.children.length,0);
p.data={...parentData,cockpit_settings:{enabled:false}};page=new Node('main');p.renderCockpit(page);assert.equal(page.children.length,1);assert(!page.children[0].children.some(c=>c.className==='cockpit-grid'));
p.data={...parentData,cockpit_settings:{enabled:true,cards:{greeting:false,progress:false,overdue:false,appointments:false,birthdays:false,weekly:false,shortcuts:false}}};page=new Node('main');p.renderCockpit(page);assert(!page.children[0].children.some(c=>c.className==='cockpit-grid'));
p.data=parentData;page=new Node('main');p.renderCockpit(page);assert(page.children[0].children.some(c=>c.className==='cockpit-grid'));
console.log('Cockpit: timezone, daily and weekly progress, scope, optional cards and render passed.');

// Household plan: only open chores, including overdue, visible to managers only.
p.data={...parentData,household_enabled:true,tasks:[
 {...tasks[0],household:true,household_room:'Küche',household_minutes:10},
 {...tasks[1],household:true,household_room:'Bad',household_minutes:20,household_rotation:['a','b']},
 {...tasks[2],household:true,household_minutes:30},
 {...tasks[4],household:false},
 {id:'later',title:'Später',household:true,due:'2027-01-20',assignees:['a'],done:false,household_minutes:50},
 {id:'undated',title:'Ohne Datum',household:true,assignees:[],done:false}]};
d=p.householdData(now);
assert.equal(d.open.length,4);assert.equal(d.week.length,2);assert.equal(d.overdue.length,1);
assert.equal(d.people[0].minutes,20);assert.equal(d.people[1].minutes,10);
page=new Node('main');p.renderHousehold(page);assert.equal(page.children.length,1);
p.data.household_enabled=false;page=new Node('main');p.renderHousehold(page);
assert.equal(page.children[0].children.length,3);
p.data._role='child';page=new Node('main');p.renderHousehold(page);assert.equal(page.children.length,0);
console.log('Household: date window, completed chores excluded, personal workload and role-specific display passed.');

// Learning manager uses completion snapshots and current-week due dates separately.
const learningMembers=[...members,{id:'c',name:'C',role:'child'}];
function learning(id,assignee,due,kind,done=false){return {id,title:id,assignees:[assignee],due,learning_kind:kind,
 learning_subject:'Mathe',learning_minutes:20,learning_time:'16:00',done,done_members:done?[assignee]:[]};}
const schoolTasks=[learning('overdue','b','2026-12-27','homework'),learning('today','b',today,'study'),
 learning('exam','b','2026-12-30','exam'),learning('done','b',today,'homework',true),
 learning('other','c',today,'test')];
const schoolHistory=[{member_id:'b',task_id:'done',date:today,learning_kind:'homework',learning_subject:'Mathe',learning_minutes:20},
 {member_id:'b',task_id:'last',date:'2026-12-27',learning_kind:'study',learning_subject:'Deutsch',learning_minutes:30},
 {member_id:'c',task_id:'other-history',date:today,learning_kind:'study',learning_subject:'Englisch',learning_minutes:10}];
p.data={...parentData,members:learningMembers,tasks:schoolTasks,task_completions:schoolHistory,learning_enabled:true};
d=p.learningData(now);
assert.equal(d.people.length,2);assert.equal(d.people[0].open.length,3);assert.equal(d.people[0].overdue.length,1);
assert.equal(d.people[0].weekCount,3);assert.equal(d.people[0].weekDone,1);assert.equal(d.people[0].minutes,20);
assert.equal(d.people[0].subjects[0][0],'Mathe');assert.equal(d.people[0].exams.length,1);
page=new Node('main');p.renderLearning(page,false);assert.equal(page.children.length,1);
p.data={...p.data,_role:'child',_member_id:'b'};
d=p.learningData(now);assert.equal(d.people.length,1);assert.equal(d.people[0].member.id,'b');
assert.equal(d.people[0].open.length,3);assert.equal(d.people[0].completed,1);
p.data.members=[learningMembers[1]];page=new Node('main');p.renderLearning(page,true);assert.equal(page.children.length,1);
p.data.learning_enabled=false;page=new Node('main');p.renderLearning(page,true);assert.equal(page.children.length,0);
p.data.learning_enabled=true;p.render=()=>{};p.openLearningEditor({title:'Eigenes Thema',learning_subject:'Lesen'});
let sent;
p.request=(type,payload)=>{sent={type,payload};};
const formParent=new Node('section');p.renderLearningEditor(formParent,p.data.members,true);
const form=formParent.children[0];form.listeners.submit({preventDefault(){}});
assert.equal(sent.type,'learning_self_add');assert.equal(sent.payload.title,'Eigenes Thema');
assert.equal('assignees' in sent.payload,false);assert.equal('points' in sent.payload,false);
p.data={...parentData,members:learningMembers,_role:'parent',learning_enabled:true};
p.editLearning=null;p.learningFilter='b';p.openLearningEditor({title:'Vorbereitung',learning_subject:'Englisch',learning_kind:'study',repeat:'weekly',points:5});
const adminForm=new Node('section');p.renderLearningEditor(adminForm,learningMembers.slice(1),false);
adminForm.children[0].listeners.submit({preventDefault(){}});
assert.equal(sent.type,'task_save');assert.equal(sent.payload.assignees[0],'b');assert.equal(sent.payload.points,5);assert.equal(sent.payload.repeat,'weekly');
console.log('Learning manager: scoped children, weekly progress, historical duration, form payloads and optional display passed.');

// Vacation: date range overlaps, explicit shift precedence, conservative free-day estimates.
const trip={id:'trip',title:'Winterurlaub',start:'2026-12-29',end:'2027-01-03',all_day:true,repeat:'none',members:['a','b'],vacation_kind:'trip',vacation_list_id:'packing'};
const leave={id:'leave',title:'Elternurlaub',start:'2026-12-28',end:'2027-01-02',all_day:true,repeat:'none',members:['a'],vacation_kind:'leave'};
const leave2={...leave,id:'leave2',start:'2026-12-31',end:'2027-01-03'};
const plans=[{member_id:'a',weekday:0,title:'Dienst',time:'08:00',end_time:'16:00'},
 {member_id:'a',weekday:6,title:'Nachtdienst',time:'22:00',end_time:'06:00'}];
const school=[{member_id:'b',weekday:0,title:'Mathe'}];
const holidays=[{member_id:'b',kind:'holiday',start:'2026-12-28',end:'2027-01-06',note:'Weihnachtsferien'}];
p.data={...parentData,_role:'admin',members,events:[trip,leave,leave2],work_plan:plans,school_plan:school,school_absences:holidays,
 work_exceptions:[{id:'override',member_id:'a',date:'2026-12-30',kind:'shift',time:'10:00',end_time:'12:00'},{member_id:'a',date:'2027-01-10',kind:'vacation'}],
 vacation_enabled:true,family_lists:[{id:'packing',member_ids:['a','b'],items:[{done:true},{done:false}]}]};
assert.equal(p.vacationDaysBetween('2027-03-27','2027-03-29'),2); // DST-safe calendar days
d=p.vacationData(now);
assert.equal(d.today,today);assert.equal(d.next.id,'trip');assert.equal(d.countdown,1);
assert.equal(p.workForDate('a',new Date('2026-12-28T12:00:00'))[0].kind,'vacation');
assert.equal(p.workForDate('a',new Date('2026-12-30T12:00:00'))[0].id,'override');
assert.equal(p.vacationAvailability(members[0],new Date('2026-12-28T12:00:00')),'busy'); // previous overnight shift
assert.equal(p.vacationAvailability(members[0],new Date('2026-12-29T12:00:00')),'free');
assert(d.free.some(x=>x.iso==='2026-12-29'));
assert(!d.free.some(x=>x.iso==='2026-12-30'));
assert.equal(d.holidays[0].start,'2026-12-28');assert.equal(d.holidays[0].end,'2027-01-06');
assert.equal(p.vacationYearData(2026)[0].days,3); // 28,29,31 (30 has manual shift)
assert.equal(p.vacationYearData(2027)[0].days,4); // Jan 1–3 plus single vacation change
const vacationParent=p.data;
p.data={...vacationParent,members:[...members,{id:'unknown',name:'Keine Daten',role:'child'}]};
d=p.vacationData(now);assert.equal(d.free.length,0);assert(d.unknown.length>0);
p.data=vacationParent;page=new Node('main');p.renderVacation(page);assert.equal(page.children.length,1);
p.openVacationEditor({vacation_kind:'leave',title:'Urlaub',members:['a']});
const vacationForm=new Node('section');p.renderVacationEditor(vacationForm);
vacationForm.children[0].listeners.submit({preventDefault(){}});
assert.equal(sent.type,'event_save');assert.equal(sent.payload.all_day,true);assert.equal(sent.payload.members.join(','),'a');
assert.equal(sent.payload.vacation_kind,'leave');assert.equal(sent.payload.repeat,'none');
p.data={...vacationParent,_role:'child',_member_id:'b'};
d=p.vacationData(now);assert.equal(d.events.length,1);assert.equal(d.events[0].id,'trip');assert.equal(d.free.length,0);
page=new Node('main');p.renderVacation(page,true);assert.equal(page.children.length,1);
p.data.vacation_enabled=false;page=new Node('main');p.renderVacation(page,true);assert.equal(page.children.length,0);
console.log('Vacation: countdown, overnight shifts, explicit overrides, missing schedules, school breaks, annual counts, scoped display and form passed.');
