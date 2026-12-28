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

// Family board: pinned priority order, expiry, own unread state and form.
const note={id:'n',title:'Morgen',body:'Schultasche vorbereiten',author:'Conny',created_at:'2026-12-27T12:00:00',expires:'2026-12-28',
 priority:'normal',pinned:false,revision:1,recipient_ids:['a','b'],read_by:{b:'2026-12-27T12:30:00'}};
const pinned={...note,id:'pinned',pinned:true,priority:'important',read_by:{}};
const expired={...note,id:'old',expires:'2026-12-27'};
p.data={...parentData,_role:'admin',board_enabled:true,board_reader_id:'a',board_posts:[note,pinned,expired]};
d=p.boardData(now);assert.equal(d.active.length,2);assert.equal(d.active[0].id,'pinned');assert.equal(d.archived.length,1);assert.equal(d.unread.length,2);
p.editBoard=null;page=new Node('main');p.renderBoard(page);assert.equal(page.children.length,1);
p.openBoardEditor(note);
const boardForm=new Node('section');p.renderBoardEditor(boardForm);
boardForm.children[0].listeners.submit({preventDefault(){}});
assert.equal(sent.type,'board_post_save');assert.equal(sent.payload.post_id,'n');assert.equal(sent.payload.revision,1);assert.equal(sent.payload.recipient_ids.join(','),'a,b');
const minimal={id:'own',title:'Eigene Nachricht',body:'Text',author:'Conny',read:false,created_at:'2026-12-27',expires:'',priority:'normal',pinned:false,revision:1};
p.data={...parentData,_role:'child',_member_id:'b',members:[members[1]],board_reader_id:'b',board_enabled:true,board_posts:[minimal,note,expired]};
d=p.boardData(now);assert.equal(d.active.length,1);assert.equal(d.unread.length,1);assert.equal(d.archived.length,0);
p.editBoard=null;page=new Node('main');p.renderBoard(page,true);assert.equal(page.children.length,1);
p.data.board_enabled=false;page=new Node('main');p.renderBoard(page,true);assert.equal(page.children.length,0);
console.log('Board: expiry, pin ordering, own-read state, child DTO scope and form payload passed.');

// Chat view separates private state from the regular dashboard and sends server-bound identity.
p.data={...parentData,_role:'admin',chat_enabled:true,chat_member_id:'a',chat_child_ids:['b'],board_reader_id:'a'};
p.resetChat();p.tab='chat';
const conversation={id:'chat1',name:'B',participants:[{id:'a',name:'A'},{id:'b',name:'B'}],unread:1,can_send:true,last:{body:'Hallo',sender_id:'b',seq:1,at:'2026-12-27T12:00:00'}};
const index={member_id:'a',contacts:[{id:'b',name:'B'}],threads:[conversation],unread:1};
const calls=[];
p._hass={config:{time_zone:'Europe/Vienna'},callWS:async data=>{
 calls.push(data);
 if(data.type.endsWith('/chat_state'))return JSON.parse(JSON.stringify(index));
 if(data.type.endsWith('/chat_messages'))return {thread_id:'chat1',member_id:'a',messages:[{seq:1,sender_id:'b',body:'Hallo',at:'2026-12-27T12:00:00',read_by:[]}],has_more:false};
 if(data.type.endsWith('/chat_read'))return {ok:true};
 if(data.type.endsWith('/chat_send'))return {thread_id:'chat1',seq:2};
 throw Error('unexpected');
}};
await p.refreshChat();assert.equal(p.chatIndex.threads.length,1);
p.chatThread='chat1';await p.refreshChat();assert.equal(p.chatMessages[0].body,'Hallo');
assert(calls.some(c=>c.type.endsWith('/chat_read')&&c.through_seq===1&&c.member_id==='a'));
page=new Node('main');p.renderChat(page);assert.equal(page.children.length,1);
p.chatDraft='Antwort 😊';await p.sendChat();
assert(calls.some(c=>c.type.endsWith('/chat_send')&&c.member_id==='a'&&c.thread_id==='chat1'&&c.body==='Antwort 😊'));
p.resetChat();p.data={...p.data,_role:'child',chat_member_id:null,_tablet_mode:true};page=new Node('main');p.renderChatShortcut(page,true);assert.equal(page.children.length,1);
assert.equal(p.chatMessages.length,0);
console.log('Chat: separate view, personal identity on requests, read receipt and message send, shared-tablet warning passed.');

// Money module: amounts remain integer cents and the two role views are isolated.
assert.equal(p.moneyParse('1,25'),125);assert.equal(p.moneyParse('5.5'),550);
assert.equal(p.moneyParse('0',true),0);
for(const value of ['1,234','1e3','-1','10000.01','0'])assert.throws(()=>p.moneyParse(value));
const account={member_id:'b',name:'B',balance_cents:1000,reserved_cents:400,available_cents:600,entry_count:1,
 entries:[{date:'2026-12-28',note:'Taschengeld',cents:1000}],goals:[{id:'g',title:'Spiel',target_cents:800,reserved_cents:400}],
 requests:[{id:'r',note:'Buch',cents:200,status:'pending'}],schedule:{frequency:'monthly',amount_cents:500,next_due:'2027-01-31'}};
p.data={...parentData,_role:'admin',money_enabled:true};p.resetMoney();p.tab='money';
p.moneyView={enabled:true,manager:true,member_id:null,accounts:[account]};p.moneySelected='b';
page=new Node('main');p.renderMoney(page);assert.equal(page.children.length,1);
p.data={...parentData,_role:'child',money_enabled:true,money_member_id:'b',members:[members[1]]};
const childMoney={enabled:true,manager:false,member_id:'b',accounts:[account]};
p.moneyView=childMoney;page=new Node('main');p.renderMoney(page);assert.equal(page.children.length,1);
let moneyPayload;
p._hass={config:{time_zone:'Europe/Vienna'},callWS:async data=>{moneyPayload=data;return childMoney;}};
await p.moneyAction({member_id:'b',action:'request_create',amount_cents:125,note:'Buch'});
assert.equal(moneyPayload.type,'bamlabs_family_hub/money_action');
assert.equal(moneyPayload.member_id,'b');assert.equal(moneyPayload.amount_cents,125);assert(moneyPayload.client_id);
assert.equal(p.moneyView.member_id,'b');
p.data.money_member_id='other';await p.moneyCall('money_state');assert.equal(p.moneyView,null);
console.log('Money: integer cents, manager and child render, authenticated payload and stale identity rejection passed.');

// Pet manager: profile, task detail, history, manager/child view and identity.
const pet={id:'pet1',name:'Hund',species:'Hund',archived:false,photo:''};
const petTask={id:'pt',pet_id:'pet1',name:'Füttern',category:'feed',start:'2026-12-28',repeat:'daily',clock:'08:00',assignees:['b'],note:'',remind:true,occurrence:'2026-12-28',completed:false};
const petData={enabled:true,manager:true,member_id:null,today:'2026-12-28',profiles:[pet],tasks:[petTask],history:[],people:members};
p.data={...parentData,_role:'admin',pets_enabled:true};p.resetPets();p.tab='pets';p.petView=petData;p.petSelected='pet1';
page=new Node('main');p.renderPets(page);assert.equal(page.children.length,1);
p.data={...parentData,_role:'child',_member_id:'b',pets_enabled:true};p.petView={...petData,manager:false,member_id:'b',people:[]};
page=new Node('main');p.renderPets(page);assert.equal(page.children.length,1);
let petPayload;p._hass={callWS:async data=>{petPayload=data;return {...petData,manager:false,member_id:'b',people:[]};}};
await p.petAction({action:'complete',task_id:'pt',occurrence:'2026-12-28'});
assert.equal(petPayload.type,'bamlabs_family_hub/pet_action');assert.equal(petPayload.task_id,'pt');assert.equal(petPayload.occurrence,'2026-12-28');
p.data._member_id='other';await p.petCall('pet_state');assert.equal(p.petView,null);
console.log('Pets: parent/child render, completion payload and stale identity rejection passed.');

// Documents: date states, parent/child views, personal identity and filtered record payload.
Node.prototype.replaceChildren=function(...nodes){this.children=nodes;};
const doc={id:'doc1',title:'Reisepass',category:'identity',owner_id:'b',owner_name:'B',expires:'2027-01-05',days_left:8,reference:'Mappe',note:'',contact_name:'',phone:'',email:'',shared_ids:['b'],reminder_ids:[],reminder_days:30,archived:false};
const docData={enabled:true,manager:true,member_id:null,today:'2026-12-28',records:[doc],people:members};
p.data={...parentData,_role:'admin',documents_enabled:true};p.resetDocuments();p.tab='documents';p.documentView=docData;
assert.equal(p.documentStatus(doc)[1],'soon');assert.equal(p.documentStatus({...doc,days_left:-1})[1],'late');
page=new Node('main');p.renderDocuments(page);assert.equal(page.children.length,1);
p.data={...parentData,_role:'child',_member_id:'b',documents_enabled:true};p.documentView={...docData,manager:false,member_id:'b',people:[]};
page=new Node('main');p.renderDocuments(page);assert.equal(page.children.length,1);
let docPayload;p._hass={callWS:async data=>{docPayload=data;return {...docData,manager:false,member_id:'b',people:[]};}};
await p.documentCall('document_state');assert.equal(docPayload.type,'bamlabs_family_hub/document_state');
p.data._member_id='other';await p.documentCall('document_state');assert.equal(p.documentView,null);
console.log('Documents: date indicators, role views, personal request and stale identity rejection passed.');

// Print planner: selected people, recurring events, dates, shift exceptions, opt-in external calendar.
const printSnap={start:'2026-12-28',end:'2027-01-03',data:{...parentData,
 school_plan:[{member_id:'b',weekday:0,title:'Mathe',time:'08:00'}],
 school_absences:[{member_id:'b',start:'2026-12-28',end:'2026-12-28',kind:'holiday'}],
 work_exceptions:[{member_id:'a',date:'2026-12-28',kind:'free'}],
 calendar_members:{'calendar.a':'a'}},pets:[{date:'2026-12-28',name:'Füttern',pet_name:'Hund',assignees:['b'],clock:'07:00',completed:false}]};
const prefs={events:true,tasks:true,school:true,work:true,birthdays:true,pets:true,external:true,completed:false,shared:true};
const ext=[{calendar:'calendar.a',title:'HA Termin',start:'2026-12-28T23:30:00Z',end:'2026-12-29T01:00:00Z',all_day:false}];
p._hass={config:{time_zone:'Europe/Vienna'}};
let printModel=p.buildPrintWeek(printSnap,prefs,null,ext);
assert.equal(printModel.days.length,7);
assert(printModel.days[0].rows.some(r=>r.title==='Ferien'));
assert(!printModel.days[0].rows.some(r=>r.title==='Mathe'));
assert(printModel.days[0].rows.some(r=>r.kind==='pets'));
assert(printModel.days[0].rows.some(r=>r.kind==='work'&&r.title==='Frei'));
assert(printModel.days[1].rows.some(r=>r.title==='HA Termin'&&r.time==='00:30'));
assert(!printModel.days[0].rows.some(r=>r.kind==='tasks'&&r.who==='A'));
const onlyChild=p.buildPrintWeek(printSnap,{...prefs,external:false},['b'],ext);
assert(!onlyChild.days.some(d=>d.rows.some(r=>r.kind==='work'||r.title==='HA Termin')));
assert(onlyChild.days[0].rows.some(r=>r.kind==='birthdays'&&r.who==='B'));
assert(p.buildPrintWeek(printSnap,{...prefs,completed:true},null,[]).days[0].rows.some(r=>r.kind==='tasks'&&r.done));
page=new Node('main');p.appendPrintContent(ctx.document,page,printModel,'grid');assert.equal(page.children.length,3);
p.data={...parentData,_role:'admin'};p.resetPrintWeek();p.tab='printweek';p.printAnchor=new Date('2026-12-28T12:00:00');p.printPrefs=prefs;p.printPeople=null;p.printFormat='grid';
let printRequest;p._hass={config:{time_zone:'Europe/Vienna'},callWS:async data=>{printRequest=data;return printSnap;}};
await p.loadPrintWeek();assert.equal(printRequest.type,'bamlabs_family_hub/print_week');assert.equal(printRequest.start,'2026-12-28');
page=new Node('main');p.renderPrintWeek(page);assert.equal(page.children.length,1);
console.log('Print week: selected profiles, date handling, schedule exceptions, formatting and bounded snapshot passed.');
const popupDoc={head:new Node('head'),body:new Node('body'),createElement:t=>new Node(t)};
let invokedPrint=0;const popup={document:popupDoc,opener:{},print:()=>invokedPrint++};
ctx.window={open:()=>popup};p.openPrintDialog(printModel);
assert.equal(popup.opener,null);assert.equal(popupDoc.head.children[0].tag,'style');
assert(popupDoc.head.children[0].textContent.includes('size:A4 landscape'));
popupDoc.body.querySelector('button').listeners.click();assert.equal(invokedPrint,1);
console.log('Print window: safe DOM construction, A4 CSS and print-button action passed (mock browser).');

// Task templates: editable preset copies, date offsets, row selections, and normal task state update.
const template={id:'preset:cleaning',name:'Wochenputz',revision:1,builtin:true,rows:[{title:'Zimmer',description:'',offset:0,points:0,priority:'normal',repeat:'none'},{title:'Wäsche',description:'',offset:2,points:5,priority:'normal',repeat:'weekly'}]};
const templateData={enabled:true,templates:[template],people:members};
p.data={...parentData,_role:'admin',task_templates_enabled:true};p.resetTemplates();p.tab='templates';p.templateView=templateData;
page=new Node('main');p.renderTemplates(page);assert.equal(page.children.length,1);
p.startTemplateEdit(template,true);assert.equal(p.templateDraft.id,'');assert.equal(p.templateDraft.rows.length,2);
p.templateDraft.rows[0].title='Changed';assert.equal(template.rows[0].title,'Zimmer');
page=new Node('main');p.renderTemplates(page);assert.equal(page.children.length,1);
p.startTemplateApply(template);assert.equal(p.templateApply.rows.length,2);
assert.equal(p.templateApply.rows[1].due,p.isoDate(p.addDays(new Date(p.templateApply.base+'T12:00:00'),2)));
page=new Node('main');p.renderTemplates(page);assert.equal(page.children.length,1);
let templateRequest;p._hass={callWS:async data=>{templateRequest=data;return {...templateData,created:1,duplicate:false,tasks:[{id:'fresh',title:'Zimmer'}]};}};
await p.templateAction({action:'apply',template_id:template.id,revision:1,client_id:'batch',items:[{index:0,due:'2026-12-28',points:2,assignees:['b']}]});
assert.equal(templateRequest.type,'bamlabs_family_hub/task_template_action');assert.equal(templateRequest.items[0].points,2);
assert.equal(p.data.tasks[0].id,'fresh');assert.equal(p.templateApply,null);
console.log('Task templates: preset copy, edit and apply forms, date offsets, server payload and task state passed.');

// Weekly review: neutral comparison, future-day labels, personal view, settings and identity check.
const reviewPerson={member_id:'b',name:'B',avatar:'🙂',totals:{tasks:2,steps:3,stars:5},previous:{tasks:1,steps:3,stars:2},active_days:3,highlights:['tasks','regular'],
 days:Array.from({length:7},(_,i)=>({date:p.isoDate(p.addDays(new Date('2026-12-28T12:00:00'),i)),counts:i<3?{tasks:i,steps:1,stars:0}:null}))};
const reviewData={settings:{enabled:true,children:true,family_goal:true},manager:true,member_id:null,offset:0,start:'2026-12-28',end:'2027-01-03',through:'2026-12-30',previous_start:'2026-12-21',previous_through:'2026-12-23',today:'2026-12-30',profiles:[reviewPerson],total:reviewPerson.totals,
 goal:{goal:10,count:5,reward_title:'Ausflug',reward_emoji:'🎁',reward_unlocked:false,reward_claimed:false}};
p.data={...parentData,_role:'admin',weekly_review_settings:reviewData.settings};p.resetReview();p.tab='review';p.reviewView=reviewData;
page=new Node('main');p.renderReview(page);assert.equal(page.children.length,1);
p.data={...parentData,_role:'child',_member_id:'b',weekly_review_settings:reviewData.settings};
p.reviewView={...reviewData,manager:false,member_id:'b'};
page=new Node('main');p.renderReview(page);assert.equal(page.children.length,1);
let reviewPayload;p._hass={callWS:async data=>{reviewPayload=data;return {...reviewData,manager:false,member_id:'b',offset:1,goal:null};}};
await p.reviewCall('weekly_review',{offset:1});assert.equal(reviewPayload.type,'bamlabs_family_hub/weekly_review');assert.equal(reviewPayload.offset,1);assert.equal(p.reviewOffset,1);
p.data._member_id='other';await p.reviewCall('weekly_review',{offset:0});assert.equal(p.reviewView,null);
console.log('Weekly review: role-specific view, daily activity, week navigation and stale profile rejection passed.');

// Compact home screen: overview before extra modules; role-aware grouped navigation.
p.data={...parentData,_role:'admin',members:[],tasks:[],events:[],routines:[],school_plan:[],work_plan:[],work_exceptions:[],
 board_enabled:true,board_reader_id:'a',board_posts:[{id:'p',title:'Mitteilung',recipient_ids:['a'],read_by:{},expires:'',created_at:'2026-12-28'}],
 chat_enabled:true,chat_member_id:'a',chat_unread:2,money_enabled:true,pets_enabled:true,documents_enabled:true,
 weekly_review_settings:{enabled:true,children:true},task_templates_enabled:true,cockpit_settings:{enabled:false}};
p.tab='today';p.externalEvents=[];p._hass={config:{time_zone:'Europe/Vienna'}};
page=new Node('main');p.renderToday(page);
assert.equal(page.children[0].className,'family-overview');
assert.equal(page.children[1].className,'hero-grid');
assert(!page.children.some(c=>c.className?.includes('board-panel')||c.className?.includes('cockpit-panel')));
const modules=p.additionalModules();
assert.equal(modules.length,10);assert.equal(modules.reduce((n,m)=>n+m.unread,0),3);
page=new Node('main');p.renderMore(page);assert.equal(page.children.length,1);
assert(page.children[0].children.some(c=>c.className==='module-menu-grid'));
modules.find(x=>x.id==='board').action();assert.equal(p.tab,'board');
page=new Node('main');p.renderExtraPage(page,'board',false);assert(page.children.some(c=>c.className?.includes('board-panel')));
p.data.cockpit_settings={enabled:true,children:true,cards:{greeting:true,progress:false,overdue:false,appointments:false,birthdays:false,weekly:false,shortcuts:false}};
p.tab='today';page=new Node('main');p.renderToday(page);
assert.equal(page.children[0].className,'family-overview');assert(page.children.at(-1).className.includes('cockpit-panel'));
p.data={...p.data,_role:'child',_member_id:'b',_tablet_mode:true,members:[members[1]],board_posts:[],chat_member_id:null,money_member_id:null};
const tabletModules=p.additionalModules().map(x=>x.id);
assert(tabletModules.includes('board')&&tabletModules.includes('pets')&&tabletModules.includes('review'));
assert(!tabletModules.includes('chat')&&!tabletModules.includes('money')&&!tabletModules.includes('documents')&&!tabletModules.includes('templates'));
p.data={...p.data,_tablet_mode:false,chat_member_id:'b',money_member_id:'b'};
const personalModules=p.additionalModules().map(x=>x.id);
assert(personalModules.includes('chat')&&personalModules.includes('money')&&personalModules.includes('documents'));
console.log('Compact home: overview first, optional cockpit last, grouped modules, unread count and role-aware access passed.');

// Checklist progress remains personal, completion requires every step.
const checklistTask={id:'checklist',title:'Schultasche',assignees:['a','b'],done:false,done_members:[],checklist:['Hefte','Jause'],checklist_progress:{a:[0,1],b:[0]}};
p.data={...parentData,_role:'child',_member_id:'b',tasks:[checklistTask]};
assert.equal(p.checklistReady(checklistTask,'a'),true);assert.equal(p.checklistReady(checklistTask,'b'),false);
let childRow=p.childTaskRow(checklistTask,today);assert.equal(childRow.children[0].disabled,true);
let checkBox=p.renderTaskChecklist(checklistTask,true);
assert.equal(checkBox.children[0].textContent,'📋 1/2 Schritte');assert.equal(checkBox.children.length,2);
let checkPayload;
p.request=async(type,payload)=>{checkPayload={type,...payload};};
const stepInput=checkBox.children[1].children[1].children[0];
stepInput.checked=true;stepInput.listeners.change();
assert.equal(checkPayload.type,'task_checklist_set');assert.equal(checkPayload.member_id,'b');assert.equal(checkPayload.index,1);assert.equal(checkPayload.step,'Jause');
const ed=p.checklistEditor(['A','B']);ed.input.value=' A\n\n B ';assert.equal(ed.read().join('|'),'A|B');
p.data={...parentData,_role:'admin',tasks:[checklistTask]};checkBox=p.renderTaskChecklist(checklistTask);
assert.equal(checkBox.children[0].textContent,'📋 3/4 Schritte');assert.equal(checkBox.children.length,3);
console.log('Checklist: scoped steps, progress, completion gate and request payload passed.');

// Personal gift plans: cost totals, dates, form payload and private navigation.
const giftPlan={id:'gift',revision:1,recipient_id:'b',occasion:'Geburtstag',due:'2026-12-28',budget:5000,archived:false,
 items:[{title:'Buch',cents:1250,status:'bought',note:''},{title:'Spiel',cents:2000,status:'idea',note:''},{title:'Überraschung',cents:null,status:'planned',note:''}]};
const giftData={enabled:true,today:'2026-12-28',people:members,plans:[giftPlan]};
p.data={...parentData,_role:'admin',gift_enabled:true};p.resetGifts();p.tab='gifts';p.giftView=giftData;
const totals=p.giftTotals(giftPlan);assert.equal(totals.spent,1250);assert.equal(totals.estimate,3250);assert.equal(totals.unknown,1);
page=new Node('main');p.renderGifts(page);assert.equal(page.children.length,1);
p.giftStart(null,members[1]);assert.equal(p.giftDraft.due,'2026-12-28');assert.equal(p.giftDraft.occasion,'Geburtstag');
p.giftDraft.items[0].title='Buch';p.giftDraft.items[0].amount='12,50';p.giftDraft.budget='25';
const payload=p.giftPayload(p.giftDraft);assert.equal(payload.items[0].cents,1250);assert.equal(payload.budget,2500);
page=new Node('main');p.renderGifts(page);assert.equal(page.children.length,1);
p.giftStart(giftPlan);p.giftDraft.items[0].title='changed';assert.equal(giftPlan.items[0].title,'Buch');
assert.equal(p.giftPayload(p.giftDraft).revision,1);
let giftRequest;
p._hass={user:{id:'admin'},callWS:async data=>{giftRequest=data;return giftData;}};
await p.giftAction(payload);assert.equal(giftRequest.type,'bamlabs_family_hub/gift_action');assert.equal(p.giftDraft,null);
p.data={...parentData,_role:'child',_member_id:'b',gift_enabled:true};assert(!p.additionalModules().some(m=>m.id==='gifts'));
p.data={...parentData,_role:'admin',gift_enabled:true};p.tab='gifts';p.giftView=giftData;
let resolveGift;p._hass={user:{id:'admin'},callWS:()=>new Promise(resolve=>{resolveGift=resolve;})};
const pendingGift=p.giftCall('gift_state');p.resetGifts();p.tab='more';resolveGift(giftData);await pendingGift;assert.equal(p.giftView,null);
console.log('Gift planner: budget, personal plans, birthday date, form, role-aware menu, stale response rejected.');

// Lightweight chat badge preserves form state and respects quiet hours.
p.data={...parentData,_role:'admin',chat_enabled:true,chat_member_id:'a',chat_unread:0};p.chatBadgeSeen=null;
let badge={member_id:'a',unread:1,latest:'t:1',quiet:false},tones=0;
p.playChatTone=()=>tones++;p._hass={user:{id:'admin'},callWS:async()=>badge};
await p.refreshChatBadge();assert.equal(p.data.chat_unread,1);assert.equal(tones,0);
badge={...badge,unread:2,latest:'t:2'};await p.refreshChatBadge();assert.equal(tones,1);
badge={...badge,unread:3,latest:'t:3',quiet:true};await p.refreshChatBadge();assert.equal(tones,1);
badge={...badge,unread:2,latest:'t:2',quiet:false};await p.refreshChatBadge();assert.equal(tones,1);
let goal={id:'g',title:'Gemeinsam',reward:'Spieleabend',metric:'both',target:5,count:3,start:today,end:today,revision:1,can_claim:false};
const goalData={manager:true,enabled:true,today,goals:[goal]};
p.data={...parentData,_role:'admin',family_goals_enabled:true};p.resetFamilyGoals();p.tab='goals';p.goalsView=goalData;
page=new Node('main');p.renderFamilyGoals(page);assert.equal(page.children.length,1);
p.startFamilyGoal();assert.equal(p.goalsDraft.start,today);assert.equal(p.goalsDraft.target,30);
page=new Node('main');p.renderFamilyGoals(page);assert.equal(page.children.length,1);
p.data={...parentData,_role:'child',_member_id:'b',family_goals_enabled:true};assert(p.additionalModules().some(m=>m.id==='goals'));
p.resetFamilyGoals();p.tab='goals';p.goalsView={...goalData,manager:false};
page=new Node('main');p.renderFamilyGoals(page);assert.equal(page.children.length,1);
console.log('Chat badge quiet/counter and family goal view/draft/child menu passed.');
