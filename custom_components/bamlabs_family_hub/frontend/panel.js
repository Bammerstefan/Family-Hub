/* BamLabs Family Hub — no external libraries, local Home Assistant storage. */
const FAMILY_HUB_UI_VERSION = "1.24.0";
class BamLabsFamilyHubPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode: "open"});
    this.data = {school_years:[],school_year_active:{},birthday_settings:{enabled:false,days_before:7,hour:8},members: [], tasks: [], routines: [], routine_checks: [], events: [], external_calendars: [], calendar_members: {}, rewards: [], pro_savings_goals: [], pro_goal_history: [], pro_goal_requests: [], pro_badge_settings: {}, pro_badge_awards: [], point_entries: [], task_completions: [], school_plan: [], school_modes: {}, school_absences: [], school_holiday_settings: {}, school_holiday_cache: {}, school_pack_settings: {}, school_pack_checks: [], work_plan: [], work_exceptions: [], family_lists: [], family_challenge: {enabled:false,goal:30}, overview_settings:{order:["tasks","events","work","birthdays","school","meals"],hidden:[]}};
    this.externalEvents = [];
    this.externalSources = [];
    this.externalError = "";
    this.externalBusy = false;
    this.externalRange = "";
    this.externalLastSync = null;
    this.externalLastAttempt = 0;
    this._syncInterval = null;
    this.calendarMode = "month";
    this.calendarAnchor = new Date();
    this.childCalendarAnchor = new Date();
    this.childCalendarDay = this.isoDate(new Date());
    this.weekAnchor = new Date();
    this.weekMemberFilter = "";
    this.editEvent = null;
    this.editVacation = null;
    this.editBoard = null;
    this.moneyView=null;this.moneySelected="";this.moneyBusy=false;this.moneyError="";this.moneyEpoch=0;this.moneyRetry=null;
    this.chatIndex=null;this.chatThread=null;this.chatMessages=[];this.chatMore=false;
    this.chatDraft="";this.chatRecipients=[];this.chatGroupName="";this.chatClientId="";
    this.chatPending=false;this.chatSendQueued=false;this.chatError="";this.chatEpoch=0;this.chatTimer=null;this.chatSettingsOpen=false;
    this.boardArchiveOpen = false;
    this.vacationYear = null;
    this.tab = "today";
    this._lastRenderedTab = null;
    this.mealWeekAnchor = new Date();
    this.mealWeekData = null;
    this.mealWeekBusy = false;
    this.mealWeekError = "";
    this.busy = false;
    this.loaded = false;
    this.error = "";
    this.editMember = null;
    this.editTask = null;
    this.editLearning = null;
    this.learningFilter = "";
    this.editRoutine = null;
    this.editSchool = null;
    this.schoolNewFor = null;
    this.schoolNewDay = 0;
    this.editSchoolAbsence = null;
    this.schoolAbsenceOpen = false;
    this.packOpenFor = {};
    this.packDay = "tomorrow";
    this.editWork = null;
    this.workNewFor = null;
    this.workNewDay = 0;
    this.editList = null;
    this.listTypeFilter = "all";
    this.childAccounts = null;
    this.qrFor = null;
    this.childForm = null;
    this.showCalendarSetup = false;
    this.pushDevices = [];
    this.pushDevicesLoaded = false;
    this.pushSettingsOpen = false;
    this.notificationCenterOpen = false;
    this.overviewSettingsOpen = false;
    this.maintenanceOpen = false;
    this.maintenanceReport = null;
    this.overviewDraft = null;
    this.taskFilter = "";
    this.backendVersion = "";
    this.savedNotice = "";
    this.displayMode = false;
    this.displaySlide = 0;
    this.displaySettingsOpen = false;
    this._displayInterval = null;
    this._lastSlide = Date.now();
    this._mountedOnce = false;
  }
  connectedCallback() {
    // HA normally re-mounts the custom panel after navigating away and back.
    // On re-entry, return the restricted tablet account to the name selection.
    if (this._mountedOnce && this.loaded && this._hass && this.data._tablet_mode) {
      this.displayMode=false;
      this.load();
    }
    this._mountedOnce=true;
    // Refresh visible calendar data regularly while this panel is mounted.
    // Home Assistant's Google integration remains responsible for Google polling.
    if (!this._displayInterval) {
      this._displayInterval = setInterval(() => {
        if(!this.isConnected || !this.loaded || !this.displayMode)return;
        const settings=this.data.display_settings||{};
        const seconds=settings.rotate_seconds||30;
        if(Date.now()-this._lastSlide>=seconds*1000) {
          this.displaySlide+=1;
          this._lastSlide=Date.now();
          this.render();
        } else {
          const clock=this.shadowRoot.querySelector(".display-time");
          const date=this.shadowRoot.querySelector(".display-date");
          const now=new Date();
          if(clock)clock.textContent=now.toLocaleTimeString("de-AT",{hour:"2-digit",minute:"2-digit"});
          if(date)date.textContent=now.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
        }
      }, 10000);
    }
    if(!this.chatUnlockHandler){this.chatUnlockHandler=()=>this.unlockChatTone();this.addEventListener("pointerdown",this.chatUnlockHandler);}
    if(!this.chatTimer)this.chatTimer=setInterval(()=>{
      if(this.isConnected&&this.loaded&&!document.hidden&&!this.busy){this.refreshChatBadge().then(()=>{if(this.tab==="chat"&&!this.chatSettingsOpen)this.refreshChat();});}
    },5000);
    if (!this._syncInterval) {
      this._syncInterval = setInterval(() => {
        if (this.isConnected && this.loaded && this._hass && !this.cockpitEdit){this.refreshExternalEvents(true);this.refreshCockpit();}
      }, 5 * 60 * 1000);
    }
  }
  disconnectedCallback() {
    if(this.chatUnlockHandler){this.removeEventListener("pointerdown",this.chatUnlockHandler);this.chatUnlockHandler=null;}
    if(this.chatAudio){this.chatAudio.close().catch(()=>{});this.chatAudio=null;}this.chatBadgeSeen=null;
    if(this.chatTimer)clearInterval(this.chatTimer);this.chatTimer=null;this.resetChat();this.resetMoney();this.resetPets();this.resetDocuments();this.resetGifts();this.resetFamilyGoals();this.resetPrintWeek();this.resetTemplates();this.resetReview();
    if (this._displayInterval) clearInterval(this._displayInterval);
    this._displayInterval=null;
    if (this._syncInterval) clearInterval(this._syncInterval);
    this._syncInterval = null;
  }
  set hass(value) {
    if(this.giftSessionUid!==value?.user?.id){this.chatBadgeSeen=null;this.resetChat();this.resetFamilyGoals();this.giftSessionUid=value?.user?.id;this.resetGifts();if(["gifts","chat","goals"].includes(this.tab)){this.tab="today";this.render();}}
    this._hass = value;
    if (!this.loaded && !this.busy) this.load();
  }
  async load() {
    if (!this._hass) return;
    this.busy = true;
    try {
      this.data = await this._hass.callWS({type:"bamlabs_family_hub/tablet_enter"});
      this.editLearning=null;this.learningFilter="";this.editVacation=null;this.editBoard=null;this.boardArchiveOpen=false;this.resetChat();this.resetMoney();this.resetPets();this.resetDocuments();this.resetGifts();this.resetFamilyGoals();this.resetPrintWeek();this.resetTemplates();this.resetReview();
      this.tab = "today";
      this.mealWeekData = null;
      this.loaded = true;
      this.error = "";
      this.checkVersion();
      if (["admin","parent"].includes(this.data._role)) {
        if(this.data._role === "admin"){this.loadCalendarSources();this.loadPushDevices();}
        this.refreshExternalEvents();
        // Read-only preview, loaded only if Meal Planner is present.
        if (this.data._meal_planner_available) this.loadMealWeek();
      }
    } catch(e) { this.error = e.message || String(e); }
    finally { this.busy = false; this.render(); }
  }
  async checkVersion() {
    try {
      const info = await this._hass.callWS({type:"bamlabs_family_hub/version"});
      this.backendVersion = info.backend_version || "unbekannt";
    } catch (e) {
      this.backendVersion = "nicht abrufbar";
    }
    this.render();
  }
  reloadHub() {
    // A cache-busted page navigation refreshes the browser view.
    // Installing a new integration release is done through Marketplace.
    const url = new URL(window.location.href);
    url.searchParams.set("family_hub_refresh", String(Date.now()));
    window.location.assign(url.toString());
  }
  async request(type, payload={}) {
    if (this.busy) return;
    this.busy = true;
    try {
      this.data = await this._hass.callWS({type:`bamlabs_family_hub/${type}`, ...payload});
      this.error = "";
      const saveLabels={chat_settings_save:"Chat-Einstellungen",board_settings_save:"Pinnbrett",board_post_save:"Mitteilung",board_reader_save:"Lesebestätigungsprofil",board_read:"Lesebestätigung",vacation_settings_save:"Urlaubsmanager",vacation_checklist_create:"Reisecheckliste",learning_settings_save:"Lernmanager",learning_self_add:"Lernaufgabe",household_settings_save:"Haushaltsplan",cockpit_settings_save:"Familiencockpit",points_adjust:"Punktestand",display_settings_save:"Bildschirmmodus",calendar_select:"Kalenderauswahl",calendar_member_assign:"Kalenderzuordnung",reminder_settings_save:"Erinnerungseinstellungen",push_settings_save:"Handy-Einstellungen",member_save:"Familienmitglied",task_save:"Aufgabe",routine_save:"Tagesablauf",school_save:"Wochenplan-Eintrag",school_mode_save:"Plantyp",school_absence_save:"Ferien / Abwesenheit",school_pack_config_save:"Schultaschen-Packliste",work_save:"Dienstplan",list_save:"Liste",list_item_add:"Listeneintrag",list_reset:"Liste",tablet_settings_save:"Tablet-Zugang",challenge_settings_save:"Familien-Challenge",family_reward_claim:"Familienbelohnung",event_save:"Termin",reward_save:"Belohnung",pro_goal_save:"PRO-Sparziel",pro_goal_deposit:"Sterne zurückgelegt",pro_goal_complete:"Wunsch abgeschlossen",pro_goal_request:"Sparwunsch angefragt",pro_goal_request_decide:"Sparwunsch bearbeitet",pro_badge_settings_save:"Abzeichen-Einstellung"};
      this.savedNotice = saveLabels[type] ? `✅ ${saveLabels[type]} erfolgreich gespeichert.` : "";
      if(type === "tablet_settings_save" && this.childAccounts) this.childAccounts.tablet_user_id=payload.user_id;
      this.editMember = null;
      this.editTask = null;
      if(["task_save","learning_self_add","learning_settings_save"].includes(type))this.editLearning=null;
      this.editEvent = null;
      if(["event_save","vacation_settings_save"].includes(type))this.editVacation=null;
      if(["board_post_save","board_settings_save"].includes(type))this.editBoard=null;
      if(["chat_settings_save","board_reader_save"].includes(type))this.resetChat();
      if (type === "list_save") this.editList = null;
    } catch(e) { this.error = e.message || String(e); this.savedNotice = ""; }
    finally { this.busy = false; this.render(); if(this.tab==="chat")this.refreshChat(); }
  }
  async loadCalendarSources() {
    if (!this._hass) return;
    try { this.externalSources = await this._hass.callWS({type:"bamlabs_family_hub/calendar_sources"}); this.render(); }
    catch(e) { this.externalError = e.message || String(e); this.render(); }
  }
  async selectCalendars(ids) {
    if (!this._hass || this.externalBusy) return;
    this.externalBusy = true;
    try {
      this.data = await this._hass.callWS({type:"bamlabs_family_hub/calendar_select", entity_ids:ids});
      this.externalEvents = []; this.externalRange = ""; this.externalLastSync = null; this.externalError = "";
      this.savedNotice = "✅ Kalenderauswahl erfolgreich gespeichert.";
    } catch(e) { this.externalError = e.message || String(e); }
    finally { this.externalBusy = false; this.render(); this.refreshExternalEvents(); }
  }
  async assignCalendarMember(entityId, memberId) {
    if (!this._hass || this.externalBusy) return;
    this.externalBusy = true;
    try {
      this.data = await this._hass.callWS({type:"bamlabs_family_hub/calendar_member_assign", entity_id:entityId, member_id:memberId});
      this.externalError = "";
      this.savedNotice = "✅ Kalenderzuordnung erfolgreich gespeichert.";
    } catch(e) {this.externalError = e.message || String(e); this.savedNotice = "";}
    finally {this.externalBusy = false; this.render();}
  }
  calendarMemberPicker(src) {
    const wrap = this.el("label","field");
    wrap.append(this.el("span","field-title",`Person für „${src.name}“`));
    const dropdown = this.el("select");
    const blank = this.el("option",null,"Gemeinsamer Kalender (grün)"); blank.value = ""; dropdown.append(blank);
    for(const member of this.data.members) {
      const opt = this.el("option",null,member.name); opt.value = member.id; dropdown.append(opt);
    }
    dropdown.value = (this.data.calendar_members || {})[src.id] || "";
    dropdown.addEventListener("change",()=>this.assignCalendarMember(src.id,dropdown.value));
    wrap.append(dropdown);
    return wrap;
  }
  async refreshExternalEvents(force=false) {
    if (!this._hass || !this.loaded || this.externalBusy || this.data._role === "child") return;
    // Avoid repeated network requests when the user quickly changes views.
    if (force && Date.now() - this.externalLastAttempt < 15000) return;
    const a=this.tab === "week" ? this.weekAnchor : this.calendarAnchor;
    const start=this.addDays(this.monday(new Date(a.getFullYear(),a.getMonth(),1)),-7);
    const end=this.addDays(this.monday(new Date(a.getFullYear(),a.getMonth()+1,0)),13);
    const from=this.isoDate(start), to=this.isoDate(end), range=`${from}|${to}`;
    if (!force && this.externalRange===range) return;
    if (!(this.data.external_calendars||[]).length) { this.externalEvents=[];this.externalRange=range;this.render();return; }
    this.externalBusy = true;
    this.externalLastAttempt = Date.now();
    try {
      const result = await this._hass.callWS({type:"bamlabs_family_hub/calendar_events", start:from, end:to});
      if(!["admin","parent"].includes(this.data._role))return;
      this.externalEvents = result.events || []; this.externalRange = range;
      this.externalLastSync = new Date();
      this.externalError = "";
    } catch(e) { this.externalError = e.message || String(e); }
    finally { this.externalBusy = false; this.render(); }
  }
  el(tag, cls, value) {
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(value!==undefined) node.textContent=value;
    return node;
  }
  memberName(id) { return this.data.members.find(m=>m.id===id)?.name || "Unbekannt"; }
  completedFor(task, mid) {return (task.done_members || (task.done ? task.assignees || [] : [])).includes(mid);}
  completedForAll(task) {return (task.assignees || []).length ? task.assignees.every(mid=>this.completedFor(task,mid)) : !!task.done;}
  checklistReady(task,mid) {
    return !(task.checklist||[]).length||this.completedFor(task,mid)||(!task.assignees?.length&&task.done)||
      (task.checklist_progress?.[mid]||[]).length===task.checklist.length;
  }
  setTaskMember(taskId, memberId) {
    const task=this.data.tasks.find(t=>t.id===taskId);
    if(task&&!this.checklistReady(task,memberId)){
      this.checklistOpen??=new Set();this.checklistOpen.add(taskId);this.tab="tasks";this.taskFilter=memberId||"";this.editTask=null;this.render();return;
    }
    return this.request("task_toggle",{task_id:taskId,member_id:memberId});
  }
  checklistEditor(value,change=null) {
    const field=this.el("label","field full");field.append(this.el("span","field-title","📋 Checkliste (optional)"));
    const input=this.el("textarea");input.value=(value||[]).join("\n");input.rows=4;input.maxLength=4830;
    input.placeholder="Ein Schritt pro Zeile, z. B.\nHefte einpacken\nJausenbox vorbereiten";
    const read=()=>input.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if(change)input.addEventListener("input",()=>change(read()));
    field.append(input,this.el("span","small","Bis zu 30 Schritte, je 160 Zeichen. Nach allen Schritten die Aufgabe als erledigt markieren."));
    return {field,input,read};
  }
  renderTaskChecklist(task,child=false) {
    const box=this.el("details","task-checklist");const steps=task.checklist||[];
    const people=child?[this.data._member_id]:(task.assignees?.length?task.assignees:[""]);
    const doneCount=mid=>this.completedFor(task,mid)||(!task.assignees?.length&&task.done)?steps.length:(task.checklist_progress?.[mid]||[]).length;
    const total=people.length*steps.length,done=people.reduce((n,mid)=>n+doneCount(mid),0);
    box.append(this.el("summary",null,"📋 "+done+"/"+total+" Schritte"));
    this.checklistOpen??=new Set();box.open=this.checklistOpen.has(task.id);
    box.addEventListener("toggle",()=>{if(box.open)this.checklistOpen.add(task.id);else this.checklistOpen.delete(task.id);});
    for(const mid of people){
      const group=this.el("div","task-checklist-person");
      const finished=child?!!task.done:(mid?this.completedFor(task,mid):!!task.done);
      const checked=new Set(task.checklist_progress?.[mid]||[]);
      if(!child&&people.length>1)group.append(this.el("strong",null,this.memberName(mid)+" · "+doneCount(mid)+"/"+steps.length));
      for(const [index,step] of steps.entries()){
        const label=this.el("label","person-choice task-checklist-step"),cb=this.el("input","check");
        cb.type="checkbox";cb.checked=finished||checked.has(index);cb.disabled=this.busy||finished;
        cb.addEventListener("change",()=>{this.checklistOpen.add(task.id);this.request("task_checklist_set",{task_id:task.id,member_id:mid,index,step,checked:cb.checked});});
        label.append(cb,this.el("span",null,step));group.append(label);
      }
      group.append(this.el("p","small",finished?"Zum Ändern zuerst die Aufgabe wieder öffnen.":doneCount(mid)===steps.length?"Alle Schritte geschafft! Jetzt die Aufgabe als erledigt markieren.":"Alle Schritte abhaken, dann Aufgabe abschließen."));
      box.append(group);
    }
    return box;
  }

  dateLabel(value) { if (!value) return "Ohne Fälligkeit"; const [y,m,d]=value.split("-"); return `${d}.${m}.${y}`; }
  button(text, action, cls="btn") {
    const b=this.el("button", cls, text); b.type="button"; b.disabled=this.busy; b.addEventListener("click",action);return b;
  }
  input(label,type,value,name) {
    const w=this.el("label","field"); w.append(this.el("span","field-title",label));
    const inp=this.el("input"); inp.type=type;inp.name=name;inp.value=value||"";
    if(type==="text") inp.maxLength=160;
    w.append(inp);return w;
  }
  cardTitle(text) { return this.el("h2", "heading", text); }
  render() {
    const root=this.shadowRoot;
    root.replaceChildren();
    const style=this.el("style");
    style.textContent=`
      :host {display:block;min-height:100%;font-family:var(--primary-font-family,system-ui,-apple-system,sans-serif);color:var(--primary-text-color,#192238);background:var(--primary-background-color,#f5f7fb)}
      *,*:before,*:after{box-sizing:border-box}button,input,select,textarea{font:inherit}button{cursor:pointer}
      .overview-editor{display:grid;gap:9px;margin:15px 0}.overview-editor-row{display:flex;align-items:center;gap:9px;border:1px solid var(--divider-color,#dde3eb);background:var(--card-background-color,#fff);padding:10px;border-radius:12px;min-width:0}.overview-editor-row input{width:21px;height:21px;flex-shrink:0}.overview-editor-name{flex:1;min-width:0;font-weight:650}.overview-move{padding:7px 11px;min-width:38px}.page{max-width:1120px;margin:0 auto;padding:24px 20px 60px}.top{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.brand{font-size:25px;font-weight:800;letter-spacing:-.6px}.small{font-size:13px;color:var(--secondary-text-color,#697386)}.nav{display:flex;gap:9px;overflow:auto;margin:23px 0}.tab{border:1px solid var(--divider-color,#dfe5ee);background:var(--card-background-color,#fff);padding:11px 16px;border-radius:12px;color:inherit;white-space:nowrap;font-weight:650}.tab.selected{background:#1464db;color:white;border-color:#1464db}
      .module-menu-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:10px;margin:10px 0 18px}.module-menu-button{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;text-align:left;gap:4px;padding:12px 14px;min-height:60px;border:1px solid var(--divider-color,#dfe5ee);border-radius:12px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#192238);overflow-wrap:anywhere}.module-menu-button:hover{border-color:var(--primary-color,#3784d7)}.module-menu-caption{font-size:12px;color:var(--secondary-text-color,#64748b)}
      .review-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px;margin:12px 0}.review-person{border:1px solid var(--divider-color,#dfe5ee);border-radius:14px;padding:12px;margin:8px 0;min-width:0}.review-person h3{margin:0 0 10px}.review-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,100px),1fr));gap:8px;margin:10px 0}.review-metric{display:flex;flex-direction:column;gap:4px;padding:10px;border-radius:10px;background:var(--secondary-background-color,#f3f5f8);min-width:0}.review-metric strong{font-size:24px}.review-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;align-items:end}.review-day{display:grid;gap:5px;text-align:center;min-width:0}.review-track{height:55px;display:flex;align-items:flex-end;background:var(--secondary-background-color,#f3f5f8);border-radius:5px;overflow:hidden}.review-bar{width:100%;background:var(--primary-color,#4f83c2);border-radius:5px 5px 0 0}.review-highlights{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.review-highlight{background:var(--secondary-background-color,#f3f5f8);border:1px solid var(--divider-color,#dfe5ee);padding:5px 9px;border-radius:14px;font-size:12px}
      .template-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px}.template-card,.template-row{border:1px solid var(--divider-color,#dfe5ee);border-radius:12px;padding:12px;margin:8px 0;min-width:0}.template-card h3{margin:0 0 8px}.template-row .formgrid{margin-top:8px}.template-card .actions{flex-wrap:wrap;margin-top:8px}.template-card details{margin:6px 0}
      .doc-list{display:grid;gap:8px;margin:12px 0}.doc-record{border:1px solid var(--divider-color,#dfe5ee);border-radius:12px;padding:12px;min-width:0}.doc-summary{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;cursor:pointer}.doc-status{font-size:.85em;border-radius:20px;padding:4px 9px;background:var(--secondary-background-color)}.doc-late{color:var(--error-color,#b91c1c)}.doc-soon{color:var(--warning-color,#b45309)}.doc-ok{color:var(--success-color,#15803d)}.doc-field{padding:7px 0;overflow-wrap:anywhere;white-space:pre-wrap}.doc-record details{margin:8px 0}.doc-record textarea{width:100%;resize:vertical}
      .pet-hero{display:flex;align-items:center;gap:14px;margin:12px 0}.pet-photo{width:88px;height:88px;object-fit:cover;border-radius:16px;flex-shrink:0}.pet-placeholder{display:grid;place-items:center;background:var(--secondary-background-color);font-size:36px}.pet-task{border:1px solid var(--divider-color,#dfe5ee);border-radius:12px;padding:8px;margin:8px 0}.pet-task details{padding:8px}.pet-task .item{flex-wrap:wrap}.pet-task .formgrid{margin-top:12px}
      .money-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px;margin:12px 0}.money-stat{background:var(--secondary-background-color,#f3f5f8);border:1px solid var(--divider-color,#dfe5ee);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px}.money-stat strong{font-size:clamp(20px,4vw,27px);overflow-wrap:anywhere}.money-section{margin-top:20px;border-top:1px solid var(--divider-color,#dfe5ee);padding-top:12px}.money-goal{border:1px solid var(--divider-color,#dfe5ee);border-radius:12px;margin:10px 0;padding:12px;display:flex;flex-direction:column;gap:8px}.money-positive{color:#2e9b65;white-space:nowrap}.money-negative{color:#d85b53;white-space:nowrap}
      .chat-layout{display:grid;grid-template-columns:minmax(180px,1fr) minmax(0,2.4fr);gap:14px;margin-top:12px}.chat-list{display:flex;flex-direction:column;gap:8px;min-width:0}.chat-contact{display:flex;flex-direction:column;text-align:left;overflow-wrap:anywhere;gap:4px;padding:12px;border:1px solid var(--divider-color,#dfe5ee);border-radius:11px;color:var(--primary-text-color);background:var(--card-background-color,#fff);cursor:pointer}.chat-contact.selected{border-color:var(--primary-color,#1976d2)}.chat-conversation{min-width:0;border:1px solid var(--divider-color,#dfe5ee);border-radius:14px;padding:12px}.chat-history{display:flex;flex-direction:column;gap:10px;overflow:auto;max-height:52vh;min-height:180px;padding:8px}.chat-bubble{align-self:flex-start;border-radius:12px;background:var(--secondary-background-color,#edf0f5);max-width:85%;padding:10px;display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere}.chat-bubble.mine{align-self:flex-end;background:var(--primary-color,#1976d2);color:var(--text-primary-color,#fff)}.chat-bubble.mine .small{color:inherit}.chat-text{white-space:pre-wrap;overflow-wrap:anywhere}.chat-compose{display:flex;gap:8px;align-items:flex-end;margin-top:12px}.chat-composer{min-width:0;flex:1;resize:vertical;font:inherit}@media(max-width:720px){.chat-layout{grid-template-columns:1fr}.chat-list{max-height:30vh;overflow:auto}.chat-history{max-height:48vh}}
      .board-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:12px;margin-top:12px}.board-note{border:1px solid var(--divider-color,#dfe5ee);border-left:5px solid #5792d7;border-radius:12px;padding:14px;min-width:0;background:var(--card-background-color,#fff);display:flex;flex-direction:column;gap:8px}.board-note h3{margin:0}.board-body{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}.board-note .actions{flex-wrap:wrap}.board-editor{margin-top:12px}
      .task-checklist{margin-top:8px;max-width:100%;font-size:14px}.task-checklist summary{cursor:pointer;font-weight:650;padding:7px 0}.task-checklist-person{padding:7px 0;border-top:1px solid var(--divider-color,#dfe5ee)}.task-checklist-step{overflow-wrap:anywhere;align-items:flex-start;min-height:36px}.task-checklist-step input{flex-shrink:0}.task-checklist-person p{margin:5px 0}
      .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}.panel{padding:21px;background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#dfe5ee);border-radius:18px;box-shadow:0 2px 10px #00000008;margin-bottom:16px}.stat{font-size:32px;font-weight:800;margin-top:10px}.heading{font-size:19px;margin:0 0 16px}.actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.btn{padding:10px 14px;border-radius:10px;background:#1464db;border:1px solid #1464db;color:#fff;font-weight:650}.secondary{background:transparent;color:var(--primary-text-color,#192238);border-color:var(--divider-color,#cfd6df)}.danger{color:#c32929}.list{display:grid;gap:12px;margin-top:12px}.item{display:flex;align-items:center;gap:13px;border:1px solid var(--divider-color,#e4e8ef);border-radius:12px;padding:12px}.item-main{flex:1;min-width:0}.item-title{font-weight:700;overflow-wrap:anywhere}.desc{font-size:13px;white-space:pre-wrap;margin-top:5px;color:var(--secondary-text-color,#697386)}.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px}.chip{display:inline-block;padding:4px 9px;border-radius:999px;background:var(--secondary-background-color,#eef1f6);font-size:12px}.dot{width:15px;height:15px;border-radius:50%;flex-shrink:0;border:1px solid #0002}.check{width:21px;height:21px;cursor:pointer}.done .item-title{text-decoration:line-through;opacity:.6}.field{display:grid;gap:5px;font-weight:650;font-size:14px}.field input,.field textarea,.field select{width:100%;min-height:39px;color:var(--primary-text-color,#192238);background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#cbd3de);border-radius:9px;padding:9px}.field textarea{min-height:86px}.formgrid{display:grid;grid-template-columns:1fr 1fr;gap:13px;margin:15px 0}.full{grid-column:1/-1}.colors{display:flex;gap:8px;flex-wrap:wrap}.person-choice{display:flex;gap:7px;align-items:center;padding:6px 0}.save-success{padding:14px 17px;border-radius:12px;background:#e4f7e9;color:#195c31;font-weight:750;margin:0 0 15px;border:1px solid #a5dfb6}.notice{padding:13px 15px;border-radius:10px;background:#fff2dd;color:#6f4a0b;margin-bottom:15px}.empty{color:var(--secondary-text-color,#697386);padding:24px 0;text-align:center}.footer{margin-top:35px;text-align:center}.tag-high{color:#ba3d25}.muted{color:var(--secondary-text-color,#697386)}.calbar{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap;margin:12px 0 18px}.calgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.calday{min-height:104px;border:1px solid var(--divider-color,#dfe5ee);border-radius:10px;padding:6px;min-width:0;background:var(--card-background-color,#fff)}.calday.outside{opacity:.48}.daynum{font-weight:750;margin-bottom:6px}.calentry{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;width:100%;border:0;border-left:4px solid #1464db;background:var(--secondary-background-color,#eef1f6);text-align:left;border-radius:5px;margin:3px 0;padding:5px;color:var(--primary-text-color,#192238);font-size:12px}.calweek{display:grid;gap:9px}.calendar-stack{display:grid;gap:7px}.calhead{font-size:12px;text-align:center;font-weight:700;padding:8px 2px;color:var(--secondary-text-color,#697386)}.child-calgrid .child-calday{min-height:64px;text-align:center}.child-cal-dot{font-size:11px;color:var(--primary-color,#1464db);font-weight:700;margin-top:4px}.caldate{font-weight:750;margin:8px 0}.calfilters{display:flex;gap:7px;flex-wrap:wrap}
      .week-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:9px}.week-column{border:1px solid var(--divider-color,#dfe5ee);border-radius:12px;padding:10px;min-width:0}.week-column.today{border-color:var(--primary-color,#1464db);border-width:2px}.week-card{padding:8px;margin-top:9px;background:var(--secondary-background-color,#eef1f6);border-radius:9px;border-left:4px solid #1464db;overflow-wrap:anywhere;font-size:13px}.week-card .check{width:18px;height:18px}.week-check{display:flex;gap:8px;align-items:flex-start}.week-meta{font-size:11px;opacity:.8;margin-top:4px}.week-summary{margin:10px 0 18px}.week-column h3{font-size:14px;margin:0 0 7px}.week-column .small{font-size:11px} .progress-person{border-top:1px solid var(--divider-color,#dfe5ee);padding:14px 0;display:grid;gap:8px}.progress-head{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center}.progress-track{height:12px;background:var(--secondary-background-color,#eef1f6);border-radius:999px;overflow:hidden}.progress-fill{height:100%;border-radius:999px;transition:width .2s}.progress-person .btn{justify-self:start} 
      .child-welcome{margin-bottom:16px}.child-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px}.child-stat{display:grid;gap:4px;align-content:center;border-radius:13px;background:var(--secondary-background-color,#eef1f6);padding:12px;text-align:center}.child-stat-number{font-size:24px;font-weight:800}.child-task{min-height:62px;cursor:pointer}.child-task .check{width:28px;height:28px;flex-shrink:0}.child-action{min-height:48px;margin-top:12px}
      .hero-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:16px}.hero-card{padding:18px;border-radius:18px;background:linear-gradient(180deg,#ffffff,#f7faff);border:1px solid var(--divider-color,#dfe5ee);box-shadow:0 2px 10px #00000006}.hero-icon{font-size:28px}.hero-value{font-size:30px;font-weight:800;margin-top:6px}.hero-label{font-size:14px;color:var(--secondary-text-color,#697386);margin-top:4px}.big-link-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:16px 0 20px}.big-link{display:grid;gap:6px;align-content:start;text-align:left;padding:18px;border-radius:18px;border:1px solid var(--divider-color,#dfe5ee);background:var(--card-background-color,#fff)}.big-link-icon{font-size:28px}.big-link-title{font-weight:800;font-size:18px}.big-link small{font-size:13px;color:var(--secondary-text-color,#697386)}.member-card-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.member-card{border:1px solid var(--divider-color,#dfe5ee);border-radius:18px;padding:16px;background:var(--card-background-color,#fff);display:grid;gap:10px}.member-head{display:flex;align-items:center;gap:12px}.member-avatar{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;font-size:19px;flex-shrink:0}.member-name{font-size:18px;font-weight:800}.member-task-count{font-size:14px;color:var(--secondary-text-color,#697386)}.member-badges{display:flex;gap:8px;flex-wrap:wrap}.member-badge{padding:6px 10px;border-radius:999px;background:var(--secondary-background-color,#eef1f6);font-size:13px;font-weight:700}.section-note{margin-top:-8px;margin-bottom:16px}.focus-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.kid-hero{background:linear-gradient(135deg,#fff6cc,#ffe8f0 50%,#ecf6ff);border:1px solid #f2df9d}.kid-big-title{font-size:28px;font-weight:900;line-height:1.1}.kid-sub{font-size:15px;color:#4d5b73}.kid-quick-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:14px}.child-big-btn{display:grid;gap:6px;justify-items:center;align-content:center;text-align:center;min-height:92px;padding:14px;border-radius:18px;border:0;background:#ffffff}.child-big-btn span:first-child{font-size:30px}.child-big-btn strong{font-size:18px}.kid-section-title{font-size:24px;font-weight:900;margin:0 0 8px}.kid-section-note{font-size:14px;color:var(--secondary-text-color,#697386);margin-bottom:12px}.kid-stack{display:grid;gap:12px}.kid-empty{padding:18px;border-radius:16px;background:#fff9e8;border:1px dashed #e6d28b;font-weight:700}.mini-note{font-size:12px;color:var(--secondary-text-color,#697386)}
      .brand{font-weight:900;letter-spacing:-.7px}.page{max-width:1280px}.nav{gap:8px;flex-wrap:wrap;overflow:visible}.tab{border-radius:17px;padding:11px 16px}.tab.selected{background:linear-gradient(120deg,#3784d7,#7461ce);border-color:#5c70d0;color:#fff}.panel{border-radius:21px}.big-link{transition:transform .15s,box-shadow .15s;box-shadow:0 5px 15px #1c31550c}.big-link:hover,.child-big-btn:hover{transform:translateY(-2px)}.hero-card:nth-child(1){background:#f0eaff}.hero-card:nth-child(2){background:#e4f7ed}.hero-card:nth-child(3){background:#fff0d9}.hero-card:nth-child(4){background:#e7f4ff} .hero-action{display:grid;text-align:left;justify-items:start;color:#283348!important;cursor:pointer;min-height:150px;transition:transform .15s,box-shadow .15s} .hero-action:hover{transform:translateY(-2px);box-shadow:0 9px 24px #39205f22}.hero-action:focus-visible{outline:3px solid #216db8;outline-offset:3px}.hero-action .hero-value,.hero-action .hero-label{color:#283348}.hero-hint{font-size:13px;margin-top:6px;font-weight:750;color:#6048a1}.kid-quick-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.child-big-btn{border:1px solid #ebe4f1;box-shadow:0 5px 14px #50638510}.child-task{border-radius:17px;min-height:76px}.child-task .check{width:32px;height:32px}.member-card{border-radius:21px}.big-link:focus-visible,.tab:focus-visible,.routine-step:focus-visible,.child-big-btn:focus-visible{outline:3px solid #0077c8;outline-offset:3px}
      .routine-hero{background:linear-gradient(135deg,#fff5dc,#f1e9ff 55%,#e5f8f2);border:1px solid #e7ddec}.routine-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.routine-card{border-radius:22px;padding:19px;background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#e4e8ef);box-shadow:0 7px 22px #1e35510c}.routine-head{display:flex;gap:13px;align-items:center;margin-bottom:12px}.routine-emoji{font-size:40px;line-height:1}.routine-name{font-size:23px;font-weight:850}.routine-step-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.routine-step{position:relative;border:2px solid var(--divider-color,#dfe5ee);border-radius:17px;background:#f7f9ff;color:var(--primary-text-color,#192238);padding:14px 10px;min-height:108px;display:grid;justify-items:center;align-content:center;gap:7px;text-align:center;font-weight:800}.routine-step strong{font-size:15px}.routine-step .routine-symbol{font-size:32px}.routine-step.done{background:#e4f9ed;border-color:#69c58d}.routine-step.done strong{text-decoration:none}.routine-meter{height:12px;border-radius:99px;background:#ebedf3;overflow:hidden;margin:10px 0}.routine-meter-fill{height:100%;background:linear-gradient(90deg,#6ab6ee,#66d0a3);border-radius:99px}.routine-management{display:grid;gap:12px}.routine-form-steps{display:grid;gap:8px;grid-column:1/-1}.routine-step-edit{display:grid;grid-template-columns:100px 1fr auto;gap:8px;align-items:center}.routine-day{display:inline-flex;align-items:center;gap:6px;padding:7px 10px;border-radius:12px;background:var(--secondary-background-color,#f0f2f6);margin:3px}.routine-day input{width:20px;height:20px}.routine-avatar{font-size:14px;font-weight:800;border-radius:40px;padding:5px 10px;background:#f1f4ff}.kid-hero{box-shadow:0 10px 28px #6d8fd214}.panel{box-shadow:0 5px 19px #2b45680b}.tab{min-height:46px}.btn{min-height:42px}.routine-quiet{font-size:13px;color:var(--secondary-text-color,#697386)} .today-routines{margin:14px 0 25px} .routine-person-label{border-left:5px solid #6d7e9c;padding:7px 12px;margin-bottom:12px;border-radius:8px;background:var(--secondary-background-color,#eef1f6);font-weight:800;font-size:16px}
      .tablet-picker-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:16px;margin:20px 0}.tablet-person{border:2px solid var(--divider-color,#dfe5ee);background:var(--card-background-color,#fff);color:var(--primary-text-color,#192238);border-radius:22px;min-height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-size:21px;font-weight:800;cursor:pointer}.tablet-person-avatar{height:86px;width:86px;border-radius:50%;color:#fff;display:grid;place-items:center;font-size:35px;font-weight:900}.tablet-person:focus-visible{outline:4px solid #1464db;outline-offset:3px}.tablet-person{border-color:var(--person-color,#dfe5ee);border-width:3px;background:linear-gradient(180deg,var(--person-tint,#f3f6fb),var(--card-background-color,#fff));min-height:190px}.tablet-person-avatar{background:var(--person-color,#5685d1);font-size:42px;box-shadow:0 5px 15px #00000013}.tablet-person strong{font-size:24px}.tablet-person .small{font-size:13px}
      @media(max-width:700px){.routine-grid{grid-template-columns:1fr}.routine-step-edit{grid-template-columns:85px 1fr}.routine-step-edit button{grid-column:1/-1}.routine-step-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.routine-step{min-height:104px}}

      /* Clearly separated mobile reminder settings for large families. */
      .push-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;text-align:left;padding:16px 18px;border:1px solid var(--divider-color,#dfe5ee);border-radius:16px;background:var(--secondary-background-color,#eef1f6);color:var(--primary-text-color,#192238);font-weight:800;font-size:17px;min-height:58px}
      .push-toggle:focus-visible{outline:3px solid #2485dd;outline-offset:2px}
      .push-person-list{display:grid;gap:16px;margin:20px 0}
      .push-person-card{border:1px solid var(--divider-color,#dfe5ee);border-left:6px solid var(--person-accent,#6b90d6);border-radius:17px;padding:18px;background:var(--card-background-color,#fff);display:grid;gap:12px}
      .push-person-heading{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:850;border-bottom:1px solid var(--divider-color,#dfe5ee);padding-bottom:12px}
      .push-person-avatar{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--person-accent,#6b90d6);color:white;font-size:17px;font-weight:800}
      .push-person-card .field{margin:0}.push-person-card .person-choice{margin:0}.push-person-actions{border-top:1px solid var(--divider-color,#dfe5ee);padding-top:13px;display:flex;gap:10px}
      .push-person-actions .btn{min-height:46px}
      /* Family tablet: show all activities grouped by person, never mixed between children. */
      .routine-person-list{display:grid;gap:24px}
      .routine-person-group{border-radius:22px;overflow:hidden;border:1px solid var(--divider-color,#dfe5ee);background:var(--card-background-color,#fff)}
      .routine-person-head{padding:18px 20px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
      .routine-person-avatar{width:52px;height:52px;display:grid;place-items:center;border-radius:50%;background:#ffffff25;border:2px solid currentColor;font-weight:900;font-size:25px;flex-shrink:0}
      .routine-person-heading{display:grid;gap:4px;flex:1;min-width:120px}
      .routine-person-heading strong{font-size:24px}
      .routine-person-heading span{font-size:14px;font-weight:600}
      .routine-person-status{border:1px solid currentColor;border-radius:999px;padding:7px 11px;font-size:14px;font-weight:800}
      .routine-person-progress{padding:0 20px}
      .routine-person-cards{padding:12px 18px 20px;display:grid;gap:14px;grid-template-columns:1fr}
      .routine-person-cards .routine-card{margin:0}
      /* High-contrast labels on light routine buttons in Home Assistant dark mode. */
      .routine-step{color:#253349!important;background:#f7f9ff}
      .routine-step .small{color:#52647c!important}
      .routine-step.done{color:#14532d!important;background:#e4f9ed}
      .routine-step.done .small{color:#166534!important}
      @media(max-width:650px){.routine-person-head{padding:14px 12px}.routine-person-heading strong{font-size:20px}.routine-person-cards{padding:10px}.routine-person-status{font-size:12px}}

      .school-person{margin:18px 0;padding:14px;border:1px solid var(--divider-color,#dfe5ee);border-radius:19px}.school-person-head{display:flex;align-items:center;gap:12px;padding:8px 12px;margin-bottom:12px;border-radius:12px;background:var(--secondary-background-color,#eef1f6);font-size:20px}.school-avatar{display:grid;place-items:center;color:white;width:40px;height:40px;border-radius:50%;font-weight:850}.school-week{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}.school-day{background:var(--secondary-background-color,#eef1f6);border-radius:16px;padding:12px;min-width:0}.school-day h3{margin:0 0 12px}.school-day-now{outline:3px solid #7ccfb5}.school-entry{display:flex;align-items:center;gap:10px;padding:12px;margin:8px 0;border:1px solid var(--divider-color,#dfe5ee);border-radius:14px;background:var(--card-background-color,#fff);font-size:15px;overflow-wrap:anywhere}.school-entry-icon{font-size:28px}.school-entry-info{display:grid;gap:4px;flex:1;min-width:0}.school-entry .btn{padding:8px;min-width:38px}.school-section .field{min-width:0}
      .family-list-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.family-list-card{border:1px solid var(--divider-color,#dfe5ee);border-radius:20px;padding:18px;background:var(--card-background-color,#fff);min-width:0}.family-list-title{font-size:21px;font-weight:800}.family-list-row{display:flex;align-items:center;gap:12px;border-radius:14px;padding:12px;margin-top:9px;border:1px solid var(--divider-color,#dfe5ee);background:var(--secondary-background-color,#f3f6fa)}.family-list-row input{width:27px;height:27px;flex-shrink:0;accent-color:#21a879}.family-list-row span{font-size:16px;font-weight:650;overflow-wrap:anywhere}.family-list-muted{opacity:.55;text-decoration:line-through}.family-list-actions{margin-top:14px;display:flex;flex-wrap:wrap;gap:8px}.family-list-progress{height:12px;border-radius:20px;background:var(--secondary-background-color,#ecf0f5);overflow:hidden;margin:12px 0}.family-list-progress div{height:100%;background:#30b790;border-radius:20px}.family-list-type{font-size:13px;color:var(--secondary-text-color,#697386)}@media(max-width:780px){.family-list-grid{grid-template-columns:1fr}}

      .display-launch{background:linear-gradient(120deg,#6d54c9,#2775bc);border-color:transparent;min-height:44px}
      .display-wrap{position:relative;min-height:min(76vh,780px);border-radius:30px;overflow:hidden;color:#fff;background:linear-gradient(125deg,#183455,#624680 70%,#d0797e);display:flex;flex-direction:column;padding:clamp(20px,4vw,50px);gap:20px}
      .display-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.43)}
      .display-shade{position:absolute;inset:0;background:linear-gradient(90deg,#0b2143cc,#18253a40)}
      .display-main{position:relative;display:grid;gap:16px;align-content:center;flex:1;z-index:1}
      .display-time{font-size:clamp(68px,12vw,150px);font-weight:900;line-height:1;letter-spacing:-4px;color:#fff}
      .display-date{font-size:clamp(18px,3vw,31px);font-weight:750;color:#fff}
      .display-next{display:grid;gap:10px;background:#0f244c9c;padding:20px;border-radius:20px;max-width:610px}
      .display-next-item{font-size:clamp(16px,2vw,22px);display:flex;justify-content:space-between;gap:12px}
      .display-controls{z-index:2;display:flex;justify-content:flex-end}.display-exit{background:#ffffff;color:#233452;border:0;border-radius:16px;min-height:48px;padding:12px 18px;font-weight:800}
      .display-intro{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
      .display-setting-card{border:1px solid var(--divider-color,#dfe5ee);border-radius:18px;padding:18px;margin-top:14px}
      @media(min-width:900px){.page{max-width:1450px}.hero-card{min-height:150px}.big-link{min-height:150px}}
      @media(max-width:650px){.display-wrap{min-height:70vh;padding:18px}.display-time{letter-spacing:-2px}}
      .family-day-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;align-items:start}.family-day-column{background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#dfe5ee);border-radius:22px;padding:18px;min-width:0}.family-day-column.today{border:2px solid #5194ec}.family-day-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px}.family-day-heading h2{font-size:24px;margin:0}.family-day-summary{margin:0 0 16px;color:var(--secondary-text-color,#697386);font-size:14px}.family-day-member{border:1px solid var(--divider-color,#dde5ef);border-left:6px solid var(--member-color,#64748b);border-radius:15px;padding:12px;margin:12px 0}.family-day-person{display:flex;align-items:center;gap:9px;font-size:18px;font-weight:800;margin-bottom:10px}.family-day-avatar{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--member-color,#64748b);color:white}.family-day-entry{display:flex;align-items:flex-start;gap:10px;margin:7px 0;padding:9px;border-radius:10px;background:var(--secondary-background-color,#f1f5fb);font-size:14px;overflow-wrap:anywhere}.family-day-time{font-weight:800;white-space:nowrap;font-size:13px}.family-day-empty{padding:16px;text-align:center;background:var(--secondary-background-color,#f1f5fb);border-radius:14px}.family-day-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:15px}.family-day-actions .btn{min-height:44px}@media(max-width:850px){.family-day-grid{grid-template-columns:1fr}}
      .kid-week-head{display:flex;align-items:center;gap:12px;margin-bottom:16px}.kid-week-avatar{display:grid;place-items:center;border-radius:50%;width:54px;height:54px;font-size:27px;flex-shrink:0}.kid-week-controls{display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin-bottom:18px}.kid-week-days{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.kid-week-day{border:2px solid var(--divider-color,#dde5ef);background:var(--card-background-color,#fff);border-radius:19px;padding:15px;min-width:0}.kid-week-day.is-today{border-color:var(--kid-color,#3b82f6);box-shadow:0 0 0 2px color-mix(in srgb,var(--kid-color,#3b82f6) 16%,transparent)}.kid-week-date{font-weight:850;font-size:19px;margin-bottom:12px}.kid-week-date small{display:block;font-size:13px;font-weight:500;color:var(--secondary-text-color,#687386)}.kid-week-group{margin-top:12px;display:grid;gap:8px}.kid-week-group-title{font-weight:750;font-size:14px}.kid-week-entry{display:flex;align-items:flex-start;gap:9px;padding:10px;border-radius:12px;background:var(--secondary-background-color,#f1f5fb);overflow-wrap:anywhere}.kid-week-entry .check{width:24px;height:24px;flex-shrink:0}.kid-week-entry-text{font-size:15px;font-weight:650}.kid-week-empty{color:var(--secondary-text-color,#687386);font-size:13px;padding:12px;background:var(--secondary-background-color,#f1f5fb);border-radius:12px}
      .family-stats-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px;margin-top:18px}.family-stats-person{border:1px solid var(--divider-color,#dfe5ee);border-left:6px solid var(--family-person-color,#6688bb);background:var(--card-background-color,#fff);border-radius:17px;padding:15px;min-width:0}.family-stats-name{font-size:20px;font-weight:850;margin-bottom:12px}.family-stats-counts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.family-stats-number{background:var(--secondary-background-color,#f4f7fa);border-radius:12px;padding:11px 7px;display:flex;flex-direction:column;text-align:center;gap:5px;min-width:0}.family-stats-number strong{font-size:19px}.family-stats-number .small{font-size:11px}.family-challenge-count{font-size:19px;font-weight:850;margin:14px 0}.family-progress-track{height:23px;border-radius:99px;background:var(--secondary-background-color,#e5e9ef);overflow:hidden;border:1px solid var(--divider-color,#dfe5ee)}.family-progress-fill{height:100%;background:linear-gradient(90deg,#19ab9b,#81cd6e);transition:width .2s}.family-challenge-finish{font-weight:850;font-size:20px;padding:18px;border-radius:15px;background:var(--secondary-background-color,#f1f7f0);margin:14px 0}.family-reward-card{border:2px solid var(--divider-color,#dfe5ee);border-radius:16px;padding:16px;margin-top:15px;background:var(--secondary-background-color,#f3f7fb);display:grid;gap:8px}.family-reward-title{font-size:19px;font-weight:800;overflow-wrap:anywhere}.family-reward-card .btn{justify-self:start}.family-challenge-form{display:grid;gap:12px;margin-top:18px;max-width:490px}.family-challenge-toggle{display:flex;align-items:center;gap:12px;cursor:pointer;font-weight:750}.family-challenge-toggle input{width:23px;height:23px}@media(max-width:700px){.family-stats-grid{grid-template-columns:1fr}.family-stats-number strong{font-size:16px}}
      .kid-success-hero{border-top:6px solid var(--success-color,#3b82f6)}.kid-success-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:18px 0}.kid-success-stat{border:1px solid var(--divider-color,#dfe5ee);background:var(--secondary-background-color,#f4f7fa);border-radius:18px;padding:18px 10px;display:flex;align-items:center;flex-direction:column;gap:8px;text-align:center}.kid-success-symbol{font-size:34px}.kid-success-number{font-size:30px}.kid-success-label{font-size:13px;font-weight:700}.kid-success-message{padding:14px;background:var(--secondary-background-color,#f4f7fa);border-radius:14px;font-weight:750;font-size:17px;margin-bottom:20px}.kid-success-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;margin-bottom:18px}.kid-success-day{display:flex;flex-direction:column;align-items:center;gap:7px;padding:12px 3px;border-radius:13px;background:var(--secondary-background-color,#f4f7fa);text-align:center}.kid-success-day.is-today{outline:2px solid var(--success-color,#3b82f6)}.kid-success-dayname{font-size:14px;font-weight:800}.kid-success-dayicon{font-size:26px}.kid-success-daycount{font-size:11px;color:var(--secondary-text-color,#697386)}@media(max-width:650px){.kid-success-stats{grid-template-columns:1fr}.kid-success-days{grid-template-columns:repeat(4,minmax(0,1fr))}}
      @media(max-width:950px){.kid-week-days{grid-template-columns:1fr}.hero-grid,.big-link-grid,.kid-quick-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.member-card-grid,.focus-grid{grid-template-columns:1fr}}@media(max-width:850px){.week-days{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:450px){.week-days{grid-template-columns:1fr}}@media(max-width:650px){.page{padding:14px 12px 40px}.grid{grid-template-columns:1fr 1fr}.formgrid{grid-template-columns:1fr}.item{align-items:flex-start}.actions{gap:5px}.btn{padding:9px 10px}.brand{font-size:22px}.calday{min-height:77px;padding:4px}.calentry{font-size:10px;padding:3px}.daynum{font-size:12px}.child-stats{gap:5px}.child-stat{padding:10px 3px}.child-stat-number{font-size:18px}.child-action{width:100%}.child-task{min-height:66px}.hero-grid,.big-link-grid,.kid-quick-grid{grid-template-columns:1fr}.member-card-grid,.focus-grid{grid-template-columns:1fr}.kid-big-title{font-size:24px}}`;
    style.textContent += `.cockpit-panel{margin-bottom:18px;border-top:4px solid var(--primary-color,#168cba)}.cockpit-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}.cockpit-greeting{margin:12px 0 4px;overflow-wrap:anywhere}.cockpit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:14px;margin-top:12px;align-items:stretch}.cockpit-card{min-width:0;padding:16px;border:1px solid var(--divider-color,#dce2ea);border-radius:16px;background:var(--card-background-color,#fff);display:flex;flex-direction:column;gap:9px;overflow-wrap:anywhere}.cockpit-card h3{margin:0;font-size:17px}.cockpit-card p{margin:0}.cockpit-score{font-size:21px;line-height:1.35}.cockpit-entry{padding:9px;background:var(--secondary-background-color,#edf1f7);border-radius:9px;overflow-wrap:anywhere}.cockpit-person{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--divider-color,#ddd);flex-wrap:wrap}.cockpit-avatar{font-size:24px}.cockpit-person-body{flex:1;min-width:110px;display:grid;gap:5px}.cockpit-track{height:9px;overflow:hidden;border-radius:20px;background:var(--secondary-background-color,#e4e9ef)}.cockpit-fill{height:100%;border-radius:20px}.cockpit-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:12px;margin:12px 0}.cockpit-check{display:flex;align-items:center;gap:8px;min-height:44px}.cockpit-check input{width:22px;height:22px;flex:none}.cockpit-options>.btn{min-height:44px}.cockpit-card .btn{min-height:44px}.cockpit-panel .field select{max-width:100%}@media(max-width:500px){.cockpit-card{padding:13px}.cockpit-score{font-size:18px}.cockpit-grid{grid-template-columns:1fr}.cockpit-person>.btn{min-height:42px}}`;
    style.textContent += `.overview-title{font-size:23px;font-weight:850;margin:0 0 5px}.overview-sub{margin:0 0 14px;color:var(--secondary-text-color,#697386);font-size:14px}.overview-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:18px}.overview-tile{display:grid;align-content:start;gap:9px;min-width:0;padding:16px;border-radius:17px;background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#dfe5ee);border-left:5px solid #5b8cef;text-align:left;color:var(--primary-text-color,#192238);min-height:118px}.overview-tile:hover{box-shadow:0 5px 20px #00000012}.overview-tile:focus-visible{outline:3px solid var(--primary-color,#1464db);outline-offset:2px}.overview-tile strong{font-size:16px}.overview-tile .overview-line{font-size:14px;line-height:1.45;overflow-wrap:anywhere}.overview-tile .overview-note{font-size:12px;color:var(--secondary-text-color,#697386)}@media(min-width:1000px){.overview-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:520px){.overview-grid{grid-template-columns:minmax(0,1fr)}.overview-tile{min-height:auto;padding:14px}}`;
    style.textContent += `.school-year-archive{margin:12px 0;padding:12px;border:1px solid var(--divider-color,#cbd5e1);border-radius:12px}.school-year-archive summary{cursor:pointer;font-weight:700;line-height:1.6}.school-year-archive .actions{align-items:end;flex-wrap:wrap}.school-year-archive .actions .field{min-width:180px;flex:1}.school-year-archive .item{min-width:0;flex-wrap:wrap}`;
    style.textContent += `.birthday-row{display:flex;align-items:center;gap:12px;padding:12px;margin:10px 0;border-left:5px solid #9e81d4;background:var(--secondary-background-color,#f1f5fb);border-radius:12px;min-width:0}.birthday-avatar{font-size:29px;flex-shrink:0}.birthday-countdown{font-size:14px;white-space:nowrap}.birthday-panel{margin-top:14px}@media(max-width:390px){.birthday-row{gap:7px;padding:9px}.birthday-countdown{font-size:12px}}`;
    style.textContent += `.meal-week-days{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}.meal-day-card{border:1px solid var(--divider-color,#dce2ea);border-radius:16px;padding:15px;background:var(--card-background-color,#fff)}.meal-day-card.today{border:3px solid var(--primary-color,#39afaa)}.meal-day-title{font-weight:850;font-size:19px;margin-bottom:12px}.meal-row{padding:10px;border-radius:10px;background:var(--secondary-background-color,#f4f7fc);margin-top:8px;display:flex;flex-direction:column;gap:4px}.meal-row strong{font-size:13px}.meal-row span{font-size:17px;font-weight:750;overflow-wrap:anywhere}@media(max-width:680px){.meal-week-days{grid-template-columns:1fr}}`;
    style.textContent += `.school-absence-panel{margin:16px 0;padding:14px;border:1px solid var(--divider-color,#aaa);border-radius:16px}.school-absence-panel>.btn{width:100%;text-align:left}.school-absence-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px;border-radius:12px;background:var(--secondary-background-color,#eee);margin:8px 0}.school-absence-row>span{flex:1;min-width:170px;overflow-wrap:anywhere}.school-live-info{display:flex;flex-wrap:wrap;gap:10px;padding:12px;background:var(--secondary-background-color,#eee);border-left:5px solid var(--primary-color,#03a9f4);border-radius:10px;margin:10px 0}.school-absence-badge{border:1px solid var(--warning-color,#eab308);background:var(--secondary-background-color,#eee);border-radius:10px;padding:12px;font-weight:700;margin:10px 0}`;
    style.textContent += `.kid-lesson-entry{display:block;padding:10px 12px;min-width:0;overflow-wrap:normal}.kid-lesson-info{display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;min-width:0}.kid-lesson-time{display:inline-block;flex:0 0 auto;font-size:12px;font-weight:750;color:var(--secondary-text-color,#687386);white-space:nowrap}.kid-lesson-entry .kid-week-entry-text{flex:1 1 125px;min-width:0;overflow-wrap:break-word;word-break:normal}.kid-lesson-entry.is-current{outline:2px solid var(--kid-color,#3b82f6);background:color-mix(in srgb,var(--kid-color,#3b82f6) 12%,var(--secondary-background-color,#f1f5fb))}.kid-lesson-entry.is-past{opacity:.7}.kid-school-status{margin:12px 0;padding:12px 14px;border-radius:12px;background:color-mix(in srgb,var(--kid-color,#3b82f6) 13%,var(--card-background-color,#fff));border:1px solid var(--kid-color,#3b82f6);line-height:1.5}.kid-routines-fold{margin-top:12px;border:1px solid var(--divider-color,#dde5ef);border-radius:12px;padding:10px 12px}.kid-routines-fold summary{cursor:pointer;list-style:revert;padding:3px}.kid-routines-fold .kid-week-entry{margin-top:8px}@media(max-width:450px){.kid-lesson-info{gap:3px 10px}.kid-lesson-entry .kid-week-entry-text{flex-basis:100%}}`;
    style.textContent += `.school-pack-settings{border:1px solid var(--divider-color,#999);border-radius:15px;padding:13px;margin:14px 0;min-width:0}.school-pack-settings>.btn{width:100%;text-align:left}.school-pack-switch{display:flex;align-items:center;gap:12px;margin:15px 0;cursor:pointer}.school-pack-switch input{width:23px;height:23px}.school-pack-subject{display:flex;flex-wrap:wrap;align-items:end;gap:8px;margin:12px 0;padding:11px;background:var(--secondary-background-color,#eee);border-radius:12px}.school-pack-subject>.field{flex:1 1 230px;min-width:0}.school-pack-subject input{max-width:100%;box-sizing:border-box}.school-pack-subject button{flex:none;min-height:43px}.school-pack-days{display:flex;flex-wrap:wrap;gap:10px;margin:15px 0}.school-pack-child{border-top:5px solid var(--kid-color,#3b82f6)}.school-pack-progress{font-size:18px;font-weight:800;margin:12px 0}.school-pack-item{display:flex;align-items:center;gap:14px;margin:10px 0;border-radius:14px;background:var(--secondary-background-color,#eee);padding:16px;min-height:55px;cursor:pointer}.school-pack-item input{width:25px;height:25px;flex:none;accent-color:var(--kid-color,#3b82f6)}.school-pack-item span{display:flex;flex-direction:column;gap:5px;min-width:0}.school-pack-item strong{font-size:17px;overflow-wrap:break-word}.school-pack-item small{color:var(--secondary-text-color,#777)}.school-pack-item.done{opacity:.75}.school-pack-item.done strong{text-decoration:line-through}.school-pack-finished{padding:17px;border:2px solid var(--kid-color,#3b82f6);border-radius:14px;font-weight:800;margin-top:14px}`;
    style.textContent += `.work-week{grid-template-columns:repeat(auto-fit,minmax(min(100%,295px),1fr));align-items:stretch}.work-week .school-day{min-width:0}.work-entry{display:grid;grid-template-columns:32px minmax(0,1fr);align-items:start;gap:10px;padding:12px}.work-entry .school-entry-icon{font-size:24px;line-height:1.4}.work-entry-info{min-width:0;overflow-wrap:break-word;word-break:normal}.work-entry-info strong{font-size:16px;line-height:1.35}.work-entry-info .small{font-size:13px;line-height:1.5;overflow-wrap:normal;white-space:normal}.work-entry-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:8px;margin-top:2px}.work-entry-actions .btn{min-width:42px;min-height:40px;flex:none}.hub-content-start{scroll-margin-top:14px;height:1px}.work-date-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:12px;margin:12px 0 22px}.work-date-card{min-width:0;padding:14px;border:1px solid var(--divider-color,#555);border-radius:15px;background:var(--secondary-background-color,#262626);display:flex;flex-direction:column;gap:10px}.work-date-person{padding:6px 9px;font-weight:700;background:var(--card-background-color,#222);border-radius:8px}.work-date-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:9px;background:var(--card-background-color,#222);border-radius:8px;overflow-wrap:anywhere}.work-date-row>span{min-width:0;flex:1 1 130px}.work-date-row .btn{padding:7px 10px;flex:none}@media(max-width:700px){.work-week,.work-date-grid{grid-template-columns:1fr}}`;
    style.textContent += `.pro-badge-person{border:1px solid var(--divider-color,#666);border-left:5px solid var(--badge-color,#7d78df);border-radius:16px;padding:14px;margin:14px 0;min-width:0}.pro-badge-person h3{margin:0 0 12px}.pro-badge-switch{display:flex;gap:12px;align-items:center;padding:12px;background:var(--secondary-background-color,#333);border-radius:12px;cursor:pointer;font-weight:700}.pro-badge-switch input{accent-color:var(--primary-color,#4a9ed8);height:24px;width:24px;flex:none}.pro-badge-count{font-weight:800;margin:14px 0}.pro-badge-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,175px),1fr));gap:10px}.pro-badge-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:8px;padding:14px 9px;min-width:0;min-height:135px;border-radius:14px;background:var(--secondary-background-color,#333);border:1px solid var(--divider-color,#555)}.pro-badge-tile.is-unlocked{border:2px solid var(--badge-color,#7d78df)}.pro-badge-tile.is-locked{opacity:.7}.pro-badge-tile .pro-badge-icon{font-size:32px}.pro-badge-tile strong{font-size:14px;overflow-wrap:anywhere}.pro-badge-tile .small{font-size:12px}.pro-badge-tile.is-new{animation:pro-badge-pop .65s ease-out 1}@keyframes pro-badge-pop{0%{transform:scale(.88)}55%{transform:scale(1.055)}100%{transform:scale(1)}}@media(prefers-reduced-motion:reduce){.pro-badge-tile.is-new{animation:none}}@media(max-width:430px){.pro-badge-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pro-badge-tile{min-height:125px;padding:10px 6px}}`;
    root.append(style);
    const page=this.el("main","page");
    const header=this.el("div","top");
    const left=this.el("div");left.append(this.el("div","brand","🏡 BamLabs Family Hub"),this.el("div","small","Bunt, einfach und freundlich für die ganze Familie"));
    const tools=this.el("div","actions");
    const versionText=this.backendVersion
      ? `Oberfläche v${FAMILY_HUB_UI_VERSION} · Backend v${this.backendVersion}`
      : `Oberfläche v${FAMILY_HUB_UI_VERSION}`;
    tools.append(this.el("span","small",versionText));
    const reload=this.button("🔄 Aktualisieren",()=>this.reloadHub(),"btn secondary");
    reload.title="Oberfläche neu laden. Neue Versionen über den Marketplace installieren.";
    if(this.data.chat_enabled&&this.data.chat_member_id){const bell=this.button("🔔"+(this.data.chat_unread?" "+this.data.chat_unread:""),()=>this.openChat(),"btn secondary chat-bell");bell.setAttribute("aria-label",(this.data.chat_unread||0)+" ungelesene Chat-Nachrichten – Chat öffnen");bell.title="Familienchat öffnen";tools.append(bell);}
    tools.append(reload);
    header.append(left,tools);page.append(header);
    if(this.backendVersion && this.backendVersion!==FAMILY_HUB_UI_VERSION && this.backendVersion!=="nicht abrufbar") {
      page.append(this.el("div","notice",`Oberfläche und Backend haben verschiedene Versionen (${versionText}). Bitte das Update im Marketplace installieren, Home Assistant neu starten und dann Aktualisieren drücken.`));
    }
    if(this.loaded && this.displayMode) {
      this.renderDisplay(page);
      root.append(page);
      return;
    }
    if(this.loaded && this.data._role === "tablet_picker") {
      this.renderTabletPicker(page);
      root.append(page);
      return;
    }
    if(this.loaded && this.data._tablet_mode) {
      const switchBar=this.el("div","actions");
      switchBar.append(this.button("👧 Kind wechseln",()=>this.selectTabletMember(""),"btn secondary"));
      page.append(switchBar);
    }
    if(this.loaded && this.data._role !== "tablet_picker" && this.data.display_settings?.enabled) {
      const displayActions=this.el("div","actions");
      displayActions.append(this.button("🖼️ Bildschirmmodus",()=>{this.displayMode=true;this._lastSlide=Date.now();this.render();},"btn display-launch"));
      page.append(displayActions);
    }
    const nav=this.el("nav","nav");
    const child = this.data._role === "child";
    const assignedParent=child && this.data.members?.[0]?.role==="parent";
    const tabs = child ? [["today","🌞 Heute"],["childweek","🗓️ Meine Woche"],["success","🏆 Erfolge"],["routines","🌈 Mein Tag"],["school","🎒 Schule"],["lists","🛒 Listen"],["tasks","✅ Aufgaben"],["calendar","📅 Termine"]]
                       : [["today","🏡 Start"],["dayplan","📋 Tagesplan"],["familystats","🏆 Familie"],["week","🗓️ Woche"],["routines","🌈 Routinen"],["school","🎒 Schule & Kita"],["work","💼 Dienstplan"],["lists","🛒 Listen"],["calendar","📅 Kalender"],["tasks","✅ Aufgaben"],["members","👨‍👩‍👧 Familie"],["settings","⚙️ Einstellungen"]];
    if(child && this.data.members?.[0]?.child_calendar_enabled) tabs.splice(2,0,["mycalendar","📅 Mein Kalender"]);
    if(child && !assignedParent && this.data.school_pack_settings?.[this.data.members?.[0]?.id]?.enabled) tabs.splice(5,0,["pack","🎒 Schultasche"]);
    if(assignedParent){const schoolTab=tabs.find(t=>t[0]==="school");if(schoolTab){schoolTab[0]="work";schoolTab[1]="💼 Mein Dienstplan";}}
    if(this.data._meal_planner_available) tabs.push(["meals","🍽️ Unser Essen"]);
    if(this.data._role==="parent"){const i=tabs.findIndex(t=>t[0]==="settings");if(i>=0)tabs.splice(i,1);if(this.tab==="settings")this.tab="today";}
    const extraTabs=["more","board","chat","money","pets","documents","review","templates","cockpit","gifts","goals"];
    const modules=this.additionalModules();
    const unread=modules.reduce((sum,m)=>sum+m.unread,0);
    if(modules.length||extraTabs.includes(this.tab)||(child&&this.data._tablet_mode&&(this.data.chat_enabled||this.data.money_enabled||this.data.documents_enabled)))tabs.splice(1,0,["more","⋯ Mehr"+(unread?" ("+unread+")":"")]);
    tabs.forEach(([id,label])=>{
      nav.append(this.button(label,()=>{this.tab=id;this.editMember=null;this.editTask=null;this.editLearning=null;this.editEvent=null;this.editVacation=null;this.editBoard=null;this.cockpitEdit=false;this.resetChat();this.resetMoney();this.resetPets();this.resetDocuments();this.resetGifts();this.resetFamilyGoals();this.resetPrintWeek();this.resetTemplates();this.resetReview();this.render();if(id==="meals")this.loadMealWeek();if((id==="calendar"||id==="week"||id==="dayplan")&&!child)this.refreshExternalEvents();},`tab ${id==="more"?"chat-more-nav ":""}${this.tab===id||(id==="more"&&extraTabs.includes(this.tab))?"selected":""}`));
    });page.append(nav);
    if(this.savedNotice) page.append(this.el("div","save-success",this.savedNotice));
    if(this.error) page.append(this.el("div","notice",`Hinweis: ${this.error}`));
    // Admin: content follows the navigation directly. Children have a separate
    // welcome/shortcut card, so their scroll target is inserted after that card.
    if(!child||extraTabs.includes(this.tab)||this.tab==="printweek") page.append(this.el("div","hub-content-start"));
    if(!this.loaded) {page.append(this.el("div","panel",this.busy?"Daten werden geladen …":"Keine Verbindung zu Family Hub. Bitte Integration prüfen."));root.append(page);return;}
    if(this.tab==="more"){this.renderMore(page);}
    else if(this.tab==="board"||this.tab==="cockpit"){this.renderExtraPage(page,this.tab,child);}
    else if(this.tab==="review"){this.renderReview(page);}
    else if(this.tab==="templates"){this.renderTemplates(page);}
    else if(this.tab==="printweek"){this.renderPrintWeek(page);}
    else if(this.tab==="documents"){this.renderDocuments(page);}
    else if(this.tab==="gifts"){this.renderGifts(page);}
    else if(this.tab==="goals"){this.renderFamilyGoals(page);}
    else if(this.tab==="pets"){this.renderPets(page);}
    else if(this.tab==="money"){this.renderMoney(page);}
    else if(this.tab==="chat"){this.renderChat(page);}
    else if(child){
      this.renderChild(page);
    }else{
      if(this.tab==="today") this.renderToday(page);
      if(this.tab==="dayplan") this.renderDayPlan(page);
      if(this.tab==="familystats") this.renderFamilyStats(page);
      if(this.tab==="routines") this.renderRoutines(page);
      if(this.tab==="school") this.renderSchool(page);
      if(this.tab==="pack") this.renderSchoolPack(page);
      if(this.tab==="work") this.renderWork(page);
      if(this.tab==="lists") this.renderLists(page);
      if(this.tab==="week") this.renderWeek(page);
      if(this.tab==="members") this.renderMembers(page);
      if(this.tab==="calendar") this.renderCalendar(page);
      if(this.tab==="tasks") this.renderTasks(page);
      if(this.tab==="settings" && this.data._role==="admin") this.renderSettings(page);
      if(this.tab==="meals") this.renderMealWeek(page);
    }
    page.append(this.el("div","small footer","Der Family Hub speichert die Familiendaten lokal in Home Assistant."));
    root.append(page);
    // Scroll only when the selected section actually changes, not when data refreshes.
    // This also handles the large children menu and its shortcut tiles.
    const moved=this._lastRenderedTab!==null && this._lastRenderedTab!==this.tab;
    this._lastRenderedTab=this.tab;
    if(moved){
      requestAnimationFrame(()=>{
        if(this.isConnected && this._lastRenderedTab===this.tab){
          this.shadowRoot.querySelector(".hub-content-start")?.scrollIntoView({behavior:"smooth",block:"start"});
        }
      });
    }
  }
  async selectTabletMember(memberId) {
    if(this.busy) return;
    this.busy=true;
    try {
      this.data=await this._hass.callWS({type:"bamlabs_family_hub/tablet_select", member_id:memberId});
      this.editLearning=null;this.learningFilter="";this.editVacation=null;this.editBoard=null;this.boardArchiveOpen=false;this.resetChat();this.resetMoney();this.resetPets();this.resetDocuments();this.resetGifts();this.resetFamilyGoals();this.resetPrintWeek();this.resetTemplates();this.resetReview();
      this.tab="today";
      this.error="";
      this.savedNotice="";
    } catch(e) { this.error=e.message||String(e); }
    finally {this.busy=false;this.render();}
  }
  renderTabletPicker(page) {
    const panel=this.el("section","panel");
    panel.append(this.cardTitle("🌈 Wer bist du?"));
    panel.append(this.el("p","small","Tippe auf dein farbiges Bild. Hier könnt ihr euch am selben Tablet abwechseln."));
    const grid=this.el("div","tablet-picker-grid");
    for(const member of this.data.members||[]) {
      const btn=this.button("",()=>this.selectTabletMember(member.id),"tablet-person");
      btn.style.setProperty("--person-color",member.color||"#5685d1");
      btn.style.setProperty("--person-tint",(member.color||"#5685d1")+"20");
      const avatar=this.el("span","tablet-person-avatar",member.avatar||"🙂");
      btn.append(avatar,this.el("strong",null,member.name),this.el("span","small","Antippen & loslegen"));
      grid.append(btn);
    }
    if(!grid.childNodes.length)panel.append(this.el("p","small","Noch keine Familienmitglieder eingerichtet."));
    panel.append(grid);
    panel.append(this.el("p","small","🔒 Erwachseneinstellungen sind mit dem Tablet-Konto nicht zugänglich. Die Farben und Symbole können Eltern im Profil bearbeiten."));
    page.append(panel);
  }
  renderWeek(page) {
    const start=this.monday(this.weekAnchor);
    const end=this.addDays(start,6);
    const from=this.isoDate(start), to=this.isoDate(end);
    const today=this.isoDate(new Date());
    const panel=this.el("section","panel");
    panel.append(this.cardTitle("🗓️ Wochenplan der Familie"));
    panel.append(this.el("p","small","Alle Termine und fälligen Aufgaben auf einen Blick. Häkchen ändern den Aufgabenstatus direkt."));
    const controls=this.el("div","calbar");
    const dates=this.el("div","actions");
    dates.append(this.button("‹ Vorherige",()=>this.shiftWeek(-7),"btn secondary"));
    dates.append(this.button("Diese Woche",()=>{this.weekAnchor=new Date();this.render();this.refreshExternalEvents();},"btn secondary"));
    dates.append(this.button("Nächste ›",()=>this.shiftWeek(7),"btn secondary"));
    controls.append(dates);
    controls.append(this.button("🖨️ Druckansicht",()=>this.openPrintWeek(start),"btn secondary"));
    controls.append(this.el("strong",null,`${this.dateLabel(from)} – ${this.dateLabel(to)}`));
    const filter=this.el("label","field");
    filter.append(this.el("span",null,"Person"));
    const select=this.el("select");
    const all=this.el("option",null,"Alle Familienmitglieder");all.value="";select.append(all);
    for(const member of this.data.members){const option=this.el("option",null,member.name);option.value=member.id;select.append(option);}
    select.value=this.weekMemberFilter;
    select.addEventListener("change",()=>{this.weekMemberFilter=select.value;this.render();});
    filter.append(select);controls.append(filter);panel.append(controls);
    const visible=(members)=>!this.weekMemberFilter||!members?.length||(members||[]).includes(this.weekMemberFilter);
    const allTasks=(this.data.tasks||[]).filter(t=>!t.done&&t.due&&t.due>=from&&t.due<=to&&visible(t.assignees));
    // Only items overlapping the week are shown, including multi-day and repeating events.
    const events=this.occurrences(from,to).filter(o=>visible(o.event.members));
    const summary=this.el("div","small week-summary",`${allTasks.length} offene Aufgaben · ${events.length} Termine in dieser Woche`);
    panel.append(summary);
    const days=this.el("div","week-days");
    for(let i=0;i<7;i++) {
      const date=this.addDays(start,i), iso=this.isoDate(date);
      const day=this.el("section",`week-column${iso===today?" today":""}`);
      day.append(this.el("h3",null,date.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"numeric"})));
      const tasks=allTasks.filter(t=>t.due===iso);
      for(const task of tasks) {
        const card=this.el("div","week-card");
        const row=this.el("div","week-check");
        row.append(this.el("span",null,task.title));card.append(row);
        if(task.assignees?.length>1){
          task.assignees.forEach(mid=>{
            if(this.weekMemberFilter && this.weekMemberFilter!==mid)return;
            const cb=this.el("input","check");cb.type="checkbox";cb.checked=this.completedFor(task,mid);cb.disabled=this.busy;
            cb.addEventListener("change",()=>this.setTaskMember(task.id,mid));
            const label=this.el("label","person-choice");label.append(cb,this.el("span",null,this.memberName(mid)));card.append(label);
          });
        }else{
          const cb=this.el("input","check");cb.type="checkbox";cb.checked=!!task.done;cb.disabled=this.busy;
          cb.addEventListener("change",()=>this.setTaskMember(task.id,task.assignees?.[0]||""));
          row.prepend(cb);
        }
        const assigned=(task.assignees||[]).map(id=>this.memberName(id)).join(", ");
        if(assigned)card.append(this.el("div","week-meta",assigned));
        if(task.points)card.append(this.el("div","week-meta",`⭐ ${task.points} Punkte`));
        if(task.assignees?.length===1){const person=this.data.members.find(m=>m.id===task.assignees[0]);if(person)card.style.borderLeftColor=person.color;}
        day.append(card);
      }
      for(const occurrence of events.filter(o=>o.start<=iso&&o.end>=iso)) {
        const card=this.el("div","week-card");card.style.borderLeftColor=this.eventColor(occurrence.event);
        const label=occurrence.time&&occurrence.start===iso?`${occurrence.time} ${occurrence.event.title}`:occurrence.event.title;
        card.append(this.el("div",null,label));
        if(occurrence.event.members?.length)card.append(this.el("div","week-meta",occurrence.event.members.map(id=>this.memberName(id)).join(", ")));
        if(occurrence.event.external)card.append(this.el("div","week-meta","Home Assistant · nur lesen"));
        day.append(card);
      }
      if(!tasks.length&&!events.some(o=>o.start<=iso&&o.end>=iso))day.append(this.el("div","small","Keine Einträge"));
      days.append(day);
    }
    panel.append(days);
    const actions=this.el("div","actions");actions.style.marginTop="20px";
    actions.append(this.button("+ Aufgabe",()=>{this.tab="tasks";this.editTask={title:"",description:"",due:from,priority:"normal",repeat:"none",points:0,assignees:[]};this.render();}));
    actions.append(this.button("+ Termin",()=>{this.tab="calendar";this.calendarAnchor=new Date(start);this.editEvent={title:"",description:"",start:`${from}T09:00`,end:`${from}T10:00`,all_day:false,repeat:"none",members:[]};this.render();},"btn secondary"));
    panel.append(actions);
    page.append(panel);
    if(this.externalError)page.append(this.el("div","notice",`Kalendersynchronisierung: ${this.externalError}`));
  }
  shiftWeek(days) {
    this.weekAnchor=this.addDays(this.weekAnchor,days);
    this.render();
    this.refreshExternalEvents();
  }
  renderDayPlan(page) {
    const intro=this.el("section","panel");
    intro.append(this.cardTitle("📋 Heute & morgen in unserer Familie"));
    intro.append(this.el("p","small","Alle wichtigen Dinge an einem Platz: Termine, Aufgaben, Schule und Tagesabläufe – nach Personen geordnet."));
    const actions=this.el("div","actions");
    actions.append(this.button("✅ Aufgaben bearbeiten",()=>{this.tab="tasks";this.render();},"btn secondary"));
    actions.append(this.button("📅 Kalender öffnen",()=>{this.tab="calendar";this.render();this.refreshExternalEvents();},"btn secondary"));
    actions.append(this.button("🌈 Routinen öffnen",()=>{this.tab="routines";this.render();},"btn secondary"));
    intro.append(actions);page.append(intro);

    const columns=this.el("div","family-day-grid");
    const first=new Date();
    for(let offset=0;offset<2;offset++) {
      const date=this.addDays(first,offset), iso=this.isoDate(date), weekday=(date.getDay()+6)%7;
      const personEvents=this.occurrences(iso,iso);
      const dayTasks=(this.data.tasks||[]).filter(t=>t.due && (offset===0 ? t.due<=iso : t.due===iso));
      const dayRoutines=(this.data.routines||[]).filter(r=>(r.days||[]).includes(weekday));
      const school=(this.data.school_plan||[]).filter(x=>Number(x.weekday)===weekday && !this.schoolAbsenceFor(x.member_id,iso) && (this.data.members||[]).some(m=>m.id===x.member_id&&m.role!=="parent"));
      const work=(this.data.members||[]).filter(m=>m.role==="parent").flatMap(m=>this.workForDate(m.id,date).map(x=>({...x,member_id:m.id})));
      const col=this.el("section",`family-day-column${offset===0?" today":""}`);
      const heading=this.el("div","family-day-heading");
      heading.append(this.el("h2",null,offset===0?"🌞 Heute":"🌤️ Morgen"),this.el("strong",null,date.toLocaleDateString("de-AT",{weekday:"short",day:"numeric",month:"short"})));
      col.append(heading);
      const count=dayTasks.length+personEvents.length+school.length+work.length+dayRoutines.length;
      col.append(this.el("p","family-day-summary",count?`${count} Einträge für diesen Tag` : "Heute ist noch nichts geplant"));
      let any=false;
      const members=[...(this.data.members||[]),{id:"",name:"Gemeinsam",color:"#64748b",avatar:"🏡"}];
      for(const member of members){
        const mid=member.id;
        const tasks=dayTasks.filter(t=>mid ? (t.assignees||[]).includes(mid)&&!this.completedFor(t,mid) : !(t.assignees||[]).length&&!this.completedForAll(t));
        const events=personEvents.filter(o=>mid ? (o.event.members||[]).includes(mid) : !(o.event.members||[]).length);
        const schoolAbsence=mid?this.schoolAbsenceFor(mid,iso):null;
        const schoolItems=schoolAbsence?[]:school.filter(x=>mid && x.member_id===mid).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
        const workItems=work.filter(x=>mid && x.member_id===mid).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
        const routines=dayRoutines.filter(r=>mid && (r.member_ids||[]).includes(mid));
        if(!tasks.length&&!events.length&&!schoolItems.length&&!workItems.length&&!routines.length&&!schoolAbsence)continue;
        any=true;
        const group=this.el("div","family-day-member");group.style.setProperty("--member-color",member.color||"#64748b");
        const header=this.el("div","family-day-person");
        header.append(this.el("span","family-day-avatar",member.avatar||member.name.slice(0,1).toUpperCase()),this.el("span",null,member.name));
        group.append(header);
        const add=(icon,text)=>{const item=this.el("div","family-day-entry");item.append(this.el("span",null,icon),this.el("span",null,text));group.append(item);};
        events.forEach(o=>add("📅",`${o.time?o.time+" · ":""}${o.event.title}`));
        if(schoolAbsence)add("🏖️",this.schoolAbsenceText(schoolAbsence));
        schoolItems.forEach(e=>add(e.icon||"🎒",`${e.time?e.time+" · ":""}${e.title}`));
        workItems.forEach(e=>add("💼",`${e.time?e.time+(e.end_time?"–"+e.end_time:"")+" · ":""}${this.workKindLabel(e)}`));
        routines.forEach(r=>{
          const total=(r.steps||[]).length;
          if(offset===0){
            const done=(r.steps||[]).filter(step=>this.routineDone(r,mid,step.id)).length;
            add(r.icon||"🌈",`${r.title} · ${done} von ${total} geschafft`);
          }else add(r.icon||"🌈",`${r.title} · ${total} Schritte`);
        });
        tasks.forEach(t=>add(t.icon||"✅",`${t.title}${offset===0 && t.due<iso?" · überfällig":""}`));
        col.append(group);
      }
      if(!any)col.append(this.el("div","family-day-empty","🎉 Alles frei – keine offenen Einträge!"));
      const shortcuts=this.el("div","family-day-actions");
      shortcuts.append(this.button("➕ Aufgabe",()=>{this.tab="tasks";this.editTask={title:"",description:"",due:iso,priority:"normal",repeat:"none",points:0,assignees:[]};this.render();},"btn secondary"));
      shortcuts.append(this.button("➕ Termin",()=>{this.tab="calendar";this.calendarAnchor=new Date(`${iso}T12:00:00`);this.editEvent={title:"",description:"",start:`${iso}T09:00`,end:`${iso}T10:00`,all_day:false,repeat:"none",members:[]};this.render();},"btn secondary"));
      col.append(shortcuts);columns.append(col);
    }
    page.append(columns);
    page.append(this.el("p","small","Erledigte Aufgaben werden pro Person ausgeblendet. Morgen sind Routinen nur eine Vorschau; abhaken kannst du sie am jeweiligen Tag. Kalender aus Home Assistant werden lesend eingeblendet."));
  }
  birthdayDays(person, now=new Date()) {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(person.birthday||""))return null;
    const bits=person.birthday.split("-").map(Number);
    const year=now.getFullYear();
    const anniversary=(y)=>{const d=new Date(y,bits[1]-1,bits[2],12);return d.getMonth()===bits[1]-1?d:new Date(y,1,28,12);};
    const start=new Date(year,now.getMonth(),now.getDate(),12);
    let next=anniversary(year);if(next<start)next=anniversary(year+1);
    return {days:Math.round((next-start)/86400000),date:next};
  }
  renderBirthdays(page, compact=false) {
    const people=(this.data.members||[]).map(person=>({person,next:this.birthdayDays(person)})).filter(x=>x.next!==null).sort((a,b)=>a.next.days-b.next.days);
    if(!people.length)return;
    const card=this.el("section","panel birthday-panel");card.append(this.cardTitle("🎂 Unsere nächsten Geburtstage"));
    people.slice(0,compact?2:8).forEach(({person,next})=>{
      const row=this.el("div","birthday-row");row.style.borderLeftColor=person.color||"#8c7de0";
      row.append(this.el("span","birthday-avatar",person.avatar||"🎂"));
      const body=this.el("div","item-main");body.append(this.el("strong",null,person.name),this.el("div","small",next.date.toLocaleDateString("de-AT",{day:"numeric",month:"long"})));
      row.append(body,this.el("strong","birthday-countdown",next.days===0?"🎉 Heute!":next.days===1?"Morgen!":`Noch ${next.days} Tage`));card.append(row);
    });
    if(!compact&&["admin","parent"].includes(this.data._role))card.append(this.button("🎁 Geschenkplaner",()=>this.openGifts(),"btn secondary"));
    page.append(card);
  }
  renderFamilyOverview(page, today, iso, due, events) {
    // Compact, parent-only summary. All data is derived from existing state.
    const section=this.el("section","family-overview");
    section.append(this.el("h2","overview-title","🏡 Heute auf einen Blick"));
    section.append(this.el("p","overview-sub",today.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"long",year:"numeric"})));
    const grid=this.el("div","overview-grid");
    const configured=this.data.overview_settings||{};
    const keys=["tasks","events","work","birthdays","school","meals"];
    const order=Array.isArray(configured.order)&&configured.order.length===keys.length&&keys.every(k=>configured.order.includes(k))?configured.order:keys;
    const hidden=Array.isArray(configured.hidden)?configured.hidden:[];
    const tiles=new Map();
    const tile=(key,title,lines,tab,color,note)=>{
      const btn=this.button("",()=>{
        this.tab=tab;
        this.render();
        if(tab==="calendar"||tab==="dayplan")this.refreshExternalEvents();
        if(tab==="meals"&&!this.mealWeekData&&!this.mealWeekBusy)this.loadMealWeek();
      },"overview-tile");
      btn.style.borderLeftColor=color;
      btn.append(this.el("strong",null,title));
      for(const line of lines.slice(0,3))btn.append(this.el("div","overview-line",line));
      if(note)btn.append(this.el("div","overview-note",note));
      tiles.set(key,btn);
    };
    const taskCount=(this.data.tasks||[]).filter(t=>!this.completedForAll(t)).length;
    tile("tasks","✅ Aufgaben",[`${due.length} heute fällig`,`${taskCount} insgesamt offen`],"tasks","#24a879","Tippen zum Erledigen");
    const timed=events.slice().sort((a,b)=>(a.time||"").localeCompare(b.time||""));
    tile("events","📅 Termine",timed.length?timed.slice(0,2).map(x=>`${x.time?x.time+" · ":""}${x.event.title}`):["Heute keine Familientermine"],"calendar","#5385db",`${events.length} heute`);
    const shifts=(this.data.members||[]).filter(m=>m.role==="parent").flatMap(m=>this.workForDate(m.id,today).map(s=>({name:m.name,shift:s}))).sort((a,b)=>(a.shift.time||"").localeCompare(b.shift.time||""));
    tile("work","💼 Dienstzeiten",shifts.length?shifts.slice(0,3).map(x=>`${x.name}: ${x.shift.time?x.shift.time+(x.shift.end_time?"–"+x.shift.end_time:"")+" · ":""}${this.workKindLabel(x.shift)}`):["Heute keine Dienste eingetragen"],"work","#b180da",shifts.length>3?`+ ${shifts.length-3} weitere`:"Dienstplan öffnen");
    const birthdays=(this.data.members||[]).map(person=>({person,next:this.birthdayDays(person,today)})).filter(x=>x.next&&x.next.days<=30).sort((a,b)=>a.next.days-b.next.days);
    tile("birthdays","🎂 Geburtstage",birthdays.length?birthdays.slice(0,2).map(x=>`${x.person.avatar||"🎂"} ${x.person.name}: ${x.next.days===0?"heute!":x.next.days===1?"morgen":`in ${x.next.days} Tagen`}`):["In den nächsten 30 Tagen keine Geburtstage"],"members","#ea9a42","Geburtstage bearbeiten");
    const school=(this.data.school_plan||[]).filter(s=>s.weekday===(today.getDay()+6)%7 && !this.schoolAbsenceFor(s.member_id,iso) && (this.data.members||[]).some(m=>m.id===s.member_id&&m.role!=="parent"));
    const students=[...new Set(school.map(s=>s.member_id))];
    tile("school","🎒 Schule & Kita",students.length?students.slice(0,2).map(id=>`${this.memberName(id)}: ${school.filter(s=>s.member_id===id).length} Einträge`):["Heute keine Schuleinträge"],"school","#dc7ca0",students.length>2?`+ ${students.length-2} weitere Kinder`:"Wochenplan öffnen");
    if(this.data._meal_planner_available){
      const mealDay=this.mealWeekData?.days?.find(d=>d.date===iso);
      const lines=[];
      if(mealDay){
        for(const [key,label] of [["mittag","Mittag"],["abend","Abend"]]) {
          const food=mealDay[key];lines.push(`${label}: ${food?.name?`${food.symbol||"🍽️"} ${food.name}`:"Noch nichts geplant"}`);
        }
      }else lines.push(this.mealWeekBusy?"Speiseplan wird geladen …":"Speiseplan öffnen");
      tile("meals","🍽️ Unser Essen",lines,"meals","#e4a037","Vom BamLabs Meal Planner");
    }
    for(const key of order){if(!hidden.includes(key)&&tiles.has(key))grid.append(tiles.get(key));}
    if(!grid.children.length){
      section.append(this.el("p","small","Alle Kacheln sind ausgeblendet. Unter ⚙️ Einstellungen kannst du sie wieder aktivieren."));
    }else section.append(grid);
    page.append(section);
  }
  cockpitConfig() {
    const saved=this.data.cockpit_settings||{},keys=["greeting","progress","overdue","appointments","birthdays","weekly","shortcuts"];
    return {enabled:saved.enabled===true,children:saved.children!==false,cards:Object.fromEntries(keys.map(k=>[k,saved.cards?.[k]!==false]))};
  }
  cockpitDate(now=new Date()) {
    // Match HA's local task-completion dates even on a phone in another timezone.
    try {
      const parts=new Intl.DateTimeFormat("en-CA",{timeZone:this._hass?.config?.time_zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(now);
      const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
      return {day:new Date(Number(p.year),Number(p.month)-1,Number(p.day),12),hour:Number(p.hour)};
    }catch(e){return {day:now,hour:now.getHours()};}
  }
  cockpitData(now=new Date(),selected="") {
    const {day,hour}=this.cockpitDate(now),iso=this.isoDate(day),child=this.data._role==="child";
    const members=(this.data.members||[]).filter(m=>!child||m.id===this.data._member_id);
    const focus=child?this.data._member_id:(members.some(m=>m.id===selected)?selected:"");
    const scoped=members.filter(m=>!focus||m.id===focus);
    const ids=new Set(scoped.map(m=>m.id));
    const tasks=(this.data.tasks||[]).filter(t=>!child||!!focus&&(t.assignees||[]).includes(focus)),history=this.data.task_completions||[];
    const doneToday=new Set(history.filter(e=>e.date===iso).map(e=>JSON.stringify([e.task_id,e.member_id])));
    const perPerson=members.map(m=>{
      const assigned=tasks.filter(t=>(t.assignees||[]).includes(m.id));
      const done=t=>child?!!t.done:this.completedFor(t,m.id);
      // Today's due tasks, carried-over open tasks, and retained tasks completed today.
      // An undated or future task completed today also counts; future open tasks do not.
      const tracked=assigned.filter(t=>t.due===iso||(!done(t)&&t.due&&t.due<iso)||(done(t)&&doneToday.has(JSON.stringify([t.id,m.id]))));
      const completed=tracked.filter(done).length;
      return {member:m,total:tracked.length,done:completed,open:tracked.length-completed,
              pct:tracked.length?Math.round(completed/tracked.length*100):null};
    });
    const sum=perPerson.filter(r=>ids.has(r.member.id)).reduce((a,r)=>({total:a.total+r.total,done:a.done+r.done,open:a.open+r.open}),{total:0,done:0,open:0});
    const overdue=tasks.filter(t=>t.due&&t.due<iso&&(focus?(t.assignees||[]).includes(focus)&&!(child?t.done:this.completedFor(t,focus)):!this.completedForAll(t)))
      .sort((a,b)=>a.due.localeCompare(b.due));
    const until=this.isoDate(this.addDays(day,6));
    // Only stored Family Hub appointments; never imply unsynchronized external data is complete.
    const appointments=(this.cockpitConfig().cards.appointments?this.occurrences(iso,until):[]).filter(o=>!o.event.external&&(child?!!focus&&(o.event.members||[]).includes(focus):!focus||(o.event.members||[]).includes(focus)))
      .sort((a,b)=>a.start.localeCompare(b.start)||(a.time||"").localeCompare(b.time||""));
    const birthdays=scoped.map(member=>({member,next:this.birthdayDays(member,day)})).filter(r=>r.next!==null).sort((a,b)=>a.next.days-b.next.days);
    const monday=this.monday(day),from=this.isoDate(monday),prior=this.isoDate(this.addDays(monday,-7)),prevEnd=this.isoDate(this.addDays(monday,-1));
    const count=(arr,a,b)=>arr.filter(e=>ids.has(e.member_id)&&e.date>=a&&e.date<=b).length;
    const week=(a,b)=>({from:a,to:b,tasks:count(history,a,b),steps:count(this.data.routine_checks||[],a,b)});
    return {day,hour,iso,focus,scoped,perPerson,sum,overdue,appointments,birthdays,until,week:week(from,iso),previous:week(prior,prevEnd)};
  }
  cockpitJump(tab,member="") {
    if(tab==="tasks"&&this.data._role!=="child")this.taskFilter=member;
    this.tab=tab;this.render();
    if(tab==="calendar"&&this.data._role!=="child")this.refreshExternalEvents();
  }
  renderCockpit(page,child=false) {
    const cfg=this.cockpitConfig();
    if(child&&(!cfg.enabled||!cfg.children))return;
    if(!child&&!["admin","parent"].includes(this.data._role))return;
    const panel=this.el("section","panel cockpit-panel");
    if(!child){
      const head=this.el("div","cockpit-head");
      head.append(this.cardTitle("🏡 Familiencockpit"));
      head.append(this.button(this.cockpitEdit?"Einstellungen schließen":cfg.enabled?"Cockpit einstellen":"Cockpit einrichten",()=>{
        this.cockpitEdit=!this.cockpitEdit;this.render();
      },"btn secondary"));panel.append(head);
      if(this.cockpitEdit){
        const form=this.el("form","cockpit-options");
        const option=(title,value)=>{const label=this.el("label","cockpit-check"),cb=this.el("input");cb.type="checkbox";cb.checked=value;label.append(cb,this.el("span",null,title));form.append(label);return cb;};
        const enabled=option("Familiencockpit auf der Startseite anzeigen",cfg.enabled);
        const children=option("Persönliches Cockpit auch für Kinder",cfg.children);
        const labels={greeting:"Begrüßung und Datum",progress:"Tagesfortschritt",overdue:"Überfällige Aufgaben",appointments:"Bevorstehende Termine",birthdays:"Geburtstags-Countdown",weekly:"Wochenzusammenfassung",shortcuts:"Direktzugriff auf Aufgaben"};
        const checks=Object.fromEntries(Object.entries(labels).map(([k,n])=>[k,option(n,cfg.cards[k])]));
        const save=this.el("button","btn","Speichern");save.type="submit";save.disabled=this.busy;form.append(save);
        form.addEventListener("submit",e=>{e.preventDefault();this.request("cockpit_settings_save",{enabled:enabled.checked,children:children.checked,cards:Object.fromEntries(Object.entries(checks).map(([k,c])=>[k,c.checked]))}).then(()=>{if(!this.error){this.cockpitEdit=false;this.render();}});});
        panel.append(form);
      }
      if(!cfg.enabled){if(this.cockpitEdit)panel.append(this.el("p","small","Optional – deine bisherige Startseite bleibt erhalten."));page.append(panel);return;}
    }
    const selected=child?this.data._member_id:(this.cockpitMember??this.data._member_id??"");
    const d=this.cockpitData(new Date(),selected);
    if(!child){
      const field=this.el("label","field");field.append(this.el("span","field-title","Ansicht für"));
      const select=this.el("select"),all=this.el("option",null,"Ganze Familie");all.value="";select.append(all);
      for(const row of d.perPerson){const o=this.el("option",null,row.member.name);o.value=row.member.id;select.append(o);}
      select.value=d.focus;select.addEventListener("change",()=>{this.cockpitMember=select.value;this.render();});field.append(select);panel.append(field);
    }
    if(cfg.cards.greeting){
      const greeting=d.hour<5?"Hallo":d.hour<11?"Guten Morgen":d.hour<18?"Guten Tag":"Guten Abend";
      panel.append(this.el("h2","cockpit-greeting",`${greeting}, ${d.focus?d.scoped[0]?.name||"du":"liebe Familie"}!`),this.el("p","small",d.day.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"long",year:"numeric"})));
    }
    const grid=this.el("div","cockpit-grid");
    const card=(title)=>{const c=this.el("article","cockpit-card");c.append(this.el("h3",null,title));grid.append(c);return c;};
    if(cfg.cards.progress){
      const c=card(child?"✅ Mein Tagesfortschritt":"✅ Tagesfortschritt");
      const summary=d.sum.total?`${d.sum.done} von ${d.sum.total} geschafft · ${Math.round(d.sum.done/d.sum.total*100)} %`:"Keine Aufgaben in der heutigen Fortschrittsbasis";
      c.append(this.el("strong","cockpit-score",summary),this.el("p","small",`Noch offen: ${d.sum.open} · heute fällige, überfällige offene und heute erledigte Zuweisungen`));
      for(const r of d.perPerson.filter(r=>!d.focus||r.member.id===d.focus)){
        const line=this.el("div","cockpit-person"),body=this.el("div","cockpit-person-body");
        line.append(this.el("span","cockpit-avatar",r.member.avatar||"🙂"));body.append(this.el("strong",null,r.member.name));
        const track=this.el("div","cockpit-track");track.setAttribute("role","progressbar");track.setAttribute("aria-label",r.member.name+" heutige Aufgaben");track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax","100");
        if(r.pct!==null)track.setAttribute("aria-valuenow",String(r.pct));else track.setAttribute("aria-valuetext","Keine fälligen Aufgaben");
        const fill=this.el("div","cockpit-fill");fill.style.width=(r.pct??0)+"%";fill.style.background=r.member.color||"var(--primary-color)";track.append(fill);
        body.append(track,this.el("span","small",r.pct===null?"Nichts fällig":`${r.done}/${r.total} erledigt`));line.append(body);
        if(cfg.cards.shortcuts)line.append(this.button("Aufgaben",()=>this.cockpitJump("tasks",r.member.id),"btn secondary"));c.append(line);
      }
      if(!d.perPerson.length)c.append(this.el("p","small","Noch keine Familienmitglieder."));
    }
    if(cfg.cards.overdue){
      const c=card("⏰ Überfällige Aufgaben");c.append(this.el("strong","cockpit-score",String(d.overdue.length)));
      if(!d.overdue.length)c.append(this.el("p","small","Keine überfälligen Aufgaben. Super!"));
      for(const t of d.overdue.slice(0,5))c.append(this.el("div","cockpit-entry",`${t.title} · ${this.dateLabel(t.due)}`));
      if(d.overdue.length>5)c.append(this.el("p","small",`+ ${d.overdue.length-5} weitere`));
      if(cfg.cards.shortcuts)c.append(this.button("Aufgaben öffnen",()=>this.cockpitJump("tasks",d.focus),"btn secondary"));
    }
    if(cfg.cards.appointments){
      const c=card("📅 Familientermine");c.append(this.el("p","small",`Heute bis ${this.dateLabel(d.until)} · nur Family-Hub-Termine`));
      if(!d.appointments.length)c.append(this.el("p","small","Keine Termine in diesem Zeitraum."));
      for(const o of d.appointments.slice(0,5))c.append(this.el("div","cockpit-entry",`${this.dateLabel(o.start)}${o.time?" · "+o.time:""} · ${o.event.title}`));
      if(d.appointments.length>5)c.append(this.el("p","small",`+ ${d.appointments.length-5} weitere`));
      if(cfg.cards.shortcuts)c.append(this.button("Termine öffnen",()=>this.cockpitJump("calendar"),"btn secondary"));
    }
    if(cfg.cards.birthdays){
      const c=card("🎂 Nächste Geburtstage");
      if(!d.birthdays.length)c.append(this.el("p","small","Kein Geburtstag hinterlegt."));
      for(const r of d.birthdays.slice(0,3))c.append(this.el("div","cockpit-entry",`${r.member.name}: ${r.next.days===0?"Heute!":r.next.days===1?"Morgen":`noch ${r.next.days} Tage`}`));
    }
    if(cfg.cards.weekly){
      const c=card("📊 Wochenzusammenfassung");
      for(const [label,w] of [["Diese Woche bis heute",d.week],["Letzte Woche",d.previous]]){
        c.append(this.el("strong",null,label),this.el("p","small",`${this.dateLabel(w.from)} – ${this.dateLabel(w.to)}`),this.el("div","cockpit-entry",`✅ ${w.tasks} Aufgaben · 🌈 ${w.steps} Routine-Schritte`));
      }
      c.append(this.el("p","small","Automatisch aus vorhandenen Verlaufsdaten berechnet; keine rückwirkende Schätzung."));
    }
    if(cfg.cards.shortcuts){
      const c=card("🚀 Schnellzugriff");
      c.append(this.button(child?"Meine Aufgaben":"Aufgaben ansehen",()=>this.cockpitJump("tasks",d.focus),"btn"),this.button("Tagesabläufe",()=>this.cockpitJump("routines"),"btn secondary"),this.button(child?"Meine Woche":"Familienwoche",()=>this.cockpitJump(child?"childweek":"week"),"btn secondary"));
    }
    if(grid.children.length)panel.append(grid);
    else if(!cfg.cards.greeting)panel.append(this.el("p","small","Alle Cockpit-Kacheln sind ausgeblendet."));
    page.append(panel);
  }
  async refreshCockpit() {
    if(!this.isConnected||!this.loaded||this.busy||!["today","more","board","cockpit"].includes(this.tab)||this.cockpitEdit||this.childForm||this.editBoard||this.displayMode||document.hidden||this.cockpitPending)return;
    if(!["admin","parent","child"].includes(this.data._role))return;
    const old=this.data,activeTab=this.tab;this.cockpitPending=true;
    try{const result=await this._hass.callWS({type:"bamlabs_family_hub/state"});if(this.data===old&&!this.busy&&this.tab===activeTab&&!this.cockpitEdit&&!this.childForm&&!this.editBoard){if(result._role!==old._role||result._member_id!==old._member_id){this.externalEvents=[];this.externalSources=[];this.externalRange="";this.cockpitMember=null;this.taskFilter="";this.editLearning=null;this.learningFilter="";this.editVacation=null;this.editBoard=null;this.boardArchiveOpen=false;this.resetChat();this.resetMoney();this.resetPets();this.resetDocuments();this.resetGifts();this.resetFamilyGoals();this.resetPrintWeek();this.resetTemplates();this.resetReview();this.tab="today";}this.data=result;this.render();}}
    catch(e){if(this.data===old&&!this.busy){if(e.code==="unauthorized"){this.externalEvents=[];this.externalSources=[];this.data={members:[],tasks:[],events:[]};this.loaded=false;}this.error="Cockpit konnte nicht aktualisiert werden: "+(e.message||String(e));this.render();}}
    finally{this.cockpitPending=false;}
  }
  printSections() {
    return [["events","Termine"],["tasks","Aufgaben"],["school","Schule & Kita"],["work","Dienstplan"],["birthdays","Geburtstage"],["pets","Haustieraufgaben"]];
  }
  additionalModules() {
    const d=this.data,manager=["admin","parent"].includes(d._role),child=d._role==="child";
    if(!manager&&!child)return [];
    const items=[];
    const boardUnread=d.board_enabled?this.boardData().unread.length:0;
    const chatUnread=d.chat_enabled&&d.chat_member_id?Math.max(0,Number(d.chat_unread)||0):0;
    const push=(id,title,enabled,action,unread=0)=>items.push({id,title,enabled:!!enabled,action,unread});
    if(manager||(child&&d.board_enabled))push("board","📌 Pinnbrett",d.board_enabled,()=>this.openExtraPage("board"),boardUnread);
    if(manager||(child&&d.chat_enabled&&d.chat_member_id&&!d._tablet_mode))push("chat","💬 Familienchat",d.chat_enabled,()=>this.openChat(),chatUnread);
    if(manager||(child&&d.money_enabled&&d.money_member_id&&!d._tablet_mode))push("money","💰 Taschengeld & Sparen",d.money_enabled,()=>this.openMoney());
    if(manager||(child&&d.pets_enabled&&d._member_id))push("pets","🐾 Haustiermanager",d.pets_enabled,()=>this.openPets());
    if(manager||(child&&d.documents_enabled&&d._member_id&&!d._tablet_mode))push("documents","📁 Dokumentenmappe",d.documents_enabled,()=>this.openDocuments());
    if(manager||(child&&d.family_goals_enabled))push("goals","🏆 Familienziele",d.family_goals_enabled,()=>this.openFamilyGoals());
    if(manager)push("gifts","🎁 Geburtstage & Geschenke",d.gift_enabled,()=>this.openGifts());
    const review=d.weekly_review_settings||{};
    if(manager||(child&&review.enabled&&review.children!==false&&d._member_id))push("review","📊 Wochenrückblick",review.enabled,()=>this.openReview());
    if(manager)push("templates","📋 Aufgaben-Vorlagen",d.task_templates_enabled,()=>this.openTemplates());
    const cockpit=this.cockpitConfig();
    if(manager||(child&&cockpit.enabled&&cockpit.children))push("cockpit","🏡 Familiencockpit",cockpit.enabled,()=>this.openExtraPage("cockpit"));
    return items;
  }
  openExtraPage(tab) {
    this.editBoard=null;this.boardArchiveOpen=false;this.cockpitEdit=false;this.tab=tab;this.render();
  }
  renderMore(page) {
    const panel=this.el("section","panel");panel.append(this.cardTitle("Weitere Funktionen"));
    const items=this.additionalModules();
    for(const [title,enabled] of [["Aktiv",true],["Weitere Module einrichten",false]]){
      const group=items.filter(item=>item.enabled===enabled);
      if(!group.length)continue;
      panel.append(this.el("h3",null,title));
      const grid=this.el("div","module-menu-grid");
      for(const module of group){
        const button=this.button("",module.action,"module-menu-button");
        button.append(this.el("strong",null,module.title),this.el("span","module-menu-caption"+(module.id==="chat"?" chat-module-caption":""),enabled?(module.unread?module.unread+" ungelesen":"Öffnen"):"Einrichten"));
        grid.append(button);
      }
      panel.append(grid);
    }
    if(!items.length)panel.append(this.el("p","small","Keine weiteren Funktionen für dieses Profil aktiviert."));
    if(this.data._role==="child"&&this.data._tablet_mode&&(this.data.chat_enabled||this.data.money_enabled||this.data.documents_enabled)){
      panel.append(this.el("p","small","Private Nachrichten, Taschengeld und Dokumente sind nur über das persönliche Konto verfügbar."));
    }
    page.append(panel);
  }
  renderExtraPage(page,kind,child) {
    const actions=this.el("div","actions");
    actions.append(this.button("← Weitere Funktionen",()=>this.openExtraPage("more"),"btn secondary"),
      this.button("🏡 Startseite",()=>this.openExtraPage("today"),"btn secondary"));
    page.append(actions);
    if(kind==="board")this.renderBoard(page,child);
    else if(kind==="cockpit")this.renderCockpit(page,child);
  }

  resetReview() {
    this.reviewEpoch=(this.reviewEpoch||0)+1;this.reviewView=null;this.reviewBusy=false;this.reviewError="";this.reviewOffset=0;
  }
  openReview() {
    this.resetReview();this.tab="review";this.render();this.reviewCall("weekly_review",{offset:0});
  }
  async reviewCall(type,payload={}) {
    if(this.reviewBusy||!this._hass)return;
    const token=this.reviewEpoch;this.reviewBusy=true;this.reviewError="";this.render();
    try{
      const data=await this._hass.callWS({type:"bamlabs_family_hub/"+type,...payload});
      if(token!==this.reviewEpoch||this.tab!=="review")return;
      if(data.manager!==["admin","parent"].includes(this.data._role)||(!data.manager&&data.member_id!==this.data._member_id)){
        this.resetReview();this.reviewError="Profil geändert. Bitte neu laden.";this.render();return;
      }
      this.reviewView=data;this.reviewOffset=data.offset;this.data.weekly_review_settings=data.settings;
    }catch(e){if(token===this.reviewEpoch&&this.tab==="review"){
      this.reviewView=null;this.reviewError=e.message||String(e);
    }}finally{if(token===this.reviewEpoch&&this.tab==="review"){this.reviewBusy=false;this.render();}}
  }
  renderReviewShortcut(page,child=false) {
    const manager=["admin","parent"].includes(this.data._role),cfg=this.data.weekly_review_settings||{};
    if(!manager&&(!cfg.enabled||cfg.children===false||!this.data._member_id))return;
    const card=this.el("section","panel");card.append(this.cardTitle(child?"🌟 Mein Wochenrückblick":"📊 Familien-Wochenrückblick"),this.button(cfg.enabled?"Wochenrückblick öffnen":"Wochenrückblick einrichten",()=>this.openReview()));page.append(card);
  }
  reviewMetrics(values,previous=null) {
    const grid=this.el("div","review-metrics");
    for(const [key,label,icon] of [["tasks","Aufgaben","✅"],["steps","Routine-Schritte","🌈"],["stars","Verdiente Sterne","⭐"]]){
      const cell=this.el("div","review-metric");cell.append(this.el("span","small",icon+" "+label),this.el("strong",null,String(values[key])));
      if(previous){
        const delta=values[key]-previous[key],text=delta===0?"gleich viele":(delta>0?"+":"−")+Math.abs(delta);
        cell.append(this.el("span","small","Vorher: "+previous[key]+" · "+text));
      }
      grid.append(cell);
    }
    return grid;
  }
  renderReviewPerson(container,p,d) {
    const card=this.el("section","review-person");card.append(this.el("h3",null,(p.avatar||"🙂")+" "+p.name));
    card.append(this.reviewMetrics(p.totals,p.previous));
    const days=this.el("div","review-days");
    const scale=Math.max(1,...p.days.map(day=>day.counts?day.counts.tasks+day.counts.steps:0));
    const labels=["Mo","Di","Mi","Do","Fr","Sa","So"];
    p.days.forEach((day,i)=>{
      const column=this.el("div","review-day"),count=day.counts?day.counts.tasks+day.counts.steps:0;
      column.append(this.el("span","small",labels[i]));
      const track=this.el("div","review-track");const bar=this.el("div","review-bar");
      bar.style.height=day.counts?Math.round(count/scale*100)+"%":"0";
      track.append(bar);track.setAttribute("aria-label",this.dateLabel(day.date)+": "+(day.counts?count+" Abschlüsse":"Noch nicht vergangen"));
      column.append(track,this.el("strong",null,day.counts?String(count):"–"));days.append(column);
    });
    card.append(this.el("p","small","Aufgaben und Routine-Schritte je Tag"),days);
    card.append(this.el("p","small",p.active_days+" "+(p.active_days===1?"Tag":"Tage")+" mit dokumentierten Abschlüssen"));
    const highlights=this.el("div","review-highlights");
    const titles={tasks:"✅ Aufgaben geschafft",routines:"🌈 Routinen gemeistert",stars:"⭐ Sterne gesammelt",regular:"🌟 An mindestens 3 Tagen aktiv"};
    for(const key of p.highlights||[])if(titles[key])highlights.append(this.el("span","review-highlight",titles[key]));
    if(!p.highlights?.length)highlights.append(this.el("p","small","Noch keine gespeicherten Abschlüsse in diesem Zeitraum. Jeder kleine Schritt zählt."));
    card.append(highlights);container.append(card);
  }
  renderReviewSettings(card,d) {
    const cfg=d.settings;
    const details=this.el("details");details.open=!cfg.enabled;details.append(this.el("summary",null,"Wochenrückblick einstellen"));
    const form=this.el("form","formgrid");
    const checks={};
    for(const [key,label] of [["enabled","Wochenrückblick aktivieren"],["children","Persönlichen Rückblick in der Kinderansicht anzeigen"],["family_goal","Gemeinsames Familienziel anzeigen"]]){
      const l=this.el("label","person-choice full"),c=this.el("input");c.type="checkbox";c.checked=cfg[key]===true;checks[key]=c;l.append(c,this.el("span",null,label));form.append(l);
    }
    form.append(this.moneySaveButton("Einstellungen speichern"));
    this.petFormSubmit(form,()=>this.reviewCall("weekly_review_settings_save",Object.fromEntries(Object.entries(checks).map(([k,c])=>[k,c.checked]))));
    details.append(form);card.append(details);
  }
  renderReview(page) {
    const card=this.el("section","panel");card.append(this.cardTitle("📊 Wochenrückblick"));
    const actions=this.el("div","actions");actions.append(this.button("← Zur Startseite",()=>{this.resetReview();this.tab="today";this.render();},"btn secondary"),
      this.button("↻ Aktualisieren",()=>this.reviewCall("weekly_review",{offset:this.reviewOffset}),"btn secondary"));card.append(actions);
    if(this.reviewError)card.append(this.el("div","notice",this.reviewError));
    const d=this.reviewView;
    if(!d){card.append(this.el("p","small",this.reviewBusy?"Rückblick wird geladen …":"Kein Rückblick verfügbar."));page.append(card);return;}
    if(d.manager)this.renderReviewSettings(card,d);
    if(!d.settings.enabled){page.append(card);return;}
    const nav=this.el("div","actions");
    const older=this.button("‹ Vorwoche",()=>this.reviewCall("weekly_review",{offset:d.offset+1}),"btn secondary");older.disabled=this.reviewBusy||d.offset>=8;
    const newer=this.button("Nächste Woche ›",()=>this.reviewCall("weekly_review",{offset:d.offset-1}),"btn secondary");newer.disabled=this.reviewBusy||d.offset<=0;
    nav.append(older,this.button("Diese Woche",()=>this.reviewCall("weekly_review",{offset:0}),"btn secondary"),newer);card.append(nav);
    card.append(this.el("h3",null,this.dateLabel(d.start)+" – "+this.dateLabel(d.end)));
    card.append(this.el("p","small",(d.through!==d.end?"Stand bis "+this.dateLabel(d.through)+" · ":"")+"Vergleich: "+this.dateLabel(d.previous_start)+" – "+this.dateLabel(d.previous_through)));
    if(d.manager){card.append(this.el("h3",null,"Gemeinsam geschafft"),this.reviewMetrics(d.total));}
    if(d.goal){
      const goal=this.el("section","review-person");goal.append(this.el("h3",null,"🤝 Gemeinsames Familienziel"));
      const progress=this.el("progress");progress.max=Math.max(1,d.goal.goal);progress.value=Math.min(d.goal.count,d.goal.goal);progress.style.width="100%";progress.setAttribute("aria-label","Gemeinsames Familienziel");
      goal.append(progress,this.el("p","small",d.goal.count+" von "+d.goal.goal+" gemeinsamen Abschlüssen"));
      if(d.goal.reward_title)goal.append(this.el("div",null,(d.goal.reward_emoji||"🎁")+" "+d.goal.reward_title));
      if(d.goal.reward_unlocked)goal.append(this.el("strong",null,d.goal.reward_claimed?"Gemeinsame Belohnung bereits abgeholt!":"Gemeinsam erreicht!"));
      if(d.manager)goal.append(this.button("Familienziel verwalten",()=>{this.resetReview();this.tab="familystats";this.render();},"btn secondary"));
      card.append(goal);
    }else if(d.manager&&d.offset===0&&d.settings.family_goal){
      const goal=this.el("section","review-person");goal.append(this.el("h3",null,"🤝 Gemeinsames Familienziel"),
        this.el("p","small","Noch kein gemeinsames Familienziel aktiviert."),
        this.button("Familienziel einrichten",()=>{this.resetReview();this.tab="familystats";this.render();},"btn secondary"));
      card.append(goal);
    }
    const grid=this.el("div","review-grid");
    for(const p of d.profiles)this.renderReviewPerson(grid,p,d);
    if(!d.profiles.length)grid.append(this.el("p","small","Noch keine Familienprofile vorhanden."));
    card.append(grid);
    card.append(this.el("p","small","Nur gespeicherte Erledigungen und verdiente Sterne werden gezählt. Frühere oder gelöschte Aufzeichnungen können fehlen. Der Vergleich nutzt die gleichen Kalendertage aus der Vorwoche; heute kann noch unvollständig sein. Highlights sind keine zusätzlichen Sterne oder Belohnungen."));
    page.append(card);
  }

  resetTemplates() {
    this.templateEpoch=(this.templateEpoch||0)+1;this.templateView=null;this.templateBusy=false;this.templateError="";this.templateNotice="";
    this.templateDraft=null;this.templateApply=null;
  }
  openTemplates() {
    this.resetTemplates();this.tab="templates";this.render();this.templateCall("task_template_state");
  }
  templateNonce(){return globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);}
  templateErrorText(message) {
    this.templateError=message;const n=this.shadowRoot?.querySelector(".template-error");
    if(n){n.textContent=message;n.style.display=message?"":"none";}else this.render();
  }
  async templateCall(type,payload={}) {
    if(this.templateBusy||!this._hass)return;
    const token=this.templateEpoch,origin=this.data;this.templateBusy=true;
    try{
      const data=await this._hass.callWS({type:"bamlabs_family_hub/"+type,...payload});
      if(token!==this.templateEpoch||this.tab!=="templates"){
        if(data.tasks&&this.data===origin&&["admin","parent"].includes(this.data._role)){this.data.tasks=data.tasks;this.render();}
        return;
      }
      if(!["admin","parent"].includes(this.data._role)){this.resetTemplates();this.templateError="Profil geändert. Bitte neu laden.";this.render();return;}
      if(data.tasks){this.data.tasks=data.tasks;delete data.tasks;}
      this.templateView=data;this.data.task_templates_enabled=data.enabled;this.templateError="";
      if(payload.action==="apply"){
        this.templateNotice=data.duplicate?data.created+" Aufgaben wurden bereits übernommen – keine Doppelbuchung.":data.created+" Aufgaben angelegt.";
        this.templateApply=null;
      }else if(payload.action==="save"){this.templateDraft=null;this.templateNotice="Vorlage gespeichert.";}
      else if(payload.action==="delete"){this.templateDraft=null;this.templateApply=null;this.templateNotice="Vorlage gelöscht. Bereits angelegte Aufgaben bleiben erhalten.";}
      else if(payload.action==="settings"&&!data.enabled){this.templateDraft=null;this.templateApply=null;}
      this.templateBusy=false;this.render();
    }catch(e){if(token===this.templateEpoch&&this.tab==="templates"){
      if(e.code==="unauthorized"){this.resetTemplates();this.templateError=e.message||String(e);this.render();}
      else this.templateErrorText(e.message||String(e));
    }}finally{if(token===this.templateEpoch)this.templateBusy=false;}
  }
  templateAction(payload){return this.templateCall("task_template_action",payload);}
  templateBlank(){return {title:"",description:"",offset:0,points:0,priority:"normal",repeat:"none",checklist:[]};}
  startTemplateEdit(t=null,copy=false) {
    this.templateApply=null;this.templateError="";this.templateNotice="";
    this.templateDraft={id:copy?"":t?.id||"",revision:copy?0:t?.revision||0,name:t?(copy?t.name+" – Kopie":t.name):"",
      rows:t?t.rows.map(r=>({...r,checklist:[...(r.checklist||[])]})):[this.templateBlank()],client_id:this.templateNonce()};
    this.render();
  }
  startTemplateApply(t) {
    this.templateDraft=null;this.templateError="";this.templateNotice="";
    const base=this.cockpitDate(new Date()).day;
    this.templateApply={template_id:t.id,revision:t.revision,name:t.name,base:this.isoDate(base),client_id:this.templateNonce(),
      rows:t.rows.map((r,index)=>({...r,index,enabled:true,due:this.isoDate(this.addDays(base,r.offset)),assignees:[]}))};
    this.render();
  }
  templateBindField(label,type,value,change,min=null,max=null) {
    const field=this.input(label,type,value===0?"0":value,"template_field"),input=field.querySelector("input");
    if(min!==null)input.min=String(min);if(max!==null){if(type==="number")input.max=String(max);else input.maxLength=max;}
    if(type==="number")input.step="1";
    input.addEventListener("input",()=>change(type==="number"?(input.value===""?null:Number(input.value)):input.value));return {field,input};
  }
  renderTemplateEdit(parent) {
    const d=this.templateDraft;
    const card=this.el("section","template-card");card.append(this.el("h3",null,d.id?"Vorlage bearbeiten":"Eigene Vorlage anlegen"));
    const form=this.el("form","formgrid");
    const name=this.templateBindField("Name der Vorlage","text",d.name,v=>d.name=v,null,80);name.input.required=true;form.append(name.field);
    const list=this.el("div","full");
    d.rows.forEach((r,i)=>{
      const row=this.el("section","template-row");row.append(this.el("strong",null,"Aufgabe "+(i+1)));
      const grid=this.el("div","formgrid");
      const title=this.templateBindField("Aufgabe","text",r.title,v=>r.title=v,null,160);title.input.required=true;
      const desc=this.templateBindField("Beschreibung (optional)","text",r.description,v=>r.description=v,null,1500);
      const offset=this.templateBindField("Tage nach Startdatum","number",r.offset,v=>r.offset=v,0,365);offset.input.required=true;
      const points=this.templateBindField("Sterne","number",r.points,v=>r.points=v,0,100);points.input.required=true;
      const priority=this.petSelect("Priorität",[["normal","Normal"],["high","Hoch"],["low","Niedrig"]],r.priority);
      priority.input.addEventListener("change",()=>r.priority=priority.input.value);
      const repeat=this.petSelect("Wiederholung",[["none","Einmalig"],["daily","Täglich"],["weekly","Wöchentlich"],["biweekly","Alle zwei Wochen"],["monthly","Monatlich"],["yearly","Jährlich"]],r.repeat);
      repeat.input.addEventListener("change",()=>r.repeat=repeat.input.value);
      const checklist=this.checklistEditor(r.checklist,v=>r.checklist=v);
      grid.append(title.field,desc.field,offset.field,points.field,priority.field,repeat.field,checklist.field);row.append(grid);
      const act=this.el("div","actions");
      if(i>0)act.append(this.button("↑ Nach oben",()=>{[d.rows[i-1],d.rows[i]]=[d.rows[i],d.rows[i-1]];this.render();},"btn secondary"));
      if(i<d.rows.length-1)act.append(this.button("↓ Nach unten",()=>{[d.rows[i+1],d.rows[i]]=[d.rows[i],d.rows[i+1]];this.render();},"btn secondary"));
      if(d.rows.length>1)act.append(this.button("Entfernen",()=>{d.rows.splice(i,1);this.render();},"btn secondary danger"));
      row.append(act);list.append(row);
    });
    form.append(list);
    const acts=this.el("div","actions full");
    if(d.rows.length<40)acts.append(this.button("+ Aufgabe hinzufügen",()=>{d.rows.push(this.templateBlank());this.render();},"btn secondary"));
    acts.append(this.moneySaveButton("Vorlage speichern"),this.button("Abbrechen",()=>{this.templateDraft=null;this.render();},"btn secondary"));form.append(acts);
    this.petFormSubmit(form,()=>this.templateAction({action:"save",template_id:d.id,revision:d.revision,client_id:d.client_id,name:d.name,rows:d.rows}));
    card.append(form);parent.append(card);
  }
  renderTemplateApply(parent) {
    const d=this.templateApply,people=this.templateView.people;
    const card=this.el("section","template-card");card.append(this.el("h3",null,d.name+" – Aufgaben übernehmen"));
    card.append(this.el("p","small","Wähle die Aufgaben und stelle Fälligkeit, Sterne und Personen ein. Ohne Person bleibt die Aufgabe allgemein und ist nur für Eltern verwaltbar."));
    const controls=this.el("div","formgrid");
    const base=this.templateBindField("Startdatum","date",d.base,v=>d.base=v);base.input.required=true;
    controls.append(base.field,this.button("Datum auf alle Aufgaben anwenden",()=>{
      if(!d.base||!/^\d{4}-\d{2}-\d{2}$/.test(d.base)){this.templateErrorText("Bitte ein gültiges Startdatum auswählen.");return;}
      for(const row of d.rows)row.due=this.isoDate(this.addDays(new Date(d.base+"T12:00:00"),row.offset));this.render();
    },"btn secondary"));
    const person=this.petSelect("Person für alle Aufgaben",[["","Ohne Zuordnung"],...people.map(p=>[p.id,p.name])],"");
    controls.append(person.field,this.button("Person auf alle anwenden",()=>{for(const r of d.rows)r.assignees=person.input.value?[person.input.value]:[];this.render();},"btn secondary"));
    card.append(controls);
    const form=this.el("form","formgrid");
    for(const r of d.rows){
      const row=this.el("section","template-row full"),line=this.el("label","person-choice");
      const on=this.el("input");on.type="checkbox";on.checked=r.enabled;line.append(on,this.el("strong",null,r.title));row.append(line);
      if(r.description)row.append(this.el("p","small",r.description));
      if(r.checklist?.length)row.append(this.el("p","small","📋 "+r.checklist.length+" Schritte: "+r.checklist.join(" · ")));
      if(r.repeat!=="none")row.append(this.el("p","small","Wiederholung: "+({daily:"Täglich",weekly:"Wöchentlich",biweekly:"Alle zwei Wochen",monthly:"Monatlich",yearly:"Jährlich"}[r.repeat]||r.repeat)));
      const fields=this.el("div","formgrid");
      const due=this.templateBindField("Fällig am","date",r.due,v=>r.due=v);
      const points=this.templateBindField("Sterne","number",r.points,v=>r.points=v,0,100);
      fields.append(due.field,points.field);
      const assigned=this.el("div","full");assigned.append(this.el("strong",null,"Zuständig"));
      const checks=[];
      for(const p of people){
        const label=this.el("label","person-choice"),c=this.el("input");c.type="checkbox";c.checked=r.assignees.includes(p.id);
        c.addEventListener("change",()=>{const set=new Set(r.assignees);if(c.checked)set.add(p.id);else set.delete(p.id);r.assignees=[...set];});
        label.append(c,this.el("span",null,p.name));assigned.append(label);checks.push(c);
      }
      fields.append(assigned);row.append(fields);
      const sync=()=>{r.enabled=on.checked;fields.style.display=r.enabled?"":"none";due.input.required=r.enabled;points.input.required=r.enabled;
        for(const c of [due.input,points.input,...checks])c.disabled=!r.enabled;};
      on.addEventListener("change",sync);sync();form.append(row);
    }
    const actions=this.el("div","actions full");actions.append(this.moneySaveButton("Ausgewählte Aufgaben anlegen"),
       this.button("Abbrechen",()=>{this.templateApply=null;this.render();},"btn secondary"));form.append(actions);
    this.petFormSubmit(form,()=>{
      const items=d.rows.filter(r=>r.enabled).map(r=>({index:r.index,due:r.due,points:r.points,assignees:r.assignees}));
      if(!items.length)throw Error("Bitte mindestens eine Aufgabe auswählen.");
      return this.templateAction({action:"apply",template_id:d.template_id,revision:d.revision,client_id:d.client_id,items});
    });
    card.append(form);parent.append(card);
  }
  renderTemplates(page) {
    const card=this.el("section","panel");card.append(this.cardTitle("📋 Aufgabenpakete & Vorlagen"));
    const actions=this.el("div","actions");actions.append(this.button("← Zu den Aufgaben",()=>{this.resetTemplates();this.tab="tasks";this.render();},"btn secondary"),
      this.button("↻ Aktualisieren",()=>{this.templateDraft=null;this.templateApply=null;this.templateNotice="";this.templateCall("task_template_state");},"btn secondary"));card.append(actions);
    const error=this.el("div","notice template-error",this.templateError||"");error.style.display=this.templateError?"":"none";card.append(error);
    if(this.templateNotice)card.append(this.el("div","save-success",this.templateNotice));
    const d=this.templateView;
    if(!d){card.append(this.el("p","small",this.templateError?"Keine Berechtigung oder Verbindung.":"Vorlagen werden geladen …"));page.append(card);return;}
    card.append(this.button(d.enabled?"Aufgabenvorlagen deaktivieren":"Aufgabenvorlagen aktivieren",()=>this.templateAction({action:"settings",enabled:!d.enabled}),"btn secondary"));
    if(!d.enabled){page.append(card);return;}
    if(this.templateDraft)this.renderTemplateEdit(card);
    else if(this.templateApply)this.renderTemplateApply(card);
    else{
      card.append(this.button("+ Eigene Vorlage erstellen",()=>this.startTemplateEdit()));
      for(const [label,builtin] of [["Meine Vorlagen",false],["Vorgefertigte Vorlagen",true]]){
        card.append(this.el("h3",null,label));
        const list=this.el("div","template-grid");
        const items=d.templates.filter(t=>!!t.builtin===builtin);
        if(!items.length)list.append(this.el("p","small","Noch keine eigenen Vorlagen."));
        for(const t of items){
          const tile=this.el("section","template-card");tile.append(this.el("h3",null,t.name),this.el("p","small",t.rows.length+" Aufgaben"));
          const detail=this.el("details");detail.append(this.el("summary",null,"Aufgaben anzeigen"));
          for(const row of t.rows)detail.append(this.el("div","small",row.title+(row.checklist?.length?" · "+row.checklist.length+" Schritte":"")+(row.offset?" · Tag +"+row.offset:"")+(row.points?" · "+row.points+" Sterne":"")));
          tile.append(detail);
          const act=this.el("div","actions");act.append(this.button("Übernehmen",()=>this.startTemplateApply(t)),this.button("Kopieren",()=>this.startTemplateEdit(t,true),"btn secondary"));
          if(!builtin)act.append(this.button("Bearbeiten",()=>this.startTemplateEdit(t),"btn secondary"),
            this.button("Löschen",()=>{if(confirm("Nur die Vorlage löschen? Angelegte Aufgaben bleiben erhalten."))this.templateAction({action:"delete",template_id:t.id,revision:t.revision});},"btn secondary danger"));
          tile.append(act);list.append(tile);
        }
        card.append(list);
      }
    }
    card.append(this.el("p","small","Übernommene Aufgaben sind normale Family-Hub-Aufgaben. Eine spätere Änderung oder Löschung der Vorlage verändert bereits angelegte Aufgaben nicht."));
    page.append(card);
  }

  resetPrintWeek() {
    this.printEpoch=(this.printEpoch||0)+1;this.printSnapshot=null;this.printExternal=[];this.printBusy=false;this.printError="";this.printExternalError="";
  }
  openPrintWeek(anchor=this.cockpitDate(new Date()).day) {
    this.resetPrintWeek();this.printAnchor=this.monday(anchor);this.printPrefs={events:true,tasks:true,school:true,work:true,birthdays:true,pets:false,external:false,completed:false,shared:true};
    this.printPeople=null;this.printFormat="grid";this.tab="printweek";this.render();this.loadPrintWeek();
  }
  async loadPrintWeek() {
    if(!this._hass||this.tab!=="printweek")return;
    const token=++this.printEpoch,from=this.isoDate(this.printAnchor),to=this.isoDate(this.addDays(this.printAnchor,6));
    this.printSnapshot=null;this.printExternal=[];this.printExternalError="";this.printError="";this.printBusy=true;this.render();
    try {
      const snapshot=await this._hass.callWS({type:"bamlabs_family_hub/print_week",start:from});
      if(token!==this.printEpoch||this.tab!=="printweek")return;
      if(snapshot.start!==from||snapshot.end!==to)throw Error("Falscher Zeitraum");
      if(this.printPrefs.events&&this.printPrefs.external&&snapshot.data.external_calendars?.length){
        try {
          const result=await this._hass.callWS({type:"bamlabs_family_hub/calendar_events",start:from,end:to});
          if(token!==this.printEpoch||this.tab!=="printweek")return;
          this.printExternal=result.events||[];
        }catch(e){if(token!==this.printEpoch||this.tab!=="printweek")return;
          if(e.code==="unauthorized")throw e;
          this.printExternalError="Externe Kalender konnten nicht geladen werden. Der Ausdruck enthält nur interne Termine.";
        }
      }
      if(token!==this.printEpoch||this.tab!=="printweek")return;
      this.printSnapshot=snapshot;
    }catch(e){if(token===this.printEpoch&&this.tab==="printweek"){this.printError=e.message||String(e);this.printSnapshot=null;}}
    finally{if(token===this.printEpoch&&this.tab==="printweek"){this.printBusy=false;this.render();}}
  }
  shiftPrintWeek(days) {
    this.printAnchor=this.addDays(this.printAnchor,days);this.loadPrintWeek();
  }
  printExternalDate(value) {
    if(!value)return {date:"",time:""};
    if(value.length===10)return {date:value,time:""};
    if(!/(?:Z|[+-]\d\d:\d\d)$/.test(value))return {date:value.slice(0,10),time:value.slice(11,16)};
    try {
      const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:this._hass?.config?.time_zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
      const p=Object.fromEntries(fmt.formatToParts(new Date(value)).map(x=>[x.type,x.value]));
      return {date:p.year+"-"+p.month+"-"+p.day,time:p.hour+":"+p.minute};
    }catch(e){return {date:value.slice(0,10),time:value.slice(11,16)};}
  }
  buildPrintWeek(snapshot,prefs,selected,external=[]) {
    const data=snapshot.data,people=data.members||[],all=new Set(people.map(m=>m.id));
    const picked=new Set(selected===null?all:selected.filter(id=>all.has(id)));
    const visible=ids=>ids?.length?ids.some(id=>picked.has(id)):!!prefs.shared;
    const names=ids=>(ids||[]).filter(id=>picked.has(id)).map(id=>people.find(m=>m.id===id)?.name).filter(Boolean).join(", ");
    const context=Object.create(this);context.data=data;context.externalEvents=[];context.tab="printweek";
    const days=Array.from({length:7},(_,i)=>{const date=this.addDays(new Date(snapshot.start+"T12:00:00"),i);
      return {date:this.isoDate(date),label:date.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"numeric"}),rows:[]};});
    const add=(day,kind,title,who="",time="",done=false)=>{day.rows.push({kind,title,who,time,done});};
    let events=prefs.events?context.occurrences(snapshot.start,snapshot.end):[];
    if(prefs.events&&prefs.external){
      for(const ext of external){
        if(!ext.start||!ext.end)continue;
        const start=this.printExternalDate(ext.start),end=this.printExternalDate(ext.end);
        if(!start.date||!end.date)continue;
        let last=end.date;
        if(last>start.date&&(ext.all_day||end.time==="00:00"))last=this.isoDate(this.addDays(new Date(last+"T12:00:00"),-1));
        const assigned=data.calendar_members?.[ext.calendar];
        events.push({start:start.date,end:last,time:ext.all_day?"":start.time,event:{title:ext.title||"Termin",members:assigned?[assigned]:[],external:true}});
      }
    }
    const catOrder=this.printSections().map(([k])=>k);
    for(const day of days){
      const iso=day.date,date=new Date(iso+"T12:00:00"),weekday=(date.getDay()+6)%7;
      if(prefs.events)for(const e of events){
        if(e.start<=iso&&e.end>=iso&&visible(e.event.members))add(day,"events",e.event.title,names(e.event.members),e.start===iso?e.time:"");
      }
      if(prefs.tasks)for(const t of data.tasks||[]){
        if(t.due!==iso||!visible(t.assignees))continue;
        const assignees=(t.assignees||[]).filter(id=>picked.has(id));
        if(t.assignees?.length){
          for(const id of assignees){const complete=context.completedFor(t,id);if(prefs.completed||!complete)add(day,"tasks",t.title,names([id]),"",complete);}
        }else if(prefs.completed||!t.done)add(day,"tasks",t.title,"","",!!t.done);
      }
      for(const person of people.filter(m=>picked.has(m.id))){
        if(prefs.school&&person.role!=="parent"){
          const absence=context.schoolAbsenceFor(person.id,iso);
          if(absence){const labels={holiday:"Ferien",illness:"Abwesend",free:"Schulfrei / Feiertag",other:"Abwesend"};add(day,"school",labels[absence.kind]||"Abwesend",person.name);}
          else for(const e of data.school_plan||[]){if(e.member_id===person.id&&Number(e.weekday)===weekday)add(day,"school",e.title,person.name,e.time?(e.time+(e.end_time?"–"+e.end_time:"")):"");}
        }
        if(prefs.work&&person.role==="parent"){
          for(const e of context.workForDate(person.id,date)){
            const label={vacation:"Urlaub",sick:"Abwesend",free:"Frei"}[e.kind]||e.title||"Dienst";
            add(day,"work",label,person.name,e.time?(e.time+(e.end_time?"–"+e.end_time:"")):"");
          }
        }
        if(prefs.birthdays){const birthday=context.birthdayDays(person,date);if(birthday?.days===0)add(day,"birthdays","Geburtstag",person.name);}
      }
      if(prefs.pets)for(const t of snapshot.pets||[]){if(t.date===iso&&visible(t.assignees)&&(prefs.completed||!t.completed))add(day,"pets",t.pet_name+" – "+t.name,names(t.assignees),t.clock,!!t.completed);}
      day.rows.sort((a,b)=>catOrder.indexOf(a.kind)-catOrder.indexOf(b.kind)||a.time.localeCompare(b.time)||a.title.localeCompare(b.title));
    }
    return {start:snapshot.start,end:snapshot.end,days,sections:this.printSections().filter(([key])=>prefs[key]),people:people.filter(m=>picked.has(m.id)).map(m=>m.name)};
  }
  appendPrintContent(doc,root,model,format,warning="") {
    const make=(tag,cls,value)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
    const heading=make("header","fh-print-heading");
    heading.append(make("h1",null,"Unsere Familienwoche"),make("p",null,this.dateLabel(model.start)+" – "+this.dateLabel(model.end)),
      make("p","fh-print-meta",model.people.join(", ")||"Nur allgemeine Einträge"));
    if(warning)heading.append(make("p","fh-print-warning",warning));
    root.append(heading);
    const grid=make("div","fh-print-grid"+(format==="list"?" fh-print-list":""));
    for(const day of model.days){
      const col=make("section","fh-print-day");col.append(make("h2",null,day.label));
      for(const [key,label] of model.sections){
        const entries=day.rows.filter(r=>r.kind===key);if(!entries.length)continue;
        const group=make("div","fh-print-group");group.append(make("h3","fh-print-cat fh-print-"+key,label));
        for(const row of entries){
          const item=make("div","fh-print-entry");
          if(row.time)item.append(make("div","fh-print-time",row.time));
          const title=(row.kind==="tasks"||row.kind==="pets"?(row.done?"☑ ":"□ "):"")+row.title;
          item.append(make("div",row.done?"fh-print-done":"",title));
          if(row.who)item.append(make("div","fh-print-who",row.who));
          group.append(item);
        }
        col.append(group);
      }
      if(!day.rows.length)col.append(make("p","fh-print-empty","Keine Einträge"));
      grid.append(col);
    }
    root.append(grid);
    root.append(make("p","fh-print-meta","Family Hub · Druckstand ohne automatische Aktualisierung"));
  }
  openPrintDialog(model) {
    if(!model||this.printBusy||!["admin","parent"].includes(this.data._role))return;
    const win=window.open("","_blank");
    if(!win){this.printError="Druckfenster blockiert. Bitte Pop-ups für Home Assistant erlauben.";this.render();return;}
    win.opener=null;
    const doc=win.document;doc.title="Familienwoche "+model.start;
    const style=doc.createElement("style");style.textContent=this.printStyle(this.printFormat,true);doc.head.append(style);
    const toolbar=doc.createElement("div");toolbar.className="fh-print-toolbar";
    const button=doc.createElement("button");button.textContent="Drucken / Als PDF speichern";button.addEventListener("click",()=>win.print());toolbar.append(button);doc.body.append(toolbar);
    this.appendPrintContent(doc,doc.body,model,this.printFormat,this.printExternalError);
  }
  printStyle(format,standalone=false) {
    return `
    .fh-print-preview{background:#fff;color:#17233a;padding:14px;border:1px solid #cbd5e1;border-radius:10px;overflow-wrap:anywhere}
    .fh-print-heading h1{font-size:24px;margin:0 0 6px}.fh-print-heading p{margin:2px 0 8px}.fh-print-meta{font-size:11px;color:#475569}
    .fh-print-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px;align-items:start}
    .fh-print-day{border:1px solid #cbd5e1;border-radius:7px;min-width:0;padding:7px;overflow-wrap:anywhere}
    .fh-print-day h2{font-size:13px;margin:0 0 8px;padding:7px 3px;border-bottom:1px solid #94a3b8;color:#1e3a5f}
    .fh-print-group{margin:0 0 8px}.fh-print-cat{font-size:11px;font-weight:700;color:#1e3a5f;background:#e8eef5;padding:4px;margin:0 0 3px;border-left:3px solid #64748b}
    .fh-print-events{border-color:#2563eb}.fh-print-tasks{border-color:#15803d}.fh-print-school{border-color:#ea580c}.fh-print-work{border-color:#7c3aed}.fh-print-birthdays{border-color:#db2777}.fh-print-pets{border-color:#0891b2}
    .fh-print-entry{font-size:11px;padding:4px 2px;border-bottom:1px solid #e2e8f0;break-inside:avoid}
    .fh-print-time{font-size:10px;font-weight:700}.fh-print-who{font-size:10px;color:#475569}.fh-print-done{text-decoration:line-through;color:#475569}.fh-print-empty{font-size:11px;color:#64748b}
    .fh-print-list{display:block}.fh-print-list .fh-print-day{margin-bottom:10px}.fh-print-list .fh-print-group{break-inside:auto}.fh-print-list .fh-print-entry{font-size:13px}
    .fh-print-warning{border:1px solid #9a3412;padding:6px;color:#9a3412;font-size:12px}
    @media screen and (max-width:950px){.fh-print-grid:not(.fh-print-list){grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media screen and (max-width:520px){.fh-print-grid:not(.fh-print-list){grid-template-columns:1fr}}
    ${standalone?`body{font-family:Arial,sans-serif;color:#17233a;background:#fff;margin:16px;box-sizing:border-box}*{box-sizing:border-box}.fh-print-toolbar{margin-bottom:16px}.fh-print-toolbar button{font:inherit;padding:9px 14px;cursor:pointer}
    @page{size:A4 ${format==="list"?"portrait":"landscape"};margin:9mm}
    @media print{body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.fh-print-toolbar{display:none}.fh-print-grid:not(.fh-print-list){display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.fh-print-day{padding:5px;border-radius:0}.fh-print-heading h1{font-size:20px}.fh-print-day h2,.fh-print-cat{break-after:avoid}.fh-print-entry{break-inside:avoid}.fh-print-list .fh-print-day h2{break-after:avoid}}`:""}
    `;
  }
  renderPrintWeek(page) {
    const panel=this.el("section","panel");panel.append(this.cardTitle("🖨️ Familienwoche zum Drucken"));
    const controls=this.el("div","actions");
    controls.append(this.button("← Wochenplan",()=>{this.resetPrintWeek();this.tab="week";this.render();this.refreshExternalEvents();},"btn secondary"),
      this.button("‹ Vorwoche",()=>this.shiftPrintWeek(-7),"btn secondary"),
      this.button("Diese Woche",()=>{this.printAnchor=this.monday(this.cockpitDate(new Date()).day);this.loadPrintWeek();},"btn secondary"),
      this.button("Nächste Woche ›",()=>this.shiftPrintWeek(7),"btn secondary"),
      this.button("↻ Aktualisieren",()=>this.loadPrintWeek(),"btn secondary"));panel.append(controls);
    panel.append(this.el("strong",null,this.dateLabel(this.isoDate(this.printAnchor))+" – "+this.dateLabel(this.isoDate(this.addDays(this.printAnchor,6)))));
    if(this.printError)panel.append(this.el("div","notice",this.printError));
    if(this.printBusy||!this.printSnapshot){panel.append(this.el("p","small",this.printBusy?"Wochenplan wird geladen …":"Keine Vorschau verfügbar."));page.append(panel);return;}
    const snap=this.printSnapshot;
    const choices=this.el("div","formgrid");
    const sections=this.el("div","full");sections.append(this.el("h3",null,"Bereiche auswählen"));
    const checkbox=(parent,label,checked,change)=>{const line=this.el("label","person-choice"),c=this.el("input");c.type="checkbox";c.checked=checked;line.append(c,this.el("span",null,label));c.addEventListener("change",()=>change(c.checked));parent.append(line);return c;};
    for(const [key,label] of this.printSections())checkbox(sections,label,this.printPrefs[key],v=>{this.printPrefs[key]=v;if(key==="events"&&v&&this.printPrefs.external)this.loadPrintWeek();else this.render();});
    checkbox(sections,"Externe HA-Kalender (optional)",this.printPrefs.external,v=>{this.printPrefs.external=v;if(this.printPrefs.events)this.loadPrintWeek();else this.render();});
    checkbox(sections,"Erledigte Aufgaben mitdrucken",this.printPrefs.completed,v=>{this.printPrefs.completed=v;this.render();});
    checkbox(sections,"Allgemeine Einträge ohne Person",this.printPrefs.shared,v=>{this.printPrefs.shared=v;this.render();});choices.append(sections);
    const persons=this.el("div","full");persons.append(this.el("h3",null,"Familienmitglieder"));
    persons.append(this.button("Alle auswählen",()=>{this.printPeople=null;this.render();},"btn secondary"),this.button("Keine auswählen",()=>{this.printPeople=[];this.render();},"btn secondary"));
    for(const m of snap.data.members)checkbox(persons,m.name,this.printPeople===null||this.printPeople.includes(m.id),v=>{
      const set=new Set(this.printPeople===null?snap.data.members.map(m=>m.id):this.printPeople);if(v)set.add(m.id);else set.delete(m.id);this.printPeople=[...set];this.render();
    });choices.append(persons);
    const format=this.petSelect("Drucklayout",[["grid","Wochenraster · A4 quer"],["list","Tagesliste · A4 hoch"]],this.printFormat);
    format.input.addEventListener("change",()=>{this.printFormat=format.input.value;this.render();});choices.append(format.field);panel.append(choices);
    const model=this.buildPrintWeek(snap,this.printPrefs,this.printPeople,this.printExternal);
    panel.append(this.button("🖨️ Druckfenster öffnen / PDF",()=>this.openPrintDialog(model)));
    if(this.printExternalError)panel.append(this.el("div","notice",this.printExternalError));
    panel.append(this.el("p","small","Wiederholende Familienaufgaben werden nur mit bereits angelegter Fälligkeit angezeigt. Haustierpläne werden für die Woche berechnet. Bei vielen Einträgen die Tagesliste wählen. Im Druckdialog kannst du als PDF speichern."));
    const preview=this.el("div","fh-print-preview");const style=this.el("style");style.textContent=this.printStyle(this.printFormat);preview.append(style);
    this.appendPrintContent(document,preview,model,this.printFormat);panel.append(preview);page.append(panel);
  }

  resetFamilyGoals(){
    this.goalsEpoch=(this.goalsEpoch||0)+1;this.goalsView=null;this.goalsDraft=null;this.goalsBusy=false;this.goalsError="";this.goalsArchive=false;
  }
  openFamilyGoals(){
    this.resetFamilyGoals();this.tab="goals";this.render();this.familyGoalCall("family_goals_state");
  }
  async familyGoalCall(type,payload={}){
    if(this.goalsBusy||!this._hass)return;
    const token=this.goalsEpoch,role=this.data._role,mid=this.data._member_id,uid=this._hass.user?.id;
    this.goalsBusy=true;this.render();
    try{
      const data=await this._hass.callWS({type:"bamlabs_family_hub/"+type,...payload});
      if(token!==this.goalsEpoch||this.tab!=="goals"||role!==this.data._role||mid!==this.data._member_id||uid!==this._hass.user?.id)return;
      this.goalsView=data;this.goalsDraft=null;this.goalsError="";this.data.family_goals_enabled=data.enabled;
    }catch(e){if(token===this.goalsEpoch&&this.tab==="goals"){if(e.code==="unauthorized"){this.goalsView=null;this.goalsDraft=null;}this.goalsError=e.message||String(e);}}
    finally{if(token===this.goalsEpoch&&this.tab==="goals"){this.goalsBusy=false;this.render();}}
  }
  familyGoalAction(p){return this.familyGoalCall("family_goal_action",p);}
  startFamilyGoal(goal=null){
    const today=this.goalsView.today,end=this.isoDate(this.addDays(new Date(today+"T12:00:00"),6));
    this.goalsDraft={id:goal?.id||"",revision:goal?.revision||0,client_id:this.templateNonce(),title:goal?.title||"",reward:goal?.reward||"",metric:goal?.metric||"both",target:goal?.target||30,start:goal?.start||today,end:goal?.end||end};
    this.goalsError="";this.render();
  }
  renderFamilyGoalForm(card){
    const d=this.goalsDraft,form=this.el("form","formgrid");
    form.append(this.el("h3","full",d.id?"Familienziel bearbeiten":"Neues Familienziel"));
    const title=this.templateBindField("Name des Ziels","text",d.title,v=>d.title=v,null,100);title.input.required=true;
    const reward=this.templateBindField("Gemeinsame Belohnung","text",d.reward,v=>d.reward=v,null,120);reward.input.required=true;
    const metric=this.petSelect("Was wird gezählt?",[["both","Aufgaben & Routine-Schritte"],["tasks","Erledigte Aufgaben"],["routines","Routine-Schritte"]],d.metric);metric.input.addEventListener("change",()=>d.metric=metric.input.value);
    const target=this.templateBindField("Anzahl","number",d.target,v=>d.target=v,1,5000);target.input.required=true;
    const start=this.templateBindField("Von","date",d.start,v=>d.start=v);start.input.required=true;
    const end=this.templateBindField("Bis einschließlich","date",d.end,v=>d.end=v);end.input.required=true;
    form.append(title.field,reward.field,metric.field,target.field,start.field,end.field);
    const actions=this.el("div","actions full"),save=this.el("button","btn","Ziel speichern");save.type="submit";
    actions.append(save,this.button("Abbrechen",()=>{this.goalsDraft=null;this.goalsError="";this.render();},"btn secondary"));form.append(actions);
    form.addEventListener("submit",e=>{e.preventDefault();this.familyGoalAction({action:"save",goal_id:d.id,revision:d.revision,client_id:d.client_id,title:d.title,reward:d.reward,metric:d.metric,target:d.target,start:d.start,end:d.end});});
    card.append(form);
  }
  renderFamilyGoals(page){
    const card=this.el("section","panel");card.append(this.cardTitle("🏆 Gemeinsame Familienziele"));
    const actions=this.el("div","actions");actions.append(this.button("← Weitere Funktionen",()=>{this.resetFamilyGoals();this.tab="more";this.render();},"btn secondary"),this.button("↻ Aktualisieren",()=>{if(!this.goalsDraft||confirm("Ungespeicherte Änderungen verwerfen?"))this.familyGoalCall("family_goals_state");},"btn secondary"));card.append(actions);
    if(this.goalsError)card.append(this.el("div","notice",this.goalsError));
    if(this.goalsBusy){card.append(this.el("p","small","Wird geladen oder gespeichert …"));page.append(card);return;}
    const d=this.goalsView;if(!d){card.append(this.el("p","small",this.goalsError?"Bitte Berechtigung und Verbindung prüfen.":"Familienziele werden geladen …"));page.append(card);return;}
    if(d.manager)card.append(this.button(d.enabled?"Familienziele deaktivieren":"Familienziele aktivieren",()=>this.familyGoalAction({action:"settings",enabled:!d.enabled}),"btn secondary"));
    if(!d.enabled){page.append(card);return;}
    if(this.goalsDraft){this.renderFamilyGoalForm(card);page.append(card);return;}
    const controls=this.el("div","actions");
    if(d.manager)controls.append(this.button("+ Neues Ziel",()=>this.startFamilyGoal()),this.button(this.goalsArchive?"Aktive Ziele":"Archiv anzeigen",()=>{this.goalsArchive=!this.goalsArchive;this.render();},"btn secondary"));
    card.append(controls);card.append(this.el("p","small","Alle helfen mit. Nur die gemeinsamen Erfolge werden gezählt, ohne Rangliste oder Abzug von Sternen."));
    const grid=this.el("div","template-grid");
    for(const g of d.goals.filter(g=>!!g.archived===!!this.goalsArchive)){
      const tile=this.el("section","template-card");tile.append(this.el("h3",null,g.title),this.el("p","small",this.dateLabel(g.start)+" – "+this.dateLabel(g.end)));
      const status=g.claimed_at?"🎉 Belohnung eingelöst":g.expired?"Einlösefrist abgelaufen":g.upcoming?"Beginnt bald":g.count>=g.target?"🎉 Ziel erreicht!":"Gemeinsam unterwegs";
      tile.append(this.el("strong",null,status));
      if(g.count!==null){
        const progress=this.el("progress");progress.max=g.target;progress.value=Math.min(g.target,g.count);progress.style.width="100%";progress.setAttribute("aria-label","Gemeinsamer Fortschritt");
        tile.append(progress,this.el("p","small",g.count+" / "+g.target+" "+({tasks:"Aufgaben",routines:"Routine-Schritte",both:"Erfolge"}[g.metric])));
      }
      tile.append(this.el("p",null,"🎁 "+g.reward));
      if(d.manager){
        const buttons=this.el("div","actions");
        if(g.can_claim)buttons.append(this.button("Belohnung einlösen",()=>{if(confirm("Gemeinsame Belohnung bestätigen?"))this.familyGoalAction({action:"claim",goal_id:g.id,revision:g.revision});}));
        if(!g.claimed_at&&!g.archived&&!g.expired&&g.end>=d.today)buttons.append(this.button("Bearbeiten",()=>this.startFamilyGoal(g),"btn secondary"));
        buttons.append(this.button(g.archived?"Reaktivieren":"Archivieren",()=>this.familyGoalAction({action:"archive",goal_id:g.id,revision:g.revision,enabled:g.archived}),"btn secondary"));tile.append(buttons);
      }
      grid.append(tile);
    }
    if(!grid.children.length)grid.append(this.el("p","small","Noch keine Ziele in dieser Ansicht."));
    card.append(grid);if(d.manager)card.append(this.el("p","small","Ziele laufen bis zu 90 Tage. Belohnung bis 30 Tage nach dem Enddatum einlösbar. Die bisherige Wochen-Challenge bleibt separat erhalten."));
    page.append(card);
  }

  resetGifts() {
    this.giftEpoch=(this.giftEpoch||0)+1;this.giftView=null;this.giftDraft=null;this.giftBusy=false;this.giftError="";this.giftArchive=false;
  }
  openGifts() {
    this.resetGifts();this.tab="gifts";this.render();this.giftCall("gift_state");
  }
  async giftCall(type,payload={}) {
    if(this.giftBusy||!this._hass||!["admin","parent"].includes(this.data._role))return;
    const token=this.giftEpoch,uid=this._hass.user?.id;this.giftBusy=true;this.render();
    try{
      const data=await this._hass.callWS({type:"bamlabs_family_hub/"+type,...payload});
      if(token!==this.giftEpoch||this.tab!=="gifts"||uid!==this._hass.user?.id||!["admin","parent"].includes(this.data._role))return;
      this.giftView=data;this.giftDraft=null;this.giftError="";this.data.gift_enabled=data.enabled;
    }catch(e){
      if(token!==this.giftEpoch||this.tab!=="gifts")return;
      if(e.code==="unauthorized"){this.giftView=null;this.giftDraft=null;}
      this.giftError=e.message||String(e);
    }finally{if(token===this.giftEpoch&&this.tab==="gifts"){this.giftBusy=false;this.render();}}
  }
  giftAction(payload){return this.giftCall("gift_action",payload);}
  giftStatus(){return [["idea","💡 Idee"],["planned","📝 Geplant"],["bought","🛍️ Gekauft"],["wrapped","🎀 Verpackt"],["given","🎁 Verschenkt"]];}
  giftTotals(p) {
    const items=p.items||[],known=items.filter(i=>i.cents!==null&&i.cents!==undefined);
    const spent=known.filter(i=>["bought","wrapped","given"].includes(i.status)).reduce((n,i)=>n+i.cents,0);
    const estimate=known.reduce((n,i)=>n+i.cents,0);
    return {spent,estimate,unknown:items.length-known.length,completed:items.filter(i=>["bought","wrapped","given"].includes(i.status)).length};
  }
  giftEuro(value){return value===null||value===undefined?"":(value/100).toFixed(2).replace(".",",");}
  giftAmount(value){return String(value).trim()===""?null:this.moneyParse(value,true);}
  giftNewItem(){return {title:"",amount:"",status:"idea",note:""};}
  giftStart(p=null,member=null) {
    const today=this.giftView.today;
    const next=member?this.birthdayDays(member,new Date(today+"T12:00:00")):null;
    this.giftDraft={id:p?.id||"",revision:p?.revision||0,client_id:this.templateNonce(),recipient_id:p?.recipient_id||member?.id||"",
      occasion:p?.occasion||(member?"Geburtstag":""),due:p?.due||(next?this.isoDate(next.date):today),budget:this.giftEuro(p?.budget),
      items:p?p.items.map(i=>({...i,amount:this.giftEuro(i.cents)})):[this.giftNewItem()]};
    this.giftError="";this.render();
  }
  giftPayload(d) {
    return {action:"save",plan_id:d.id,revision:d.revision,client_id:d.client_id,recipient_id:d.recipient_id,occasion:d.occasion,due:d.due,
      budget:this.giftAmount(d.budget),items:d.items.map(i=>({title:i.title,cents:this.giftAmount(i.amount),status:i.status,note:i.note}))};
  }
  renderGiftEdit(card) {
    const d=this.giftDraft,form=this.el("form","formgrid");
    form.append(this.el("h3","full",d.id?"Plan bearbeiten":"Neue Geschenkplanung"));
    const options=[["","Bitte auswählen"],...this.giftView.people.map(p=>[p.id,p.name])];
    if(d.recipient_id&&!options.some(o=>o[0]===d.recipient_id))options.push([d.recipient_id,"Ehemaliges Familienmitglied"]);
    const person=this.petSelect("Für wen?",options,d.recipient_id);person.input.required=true;
    const occasion=this.templateBindField("Anlass, z. B. Geburtstag","text",d.occasion,v=>d.occasion=v,null,100);occasion.input.required=true;
    const date=this.templateBindField("Datum","date",d.due,v=>d.due=v);date.input.required=true;
    person.input.addEventListener("change",()=>{d.recipient_id=person.input.value;
      if(!d.id&&(!d.occasion||d.occasion==="Geburtstag")){
        const member=this.giftView.people.find(p=>p.id===d.recipient_id);
        const next=member&&this.birthdayDays(member,new Date(this.giftView.today+"T12:00:00"));
        if(next){d.occasion="Geburtstag";occasion.input.value=d.occasion;d.due=this.isoDate(next.date);date.input.value=d.due;}
      }});
    const budget=this.templateBindField("Budget in € (optional)","text",d.budget,v=>d.budget=v);budget.input.inputMode="decimal";
    form.append(person.field,occasion.field,date.field,budget.field);
    const list=this.el("div","full");
    for(const [index,item] of d.items.entries()){
      const section=this.el("section","template-row");const grid=this.el("div","formgrid");
      const title=this.templateBindField("Geschenkidee","text",item.title,v=>item.title=v,null,120);title.input.required=true;
      const amount=this.templateBindField("Preis in € (optional)","text",item.amount,v=>item.amount=v);amount.input.inputMode="decimal";
      const status=this.petSelect("Status",this.giftStatus(),item.status);status.input.addEventListener("change",()=>item.status=status.input.value);
      const note=this.templateBindField("Notiz / Geschäft (optional)","text",item.note,v=>item.note=v,null,300);note.field.className="field full";
      grid.append(title.field,amount.field,status.field,note.field);section.append(grid,this.button("Idee entfernen",()=>{d.items.splice(index,1);this.render();},"btn secondary danger"));list.append(section);
    }
    form.append(list);const actions=this.el("div","actions full");
    if(d.items.length<40)actions.append(this.button("+ Geschenkidee",()=>{d.items.push(this.giftNewItem());this.render();},"btn secondary"));
    const save=this.el("button","btn","Plan speichern");save.type="submit";save.disabled=this.giftBusy;
    actions.append(save,this.button("Abbrechen",()=>{this.giftDraft=null;this.giftError="";this.render();},"btn secondary"));form.append(actions);
    form.addEventListener("submit",e=>{e.preventDefault();try{this.giftAction(this.giftPayload(d));}catch(err){this.giftError=err.message;this.render();}});
    card.append(form);
  }
  renderGiftPlan(card,p,d) {
    const tile=this.el("section","template-card");const who=d.people.find(m=>m.id===p.recipient_id)?.name||"Ehemaliges Familienmitglied";
    tile.append(this.el("h3",null,who+" · "+p.occasion),this.el("p","small",this.dateLabel(p.due)+(p.archived?" · Archiv":"")));
    const t=this.giftTotals(p),stats=this.el("div","money-stats");
    for(const [label,value] of [["Budget",p.budget==null?"Nicht festgelegt":this.moneyFormat(p.budget)],["Bekannte Preise",this.moneyFormat(t.estimate)],["Davon gekauft",this.moneyFormat(t.spent)],["Besorgt",t.completed+"/"+p.items.length]]){
      const stat=this.el("div","money-stat");stat.append(this.el("span","small",label),this.el("strong",null,value));stats.append(stat);
    }
    tile.append(stats);
    if(p.budget!=null){const remaining=p.budget-t.estimate;
      tile.append(this.el("p",remaining<0?"tag-high":"small",(remaining<0?"Über geplantem Budget: ":"Vom geplanten Budget noch frei: ")+this.moneyFormat(Math.abs(remaining))+(t.unknown?" (nur bekannte Preise)":"")));}
    if(t.unknown)tile.append(this.el("p","small",t.unknown+" Geschenkidee(n) ohne Preis."));
    for(const item of p.items){
      const row=this.el("div","item"),body=this.el("div","item-main");body.append(this.el("strong",null,item.title),this.el("p","small",this.giftStatus().find(s=>s[0]===item.status)?.[1]||item.status));
      if(item.note)body.append(this.el("p","desc",item.note));row.append(body,this.el("strong",null,item.cents==null?"—":this.moneyFormat(item.cents)));tile.append(row);
    }
    const actions=this.el("div","actions");
    actions.append(this.button("Bearbeiten",()=>this.giftStart(p),"btn secondary"),
      this.button(p.archived?"Reaktivieren":"Archivieren",()=>this.giftAction({action:"archive",plan_id:p.id,revision:p.revision,enabled:p.archived}),"btn secondary"),
      this.button("Löschen",()=>{if(confirm("Diesen privaten Geschenkplan wirklich löschen?"))this.giftAction({action:"delete",plan_id:p.id,revision:p.revision});},"btn secondary danger"));
    tile.append(actions);card.append(tile);
  }
  renderGifts(page) {
    const card=this.el("section","panel");card.append(this.cardTitle("🎁 Geburtstage & Geschenkplaner"));
    const actions=this.el("div","actions");actions.append(this.button("← Weitere Funktionen",()=>{this.resetGifts();this.tab="more";this.render();},"btn secondary"),
      this.button("↻ Aktualisieren",()=>{if(!this.giftDraft||confirm("Ungespeicherte Änderungen verwerfen?"))this.giftCall("gift_state");},"btn secondary"));card.append(actions);
    if(this.giftError)card.append(this.el("div","notice",this.giftError));
    if(!["admin","parent"].includes(this.data._role)){page.append(card);return;}
    if(this.giftBusy){card.append(this.el("p","small","Wird geladen oder gespeichert …"));page.append(card);return;}
    const d=this.giftView;
    if(!d){card.append(this.el("p","small",this.giftError?"Bitte Berechtigung und Verbindung prüfen.":"Geschenkplaner wird geladen …"));page.append(card);return;}
    card.append(this.el("p","small","Nur dein persönliches Eltern-/Admin-Konto sieht deine Geschenkpläne im Family Hub. Kein gemeinsames Konto nutzen. HA-Administratoren mit Zugriff auf Sicherungen können die gespeicherten Daten lesen."));
    card.append(this.button(d.enabled?"Geschenkplaner deaktivieren":"Geschenkplaner aktivieren",()=>{if(!d.enabled||confirm("Für die Familie deaktivieren? Gespeicherte Pläne bleiben erhalten."))this.giftAction({action:"settings",enabled:!d.enabled});},"btn secondary"));
    if(!d.enabled){page.append(card);return;}
    if(this.giftDraft){this.renderGiftEdit(card);page.append(card);return;}
    const birthdays=d.people.map(p=>({p,next:this.birthdayDays(p,new Date(d.today+"T12:00:00"))})).filter(x=>x.next).sort((a,b)=>a.next.days-b.next.days);
    card.append(this.el("h3",null,"Kommende Geburtstage"));
    const birthdayGrid=this.el("div","template-grid");
    for(const {p,next} of birthdays){
      const tile=this.el("section","template-card");tile.append(this.el("strong",null,p.name),this.el("p","small",this.dateLabel(this.isoDate(next.date))+" · "+(next.days===0?"Heute!":"Noch "+next.days+" Tage")),
        this.button("Geschenke planen",()=>this.giftStart(null,p),"btn secondary"));birthdayGrid.append(tile);
    }
    if(!birthdays.length)birthdayGrid.append(this.el("p","small","Noch keine Geburtstage in den Familienprofilen hinterlegt."));
    card.append(birthdayGrid);
    const controls=this.el("div","actions");controls.append(this.button("+ Neue Planung",()=>this.giftStart()),this.button(this.giftArchive?"Aktive Pläne":"Archiv anzeigen",()=>{this.giftArchive=!this.giftArchive;this.render();},"btn secondary"));card.append(controls);
    card.append(this.el("h3",null,this.giftArchive?"Archiv":"Meine privaten Geschenkpläne"));
    const plans=d.plans.filter(p=>!!p.archived===!!this.giftArchive);
    if(!plans.length)card.append(this.el("p","small","Noch keine "+(this.giftArchive?"archivierten":"aktiven")+" Pläne."));
    for(const p of plans)this.renderGiftPlan(card,p,d);
    page.append(card);
  }

  resetDocuments() {
    this.documentEpoch=(this.documentEpoch||0)+1;this.documentView=null;this.documentBusy=false;this.documentError="";
    this.documentSearch="";this.documentCategory="all";this.documentFilter="active";
  }
  openDocuments() {
    this.resetDocuments();this.tab="documents";this.render();this.documentCall("document_state");
  }
  documentErrorText(message) {
    this.documentError=message;const n=this.shadowRoot?.querySelector(".document-error");
    if(n){n.textContent=message;n.style.display=message?"":"none";}else this.render();
  }
  async documentCall(type,payload={}) {
    if(this.documentBusy||!this._hass)return;
    const token=this.documentEpoch;this.documentBusy=true;
    try{
      const data=await this._hass.callWS({type:"bamlabs_family_hub/"+type,...payload});
      if(token!==this.documentEpoch||this.tab!=="documents")return;
      if(data.manager!==["admin","parent"].includes(this.data._role)||(!data.manager&&data.member_id!==this.data._member_id)){
        this.resetDocuments();this.documentError="Profil geändert. Bitte neu laden.";this.render();return;
      }
      this.documentView=data;this.data.documents_enabled=data.enabled;this.documentError="";this.documentBusy=false;this.render();
    }catch(e){if(token===this.documentEpoch&&this.tab==="documents"){
      if(e.code==="unauthorized"){this.resetDocuments();this.documentError=e.message||String(e);this.render();}
      else this.documentErrorText(e.message||String(e));
    }}finally{if(token===this.documentEpoch)this.documentBusy=false;}
  }
  documentAction(payload){return this.documentCall("document_action",payload);}
  documentCategories(){return [["identity","🪪 Ausweise & Reisepässe"],["insurance","🛡️ Versicherungen"],["contact","☎️ Wichtige Kontakte"],["school","🎒 Schule & Kita"],["vehicle","🚗 Fahrzeuge"],["home","🏠 Wohnen"],["other","📄 Sonstiges"]];}
  renderDocumentShortcut(page,child=false) {
    const manager=["admin","parent"].includes(this.data._role);
    if(!manager&&!this.data.documents_enabled)return;
    if(child&&this.data._tablet_mode){page.append(this.el("div","panel small","📁 Dokumentenmappe nur mit persönlichem Konto."));return;}
    if(!manager&&!this.data._member_id)return;
    const card=this.el("section","panel");card.append(this.cardTitle("📁 Familien-Dokumentenmappe"),
      this.button(this.data.documents_enabled?"Dokumentenmappe öffnen":"Dokumentenmappe einrichten",()=>this.openDocuments()));page.append(card);
  }
  documentStatus(record) {
    if(record.archived)return ["Archiviert","muted"];
    const days=record.days_left;
    if(days===null||days===undefined)return ["Ohne Ablaufdatum","muted"];
    if(days<0)return ["Seit "+(-days)+" Tagen abgelaufen","late"];
    if(days===0)return ["Läuft heute ab","late"];
    if(days<=30)return ["Noch "+days+" Tage","soon"];
    return ["Noch "+days+" Tage","ok"];
  }
  documentForm(d,r={}) {
    const form=this.el("form","formgrid");
    const field=(label,key,max,type="text")=>{const f=this.input(label,type,r[key]||"",key),i=f.querySelector("input");if(type==="text")i.maxLength=max;form.append(f);return i;};
    const title=field("Bezeichnung","title",100);title.required=true;
    const cat=this.petSelect("Kategorie",this.documentCategories(),r.category||"identity");form.append(cat.field);
    const owner=this.petSelect("Zugehöriges Familienmitglied",[["","Ganze Familie"],...d.people.map(p=>[p.id,p.name])],r.owner_id||"");form.append(owner.field);
    const expiry=field("Gültig bis (optional)","expires",0,"date");
    const ref=field("Ablageort / Dokumentenverweis","reference",250);
    const contact=field("Kontakt / Ansprechpartner","contact_name",100);
    const phone=field("Telefon (optional)","phone",60);
    const email=field("E-Mail (optional)","email",150);
    const noteWrap=this.el("label","field full");noteWrap.append(this.el("span","field-title","Notiz (optional)"));
    const note=this.el("textarea");note.value=r.note||"";note.maxLength=500;note.rows=3;noteWrap.append(note);form.append(noteWrap);
    const scope=this.el("div","full");scope.append(this.el("strong",null,"Lesefreigabe für Kinder"),this.el("p","small","Eltern mit Verwaltungsberechtigung und Administratoren sehen alle Einträge. Kinder sehen nur ausdrücklich freigegebene Einträge über ihr persönliches Konto."));
    const shares=[];for(const m of d.people.filter(m=>m.role!=="parent")){
      const l=this.el("label","person-choice"),c=this.el("input");c.type="checkbox";c.checked=(r.shared_ids||[]).includes(m.id);
      l.append(c,this.el("span",null,m.name));scope.append(l);shares.push([m.id,c]);
    }
    form.append(scope);
    const days=this.petSelect("Erinnerung vor Ablauf",[["0","Aus"],["7","7 Tage"],["14","14 Tage"],["30","30 Tage"],["60","60 Tage"],["90","90 Tage"]],String(r.reminder_days??30));form.append(days.field);
    const recipients=this.el("div","full");recipients.append(this.el("strong",null,"Handy-Hinweis an"));
    const picks=[];for(const m of d.people){
      const l=this.el("label","person-choice"),c=this.el("input");c.type="checkbox";c.checked=(r.reminder_ids||[]).includes(m.id);
      l.append(c,this.el("span",null,m.name));recipients.append(l);picks.push([m,c]);
    }
    const sync=()=>{for(const [m,c] of picks){const allowed=m.role==="parent"||shares.some(([id,s])=>id===m.id&&s.checked);c.disabled=!allowed||!expiry.value||days.input.value==="0";if(c.disabled)c.checked=false;}};
    for(const [,s] of shares)s.addEventListener("change",sync);days.input.addEventListener("change",sync);expiry.addEventListener("change",sync);sync();
    form.append(recipients,this.el("p","small full","Keine Passwörter, PINs, Ausweisnummern oder Dokumentkopien speichern. Verweise werden nur als Text gespeichert."));
    const save=this.moneySaveButton(r.id?"Eintrag speichern":"Eintrag anlegen");form.append(save);
    let nonce=globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
    this.petFormSubmit(form,()=>this.documentAction({action:"save",record_id:r.id||"",client_id:nonce,
      title:title.value,category:cat.input.value,owner_id:owner.input.value,expires:expiry.value,reference:ref.value,note:note.value,
      contact_name:contact.value,phone:phone.value,email:email.value,shared_ids:shares.filter(([_,c])=>c.checked).map(([id])=>id),
      reminder_days:Number(days.input.value),reminder_ids:picks.filter(([_,c])=>c.checked&&!c.disabled).map(([m])=>m.id)}));
    return form;
  }
  renderDocumentRecord(container,r,d) {
    const detail=this.el("details","doc-record");const header=this.el("summary","doc-summary");
    const name=this.el("div","item-main");name.append(this.el("strong",null,r.title),this.el("div","small",(this.documentCategories().find(([id])=>id===r.category)?.[1]||"Dokument")+(r.owner_name?" · "+r.owner_name:"")));
    const [status,style]=this.documentStatus(r);header.append(name,this.el("span","doc-status doc-"+style,status));detail.append(header);
    if(r.expires)detail.append(this.el("p","small","Gültig bis: "+this.dateLabel(r.expires)));
    for(const [label,value] of [["Ablage / Verweis",r.reference],["Ansprechpartner",r.contact_name],["Telefon",r.phone],["E-Mail",r.email],["Notiz",r.note]]){
      if(value){const line=this.el("div","doc-field");line.append(this.el("span","small",label),this.el("div",null,value));detail.append(line);}
    }
    if(d.manager){
      const recipients=(r.reminder_ids||[]).map(id=>d.people.find(m=>m.id===id)?.name).filter(Boolean);
      detail.append(this.el("p","small",recipients.length?"Erinnerung: "+r.reminder_days+" Tage vorher · "+recipients.join(", "):"Keine Handy-Erinnerung"));
      const edit=this.el("details");edit.append(this.el("summary",null,"Eintrag bearbeiten"),this.documentForm(d,r));detail.append(edit);
      const acts=this.el("div","actions");acts.append(this.button(r.archived?"Reaktivieren":"Archivieren",()=>this.documentAction({action:"archive",record_id:r.id,enabled:r.archived}),"btn secondary"),
        this.button("Endgültig löschen",()=>{if(confirm("Diesen Eintrag endgültig löschen? Bereits erstellte HA-Sicherungen bleiben unverändert."))this.documentAction({action:"delete",record_id:r.id});},"btn secondary danger"));detail.append(acts);
    }
    container.append(detail);
  }
  renderDocuments(page) {
    const card=this.el("section","panel");card.append(this.cardTitle("📁 Familien-Dokumentenmappe"));
    const actions=this.el("div","actions");actions.append(this.button("← Zur Startseite",()=>{this.resetDocuments();this.tab="today";this.render();},"btn secondary"),this.button("↻ Aktualisieren",()=>this.documentCall("document_state"),"btn secondary"));card.append(actions);
    const error=this.el("div","notice document-error",this.documentError||"");error.style.display=this.documentError?"":"none";card.append(error);
    const d=this.documentView;if(!d){card.append(this.el("p","small",this.documentError?"Bitte Berechtigung prüfen.":"Dokumentenmappe wird geladen …"));page.append(card);return;}
    if(d.manager)card.append(this.button(d.enabled?"Dokumentenmappe deaktivieren":"Dokumentenmappe aktivieren",()=>this.documentAction({action:"settings",enabled:!d.enabled}),"btn secondary"));
    if(!d.enabled){page.append(card);return;}
    if(d.manager){const add=this.el("details");add.append(this.el("summary",null,"+ Eintrag anlegen"),this.documentForm(d));card.append(add);}
    const active=d.records.filter(r=>!r.archived);
    const stats=this.el("div","money-stats");
    for(const [label,n] of [["Aktive Einträge",active.length],["In 30 Tagen fällig",active.filter(r=>r.days_left!==null&&r.days_left>=0&&r.days_left<=30).length],["Abgelaufen",active.filter(r=>r.days_left!==null&&r.days_left<0).length]]){
      const stat=this.el("div","money-stat");stat.append(this.el("span","small",label),this.el("strong",null,String(n)));stats.append(stat);
    }
    card.append(stats);
    const filters=this.el("div","formgrid");const search=this.input("Suchen","search",this.documentSearch,"search"),input=search.querySelector("input");
    const cat=this.petSelect("Kategorie",[["all","Alle Kategorien"],...this.documentCategories()],this.documentCategory);
    const type=this.petSelect("Ansicht",[["active","Aktiv"],["soon","In 30 Tagen fällig"],["past","Abgelaufen"],...(d.manager?[["archive","Archiv"]]:[])],this.documentFilter);
    filters.append(search,cat.field,type.field);card.append(filters);
    const list=this.el("div","doc-list");card.append(list);
    const paint=()=>{list.replaceChildren();let visible=d.records.filter(r=>{
      if(this.documentCategory!=="all"&&r.category!==this.documentCategory)return false;
      if(this.documentFilter==="archive"?!r.archived:r.archived)return false;
      if(this.documentFilter==="soon"&&(r.days_left===null||r.days_left<0||r.days_left>30))return false;
      if(this.documentFilter==="past"&&(r.days_left===null||r.days_left>=0))return false;
      return [r.title,r.owner_name,r.contact_name,r.reference].some(v=>String(v||"").toLocaleLowerCase().includes(this.documentSearch.toLocaleLowerCase()));
    });
    if(!visible.length)list.append(this.el("div","empty","Keine passenden Einträge."));
    for(const r of visible)this.renderDocumentRecord(list,r,d);
    };
    input.addEventListener("input",()=>{this.documentSearch=input.value;paint();});cat.input.addEventListener("change",()=>{this.documentCategory=cat.input.value;paint();});type.input.addEventListener("change",()=>{this.documentFilter=type.input.value;paint();});paint();
    card.append(this.el("p","small","Lokale Verweisliste, kein verschlüsselter Dokumententresor. Keine Dateien oder Bankdaten hochladen. Handy-Hinweise benötigen die Kategorie Dokumentenmappe in der Benachrichtigungszentrale."));
    page.append(card);
  }

  resetPets() {
    this.petEpoch=(this.petEpoch||0)+1;this.petView=null;this.petBusy=false;this.petError="";this.petSelected="";
  }
  openPets() {
    this.resetPets();this.tab="pets";this.render();this.petCall("pet_state");
  }
  petErrorText(message) {
    this.petError=message;const n=this.shadowRoot?.querySelector(".pet-error");
    if(n){n.textContent=message;n.style.display=message?"":"none";}else this.render();
  }
  async petCall(type,payload={}) {
    if(this.petBusy||!this._hass)return;
    const token=this.petEpoch;this.petBusy=true;
    try{
      const data=await this._hass.callWS({type:"bamlabs_family_hub/"+type,...payload});
      if(token!==this.petEpoch||this.tab!=="pets")return;
      if(!data.manager&&data.member_id!==this.data._member_id){this.resetPets();this.petError="Profil geändert. Bitte neu laden.";this.render();return;}
      this.petView=data;this.data.pets_enabled=data.enabled;this.petError="";
      if(!data.profiles.some(p=>p.id===this.petSelected))this.petSelected=data.profiles[0]?.id||"";
      this.petBusy=false;this.render();
    }catch(e){if(token===this.petEpoch&&this.tab==="pets"){
      if(e.code==="unauthorized"){this.resetPets();this.petError=e.message||String(e);this.render();}
      else this.petErrorText(e.message||String(e));
    }}finally{if(token===this.petEpoch)this.petBusy=false;}
  }
  petAction(payload){return this.petCall("pet_action",payload);}
  renderPetShortcut(page,child=false) {
    if(!["admin","parent"].includes(this.data._role)&&!this.data.pets_enabled)return;
    if(child&&!this.data._member_id)return;
    const card=this.el("section","panel");card.append(this.cardTitle("🐾 Haustiermanager"),
      this.button(this.data.pets_enabled?"Meine Haustiere":"Haustiermanager einrichten",()=>this.openPets()));page.append(card);
  }
  petSelect(label,choices,value) {
    const field=this.el("label","field");field.append(this.el("span","field-title",label));
    const input=this.el("select");for(const [v,title] of choices){const opt=this.el("option",null,title);opt.value=v;input.append(opt);}
    input.value=value;field.append(input);return {field,input};
  }
  petFormSubmit(form,fn) {
    form.addEventListener("submit",async e=>{e.preventDefault();try{await fn();}catch(err){this.petErrorText(err.message||String(err));}});
  }
  async petPhotoFile(file) {
    if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>15000000)throw Error("Bitte JPG, PNG oder WebP bis 15 MB auswählen.");
    const bitmap=await createImageBitmap(file);
    try{
      const scale=Math.min(1,320/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL("image/jpeg",.76);if(data.length>160000)throw Error("Foto zu groß.");return data;
    }finally{bitmap.close();}
  }
  petProfileForm(p={}) {
    const form=this.el("form","formgrid"),name=this.input("Name","text",p.name||"","name"),species=this.input("Tierart / Rasse","text",p.species||"","species");
    for(const f of [name,species]){f.querySelector("input").required=true;f.querySelector("input").maxLength=60;}
    const field=this.el("label","field");field.append(this.el("span","field-title","Foto (optional)"));
    const file=this.el("input");file.type="file";file.accept="image/jpeg,image/png,image/webp";field.append(file);
    let photo=p.photo||"",remove=false;
    const removeBtn=this.button("Foto entfernen",()=>{photo="";remove=true;file.value="";},"btn secondary");
    const save=this.moneySaveButton(p.id?"Profil speichern":"Tier anlegen");
    form.append(name,species,field,removeBtn,save);
    this.petFormSubmit(form,async()=>{
      if(this.petBusy)return;save.disabled=true;const epoch=this.petEpoch;
      try{if(file.files?.[0]&&!remove)photo=await this.petPhotoFile(file.files[0]);
        if(epoch!==this.petEpoch||this.tab!=="pets")return;
        await this.petAction({action:"profile",pet_id:p.id||"",name:name.querySelector("input").value,species:species.querySelector("input").value,photo});
      }finally{save.disabled=false;}
    });
    file.addEventListener("change",()=>{remove=false;});return form;
  }
  petTaskForm(p,t={},data) {
    const form=this.el("form","formgrid"),name=this.input("Aufgabe / Termin","text",t.name||"","name");
    name.querySelector("input").required=true;name.querySelector("input").maxLength=100;
    const cat=this.petSelect("Kategorie",[["feed","🍽️ Füttern"],["walk","🦮 Gassi gehen"],["care","🧼 Pflege"],["vet","🩺 Tierarzt"],["vaccine","💉 Impftermin"],["other","Sonstiges"]],t.category||"feed");
    const repeat=this.petSelect("Wiederholung",[["once","Einmalig"],["daily","Täglich"],["weekly","Wöchentlich"]],t.repeat||"daily");
    const start=this.input("Erster Termin","date",t.start||data.today,"start");start.querySelector("input").required=true;
    const clock=this.input("Uhrzeit (optional)","time",t.clock||"","clock");
    const note=this.input("Notiz (optional)","text",t.note||"","note");note.querySelector("input").maxLength=300;
    const people=this.el("div","full");people.append(this.el("strong",null,"Wer übernimmt die Aufgabe?"));
    const picks=[];for(const m of data.people){const l=this.el("label","person-choice"),c=this.el("input");c.type="checkbox";c.checked=(t.assignees||[]).includes(m.id);l.append(c,this.el("span",null,m.name));people.append(l);picks.push([m.id,c]);}
    const remind=this.el("label","person-choice full"),cb=this.el("input");cb.type="checkbox";cb.checked=!!t.remind;remind.append(cb,this.el("span",null,"Handy-Erinnerung zur Fälligkeit"));
    form.append(name,cat.field,repeat.field,start,clock,note,people,remind,this.moneySaveButton(t.id?"Aufgabe speichern":"Aufgabe anlegen"));
    this.petFormSubmit(form,()=>this.petAction({action:"task",pet_id:p.id,task_id:t.id||"",name:name.querySelector("input").value,
      category:cat.input.value,repeat:repeat.input.value,start:start.querySelector("input").value,clock:clock.querySelector("input").value,
      note:note.querySelector("input").value,assignees:picks.filter(([_,c])=>c.checked).map(([m])=>m),remind:cb.checked}));
    return form;
  }
  renderPetTask(card,p,t,d) {
    const row=this.el("div","pet-task");const header=this.el("div","item"),body=this.el("div","item-main");
    const cat={feed:"🍽️",walk:"🦮",care:"🧼",vet:"🩺",vaccine:"💉",other:"🐾"}[t.category]||"🐾";
    body.append(this.el("strong",null,cat+" "+t.name));
    const rhythm={once:"Einmalig",daily:"Täglich",weekly:"Wöchentlich"}[t.repeat];
    let status=t.archived?"Archiviert":t.completed?"✓ Erledigt":t.occurrence?(t.occurrence<d.today?"Überfällig":"Heute fällig"):"Geplant";
    body.append(this.el("div","small",status+" · "+rhythm+" · "+this.dateLabel(t.occurrence||t.next_due||t.start)+(t.clock?" · "+t.clock+" Uhr":"")));
    if(t.completed&&t.repeat!=="once"&&t.next_due)body.append(this.el("div","small","Nächste Aufgabe: "+this.dateLabel(t.next_due)));
    if(t.note)body.append(this.el("div","small",t.note));
    if(d.manager)body.append(this.el("div","small",t.assignees.map(id=>d.people.find(m=>m.id===id)?.name||"Entferntes Profil").join(", ")));
    header.append(body);
    if(t.occurrence&&!t.archived&&!p.archived){
      if(!t.completed)header.append(this.button("✓ Erledigt",()=>{if(confirm("Aufgabe als erledigt bestätigen?"))this.petAction({action:"complete",task_id:t.id,occurrence:t.occurrence});}));
      else if(t.can_undo)header.append(this.button("Rückgängig",()=>this.petAction({action:"undo",task_id:t.id,occurrence:t.occurrence}),"btn secondary"));
    }
    row.append(header);
    if(d.manager){const edit=this.el("details");edit.append(this.el("summary",null,"Bearbeiten / Archiv"));
      if(!p.archived&&!t.archived)edit.append(this.petTaskForm(p,t,d));
      edit.append(this.button(t.archived?"Aufgabe reaktivieren":"Aufgabe archivieren",()=>this.petAction({action:"task_archive",task_id:t.id,enabled:t.archived}),"btn secondary"));row.append(edit);}
    card.append(row);
  }
  renderPets(page) {
    const card=this.el("section","panel");card.append(this.cardTitle("🐾 Haustiermanager"));
    const actions=this.el("div","actions");actions.append(this.button("← Zur Startseite",()=>{this.resetPets();this.tab="today";this.render();},"btn secondary"),
      this.button("↻ Aktualisieren",()=>this.petCall("pet_state"),"btn secondary"));card.append(actions);
    const error=this.el("div","notice pet-error",this.petError||"");error.style.display=this.petError?"":"none";card.append(error);
    const d=this.petView;if(!d){card.append(this.el("p","small",this.petError?"Bitte Berechtigung prüfen.":"Haustiere werden geladen …"));page.append(card);return;}
    if(d.manager)card.append(this.button(d.enabled?"Haustiermanager deaktivieren":"Haustiermanager aktivieren",()=>this.petAction({action:"settings",enabled:!d.enabled}),"btn secondary"));
    if(!d.enabled){page.append(card);return;}
    if(d.manager){const create=this.el("details");create.append(this.el("summary",null,"+ Neues Haustier"),this.petProfileForm());card.append(create);}
    if(!d.profiles.length)card.append(this.el("div","empty",d.manager?"Noch keine Haustiere.":"Noch keine Haustieraufgaben für dich."));
    if(d.profiles.length){const picker=this.petSelect("Haustier auswählen",d.profiles.map(p=>[p.id,p.name+(p.archived?" (Archiv)":"")]),this.petSelected||d.profiles[0].id);
      picker.input.addEventListener("change",()=>{this.petSelected=picker.input.value;this.petError="";this.render();});card.append(picker.field);
      const p=d.profiles.find(p=>p.id===picker.input.value)||d.profiles[0],hero=this.el("div","pet-hero");
      if(p.photo&&p.photo.startsWith("data:image/jpeg;base64,")){const img=this.el("img","pet-photo");img.src=p.photo;img.alt=p.name;hero.append(img);}
      else hero.append(this.el("div","pet-photo pet-placeholder","🐾"));
      const details=this.el("div");details.append(this.el("h2",null,p.name),this.el("p","small",p.species+(p.archived?" · Archiviert":"")));hero.append(details);card.append(hero);
      if(d.manager){const edit=this.el("details");edit.append(this.el("summary",null,"Tierprofil bearbeiten"),this.petProfileForm(p),
        this.button(p.archived?"Tier reaktivieren":"Tier archivieren",()=>this.petAction({action:"profile_archive",pet_id:p.id,enabled:p.archived}),"btn secondary"));card.append(edit);}
      const tasks=d.tasks.filter(t=>t.pet_id===p.id);
      card.append(this.el("h3",null,"Heute & offene Termine"));
      const due=tasks.filter(t=>t.occurrence&&!t.archived).sort((a,b)=>(a.completed-b.completed)||(a.clock||"").localeCompare(b.clock||""));
      if(!due.length)card.append(this.el("p","small","Keine fälligen Aufgaben."));
      for(const t of due)this.renderPetTask(card,p,t,d);
      const future=tasks.filter(t=>!t.occurrence||t.archived);
      if(future.length){const planned=this.el("details");planned.append(this.el("summary",null,"Geplante / archivierte Aufgaben ("+future.length+")"));
        for(const t of future)this.renderPetTask(planned,p,t,d);card.append(planned);}
      if(d.manager&&!p.archived){const add=this.el("details");add.append(this.el("summary",null,"+ Aufgabe oder Termin anlegen"),this.petTaskForm(p,{},d));card.append(add);}
    }
    const hist=this.el("details");hist.append(this.el("summary",null,"📋 Letzte erledigte Aufgaben ("+d.history.length+")"));
    for(const h of d.history){hist.append(this.el("div","item",this.dateLabel(h.occurrence)+" · "+h.pet_name+" – "+h.name+" · "+h.member_name));}card.append(hist);
    card.append(this.el("p","small","Wiederholungen gelten für den jeweiligen Fälligkeitstag; einmalige Termine bleiben bis zum Abhaken offen. Handy-Hinweise benötigen eine zugeordnete Benachrichtigung und die Kategorie Haustiere."));
    page.append(card);
  }

  resetMoney() {
    this.moneyEpoch=(this.moneyEpoch||0)+1;this.moneyView=null;this.moneySelected="";
    this.moneyBusy=false;this.moneyError="";this.moneyRetry=null;
  }
  openMoney() {
    this.resetMoney();this.tab="money";this.render();this.moneyCall("money_state");
  }
  moneyFormat(cents) {
    return new Intl.NumberFormat("de-AT",{style:"currency",currency:"EUR"}).format((Number(cents)||0)/100);
  }
  moneyParse(value,allowZero=false) {
    const str=String(value).trim();if(!/^\d{1,5}(?:[.,]\d{1,2})?$/.test(str))throw Error("Bitte Eurobetrag eingeben, z. B. 5,50.");
    const [whole,fraction=""]=str.replace(",",".").split(".");
    const cents=Number(whole)*100+Number(fraction.padEnd(2,"0"));
    if(cents>1000000||(!allowZero&&cents===0))throw Error("Betrag muss "+(allowZero?"zwischen 0":"größer als 0")+" und höchstens 10.000 € sein.");
    return cents;
  }
  moneyInput(label,cents=null) {
    const field=this.input(label,"text",cents===null?"":(cents/100).toFixed(2).replace(".",","),"euros");
    const input=field.querySelector("input");input.inputMode="decimal";input.placeholder="0,00";input.required=true;
    return field;
  }
  moneyShowError(message) {
    this.moneyError=message;const node=this.shadowRoot?.querySelector(".money-error");
    if(node){node.textContent=message;node.style.display=message?"":"none";}else this.render();
  }
  async moneyCall(type,payload={}) {
    if(this.moneyBusy||!this._hass)return;
    const token=this.moneyEpoch;this.moneyBusy=true;
    if(type==="money_action"&&["book","goal_save","request_create"].includes(payload.action)){
      const key=JSON.stringify(payload);
      if(!this.moneyRetry||this.moneyRetry.key!==key)this.moneyRetry={key,id:globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2)};
      payload={...payload,client_id:this.moneyRetry.id};
    }
    try{
      const data=await this._hass.callWS({type:"bamlabs_family_hub/"+type,...payload});
      if(token!==this.moneyEpoch||this.tab!=="money")return;
      if(!data.manager&&data.member_id!==this.data.money_member_id){
        this.resetMoney();this.moneyError="Profil geändert. Bitte Family Hub neu laden.";this.render();return;
      }
      this.moneyView=data;this.data.money_enabled=data.enabled;this.moneyRetry=null;this.moneyError="";
      if(!data.accounts.some(a=>a.member_id===this.moneySelected))this.moneySelected=data.accounts[0]?.member_id||"";
      this.moneyBusy=false;this.render();
    }catch(e){if(token===this.moneyEpoch&&this.tab==="money"){
      if(e.code==="unauthorized"){this.resetMoney();this.moneyError=e.message||String(e);this.render();}
      else this.moneyShowError(e.message||String(e));
    }}finally{if(token===this.moneyEpoch)this.moneyBusy=false;}
  }
  moneyAction(payload) {return this.moneyCall("money_action",payload);}
  moneySubmit(form,fn) {
    form.addEventListener("submit",e=>{e.preventDefault();try{fn();}catch(err){this.moneyShowError(err.message||String(err));}});
  }
  moneySaveButton(text) {const b=this.el("button","btn",text);b.type="submit";return b;}
  renderMoneyShortcut(page,child=false) {
    const manager=["admin","parent"].includes(this.data._role);
    if(!manager&&!this.data.money_enabled)return;
    if(child&&!this.data.money_member_id){
      if(this.data._tablet_mode&&this.data.money_enabled)page.append(this.el("div","panel small","💰 Taschengeld ist über dein persönliches Konto verfügbar."));
      return;
    }
    const card=this.el("section","panel");card.append(this.cardTitle("💰 Taschengeld & Sparen"));
    card.append(this.button(this.data.money_enabled?"Taschengeld öffnen":"Taschengeld einrichten",()=>this.openMoney()));page.append(card);
  }
  renderMoneyAccount(card,a,manager) {
    const stats=this.el("div","money-stats");
    for(const [label,cents] of [["Guthaben",a.balance_cents],["Für Sparziele reserviert",a.reserved_cents],["Frei verfügbar",a.available_cents]]){
      const stat=this.el("div","money-stat");stat.append(this.el("span","small",label),this.el("strong",null,this.moneyFormat(cents)));stats.append(stat);}
    card.append(stats);
    if(manager){
      const booking=this.el("form","formgrid");booking.append(this.el("h3","full","Einnahme oder Ausgabe buchen"));
      const direction=this.el("label","field");direction.append(this.el("span","field-title","Buchungsart"));
      const select=this.el("select");for(const [v,t] of [["income","Einnahme"],["expense","Ausgabe"]]){const opt=this.el("option",null,t);opt.value=v;select.append(opt);}
      select.value="income";direction.append(select);
      const amount=this.moneyInput("Betrag in Euro"),note=this.input("Verwendungszweck","text","","note");note.querySelector("input").required=true;note.querySelector("input").maxLength=120;
      booking.append(direction,amount,note,this.moneySaveButton("Buchung bestätigen"));
      this.moneySubmit(booking,()=>this.moneyAction({member_id:a.member_id,action:"book",amount_cents:this.moneyParse(amount.querySelector("input").value)*(select.value==="expense"?-1:1),note:note.querySelector("input").value}));
      card.append(booking);
      const schedule=this.el("form","formgrid");schedule.append(this.el("h3","full","Automatisches Taschengeld"));
      const frequencyField=this.el("label","field");frequencyField.append(this.el("span","field-title","Rhythmus"));const frequency=this.el("select");
      for(const [v,t] of [["none","Deaktiviert"],["weekly","Wöchentlich"],["monthly","Monatlich"]]){const o=this.el("option",null,t);o.value=v;frequency.append(o);}
      frequency.value=a.schedule.frequency;frequencyField.append(frequency);
      const euros=this.moneyInput("Taschengeld pro Auszahlung",a.schedule.amount_cents||null);
      const start=this.input("Nächste / erste Auszahlung","date",a.schedule.next_due||this.isoDate(this.cockpitDate(new Date()).day),"first_due");
      const sync=()=>{const on=frequency.value!=="none";for(const f of [euros,start]){f.style.display=on?"":"none";f.querySelector("input").required=on;f.querySelector("input").disabled=!on;}};
      frequency.addEventListener("change",sync);sync();
      schedule.append(frequencyField,euros,start,this.moneySaveButton("Rhythmus speichern"),
        this.el("p","small full","Bucht lokal am Fälligkeitstag (innerhalb von fünf Minuten bei laufendem HA). Monatlich am gewählten Kalendertag, in kürzeren Monaten am Monatsende."));
      this.moneySubmit(schedule,()=>this.moneyAction({member_id:a.member_id,action:"schedule",frequency:frequency.value,
        amount_cents:frequency.value==="none"?0:this.moneyParse(euros.querySelector("input").value),first_due:frequency.value==="none"?"":start.querySelector("input").value}));
      card.append(schedule);
    }else if(a.schedule.frequency!=="none"){
      card.append(this.el("p","small","Nächstes Taschengeld: "+this.moneyFormat(a.schedule.amount_cents)+" · "+this.dateLabel(a.schedule.next_due)));
    }
    const goalSection=this.el("section","money-section");goalSection.append(this.el("h3",null,"🎯 Sparziele"));
    if(!a.goals.length)goalSection.append(this.el("div","empty","Noch keine Sparziele."));
    for(const g of a.goals){
      const goal=this.el("div","money-goal");goal.append(this.el("strong",null,g.title));
      const progress=this.el("progress");progress.max=Math.max(g.target_cents,1);progress.value=g.reserved_cents;progress.style.width="100%";progress.setAttribute("aria-label",g.title);
      goal.append(progress,this.el("span","small",this.moneyFormat(g.reserved_cents)+" von "+this.moneyFormat(g.target_cents)+" reserviert"));
      if(manager){
        const reserve=this.el("form","formgrid");const euros=this.moneyInput("Reservierter Gesamtbetrag",g.reserved_cents);
        reserve.append(euros,this.moneySaveButton("Reservierung speichern"));
        this.moneySubmit(reserve,()=>this.moneyAction({member_id:a.member_id,action:"goal_reserve",goal_id:g.id,amount_cents:this.moneyParse(euros.querySelector("input").value,true),expected_cents:g.reserved_cents}));
        const edit=this.el("details");edit.append(this.el("summary",null,"Sparziel bearbeiten"));
        const form=this.el("form","formgrid"),name=this.input("Ziel","text",g.title,"goal"),target=this.moneyInput("Zielbetrag",g.target_cents);
        name.querySelector("input").required=true;name.querySelector("input").maxLength=80;
        form.append(name,target,this.moneySaveButton("Ziel speichern"));
        this.moneySubmit(form,()=>this.moneyAction({member_id:a.member_id,action:"goal_save",goal_id:g.id,note:name.querySelector("input").value,amount_cents:this.moneyParse(target.querySelector("input").value)}));
        edit.append(form,this.button("Ziel löschen / Geld freigeben",()=>{if(confirm("Sparziel löschen? Reserviertes Geld wird wieder frei verfügbar."))this.moneyAction({member_id:a.member_id,action:"goal_delete",goal_id:g.id});},"btn secondary danger"));
        goal.append(reserve,edit);
      }
      goalSection.append(goal);
    }
    if(manager){
      const form=this.el("form","formgrid"),name=this.input("Neues Sparziel","text","","goal"),amount=this.moneyInput("Zielbetrag");
      name.querySelector("input").required=true;name.querySelector("input").maxLength=80;
      form.append(name,amount,this.moneySaveButton("Sparziel anlegen"));
      this.moneySubmit(form,()=>this.moneyAction({member_id:a.member_id,action:"goal_save",note:name.querySelector("input").value,amount_cents:this.moneyParse(amount.querySelector("input").value)}));
      goalSection.append(form);
      goalSection.append(this.el("p","small","Reserviertes Geld bleibt Teil des Guthabens, ist aber für andere Ausgaben gesperrt. Du kannst es jederzeit über das Sparziel wieder freigeben."));
    }
    card.append(goalSection);
    const requests=this.el("section","money-section");requests.append(this.el("h3",null,"📝 Ausgabenwünsche"));
    if(!manager){
      const form=this.el("form","formgrid"),note=this.input("Wofür möchtest du Geld ausgeben?","text","","note"),amount=this.moneyInput("Gewünschter Betrag");
      note.querySelector("input").required=true;note.querySelector("input").maxLength=120;
      form.append(note,amount,this.moneySaveButton("Eltern fragen"));
      this.moneySubmit(form,()=>this.moneyAction({member_id:a.member_id,action:"request_create",note:note.querySelector("input").value,amount_cents:this.moneyParse(amount.querySelector("input").value)}));requests.append(form);
    }
    if(!a.requests.length)requests.append(this.el("div","empty","Keine Ausgabenwünsche."));
    for(const r of a.requests){
      const item=this.el("div","item"),text=this.el("div","item-main");text.append(this.el("strong",null,r.note+" · "+this.moneyFormat(r.cents)),this.el("div","small",{pending:"Wartet auf Freigabe",approved:"Genehmigt und gebucht",declined:"Abgelehnt"}[r.status]||r.status));item.append(text);
      if(manager&&r.status==="pending"){const actions=this.el("div","actions");actions.append(this.button("Genehmigen",()=>{if(confirm(this.moneyFormat(r.cents)+" als Ausgabe bestätigen?"))this.moneyAction({member_id:a.member_id,action:"request_decide",request_id:r.id,approve:true});}),
        this.button("Ablehnen",()=>this.moneyAction({member_id:a.member_id,action:"request_decide",request_id:r.id,approve:false}),"btn secondary"));item.append(actions);}
      requests.append(item);
    }
    card.append(requests);
    const ledger=this.el("section","money-section");ledger.append(this.el("h3",null,"📒 Guthabenverlauf"));
    ledger.append(this.el("p","small","Letzte "+a.entries.length+" von "+a.entry_count+" Buchungen · Guthaben nach Buchung"));
    let balance=a.balance_cents;
    for(const e of a.entries){const row=this.el("div","item"),body=this.el("div","item-main");
      body.append(this.el("strong",null,e.note),this.el("div","small",this.dateLabel(e.date)+" · "+this.moneyFormat(balance)));
      const amount=this.el("strong",e.cents>0?"money-positive":"money-negative",(e.cents>0?"+":"")+this.moneyFormat(e.cents));
      row.append(body,amount);ledger.append(row);balance-=e.cents;
    }
    if(!a.entries.length)ledger.append(this.el("div","empty","Noch keine Buchungen."));card.append(ledger);
  }
  renderMoney(page) {
    const card=this.el("section","panel");card.append(this.cardTitle("💰 Taschengeld & Sparmanager"));
    const actions=this.el("div","actions");actions.append(this.button("← Zur Startseite",()=>{this.resetMoney();this.tab="today";this.render();},"btn secondary"),
      this.button("↻ Aktualisieren",()=>this.moneyCall("money_state"),"btn secondary"));card.append(actions);
    const error=this.el("div","notice money-error",this.moneyError);error.style.display=this.moneyError?"":"none";card.append(error);
    const d=this.moneyView;
    if(!d){card.append(this.el("div","small",this.moneyError?"Bitte Berechtigung prüfen.":"Taschengeld wird geladen …"));page.append(card);return;}
    card.append(this.el("p","small","Eigenes Euro-Guthaben, getrennt von Sternen. Nur lokale Buchführung – keinerlei Überweisung oder Bankverbindung."));
    if(d.manager)card.append(this.button(d.enabled?"Taschengeld deaktivieren":"Taschengeld aktivieren",()=>{
      if(d.enabled&&!confirm("Modul deaktivieren? Guthaben und Sparziele bleiben gespeichert; automatische Auszahlungen pausieren."))return;
      this.moneyCall("money_settings_save",{enabled:!d.enabled});},"btn secondary"));
    if(!d.enabled){page.append(card);return;}
    if(!d.accounts.length){card.append(this.el("div","empty","Keine Kinderprofile vorhanden."));page.append(card);return;}
    if(d.manager){const field=this.el("label","field");field.append(this.el("span","field-title","Kind auswählen"));const select=this.el("select");
      for(const a of d.accounts){const o=this.el("option",null,a.name);o.value=a.member_id;select.append(o);}
      select.value=this.moneySelected||d.accounts[0].member_id;select.addEventListener("change",()=>{this.moneySelected=select.value;this.moneyRetry=null;this.moneyError="";this.render();});field.append(select);card.append(field);}
    const account=d.accounts.find(a=>a.member_id===this.moneySelected)||d.accounts[0];this.renderMoneyAccount(card,account,d.manager);page.append(card);
  }
  chatToneKey(){return "bamlabs-chat-tone:"+String(this._hass?.user?.id||"")+":"+String(this.data.chat_member_id||"");}
  chatToneEnabled(){try{return localStorage.getItem(this.chatToneKey())==="1";}catch(e){return false;}}
  async unlockChatTone(){
    if(!this.chatToneEnabled()||!this.data.chat_member_id)return false;
    try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
      this.chatAudio??=new Audio();if(this.chatAudio.state==="suspended")await this.chatAudio.resume();return this.chatAudio.state==="running";
    }catch(e){return false;}
  }
  async toggleChatTone(){
    try{
      const on=!this.chatToneEnabled();localStorage.setItem(this.chatToneKey(),on?"1":"0");
      if(on){await this.unlockChatTone();this.playChatTone();}
    }catch(e){}
    this.render();
  }
  playChatTone(){
    if(!this.chatToneEnabled()||this.chatAudio?.state!=="running")return;
    try{const c=this.chatAudio,o=c.createOscillator(),g=c.createGain(),now=c.currentTime;
      o.type="sine";o.frequency.value=740;g.gain.setValueAtTime(0.0001,now);g.gain.exponentialRampToValueAtTime(0.10,now+0.02);g.gain.exponentialRampToValueAtTime(0.0001,now+0.22);
      o.connect(g);g.connect(c.destination);o.start(now);o.stop(now+0.24);
    }catch(e){}
  }
  updateChatIndicators(){
    const n=Math.max(0,Number(this.data.chat_unread)||0),bell=this.shadowRoot?.querySelector(".chat-bell");
    if(bell){bell.textContent="🔔"+(n?" "+n:"");bell.setAttribute("aria-label",n+" ungelesene Chat-Nachrichten – Chat öffnen");}
    const menu=this.shadowRoot?.querySelector(".chat-more-nav");
    if(menu){const total=this.additionalModules().reduce((sum,m)=>sum+m.unread,0);menu.textContent="⋯ Mehr"+(total?" ("+total+")":"");}
    const caption=this.shadowRoot?.querySelector(".chat-module-caption");if(caption)caption.textContent=n?n+" ungelesen":"Öffnen";
  }
  async refreshChatBadge(){
    if(!this._hass||!this.data.chat_enabled||!this.data.chat_member_id||this.chatBadgePending)return;
    const old=this.data,mid=old.chat_member_id,uid=this._hass.user?.id;this.chatBadgePending=true;
    try{
      const badge=await this._hass.callWS({type:"bamlabs_family_hub/chat_badge"});
      if(this.data!==old||mid!==this.data.chat_member_id||uid!==this._hass.user?.id||badge.member_id!==mid)return;
      const key=String(uid||"")+":"+mid,prev=this.chatBadgeSeen;
      if(prev?.key===key&&badge.latest&&badge.latest!==prev.latest&&badge.unread>=prev.unread&&!badge.quiet&&!this.displayMode)this.playChatTone();
      this.chatBadgeSeen={key,latest:badge.latest,unread:badge.unread};
      this.data.chat_unread=badge.unread;this.updateChatIndicators();
    }catch(e){
      if(e.code==="unauthorized"&&this.data===old&&uid===this._hass.user?.id){this.resetChat();this.data.chat_member_id=null;this.data.chat_unread=0;this.chatBadgeSeen=null;this.render();}
    }finally{this.chatBadgePending=false;}
  }
  resetChat() {
    this.chatEpoch=(this.chatEpoch||0)+1;this.chatIndex=null;this.chatThread=null;this.chatMessages=[];
    this.chatMore=false;this.chatDraft="";this.chatRecipients=[];this.chatGroupName="";this.chatClientId="";
    this.chatPending=false;this.chatSendQueued=false;this.chatError="";this.chatSettingsOpen=false;
  }
  openChat() {
    this.resetChat();this.tab="chat";this.render();this.refreshChat();
  }
  renderChatShortcut(page,child=false) {
    const manager=["admin","parent"].includes(this.data._role);
    if(!manager&&!this.data.chat_enabled)return;
    if(child&&!this.data.chat_member_id){
      if(this.data._tablet_mode&&this.data.chat_enabled)page.append(this.el("div","panel small","💬 Für private Nachrichten bitte mit deinem persönlichen Home-Assistant-Konto anmelden."));
      return;
    }
    const card=this.el("section","panel");const title=this.data.chat_enabled?"💬 Familienchat":"💬 Familienchat einrichten";
    card.append(this.cardTitle(title),this.button(this.data.chat_enabled?"Nachrichten öffnen"+(this.data.chat_unread?" ("+this.data.chat_unread+" ungelesen)":""):"Chat einrichten",()=>this.openChat()));
    page.append(card);
  }
  async refreshChat() {
    if(this.tab!=="chat"||!this.data.chat_member_id||!this.data.chat_enabled||this.chatPending||this.busy||!this._hass)return;
    const token=this.chatEpoch;this.chatPending=true;
    try{
      const index=await this._hass.callWS({type:"bamlabs_family_hub/chat_state"});
      if(token!==this.chatEpoch||this.tab!=="chat"||this.chatSettingsOpen)return;
      if(index.member_id!==this.data.chat_member_id){this.resetChat();this.chatError="Benutzerprofil geändert. Bitte Family Hub neu laden.";this.render();return;}
      let updated=JSON.stringify(this.chatIndex)!==JSON.stringify(index);
      this.chatIndex=index;this.data.chat_unread=index.unread;
      if(this.chatThread){
        const threadId=this.chatThread;
        const result=await this._hass.callWS({type:"bamlabs_family_hub/chat_messages",member_id:index.member_id,thread_id:threadId});
        if(token!==this.chatEpoch||this.tab!=="chat"||threadId!==this.chatThread)return;
        if(result.member_id!==index.member_id)return;
        const oldest=result.messages[0]?.seq||0;
        const merged=[...this.chatMessages.filter(m=>m.seq<oldest),...result.messages].slice(-300);
        updated=updated||JSON.stringify(merged)!==JSON.stringify(this.chatMessages);
        const hadOlder=this.chatMessages.some(m=>m.seq<oldest);
        this.chatMessages=merged; if(!hadOlder)this.chatMore=result.has_more;
        const latest=result.messages.at(-1)?.seq;
        const summary=index.threads.find(t=>t.id===threadId);
        if(updated)this.renderChatPreservingDraft(true);
        if(latest&&summary?.unread&&!document.hidden){
          await this._hass.callWS({type:"bamlabs_family_hub/chat_read",member_id:index.member_id,thread_id:threadId,through_seq:latest});
          if(token!==this.chatEpoch)return;
          this.data.chat_unread=Math.max(0,index.unread-summary.unread);summary.unread=0;index.unread=this.data.chat_unread;updated=true;
        }
      }
      if(token===this.chatEpoch&&this.tab==="chat"){if(this.chatError)updated=true;this.chatError="";if(updated)this.renderChatPreservingDraft(false);}
    }catch(e){if(token===this.chatEpoch&&this.tab==="chat"){if(e.code==="unauthorized"){this.resetChat();this.data.chat_member_id=null;}this.chatError=e.message||String(e);this.render();}}
    finally{if(token===this.chatEpoch){this.chatPending=false;if(this.chatSendQueued){this.chatSendQueued=false;this.sendChat();}}}
  }
  renderChatPreservingDraft(toBottom=false) {
    const focused=this.shadowRoot?.activeElement, wasComposer=focused?.className==="chat-composer";
    const start=wasComposer?focused.selectionStart:null,end=wasComposer?focused.selectionEnd:null;
    const old=this.shadowRoot?.querySelector(".chat-history"),scroll=old?.scrollTop||0;
    const nearBottom=!old||old.scrollHeight-old.scrollTop-old.clientHeight<80;
    this.render();
    const history=this.shadowRoot?.querySelector(".chat-history");
    if(history)history.scrollTop=toBottom&&nearBottom?history.scrollHeight:scroll;
    if(wasComposer){const next=this.shadowRoot?.querySelector(".chat-composer");next?.focus?.();next?.setSelectionRange?.(start,end);}
  }
  selectChatThread(id) {
    this.chatEpoch++;this.chatPending=false;this.chatSendQueued=false;this.chatThread=id;this.chatMessages=[];this.chatMore=false;
    this.chatDraft="";this.chatClientId="";this.chatError="";this.chatRecipients=[];this.render();this.refreshChat();
  }
  async olderChatMessages() {
    if(!this.chatThread||!this.chatMessages.length||this.chatPending)return;
    const token=this.chatEpoch;this.chatPending=true;
    try{const r=await this._hass.callWS({type:"bamlabs_family_hub/chat_messages",member_id:this.data.chat_member_id,thread_id:this.chatThread,before:this.chatMessages[0].seq});
      if(token!==this.chatEpoch)return;this.chatMessages=[...r.messages,...this.chatMessages].slice(-300);this.chatMore=r.has_more;this.renderChatPreservingDraft(false);
    }catch(e){if(token===this.chatEpoch){if(e.code==="unauthorized"){this.resetChat();this.data.chat_member_id=null;}this.chatError=e.message||String(e);this.render();}}
    finally{if(token===this.chatEpoch){this.chatPending=false;if(this.chatSendQueued){this.chatSendQueued=false;this.sendChat();}}}
  }
  async sendChat() {
    if(!this.chatDraft.trim()||(!this.chatThread&&!this.chatRecipients.length)||!this.data.chat_member_id)return;
    if(this.chatPending){this.chatSendQueued=true;return;}
    const token=this.chatEpoch;this.chatPending=true;const submitted=this.chatDraft;
    if(!this.chatClientId)this.chatClientId=globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
    try{
      const result=await this._hass.callWS({type:"bamlabs_family_hub/chat_send",member_id:this.data.chat_member_id,thread_id:this.chatThread||"",
        recipient_ids:this.chatRecipients,name:this.chatGroupName,body:this.chatDraft,client_id:this.chatClientId});
      if(token!==this.chatEpoch||this.tab!=="chat")return;
      this.chatThread=result.thread_id;this.chatSendQueued=false;if(this.chatDraft===submitted){this.chatDraft="";this.chatClientId="";}this.chatRecipients=[];this.chatGroupName="";this.chatError="";
    }catch(e){if(token===this.chatEpoch){if(e.code==="unauthorized"){this.resetChat();this.data.chat_member_id=null;}this.chatError=e.message||String(e);this.render();}}
    finally{if(token===this.chatEpoch){this.chatPending=false;this.refreshChat();}}
  }
  renderChatSettings(card) {
    const settings=this.el("details");settings.open=this.chatSettingsOpen||!this.data.chat_enabled||!this.data.chat_member_id;
    settings.addEventListener("toggle",()=>{this.chatSettingsOpen=settings.open;});
    settings.append(this.el("summary",null,"⚙ Chat-Einstellungen & Kinderfreigaben"));
    const enabled=this.el("input");enabled.type="checkbox";enabled.checked=!!this.data.chat_enabled;
    const label=this.el("label","person-choice");label.append(enabled,this.el("span",null,"Familienchat aktivieren"));settings.append(label);
    const children=[];
    for(const m of this.data.members.filter(x=>x.role!=="parent")){const cb=this.el("input");cb.type="checkbox";cb.value=m.id;cb.checked=(this.data.chat_child_ids||[]).includes(m.id);
      const line=this.el("label","person-choice");line.append(cb,this.el("span",null,m.name));settings.append(line);children.push(cb);}
    settings.append(this.el("p","small","Nur ausdrücklich freigegebene Kinder mit eigenem HA-Konto können chatten. Der gemeinsame Tablet-Profilwechsel ist für private Unterhaltung gesperrt."));
    settings.append(this.button("Chat-Einstellungen speichern",()=>this.request("chat_settings_save",{enabled:enabled.checked,child_ids:children.filter(cb=>cb.checked).map(cb=>cb.value)})));
    if(this.data._role==="admin"){
      const field=this.el("label","field");field.append(this.el("span","field-title","Mein Elternprofil (auch für Pinnbrett)"));const sel=this.el("select");
      const none=this.el("option",null,"Nicht zugeordnet");none.value="";sel.append(none);
      for(const m of this.data.members.filter(x=>x.role==="parent")){const o=this.el("option",null,m.name);o.value=m.id;sel.append(o);}
      sel.value=this.data.board_reader_id||"";field.append(sel);settings.append(field,this.button("Mein Profil zuordnen",()=>this.request("board_reader_save",{member_id:sel.value})));
    }
    card.append(settings);
  }
  renderChat(page) {
    const manager=["admin","parent"].includes(this.data._role);
    const card=this.el("section","panel");card.append(this.cardTitle("💬 Familienchat"));
    card.append(this.button("← Zur Startseite",()=>{this.resetChat();this.tab="today";this.render();},"btn secondary"));
    if(manager)this.renderChatSettings(card);
    if(!this.data.chat_enabled||!this.data.chat_member_id){
      card.append(this.el("div","empty",!this.data.chat_enabled?"Chat ist deaktiviert.":"Bitte ein berechtigtes persönliches Profil verwenden."));
      if(this.chatError)card.append(this.el("div","notice",this.chatError));page.append(card);return;
    }
    if(this.chatError)card.append(this.el("div","notice",this.chatError));
    card.append(this.button(this.chatToneEnabled()?"🔊 Chat-Ton: an":"🔇 Chat-Ton: aus",()=>this.toggleChatTone(),"btn secondary"),this.el("p","small","Optionaler Ton auf diesem Gerät. Handy-Push und Ruhezeiten über Einstellungen → Benachrichtigungszentrale."));
    const index=this.chatIndex;
    if(!index){card.append(this.el("div","small","Unterhaltungen werden geladen …"),this.button("Erneut laden",()=>this.refreshChat(),"btn secondary"));page.append(card);return;}
    const layout=this.el("div","chat-layout"),list=this.el("div","chat-list");
    list.append(this.button("+ Neue Nachricht",()=>this.selectChatThread(null)));
    for(const t of index.threads){const button=this.button("",()=>this.selectChatThread(t.id),"chat-contact"+(this.chatThread===t.id?" selected":""));
      button.append(this.el("strong",null,t.name+(t.unread?" ("+t.unread+")":"")));
      if(t.last)button.append(this.el("span","small",t.last.body.slice(0,60)));list.append(button);}
    if(!index.threads.length)list.append(this.el("div","small","Noch keine Unterhaltungen."));
    layout.append(list);const conversation=this.el("div","chat-conversation");
    const thread=index.threads.find(t=>t.id===this.chatThread);
    if(this.chatThread){
      conversation.append(this.el("h3",null,thread?.name||"Unterhaltung"));
      if(thread?.participants.length>2)conversation.append(this.el("p","small",thread.participants.map(p=>p.name).join(" · ")));
      if(this.chatMore)conversation.append(this.button("Ältere Nachrichten",()=>this.olderChatMessages(),"btn secondary"));
      const history=this.el("div","chat-history");
      const names=Object.fromEntries((thread?.participants||[]).map(x=>[x.id,x.name]));
      for(const m of this.chatMessages){
        const mine=m.sender_id===index.member_id,bubble=this.el("div","chat-bubble"+(mine?" mine":""));
        if(!mine)bubble.append(this.el("strong","small",names[m.sender_id]||"Familienmitglied"));
        bubble.append(this.el("div","chat-text",m.body));
        const when=new Date(m.at);const date=Number.isNaN(when.getTime())?"":when.toLocaleString("de-AT",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
        const readers=(m.read_by||[]).map(id=>names[id]||"Familienmitglied");
        bubble.append(this.el("span","small",date+(mine?(readers.length?" · ✓ "+readers.join(", "):" · Gesendet"):"")));history.append(bubble);
      }
      if(!this.chatMessages.length)history.append(this.el("div","small","Noch keine Nachrichten geladen."));
      conversation.append(history);
      if(thread&&!thread.can_send){conversation.append(this.el("p","notice","Mindestens ein Teilnehmer ist nicht mehr freigegeben. Du kannst eine neue Unterhaltung starten."));layout.append(conversation);card.append(layout);page.append(card);return;}
    } else {
      conversation.append(this.el("h3",null,"Neue Nachricht"));
      const choices=this.el("fieldset","field");choices.append(this.el("legend","field-title","Empfänger (eine Person oder mehrere für eine Gruppe)"));
      for(const m of index.contacts){const cb=this.el("input");cb.type="checkbox";cb.checked=this.chatRecipients.includes(m.id);cb.addEventListener("change",()=>{this.chatRecipients=cb.checked?[...this.chatRecipients,m.id]:this.chatRecipients.filter(id=>id!==m.id);this.chatClientId="";});
        const line=this.el("label","person-choice");line.append(cb,this.el("span",null,m.name));choices.append(line);}
      if(!index.contacts.length)choices.append(this.el("p","small","Keine weiteren freigegebenen Familienmitglieder."));
      const group=this.input("Gruppenname (optional)","text",this.chatGroupName,"groupName");group.querySelector("input").maxLength=80;
      group.querySelector("input").addEventListener("input",()=>{this.chatGroupName=group.querySelector("input").value;this.chatClientId="";});
      conversation.append(choices,group);
    }
    const form=this.el("form","chat-compose");const composer=this.el("textarea","chat-composer");composer.placeholder="Nachricht schreiben … 😊";composer.rows=2;composer.maxLength=2000;composer.required=true;composer.value=this.chatDraft;
    composer.addEventListener("input",()=>{this.chatDraft=composer.value;this.chatClientId="";});
    const send=this.el("button","btn","Senden");send.type="submit";form.append(composer,send);
    form.addEventListener("submit",e=>{e.preventDefault();this.chatDraft=composer.value;this.sendChat();});conversation.append(form);
    layout.append(conversation);card.append(layout);page.append(card);
  }
  boardData(now=new Date()) {
    const today=this.isoDate(this.cockpitDate(now).day),child=this.data._role==="child",mid=this.data.board_reader_id;
    const posts=(this.data.board_posts||[]).filter(p=>!child||(!p.recipient_ids&&typeof p.read==="boolean"));
    const active=posts.filter(p=>!p.expires||p.expires>=today).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||
      ({urgent:2,important:1,normal:0}[b.priority]||0)-({urgent:2,important:1,normal:0}[a.priority]||0)||
      (b.created_at||"").localeCompare(a.created_at||""));
    const archived=child?[]:posts.filter(p=>p.expires&&p.expires<today).sort((a,b)=>b.expires.localeCompare(a.expires));
    const unread=active.filter(p=>child?!p.read:!!mid&&(p.recipient_ids||[]).includes(mid)&&!p.read_by?.[mid]);
    return {active,archived,unread,today};
  }
  openBoardEditor(post=null) {
    this.editBoard=post?{...post,recipient_ids:[...(post.recipient_ids||[])],push_requested:false}:
      {title:"",body:"",recipient_ids:(this.data.members||[]).map(m=>m.id),priority:"normal",pinned:false,expires:"",push_requested:false};
    this.render();
    this.shadowRoot?.querySelector(".board-editor")?.scrollIntoView?.({block:"start",behavior:"smooth"});
  }
  renderBoardEditor(card) {
    const model=this.editBoard;if(!model)return;
    const form=this.el("form","formgrid board-editor");form.append(this.el("h3","full",model.id?"Mitteilung bearbeiten":"Neue Mitteilung"));
    const title=this.input("Betreff","text",model.title,"title");title.querySelector("input").required=true;title.querySelector("input").maxLength=100;
    const bodyField=this.el("label","field full");bodyField.append(this.el("span","field-title","Nachricht"));
    const body=this.el("textarea");body.value=model.body||"";body.required=true;body.maxLength=2000;body.rows=4;bodyField.append(body);
    const priorityField=this.el("label","field");priorityField.append(this.el("span","field-title","Priorität"));const priority=this.el("select");
    for(const [key,label] of [["normal","Normal"],["important","Wichtig"],["urgent","Dringend"]]){const opt=this.el("option",null,label);opt.value=key;priority.append(opt);}
    priority.value=model.priority||"normal";priorityField.append(priority);
    const until=this.input("Sichtbar bis (einschließlich, optional)","date",model.expires||"","expires");
    const recipients=this.el("fieldset","field full");recipients.append(this.el("legend","field-title","Empfänger auswählen"));
    const boxes=[];for(const m of this.data.members||[]){const label=this.el("label","person-choice"),cb=this.el("input");cb.type="checkbox";cb.value=m.id;cb.checked=model.recipient_ids.includes(m.id);boxes.push(cb);label.append(cb,this.el("span",null,m.name));recipients.append(label);}
    const all=this.el("div","actions");all.append(this.button("Alle",()=>boxes.forEach(b=>b.checked=true),"btn secondary"),this.button("Keine",()=>boxes.forEach(b=>b.checked=false),"btn secondary"));recipients.append(all);
    const pin=this.el("input");pin.type="checkbox";pin.checked=!!model.pinned;const pl=this.el("label","person-choice");pl.append(pin,this.el("span",null,"📌 Anpinnen"));
    const push=this.el("input");push.type="checkbox";push.checked=!!model.push_requested;const pushLabel=this.el("label","person-choice full");pushLabel.append(push,this.el("span",null,"🔔 Handy-Hinweis senden (wenn eingerichtet und freigegeben)"));
    const actions=this.el("div","actions full"),save=this.el("button","btn","Speichern");save.type="submit";save.disabled=this.busy;
    actions.append(save,this.button("Abbrechen",()=>{this.editBoard=null;this.render();},"btn secondary"));
    form.append(title,priorityField,until,pl,bodyField,recipients,pushLabel,actions);
    form.addEventListener("submit",e=>{e.preventDefault();const ids=boxes.filter(b=>b.checked).map(b=>b.value);
      if(!ids.length){alert("Bitte mindestens einen Empfänger auswählen.");return;}
      const payload={post_id:model.id||"",revision:model.revision||0,title:title.querySelector("input").value,body:body.value,
        recipient_ids:ids,priority:priority.value,pinned:pin.checked,expires:until.querySelector("input").value,push_requested:push.checked};
      this.editBoard={...model,...payload};this.request("board_post_save",payload);});
    card.append(form);
  }
  boardCard(post,child=false,archived=false) {
    const item=this.el("article","board-note");
    item.style.borderLeftColor=post.priority==="urgent"?"#d14343":post.priority==="important"?"#d59b23":"#5792d7";
    const top=this.el("div","chips");
    if(post.pinned)top.append(this.el("span","chip","📌 Angepinnt"));
    if(post.priority!=="normal")top.append(this.el("span","chip",post.priority==="urgent"?"❗ Dringend":"⚠ Wichtig"));
    if(top.children.length)item.append(top);
    item.append(this.el("h3",null,post.title),this.el("div","board-body",post.body));
    const date=post.created_at?.slice(0,10);
    item.append(this.el("div","small",["Von "+(post.author||"Eltern"),date?this.dateLabel(date):"",post.expires?"Bis "+this.dateLabel(post.expires):""].filter(Boolean).join(" · ")));
    const mid=this.data.board_reader_id,read=child?post.read:!!post.read_by?.[mid],isRecipient=child||(post.recipient_ids||[]).includes(mid);
    if(!archived&&isRecipient){item.append(read?this.el("span","chip","✓ Gelesen"):this.button("✓ Gelesen bestätigen",()=>this.request("board_read",{post_id:post.id,revision:post.revision})));}
    if(!child){
      const statuses=this.el("div","chips");for(const id of post.recipient_ids||[])statuses.append(this.el("span","chip",(post.read_by?.[id]?"✓ ":"○ ")+this.memberName(id)));
      item.append(statuses);
      const actions=this.el("div","actions");actions.append(this.button("Bearbeiten",()=>this.openBoardEditor(post),"btn secondary"),
        this.button("Löschen",()=>{if(confirm("Mitteilung endgültig löschen?"))this.request("board_post_delete",{post_id:post.id});},"btn secondary danger"));item.append(actions);
    }
    return item;
  }
  renderBoard(page,child=false) {
    const manager=["admin","parent"].includes(this.data._role);
    if(!manager&&!(child&&this.data._role==="child"))return;
    if(child&&!this.data.board_enabled)return;
    const card=this.el("section","panel board-panel");card.append(this.cardTitle("📌 Familien-Pinnbrett"));
    if(!this.data.board_enabled){
      card.append(this.el("p","small","Wichtige Mitteilungen für einzelne Familienmitglieder oder alle gemeinsam."));
      card.append(this.button("Pinnbrett aktivieren",()=>this.request("board_settings_save",{enabled:true})));page.append(card);return;
    }
    const d=this.boardData(),actions=this.el("div","actions");
    if(manager)actions.append(this.button("+ Mitteilung",()=>this.openBoardEditor()),this.button("Ausblenden",()=>{if(confirm("Pinnbrett ausblenden? Mitteilungen bleiben gespeichert, Handy-Hinweise werden pausiert."))this.request("board_settings_save",{enabled:false});},"btn secondary"));
    if(!this.editBoard)actions.append(this.button("↻ Aktualisieren",()=>this.request("state"),"btn secondary"));card.append(actions);
    if(this.data._role==="admin"){
      const field=this.el("label","field");field.append(this.el("span","field-title","Mein Elternprofil für Lesebestätigungen"));
      const sel=this.el("select"),none=this.el("option",null,"Nicht zugeordnet");none.value="";sel.append(none);
      for(const m of this.data.members.filter(m=>m.role==="parent")){const o=this.el("option",null,m.name);o.value=m.id;sel.append(o);}
      sel.value=this.data.board_reader_id||"";sel.addEventListener("change",()=>this.request("board_reader_save",{member_id:sel.value}));field.append(sel);card.append(field);
    }
    if(manager)this.renderBoardEditor(card);
    if(d.unread.length)card.append(this.el("div","notice",d.unread.length+" ungelesene Mitteilung(en) für dich"));
    if(!d.active.length)card.append(this.el("div","empty","Keine aktuellen Mitteilungen."));
    const grid=this.el("div","board-grid");for(const p of d.active)grid.append(this.boardCard(p,child));card.append(grid);
    if(manager&&d.archived.length){const archive=this.el("details");archive.open=this.boardArchiveOpen;archive.append(this.el("summary",null,"Abgelaufen ("+d.archived.length+")"));archive.addEventListener("toggle",()=>this.boardArchiveOpen=archive.open);
      for(const p of d.archived)archive.append(this.boardCard(p,false,true));card.append(archive);}
    page.append(card);
  }
  renderToday(page) {
    const pending=this.data.tasks.filter(t=>!this.completedForAll(t));
    const today=new Date();
    const localDate=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
    const due=pending.filter(t=>t.due && t.due<=localDate);
    const todayEvents=this.occurrences(localDate,localDate);

    this.renderFamilyOverview(page,today,localDate,due,todayEvents);
    const stats=this.el("section","hero-grid");
    const todayRoutines=(this.data.routines||[]).filter(r=>this.routineToday(r));
    const pendingRoutineSteps=todayRoutines.reduce((sum,r)=>sum+(r.member_ids||[]).reduce((sub,id)=>sub+(r.steps||[]).filter(step=>!this.routineDone(r,id,step.id)).length,0),0);
    [["🌈",todayRoutines.length,"Routinen heute"],["✅",pending.length,"Offene Aufgaben"],["⏰",due.length,"Heute wichtig"],["📅",todayEvents.length,"Termine heute"]].forEach(([icon,v,l],index)=>{
      const c=index===0?this.button("",()=>{this.tab="routines";this.render();},"hero-card hero-action"):this.el("div","hero-card");
      c.append(this.el("div","hero-icon",icon),this.el("div","hero-value",String(v)),this.el("div","hero-label",l));
      if(index===0){
        c.append(this.el("div","hero-hint",todayRoutines.length?`${pendingRoutineSteps} Schritte noch offen · Jetzt ansehen ›`:"Tippen und Tagesabläufe ansehen ›"));
        c.setAttribute("aria-label",`Routinen öffnen: ${todayRoutines.length} heute, ${pendingRoutineSteps} offene Schritte`);
      }
      stats.append(c);
    });
    page.append(stats);
    const progress=this.el("section","panel");
    progress.append(this.cardTitle("🧒 Wer hat noch etwas zu tun?"));
    progress.append(this.el("p","small section-note","Es werden nur Familienmitglieder mit offenen Aufgaben angezeigt."));
    if(!this.data.members.length)progress.append(this.el("div","empty","Lege zuerst Familienmitglieder an."));
    const activeMembers=this.data.members.filter(m=>pending.some(t=>(t.assignees||[]).includes(m.id)&&!this.completedFor(t,m.id)));
    if(!activeMembers.length && this.data.members.length) progress.append(this.el("div","empty","🎉 Super! Niemand hat gerade offene zugewiesene Aufgaben."));
    const memberGrid=this.el("div","member-card-grid");
    for(const member of activeMembers){
      const mine=this.data.tasks.filter(t=>(t.assignees||[]).includes(member.id));
      const completed=mine.filter(t=>this.completedFor(t,member.id)).length;
      const open=mine.filter(t=>!this.completedFor(t,member.id)).length;
      const overdue=mine.filter(t=>!this.completedFor(t,member.id)&&t.due&&t.due<localDate).length;
      const dueToday=mine.filter(t=>!this.completedFor(t,member.id)&&t.due===localDate).length;
      const ratio=mine.length?Math.round(completed/mine.length*100):0;
      const block=this.el("div","member-card");
      const head=this.el("div","member-head");
      const avatar=this.el("div","member-avatar",member.name.slice(0,1).toUpperCase()); avatar.style.background=member.color;
      const titleWrap=this.el("div");
      titleWrap.append(this.el("div","member-name",member.name),this.el("div","member-task-count",`${open} offene Aufgabe${open===1?"":"n"}`));
      head.append(avatar,titleWrap); block.append(head);
      const track=this.el("div","progress-track");track.setAttribute("role","progressbar");track.setAttribute("aria-valuenow",String(completed));track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax",String(mine.length));track.setAttribute("aria-label",`Erledigte Aufgaben von ${member.name}`);
      const fill=this.el("div","progress-fill");fill.style.width=`${ratio}%`;fill.style.background=member.color;track.append(fill);block.append(track);
      block.append(this.el("div","small",`${completed} von ${mine.length} geschafft (${ratio} %)`));
      const badges=this.el("div","member-badges");
      badges.append(this.el("span","member-badge",`✅ ${open} offen`));
      if(dueToday)badges.append(this.el("span","member-badge",`📅 ${dueToday} heute`));
      if(overdue)badges.append(this.el("span","member-badge",`⏰ ${overdue} überfällig`));
      block.append(badges);
      block.append(this.button("Aufgaben ansehen",()=>{this.taskFilter=member.id;this.tab="tasks";this.render();},"btn secondary"));
      memberGrid.append(block);
    }
    progress.append(memberGrid);
    page.append(progress);

    const focus=this.el("section","focus-grid");
    const card=this.el("section","panel");
    card.append(this.cardTitle("✅ Heute wichtig"));
    if(!due.length) card.append(this.el("div","empty","Keine fälligen Aufgaben – heute ist alles im grünen Bereich!"));
    else due.sort((a,b)=>a.due.localeCompare(b.due)).forEach(t=>card.append(this.taskRow(t)));
    card.append(this.button("Alle Aufgaben öffnen",()=>{this.tab="tasks";this.render();},"btn secondary"));
    focus.append(card);
    const appointments=this.el("section","panel");appointments.append(this.cardTitle("📅 Heute los"));
    if(!todayEvents.length) appointments.append(this.el("div","empty","Heute keine Termine."));
    else todayEvents.forEach(o=>appointments.append(this.eventRow(o)));
    appointments.append(this.button("Kalender öffnen",()=>{this.tab="calendar";this.render();},"btn secondary"));
    focus.append(appointments);
    page.append(focus);
    this.renderBirthdays(page,true);
    const todaysWork=(this.data.members||[]).filter(m=>m.role==="parent").flatMap(m=>this.workForDate(m.id,today).map(x=>({...x,member_id:m.id})));
    if(todaysWork.length){
      const workPeek=this.el("section","panel");workPeek.append(this.cardTitle("💼 Heute im Dienst"));
      for(const member of (this.data.members||[]).filter(m=>m.role==="parent")){
        for(const entry of todaysWork.filter(s=>s.member_id===member.id).sort((a,b)=>(a.time||"").localeCompare(b.time||""))){
          const row=this.el("div","school-entry");row.append(this.el("span",null,"💼"),this.el("span",null,`${member.name}: ${entry.time?entry.time+(entry.end_time?"–"+entry.end_time:"")+" Uhr · ":""}${this.workKindLabel(entry)}`));workPeek.append(row);
        }
      }
      workPeek.append(this.button("💼 Dienstplan öffnen",()=>{this.tab="work";this.render();},"btn secondary"));page.append(workPeek);
    }
    const todaysSchool=(this.data.school_plan||[]).filter(s=>s.weekday===(today.getDay()+6)%7 && !this.schoolAbsenceFor(s.member_id,this.isoDate(today)) && (this.data.members||[]).some(m=>m.id===s.member_id&&m.role!=="parent"));
    if(todaysSchool.length){
      const schoolPeek=this.el("section","panel");
      schoolPeek.append(this.cardTitle("🎒 Heute in Schule & Kita"));
      const byPerson=this.el("div","member-card-grid");
      for(const m of this.data.members){
        const entries=todaysSchool.filter(x=>x.member_id===m.id).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
        if(!entries.length)continue;
        const group=this.el("section","member-card");
        const head=this.el("div","member-head");
        const marker=this.el("span","school-avatar",m.name.slice(0,1).toUpperCase());marker.style.background=m.color;
        head.append(marker,this.el("strong",null,m.name));group.append(head);
        for(const e of entries)group.append(this.el("div","school-entry",`${e.icon}  ${e.time?e.time+" Uhr · ":""}${e.title}`));
        byPerson.append(group);
      }
      schoolPeek.append(byPerson);
      schoolPeek.append(this.button("🎒 Ganze Woche ansehen",()=>{this.tab="school";this.render();},"btn secondary"));
      page.append(schoolPeek);
    }

    if(this.cockpitConfig().enabled)this.renderCockpit(page);
  }
  isoDate(d) {return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
  addDays(date,n) {const d=new Date(date.getFullYear(),date.getMonth(),date.getDate());d.setDate(d.getDate()+n);return d;}
  monday(date) {return this.addDays(date,-((date.getDay()+6)%7));}
  monthStep(date,months) {return new Date(date.getFullYear(),date.getMonth()+months,1);}
  // Expand recurring events only for the visible window. No unbounded loops or stored duplicates.
  occurrences(from,to) {
    const out=[];const fromD=new Date(`${from}T00:00:00`),toD=new Date(`${to}T00:00:00`);
    for(const ev of (this.data.events||[])) {
      const first=new Date(`${ev.start.slice(0,10)}T00:00:00`);
      const endDate=new Date(`${ev.end.slice(0,10)}T00:00:00`);
      const duration=Math.max(0,Math.round((endDate-first)/86400000));
      let occurrence=first;let n=0;
      while(occurrence<=toD && n<10000) {
        const last=this.addDays(occurrence,duration);
        if(last>=fromD && occurrence<=toD){
          const startISO=this.isoDate(occurrence),endISO=this.isoDate(last);
          out.push({event:ev,start:startISO,end:endISO,time:ev.all_day?"":ev.start.slice(11,16)});
        }
        if(ev.repeat==="none")break;
        n++;
        if(ev.repeat==="daily")occurrence=this.addDays(first,n);
        else if(ev.repeat==="weekly")occurrence=this.addDays(first,n*7);
        else if(ev.repeat==="monthly") {
          const target=this.monthStep(first,n);
          if(first.getDate()>new Date(target.getFullYear(),target.getMonth()+1,0).getDate())continue;
          occurrence=new Date(target.getFullYear(),target.getMonth(),first.getDate());
        } else if(ev.repeat==="yearly"){
          const year=first.getFullYear()+n;
          if(first.getMonth()===1 && first.getDate()===29 && new Date(year,1,29).getMonth()!==1)continue;
          occurrence=new Date(year,first.getMonth(),first.getDate());
        } else break;
      }
    }
    for(const ext of this.externalEvents) {
      if(!ext.start || !ext.end)continue;
      const start=ext.start.slice(0,10);
      // HA/ICS all-day end is exclusive, unlike Family Hub's inclusive end.
      let last=ext.end.slice(0,10);
      if(ext.all_day && last>start) last=this.isoDate(this.addDays(new Date(`${last}T00:00:00`),-1));
      if(last<from || start>to)continue;
      const assigned=(this.data.calendar_members||{})[ext.calendar];
      const ev={id:"external",title:ext.title,description:ext.description||"",members:assigned?[assigned]:[],
        start:ext.start,end:ext.end,all_day:ext.all_day,external:true,source:ext.calendar};
      out.push({event:ev,start,end:last,time:ext.all_day?"":ext.start.slice(11,16)});
    }
    // Birthdays are calculated from member profiles, never written as duplicate events.
    if(this.tab === "calendar") {
      const startYear=Number(from.slice(0,4)), endYear=Number(to.slice(0,4));
      for(const member of (this.data.members||[])) {
        if(!/^\d{4}-\d{2}-\d{2}$/.test(member.birthday||"")) continue;
        const month=Number(member.birthday.slice(5,7)), day=Number(member.birthday.slice(8,10));
        for(let year=startYear;year<=endYear;year++) {
          // 29 February is shown on 28 February in non-leap years.
          const realDay=month===2&&day===29&&new Date(year,1,29).getMonth()!==1?28:day;
          const iso=`${year}-${String(month).padStart(2,"0")}-${String(realDay).padStart(2,"0")}`;
          if(iso<from||iso>to)continue;
          const ev={id:`birthday:${member.id}:${year}`,title:`🎂 ${member.name} hat Geburtstag`,
            members:[member.id],all_day:true,start:`${iso}T00:00`,end:`${iso}T23:59`,
            external:true,source:"Geburtstag",description:"Jährlich aus dem Familienprofil"};
          out.push({event:ev,start:iso,end:iso,time:""});
        }
      }
    }
    // Holiday ranges come from the regional cache, not duplicated as editable events.
    if(this.tab === "calendar") {
      for(const person of (this.data.members||[]).filter(m=>m.role!=="parent")) {
        const cfg=(this.data.school_holiday_settings||{})[person.id];
        if(!cfg?.enabled)continue;
        const entries=(this.data.school_holiday_cache||{})[`${cfg.country}:${cfg.region}`]?.entries||[];
        for(const holiday of entries) {
          if(holiday.end<from||holiday.start>to)continue;
          if(holiday.kind==="school"&&cfg.school===false||holiday.kind==="public"&&cfg.public===false)continue;
          const manual=(this.data.school_absences||[]).some(a=>a.member_id===person.id&&a.start<=holiday.end&&a.end>=holiday.start);
          if(manual)continue;
          const ev={id:`holiday:${person.id}:${holiday.start}:${holiday.kind}`,title:`${holiday.kind==="school"?"🏖️":"📅"} ${holiday.name} · ${person.name}`,
            members:[person.id],all_day:true,start:holiday.start+"T00:00",end:holiday.end+"T23:59",external:true,source:"Ferienkalender",description:"Automatisch geladen – nur lesen"};
          out.push({event:ev,start:holiday.start,end:holiday.end,time:""});
        }
      }
    }
    // Work shifts and absences appear read-only in the family calendar only.
    if(this.tab === "calendar") {
    const datesFrom=new Date(`${from}T00:00:00`),datesTo=new Date(`${to}T00:00:00`);
    for(let day=new Date(datesFrom);day<=datesTo;day=this.addDays(day,1)) {
      const iso=this.isoDate(day);
      for(const person of (this.data.members||[]).filter(m=>m.role==="parent")) {
        for(const shift of this.workForDate(person.id,day)) {
          const text=this.workKindLabel(shift);
          const ev={id:"work:"+(shift.id||iso),title:`${person.name} · ${text}`,members:[person.id],all_day:!shift.time,
            start:iso+(shift.time?`T${shift.time}`:"T00:00"),end:iso+(shift.end_time?`T${shift.end_time}`:"T23:59"),external:true,source:"Dienstplan",description:""};
          out.push({event:ev,start:iso,end:iso,time:shift.time||""});
        }
      }
    }
    }
    return out.sort((a,b)=>(a.start+a.time).localeCompare(b.start+b.time));
  }
  eventColor(ev) {return (this.data.members.find(m=>(ev.members||[]).includes(m.id))?.color||(ev.external?"#16a085":"#1464db"));}
  eventRow(o) {
    const ev=o.event;const r=this.el("div","item");const dot=this.el("span","dot");dot.style.background=this.eventColor(ev);r.append(dot);
    const body=this.el("div","item-main");body.append(this.el("div","item-title",ev.title));
    const meta=[`${this.dateLabel(o.start)}${o.end!==o.start?" – "+this.dateLabel(o.end):""}`,ev.all_day?"Ganztägig":ev.start.slice(11,16)+" – "+ev.end.slice(11,16),...(ev.external?[`Home Assistant: ${ev.source}`,...ev.members.map(id=>this.memberName(id))]:ev.members.map(id=>this.memberName(id)))];
    body.append(this.el("div","small",meta.join(" · ")));
    if(ev.vacation_kind)body.append(this.el("div","small",this.vacationKindLabel(ev.vacation_kind)+(ev.vacation_place?" · "+ev.vacation_place:"")));
    if(ev.description)body.append(this.el("div","desc",ev.description));r.append(body);
    if(ev.external){r.append(this.el("span","chip","Nur lesen"));return r;}
    const buttons=this.el("div","actions");buttons.append(this.button("✎",()=>{if(ev.vacation_kind){this.openVacationEditor(ev);return;}this.tab="calendar";this.editEvent={...ev,members:[...ev.members]};this.render();},"btn secondary"));
    buttons.append(this.button("×",()=>{if(confirm(`Termin „${ev.title}“ samt Wiederholungen löschen?`))this.request("event_delete",{event_id:ev.id});},"btn secondary danger"));r.append(buttons);return r;
  }
  vacationKindLabel(kind) {
    return {trip:"🏖️ Familienurlaub",outing:"🚗 Familienausflug",leave:"🗓️ Elternurlaub"}[kind]||"Urlaub";
  }
  vacationDaysBetween(from,to) {
    return Math.round((Date.parse(to+"T00:00:00Z")-Date.parse(from+"T00:00:00Z"))/86400000);
  }
  vacationEvents() {
    const child=this.data._role==="child",mid=this.data._member_id;
    return (this.data.events||[]).filter(e=>e.vacation_kind&&(!child||(e.members||[]).includes(mid)))
      .slice().sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end));
  }
  vacationAvailability(member,date) {
    const mid=member.id,iso=this.isoDate(date);
    if(member.role==="parent"){
      const rows=this.workForDate(mid,date),previous=this.workForDate(mid,this.addDays(date,-1));
      const shift=x=>!["vacation","free","sick"].includes(x.kind);
      if(previous.some(x=>shift(x)&&x.time&&x.end_time&&x.end_time<=x.time))return "busy";
      if(rows.some(x=>shift(x)||x.kind==="sick"))return "busy";
      if(rows.some(x=>["vacation","free"].includes(x.kind)))return "free";
      return (this.data.work_plan||[]).some(x=>x.member_id===mid)?"free":"unknown";
    }
    const absence=this.schoolAbsenceFor(mid,iso);
    if(absence)return ["holiday","free"].includes(absence.kind)?"free":absence.kind==="illness"?"busy":"unknown";
    const plan=(this.data.school_plan||[]).filter(x=>x.member_id===mid);
    if(!plan.length)return "unknown";
    return plan.some(x=>Number(x.weekday)===(date.getDay()+6)%7)?"busy":"free";
  }
  vacationData(now=new Date()) {
    const day=this.cockpitDate(now).day,today=this.isoDate(day),child=this.data._role==="child";
    const people=(this.data.members||[]).filter(m=>!child||m.id===this.data._member_id);
    const events=this.vacationEvents(),upcoming=events.filter(e=>e.end>=today),past=events.filter(e=>e.end<today).reverse();
    const next=upcoming.find(e=>e.vacation_kind!=="leave");
    const free=[],unknown=[],busy=[];
    if(!child&&people.length){
      for(let offset=0;offset<30;offset++){
        const date=this.addDays(day,offset),iso=this.isoDate(date);
        const statuses=people.map(person=>({person,status:this.vacationAvailability(person,date)}));
        const entry={iso,statuses};
        if(statuses.some(x=>x.status==="busy"))busy.push(entry);
        else if(statuses.some(x=>x.status==="unknown"))unknown.push(entry);
        else free.push(entry);
      }
    }
    // Merge consecutive holiday days with the same underlying label.
    const holidays=[];
    for(const member of people.filter(m=>m.role!=="parent")){
      let current=null;
      for(let offset=0;offset<90;offset++){
        const iso=this.isoDate(this.addDays(day,offset)),a=this.schoolAbsenceFor(member.id,iso);
        if(!a||!["holiday","free"].includes(a.kind)){current=null;continue;}
        const label=a.note|| (a.kind==="holiday"?"Ferien":"Schulfrei");
        if(current&&current.label===label&&current.kind===a.kind){current.end=iso;}
        else{current={member,label,kind:a.kind,start:iso,end:iso};holidays.push(current);}
      }
    }
    holidays.sort((a,b)=>a.start.localeCompare(b.start)||a.member.name.localeCompare(b.member.name));
    return {today,people,events,upcoming,past,next,free,unknown,busy,holidays,
      countdown:next?Math.max(0,this.vacationDaysBetween(today,next.start)):null};
  }
  vacationYearData(year) {
    const parents=(this.data.members||[]).filter(m=>m.role==="parent");
    const from=year+"-01-01",to=year+"-12-31",leaves=this.vacationEvents().filter(e=>e.vacation_kind==="leave");
    return parents.map(member=>{
      const days=new Set(),overrides=new Map();
      for(const row of this.data.work_exceptions||[])if(row.member_id===member.id&&row.date>=from&&row.date<=to){
        const kinds=overrides.get(row.date)||[];kinds.push(row.kind);overrides.set(row.date,kinds);
      }
      for(const e of leaves.filter(e=>(e.members||[]).includes(member.id)&&e.start<=to&&e.end>=from)){
        const start=e.start<from?from:e.start,end=e.end>to?to:e.end;
        for(let date=new Date(start+"T12:00:00");this.isoDate(date)<=end;date=this.addDays(date,1))days.add(this.isoDate(date));
      }
      for(const [iso,kinds] of overrides){
        if(kinds.includes("vacation")&&kinds.every(k=>k==="vacation"))days.add(iso);else days.delete(iso);
      }
      return {member,days:days.size};
    });
  }
  openVacationEditor(model={}) {
    const today=this.isoDate(this.cockpitDate(new Date()).day);
    this.tab="calendar";this.editEvent=null;
    this.editVacation={title:"",description:"",start:today,end:today,vacation_kind:"trip",vacation_place:"",
      members:(this.data.members||[]).map(m=>m.id),...model};
    if(this.editVacation.vacation_kind==="leave"&&!model.id&&!model.members)this.editVacation.members=[];
    this.render();
    this.shadowRoot?.querySelector(".vacation-editor")?.scrollIntoView?.({block:"start",behavior:"smooth"});
  }
  renderVacationEditor(card) {
    const model=this.editVacation;if(!model)return;
    const f=this.el("form","formgrid vacation-editor");f.append(this.el("h3","full",model.id?"Urlaub / Ausflug bearbeiten":"Neuer Urlaub / Ausflug"));
    const title=this.input("Bezeichnung","text",model.title,"title");title.querySelector("input").required=true;
    const place=this.input("Reiseziel / Ort (optional)","text",model.vacation_place||"","place");place.querySelector("input").maxLength=100;
    const kindField=this.el("label","field");kindField.append(this.el("span","field-title","Art"));const kind=this.el("select");
    for(const key of ["trip","outing","leave"]){const o=this.el("option",null,this.vacationKindLabel(key));o.value=key;kind.append(o);}
    kind.value=model.vacation_kind;kindField.append(kind);
    const start=this.input("Von (einschließlich)","date",model.start,"start"),end=this.input("Bis (einschließlich)","date",model.end,"end");
    start.querySelector("input").required=true;end.querySelector("input").required=true;
    const dates=()=>{end.querySelector("input").min=start.querySelector("input").value;if(end.querySelector("input").value<start.querySelector("input").value)end.querySelector("input").value=start.querySelector("input").value;};
    start.querySelector("input").addEventListener("change",dates);dates();
    const description=this.el("label","field full");description.append(this.el("span","field-title","Notizen, Abfahrtszeit usw. (optional)"));
    const ta=this.el("textarea");ta.value=model.description||"";ta.maxLength=1500;description.append(ta);
    const persons=this.el("fieldset","field full");persons.append(this.el("legend","field-title","Teilnehmende Personen"));
    const choices=[];
    for(const member of this.data.members||[]){
      const label=this.el("label","person-choice"),check=this.el("input");check.type="checkbox";check.value=member.id;check.checked=(model.members||[]).includes(member.id);
      label.append(check,this.el("span",null,member.name));persons.append(label);choices.push({member,label,check});
    }
    const info=this.el("p","small full");
    const sync=()=>{const leave=kind.value==="leave";for(const {member,label,check} of choices){const hidden=leave&&member.role!=="parent";label.style.display=hidden?"none":"";check.disabled=hidden;}
      info.textContent=leave?"Bestätigter Elternurlaub ersetzt den regelmäßigen Dienst an diesen Tagen. Einzelne Tagesänderungen im Dienstplan haben Vorrang.":"Der Familienurlaub oder Ausflug wird im Kalender gespeichert, ändert aber keine Schul- oder Dienstpläne.";}
    kind.addEventListener("change",()=>{if(kind.value==="leave")for(const x of choices)x.check.checked=false;sync();});sync();
    f.append(title,kindField,place,start,end,description,persons,info);
    const actions=this.el("div","actions full"),save=this.el("button","btn","Speichern");save.type="submit";save.disabled=this.busy;
    actions.append(save,this.button("Abbrechen",()=>{this.editVacation=null;this.render();},"btn secondary"));f.append(actions);
    f.addEventListener("submit",e=>{
      e.preventDefault();
      const payload={event_id:model.id||"",title:title.querySelector("input").value,description:ta.value,
        start:start.querySelector("input").value,end:end.querySelector("input").value,all_day:true,repeat:"none",
        members:choices.filter(x=>x.check.checked&&!x.check.disabled).map(x=>x.member.id),vacation_kind:kind.value,vacation_place:place.querySelector("input").value};
      if(!payload.members.length){alert("Bitte mindestens eine Person auswählen.");return;}
      this.editVacation={...model,...payload};this.request("event_save",payload);
    });
    card.append(f);
  }
  openVacationList(id) {
    this.tab="lists";this.render();
    requestAnimationFrame(()=>{
      const node=[...(this.shadowRoot?.querySelectorAll?.("[data-family-list-id]")||[])].find(el=>el.getAttribute("data-family-list-id")===id);
      node?.scrollIntoView?.({block:"start",behavior:"smooth"});
    });
  }
  vacationRow(e,child=false) {
    const row=this.el("div","item"),body=this.el("div","item-main");
    body.append(this.el("div","item-title",e.title),this.el("div","small",this.vacationKindLabel(e.vacation_kind)+" · "+this.dateLabel(e.start)+(e.end===e.start?"":" – "+this.dateLabel(e.end))+" · "+(this.vacationDaysBetween(e.start,e.end)+1)+" Kalendertag(e)"));
    if(e.vacation_place)body.append(this.el("div","small",e.vacation_place));
    if(e.description)body.append(this.el("div","desc",e.description));
    if(!child)body.append(this.el("div","small",(e.members||[]).map(id=>this.memberName(id)).join(", ")||"Keine Person zugeordnet"));
    const list=(this.data.family_lists||[]).find(l=>l.id===e.vacation_list_id&&(!child||(l.member_ids||[]).includes(this.data._member_id)));
    const actions=this.el("div","actions");
    if(list){const items=list.items||[];body.append(this.el("span","chip","Packliste: "+items.filter(i=>i.done).length+"/"+items.length+" fertig"));
      actions.append(this.button("🧳 Packliste öffnen",()=>this.openVacationList(list.id),"btn secondary"));}
    else if(!child&&this.data.vacation_enabled&&e.vacation_kind!=="leave")actions.append(this.button("🧳 Checkliste erstellen",()=>this.request("vacation_checklist_create",{event_id:e.id}),"btn secondary"));
    if(!child){
      actions.append(this.button("Bearbeiten",()=>this.openVacationEditor(e),"btn secondary"));
      actions.append(this.button("Löschen",()=>{if(confirm("Diesen Urlaub / Ausflug löschen? Eine erstellte Packliste bleibt erhalten."))this.request("event_delete",{event_id:e.id});},"btn secondary danger"));
    }
    row.append(body,actions);return row;
  }
  renderVacation(page,child=false) {
    const manager=["admin","parent"].includes(this.data._role);
    if(!manager&&!(child&&this.data._role==="child"))return;
    if(child&&!this.data.vacation_enabled)return;
    const card=this.el("section","panel");card.append(this.cardTitle(child?"🏖️ Mein Urlaub & Ausflüge":"🏖️ Urlaub & Ferien"));
    if(!this.data.vacation_enabled){
      card.append(this.el("p","small","Optionaler Urlaubsmanager für Reisen, Ausflüge, Elternurlaub und gemeinsame freie Tage."));
      card.append(this.button("Urlaubsmanager aktivieren",()=>this.request("vacation_settings_save",{enabled:true})));
      if(this.editVacation?.id)this.renderVacationEditor(card);
      page.append(card);return;
    }
    const d=this.vacationData();
    if(manager){
      const actions=this.el("div","actions");
      actions.append(this.button("+ Familienurlaub",()=>this.openVacationEditor({vacation_kind:"trip"})));
      actions.append(this.button("+ Ausflug",()=>this.openVacationEditor({vacation_kind:"outing"}),"btn secondary"));
      actions.append(this.button("+ Elternurlaub",()=>this.openVacationEditor({vacation_kind:"leave",title:"Urlaub"}),"btn secondary"));
      actions.append(this.button("Ausblenden",()=>{if(confirm("Urlaubsmanager ausblenden? Vorhandene Kalendertermine, Urlaubszeiten im Dienstplan und Packlisten bleiben aktiv."))this.request("vacation_settings_save",{enabled:false});},"btn secondary"));
      card.append(actions);this.renderVacationEditor(card);
    }
    if(d.next){
      const banner=this.el("div","school-live-info");
      banner.append(this.el("strong",null,d.next.start<d.today?"🏖️ Jetzt läuft: "+d.next.title:d.countdown===0?"🎉 Heute geht es los: "+d.next.title:"Noch "+d.countdown+" Tag(e) bis "+d.next.title));
      banner.append(this.el("span","small",this.dateLabel(d.next.start)+" – "+this.dateLabel(d.next.end)));card.append(banner);
    }
    card.append(this.el("h3",null,"Kommende & laufende Termine"));
    if(!d.upcoming.length)card.append(this.el("div","empty","Noch kein Urlaub oder Ausflug geplant."));
    for(const e of d.upcoming)card.append(this.vacationRow(e,child));
    if(d.past.length){const past=this.el("details");past.append(this.el("summary",null,"Vergangene Termine ("+d.past.length+")"));for(const e of d.past)past.append(this.vacationRow(e,child));card.append(past);}
    if(manager){
      card.append(this.el("p","small","Erstellte Reisechecklisten sind normale Familienlisten. Freigaben können unter Listen separat geändert werden."));
      const free=this.el("details");free.append(this.el("summary",null,"Gemeinsam dienst- und schulfrei: "+d.free.length+" Tage in den nächsten 30 Tagen"));
      free.append(this.el("p","small","Nur nach eingetragenen Schul- und Dienstplänen. Fehlende Pläne gelten als unbekannt, Nachtdienste und Krankenstand nicht als frei. Persönliche Termine, externe Kalender und Hausaufgaben bitte zusätzlich prüfen."));
      if(!d.people.length)free.append(this.el("div","small","Keine Familienmitglieder vorhanden."));
      for(const date of d.free)free.append(this.el("div","item","🏡 "+this.dateLabel(date.iso)));
      if(d.unknown.length)free.append(this.el("p","small",d.unknown.length+" weitere Tage ohne bekannte Konflikte, aber mit unvollständigen Plänen."));
      if(!d.free.length&&d.people.length)free.append(this.el("div","empty","Keine sicher aus den eingetragenen Plänen ableitbaren gemeinsamen freien Tage."));
      card.append(free);
      const yearCard=this.el("details");const currentYear=Number(d.today.slice(0,4)),chosen=this.vacationYear||currentYear;
      yearCard.append(this.el("summary",null,"Urlaubstage der Eltern · "+chosen));
      const nav=this.el("div","actions");nav.append(this.button("‹ "+(chosen-1),()=>{this.vacationYear=chosen-1;this.render();},"btn secondary"),this.button(String(chosen+1)+" ›",()=>{this.vacationYear=chosen+1;this.render();},"btn secondary"));yearCard.append(nav);
      yearCard.open=true;
      for(const x of this.vacationYearData(chosen))yearCard.append(this.el("div","item",x.member.name+" · "+x.days+" Urlaubskalendertage"));
      yearCard.append(this.el("p","small","Zählt eindeutige Kalendertage aus Elternurlaub und einzelnen Urlaubs-Tagesänderungen. Kein gesetzlicher Urlaubsanspruch und keine Resturlaubsberechnung."));card.append(yearCard);
    }
    const holidays=this.el("details");holidays.append(this.el("summary",null,"Schulferien & schulfreie Tage (90 Tage)"));
    if(!d.holidays.length)holidays.append(this.el("div","small","Keine Ferien im Zeitraum gespeichert. Schulferien-Einstellungen und Stundenplan prüfen."));
    for(const h of d.holidays)holidays.append(this.el("div","item",(!child?h.member.name+" · ":"")+h.label+" · "+this.dateLabel(h.start)+(h.start===h.end?"":" – "+this.dateLabel(h.end))));
    card.append(holidays);page.append(card);
  }
  renderCalendar(page) {
    this.renderVacation(page);
    const section=this.el("section","panel");section.append(this.cardTitle("Familienkalender"));
    const hint=this.el("div","actions");
    hint.append(this.el("span","small",`${(this.data.external_calendars||[]).length} Home-Assistant-Kalender eingeblendet`));
    if(this.data._role==="admin")hint.append(this.button("⚙️ Kalender einstellen",()=>{this.tab="settings";this.showCalendarSetup=true;this.render();this.loadCalendarSources();},"btn secondary"));
    section.append(hint);
    const bar=this.el("div","calbar"),move=this.el("div","actions");
    move.append(this.button("‹",()=>{this.changeCalendar(-1);},"btn secondary"),this.button("Heute",()=>{this.calendarAnchor=new Date();this.render();},"btn secondary"),this.button("›",()=>{this.changeCalendar(1);},"btn secondary"));bar.append(move);
    const d=this.calendarAnchor;
    const label=this.calendarMode==="month"?d.toLocaleDateString("de-AT",{month:"long",year:"numeric"}):this.calendarMode==="week"?`Woche ab ${this.dateLabel(this.isoDate(this.monday(d)))}`:this.dateLabel(this.isoDate(d));
    bar.append(this.el("strong",null,label));
    const modes=this.el("div","actions");[["day","Tag"],["week","Woche"],["month","Monat"]].forEach(([key,text])=>modes.append(this.button(text,()=>{this.calendarMode=key;this.render();},`btn ${key===this.calendarMode?"":"secondary"}`)));bar.append(modes);section.append(bar);
    section.append(this.button(this.editEvent?"Bearbeitung abbrechen":"+ Termin hinzufügen",()=>{const d=this.isoDate(this.calendarAnchor);this.editEvent=this.editEvent?null:{title:"",description:"",start:`${d}T09:00`,end:`${d}T10:00`,all_day:false,repeat:"none",members:[]};this.render();}));
    if(this.editEvent)section.append(this.eventForm());
    let first,last;
    if(this.calendarMode==="month"){
      first=this.monday(new Date(d.getFullYear(),d.getMonth(),1));last=this.addDays(this.monday(new Date(d.getFullYear(),d.getMonth()+1,0)),6);
      const grid=this.el("div","calgrid");["Mo","Di","Mi","Do","Fr","Sa","So"].forEach(v=>grid.append(this.el("div","calhead",v)));
      const entries=this.occurrences(this.isoDate(first),this.isoDate(last));
      for(let date=new Date(first);date<=last;date=this.addDays(date,1)){
        const iso=this.isoDate(date),cell=this.el("div",`calday ${date.getMonth()!==d.getMonth()?"outside":""}`);
        const day=this.button(String(date.getDate()),()=>{this.calendarAnchor=new Date(date);this.calendarMode="day";this.render();},"btn secondary");day.style.padding="3px 7px";cell.append(day);
        const dayEntries=entries.filter(o=>o.start<=iso&&o.end>=iso);
        dayEntries.slice(0,3).forEach(o=>{const e=this.button(`${o.time?o.time+" ":""}${o.event.title}`,()=>{this.calendarAnchor=new Date(date);this.calendarMode="day";this.render();},"calentry");e.style.borderLeftColor=this.eventColor(o.event);cell.append(e);});
        if(dayEntries.length>3)cell.append(this.el("div","small",`+${dayEntries.length-3} weitere`));grid.append(cell);
      }
      section.append(grid);
    } else {
      first=this.calendarMode==="week"?this.monday(d):d;last=this.calendarMode==="week"?this.addDays(first,6):d;
      const entries=this.occurrences(this.isoDate(first),this.isoDate(last));const stack=this.el("div","calweek");
      for(let date=new Date(first);date<=last;date=this.addDays(date,1)){
        const iso=this.isoDate(date),day=this.el("div");day.append(this.el("div","caldate",date.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"long"})));
        const daily=entries.filter(o=>o.start<=iso&&o.end>=iso);if(!daily.length)day.append(this.el("div","small","Keine Termine"));else daily.forEach(o=>day.append(this.eventRow(o)));
        stack.append(day);
      }section.append(stack);
    }
    section.append(this.el("p","small","Wiederholungen gelten für die gesamte Terminserie. Termine werden lokal gespeichert; Home-Assistant-Kalender werden lesend eingeblendet. Google-Kalender müssen vorher in Home Assistant eingerichtet sein."));page.append(section);
  }
  changeCalendar(delta) {
    const d=this.calendarAnchor;
    this.calendarAnchor=this.calendarMode==="month"?this.monthStep(d,delta):this.addDays(d,delta*(this.calendarMode==="week"?7:1));this.render();this.refreshExternalEvents();
  }
  eventForm() {
    const event=this.editEvent,form=this.el("form","formgrid");
    const name=this.input("Termin","text",event.title,"title");name.querySelector("input").required=true;
    const all=this.el("label","field");all.append(this.el("span",null,"Art"));const allSelect=this.el("select");[["false","Mit Uhrzeit"],["true","Ganztägig"]].forEach(([v,label])=>{const o=this.el("option",null,label);o.value=v;allSelect.append(o);});allSelect.value=String(event.all_day);all.append(allSelect);
    const start=this.input("Beginn",event.all_day?"date":"datetime-local",event.start,"start");const end=this.input("Ende (einschließlich bei ganztägig)",event.all_day?"date":"datetime-local",event.end,"end");
    const syncType=()=>{const flag=allSelect.value==="true";for(const field of [start,end]){const inp=field.querySelector("input");const val=inp.value;inp.type=flag?"date":"datetime-local";inp.value=flag?val.slice(0,10):`${val.slice(0,10)}T09:00`;}};
    allSelect.addEventListener("change",syncType);
    const rep=this.el("label","field");rep.append(this.el("span",null,"Wiederholung"));const repeat=this.el("select");[["none","Keine"],["daily","Täglich"],["weekly","Wöchentlich"],["monthly","Monatlich"],["yearly","Jährlich"]].forEach(([v,label])=>{const o=this.el("option",null,label);o.value=v;repeat.append(o);});repeat.value=event.repeat;rep.append(repeat);
    const desc=this.el("label","field full");desc.append(this.el("span",null,"Beschreibung (optional)"));const textarea=this.el("textarea");textarea.value=event.description;textarea.maxLength=1500;desc.append(textarea);
    const assigned=this.el("fieldset","field full");assigned.style.border="0";assigned.style.padding="0";assigned.append(this.el("legend",null,"Für Familienmitglieder (mehrere möglich)"));const checks=[];
    this.data.members.forEach(m=>{const lab=this.el("label","person-choice");const ch=this.el("input");ch.type="checkbox";ch.value=m.id;ch.checked=event.members.includes(m.id);checks.push(ch);lab.append(ch,this.el("span",null,m.name));assigned.append(lab);});
    const submit=this.el("button","btn","Termin speichern");submit.type="submit";form.append(name,all,start,end,rep,desc,assigned,submit);
    form.addEventListener("submit",e=>{e.preventDefault();this.request("event_save",{event_id:event.id||"",title:name.querySelector("input").value,description:textarea.value,start:start.querySelector("input").value,end:end.querySelector("input").value,all_day:allSelect.value==="true",repeat:repeat.value,members:checks.filter(c=>c.checked).map(c=>c.value)});});
    return form;
  }
  async fetchChildAccounts() {
    try {
      this.childAccounts = await this._hass.callWS({type:"bamlabs_family_hub/child_accounts"});
      this.error="";this.render();
    } catch(e){this.error=e.message||String(e);this.render();}
  }
  async assignChildAccount(memberId, userId) {
    try {
      const result=await this._hass.callWS({type:"bamlabs_family_hub/child_assign",member_id:memberId,user_id:userId});
      this.childAccounts.assignments=result.assignments;this.childAccounts.parent_access=result.parent_access||{};this.qrFor=null;this.error="";this.render();
    }catch(e){this.error=e.message||String(e);this.render();}
  }
  async setParentAccess(member, userId, enabled) {
    if(this.data._role!=="admin" || !userId)return;
    try {
      const result=await this._hass.callWS({type:"bamlabs_family_hub/parent_access_save",member_id:member.id,user_id:userId,enabled});
      this.childAccounts.parent_access=result.parent_access||{};
      this.error="";this.savedNotice=enabled?"✅ Elternzugang freigegeben.":"✅ Elternzugang widerrufen.";
    }catch(e){this.error=e.message||String(e);this.savedNotice="";}
    this.render();
  }
  async showChildQr(member) {
    const url=new URL("/bamlabs-family-hub",window.location.origin);
    url.searchParams.set("child",member.id);
    try {
      const response=await this._hass.callWS({type:"bamlabs_family_hub/child_qr",member_id:member.id,url:url.href});
      this.qrFor={member:member.name,url:url.href,image:response.image};this.error="";this.render();
    }catch(e){this.error=e.message||String(e);this.render();}
  }
  async loadPushDevices() {
    if (!this._hass || this.data?._role !== "admin") return;
    try {this.pushDevices = await this._hass.callWS({type:"bamlabs_family_hub/push_devices"});this.pushDevicesLoaded=true;this.render();}
    catch(e) {this.pushDevicesLoaded=true;this.error=e.message||String(e);this.render();}
  }
  async testPush(memberId, device) {
    try {
      const result=await this._hass.callWS({type:"bamlabs_family_hub/push_test",member_id:memberId,device:device||""});
      this.error=result.sent?"✅ Home Assistant hat die Testnachricht angenommen. Wenn sie nicht ankommt, prüfe die Benachrichtigungsfreigabe der Home-Assistant-App und teste das Gerät unter Entwicklerwerkzeuge → Aktionen.":"⚠️ Keine Nachricht gesendet: "+((result.errors||[]).join("; ")||result.reason||"Unbekannte Ursache");
    } catch(e){this.error=e.message||String(e);}
    this.render();
  }
  async diagnosePush() {
    try {
      const result=await this._hass.callWS({type:"bamlabs_family_hub/push_diagnose"});
      const lines=(result.members||[]).map(m=>`${m.name} (${String(m.hour).padStart(2,"0")}:00 Uhr, ${m.due} offene fällige Aufgaben): ${m.reason}${m.sent_at ? ` Versand an HA-Benachrichtigungsdienst: ${m.sent_at}` : ""}`);
      this.error=`🔎 Erinnerungsprüfung, ${result.local_time} (${result.timezone||"lokal"}):\n${lines.join("\n")||"Keine Familienmitglieder angelegt."}`;
    } catch(e){this.error=e.message||String(e);}
    this.render();
  }
  renderDisplay(page) {
    const settings=this.data.display_settings||{};
    const photos=(settings.photos||[]).filter(p=>/^\/local\/[a-zA-Z0-9_\-/%.]+\.(jpg|jpeg|png|webp)$/i.test(p)&&!p.includes(".."));
    const wrap=this.el("section","display-wrap");
    if(photos.length){
      const img=this.el("img","display-photo");img.src=photos[this.displaySlide%photos.length];img.alt="Familienfoto";
      img.addEventListener("error",()=>{img.style.display="none";});wrap.append(img);
    }
    wrap.append(this.el("div","display-shade"));
    const controls=this.el("div","display-controls");
    controls.append(this.button("✕ Schließen",()=>{this.displayMode=false;this.render();},"display-exit"));wrap.append(controls);
    const inner=this.el("div","display-main");const now=new Date();
    inner.append(this.el("div","display-time",now.toLocaleTimeString("de-AT",{hour:"2-digit",minute:"2-digit"})));
    inner.append(this.el("div","display-date",now.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"long",year:"numeric"})));
    const agenda=this.el("div","display-next");agenda.append(this.el("strong",null,"📅 Als Nächstes"));
    const today=this.isoDate(now),until=this.isoDate(this.addDays(now,6));
    const upcoming=this.occurrences(today,until).filter(o=>o.end>=today).slice(0,4);
    if(upcoming.length)upcoming.forEach(o=>{
      const line=this.el("div","display-next-item");
      line.append(this.el("span",null,o.event.title),this.el("span",null,`${this.dateLabel(o.start)}${o.time?" · "+o.time:""}`));
      agenda.append(line);
    });
    else agenda.append(this.el("div",null,"🌈 Heute ist Zeit für euch!"));
    inner.append(agenda);wrap.append(inner);page.append(wrap);
  }
  async downloadBackup() {
    try {
      const snapshot=await this._hass.callWS({type:"bamlabs_family_hub/backup_export"});
      const blob=new Blob([JSON.stringify(snapshot,null,2)],{type:"application/json;charset=utf-8"});
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");link.href=url;
      link.download=`family-hub-sicherung-${new Date().toISOString().slice(0,10)}.json`;
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
      this.error="";this.savedNotice="✅ Datensicherung zum Download bereitgestellt.";
    }catch(e){this.error=e.message||String(e);this.savedNotice="";}
    this.render();
  }
  async checkSystem() {
    try {this.maintenanceReport=await this._hass.callWS({type:"bamlabs_family_hub/system_check"});this.error="";}
    catch(e){this.error=e.message||String(e);}
    this.render();
  }
  renderSettings(page) {
    const intro=this.el("section","panel");
    intro.append(this.cardTitle("⚙️ Einstellungen"));
    intro.append(this.el("p",null,"Hier verbindest du Kalender und richtest den Handy-Zugang für Kinder ein."));
    const licensing=this.el("section","display-setting-card");
    licensing.append(this.cardTitle("👑 Family Hub PRO · Lizenz"));
    licensing.append(this.el("p","small","Eine Lizenz gilt für alle Familienmitglieder dieser Home-Assistant-Installation. Die kostenlose Version bleibt unabhängig nutzbar."));
    const license=this.data._pro_license||{};
    const installation=license.installation_id||"Wird nach dem nächsten Laden angezeigt";
    licensing.append(this.el("p",null,"Installations-ID: " + installation));
    licensing.append(this.button("📋 Installations-ID kopieren",()=>navigator.clipboard?.writeText(installation),"btn secondary"));
    licensing.append(this.el("p",null,"Status: " + (this.data._pro_access?.kids_pro?"✅ Kinder-PRO freigeschaltet":license.verified?"⚠️ Lizenz gültig, aber Kinder-PRO fehlt":"🔒 Kinder-PRO nicht freigeschaltet")));
    licensing.append(this.el("p","small",license.message||"Lizenzprüfung wird vorbereitet."));
    if(license.modules?.length) licensing.append(this.el("p","small","Lizenzmodule: " + license.modules.join(", ")));
    if(license.last_checked) licensing.append(this.el("p","small","Zuletzt online geprüft: " + new Date(license.last_checked*1000).toLocaleString("de-AT")));
    if(license.verified) licensing.append(this.button("🔄 Lizenzstatus jetzt prüfen",async()=>{
      try{this.data._pro_license=await this._hass.callWS({type:"bamlabs_family_hub/pro_license_refresh"});this.data=await this._hass.callWS({type:"bamlabs_family_hub/state"});this.error="";}catch(err){this.error=err.message||String(err);}this.render();
    },"btn secondary"));
    const form=this.el("form","form");
    const certLabel=this.el("label",null,"Lizenzschlüssel vom BamLabs-Shop");
    const certInput=this.el("textarea");certInput.rows=3;certInput.maxLength=8192;certInput.placeholder="Signierten Lizenzschlüssel hier einfügen";certInput.autocomplete="off";certInput.setAttribute("aria-label","PRO-Lizenzschlüssel");
    certLabel.append(certInput);form.append(certLabel);
    const submit=this.el("button","btn","🔐 Lizenz überprüfen");submit.type="submit";form.append(submit);
    form.addEventListener("submit",async(e)=>{
      e.preventDefault();
      try{
        const result=await this._hass.callWS({type:"bamlabs_family_hub/pro_license_activate",certificate:certInput.value.trim()});
        certInput.value="";this.data=await this._hass.callWS({type:"bamlabs_family_hub/state"});this.data._pro_license=result;this.error="";this.savedNotice="✅ Lizenz erfolgreich geprüft.";
      }catch(err){this.error=err.message||String(err);this.savedNotice="";}
      this.render();
    });
    licensing.append(form);
    if(license.verified)licensing.append(this.button("Lizenz auf dieser Installation entfernen",async()=>{
      if(!confirm("PRO-Lizenz wirklich aus dieser Installation entfernen?"))return;
      try{this.data._pro_license=await this._hass.callWS({type:"bamlabs_family_hub/pro_license_clear"});this.data=await this._hass.callWS({type:"bamlabs_family_hub/state"});this.error="";}catch(err){this.error=err.message||String(err);}this.render();
    },"btn secondary"));
    licensing.append(this.el("p","small","Aktivierung benötigt eine Verbindung zu bamlabs.at und den License Manager ab Version 0.4.1. Danach läuft die Prüfung automatisch etwa alle sechs Stunden; bei Internetausfall gilt eine Übergangsfrist von 14 Tagen. Wünsche und Erfolgsabzeichen sind ab dieser Version nur mit gültigem Kinder-PRO-Modul nutzbar. Kostenlose Sterne und Belohnungen bleiben unverändert."));
    intro.append(licensing);
    const maintenance=this.el("section","display-setting-card");
    maintenance.append(this.cardTitle("🛡️ Sicherheit & Datensicherung"));
    maintenance.append(this.el("p","small","Nur für Eltern mit Administratorrechten. Der JSON-Export enthält persönliche Familiendaten und Gerätezuordnungen. Bitte sicher aufbewahren."));
    maintenance.append(this.button(this.maintenanceOpen?"▴ Schließen":"▾ Wartung öffnen",()=>{this.maintenanceOpen=!this.maintenanceOpen;this.render();},"btn secondary"));
    if(this.maintenanceOpen){
      maintenance.append(this.button("📥 Daten als JSON sichern",()=>this.downloadBackup(),"btn"));
      maintenance.append(this.el("p","small","Für eine vollständige Wiederherstellung bitte ein Home-Assistant-Backup verwenden. JSON-Import ist aus Sicherheitsgründen noch nicht verfügbar."));
      maintenance.append(this.button("🔍 Systemprüfung starten",()=>this.checkSystem(),"btn secondary"));
      if(this.maintenanceReport){
        const c=this.maintenanceReport.counts||{};
        maintenance.append(this.el("p","small",`${c.members||0} Personen · ${c.tasks||0} Aufgaben · ${c.events||0} Termine · ${c.school_plan||0} Schulstunden · ${c.routines||0} Routinen · ${c.family_lists||0} Listen`));
        for(const x of this.maintenanceReport.checks||[])maintenance.append(this.el("p","small",`${x.ok?"✅":"⚠️"} ${x.label}: ${x.ok?"OK":x.detail}`));
      }
    }
    intro.append(maintenance);
    const dashboard=this.el("section","display-setting-card");
    dashboard.append(this.cardTitle("🏡 Startseite selbst gestalten"));
    dashboard.append(this.el("p","small","Wähle aus, welche Kacheln auf der Eltern-Startseite erscheinen, und ändere ihre Reihenfolge. Der Speiseplan wird nur bei installiertem Meal Planner angezeigt."));
    dashboard.append(this.button(this.overviewSettingsOpen?"▴ Startseiten-Einstellungen schließen":"▾ Startseiten-Kacheln einstellen",()=>{
      this.overviewSettingsOpen=!this.overviewSettingsOpen;
      if(this.overviewSettingsOpen){
        const saved=this.data.overview_settings||{};
        const keys=["tasks","events","work","birthdays","school","meals"];
        this.overviewDraft={order:Array.isArray(saved.order)&&saved.order.length===6&&keys.every(k=>saved.order.includes(k))?[...saved.order]:keys,hidden:[...(saved.hidden||[])]};
      }else this.overviewDraft=null;
      this.render();
    },"btn secondary"));
    if(this.overviewSettingsOpen&&this.overviewDraft){
      const names={tasks:"✅ Aufgaben",events:"📅 Termine",work:"💼 Dienstzeiten",birthdays:"🎂 Geburtstage",school:"🎒 Schule & Kita",meals:"🍽️ Unser Essen"};
      const rows=this.el("div","overview-editor");
      const draft=this.overviewDraft;
      draft.order.forEach((key,i)=>{
        const line=this.el("div","overview-editor-row");
        const check=this.el("input");check.type="checkbox";check.checked=!draft.hidden.includes(key);check.setAttribute("aria-label",`${names[key]} anzeigen`);
        check.addEventListener("change",()=>{draft.hidden=check.checked?draft.hidden.filter(k=>k!==key):[...draft.hidden,key];});
        const title=this.el("span","overview-editor-name",names[key]);
        line.append(check,title);
        const up=this.button("↑",()=>{if(i>0){[draft.order[i-1],draft.order[i]]=[draft.order[i],draft.order[i-1]];this.render();}},"btn secondary overview-move");
        const down=this.button("↓",()=>{if(i<draft.order.length-1){[draft.order[i+1],draft.order[i]]=[draft.order[i],draft.order[i+1]];this.render();}},"btn secondary overview-move");
        up.disabled=i===0;down.disabled=i===draft.order.length-1;
        up.setAttribute("aria-label",`${names[key]} nach oben`);down.setAttribute("aria-label",`${names[key]} nach unten`);
        line.append(up,down);rows.append(line);
      });
      dashboard.append(rows);
      dashboard.append(this.button("✓ Startseite speichern",async()=>{
        await this.request("overview_settings_save",{order:[...draft.order],hidden:[...draft.hidden]});
        if(!this.error){this.savedNotice="✅ Startseiten-Kacheln erfolgreich gespeichert.";this.overviewSettingsOpen=false;this.overviewDraft=null;}
        this.render();
      }));
    }
    intro.append(dashboard);

    const display=this.el("section","display-setting-card");
    display.append(this.cardTitle("🖼️ Bildschirmmodus fürs Tablet"));
    display.append(this.el("p","small","Große Uhr und kommende Termine. Optional Familienfotos aus dem Home-Assistant-Ordner /config/www/. Der Bildschirmmodus startet nur, wenn du ihn antippst."));
    display.append(this.button(this.displaySettingsOpen?"▴ Schließen":"▾ Bildschirmmodus einstellen",()=>{this.displaySettingsOpen=!this.displaySettingsOpen;this.render();},"btn secondary"));
    if(this.displaySettingsOpen) {
      const settings=this.data.display_settings||{enabled:false,photos:[],rotate_seconds:30};
      const line=this.el("label","person-choice");
      const enabled=this.el("input");enabled.type="checkbox";enabled.checked=!!settings.enabled;
      line.append(enabled,this.el("span",null,"Bildschirmmodus anbieten"));display.append(line);
      const photos=this.el("label","field");photos.append(this.el("span","field-title","Familienfotos – ein lokaler Bildpfad pro Zeile"));
      const textarea=this.el("textarea");textarea.rows=5;textarea.placeholder="/local/familie/foto1.jpg\n/local/familie/foto2.jpg";textarea.value=(settings.photos||[]).join("\n");photos.append(textarea);display.append(photos);
      const interval=this.el("label","field");interval.append(this.el("span","field-title","Bildwechsel"));
      const select=this.el("select");[15,30,60].forEach(v=>{const option=this.el("option",null,`${v} Sekunden`);option.value=String(v);select.append(option);});
      select.value=String(settings.rotate_seconds||30);interval.append(select);display.append(interval);
      display.append(this.el("p","small","Bilder kommen in /config/www/familie/ und werden als /local/familie/datei.jpg eingetragen. Nur Fotos verwenden, die allen Nutzern des Family Hub gezeigt werden dürfen."));
      display.append(this.button("✓ Bildschirmmodus speichern",()=>this.request("display_settings_save",{enabled:enabled.checked,photos:textarea.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),rotate_seconds:Number(select.value)}),"btn"));
    }
    intro.append(display);

    intro.append(this.el("h3",null,"📅 Home-Assistant-Kalender einblenden"));
    intro.append(this.el("p","small","Du kannst Kalender anzeigen, die schon mit Home Assistant verbunden sind. Termine werden anschließend automatisch aktualisiert, solange Family Hub geöffnet ist."));
    intro.append(this.button(this.showCalendarSetup?"▴ Kalender-Einstellungen schließen":"⚙️ Kalender auswählen und zuordnen",()=>{this.showCalendarSetup=!this.showCalendarSetup;this.render();if(this.showCalendarSetup)this.loadCalendarSources();},"btn"));
    if(this.showCalendarSetup){
      const setup=this.el("div","panel");
      setup.append(this.el("h3",null,"1. Wähle deinen Kalender"));
      setup.append(this.el("p","small","Wenn dein Google-Kalender bereits unter Home Assistant → Geräte & Dienste eingerichtet ist, kannst du ihn gleich auswählen."));
      if(this.externalError)setup.append(this.el("div","notice",this.externalError));
      if(this.externalBusy)setup.append(this.el("p","small","Kalender werden geladen …"));
      const selection=[];
      for(const src of this.externalSources){
        const line=this.el("label","person-choice");
        const cb=this.el("input");cb.type="checkbox";cb.value=src.id;cb.checked=(this.data.external_calendars||[]).includes(src.id);
        selection.push(cb);line.append(cb,this.el("span",null,src.name));setup.append(line);
      }
      if(!this.externalSources.length)setup.append(this.el("p","small","Noch keine Kalender gefunden? Dann öffne Home Assistant → Einstellungen → Geräte & Dienste → Integration hinzufügen und richte dort deinen Kalender ein. Kehre anschließend hierher zurück."));
      const actions=this.el("div","actions");
      actions.append(this.button("🔄 Kalender suchen",()=>this.loadCalendarSources(),"btn secondary"));
      actions.append(this.button("✓ Auswahl speichern",async()=>{await this.selectCalendars(selection.filter(c=>c.checked).map(c=>c.value));},"btn"));
      setup.append(actions);
      if((this.data.external_calendars||[]).length){
        setup.append(this.el("h3",null,"2. Kalender zuordnen"));
        setup.append(this.el("p","small","Wähle für jeden gespeicherten Kalender ein Familienmitglied, damit seine Termine in dessen Farbe erscheinen."));
        for(const src of this.externalSources.filter(e=>(this.data.external_calendars||[]).includes(e.id)))
          setup.append(this.calendarMemberPicker(src));
      }
      setup.append(this.el("h3",null,"3. Google Kalender noch nicht verbunden?"));
      setup.append(this.el("p","small","Die Google-Verbindung wird von Home Assistant eingerichtet. Öffne Einstellungen → Geräte & Dienste → Integration hinzufügen → Google Calendar. Folge den dortigen Schritten. Anschließend kommst du zurück und klickst auf „Kalender suchen“."));
      setup.append(this.el("p","small","Hinweis: Eine direkte Anmeldung mit Google ist in Family Hub noch nicht verfügbar. Dafür ist eine eigene sichere Google-Anmeldeintegration nötig."));
      setup.append(this.el("h3",null,"4. Automatische Aktualisierung"));
      setup.append(this.el("p","small",this.externalLastSync?`Zuletzt geladen: ${this.externalLastSync.toLocaleString("de-AT",{dateStyle:"short",timeStyle:"short"})}`:"Noch keine erfolgreiche Aktualisierung."));
      setup.append(this.el("p","small","Verbundene Kalender werden bei geöffnetem Family Hub ungefähr alle fünf Minuten aktualisiert. Termine werden nur angezeigt, nicht in Google verändert."));
      setup.append(this.button("🔄 Termine jetzt laden",()=>this.refreshExternalEvents(true),"btn secondary"));
      intro.append(setup);
    }
    const remind=this.el("section","panel");
    remind.append(this.el("h3",null,"🔔 Aufgabenerinnerungen"));
    remind.append(this.el("p","small","Family Hub kann täglich eine Erinnerung für heute fällige und überfällige Aufgaben in Home Assistant anzeigen – auch wenn der Family Hub geschlossen ist. Es werden keine Handy-Push-Nachrichten verschickt."));
    const settings=this.data.reminder_settings||{enabled:false,hour:8,include_overdue:true};
    const enabled=this.el("input"); enabled.type="checkbox";enabled.checked=!!settings.enabled;
    const enabledRow=this.el("label","person-choice");enabledRow.append(enabled,this.el("span",null,"Tägliche Erinnerungen aktivieren"));remind.append(enabledRow);
    const timeLabel=this.el("label","field");timeLabel.append(this.el("span","field-title","Uhrzeit"));
    const hour=this.el("select");
    for(const h of [8,12,18]){const opt=this.el("option");opt.value=String(h);opt.textContent=`${String(h).padStart(2,"0")}:00 Uhr`;hour.append(opt);}
    hour.value=String(settings.hour??8);timeLabel.append(hour);remind.append(timeLabel);
    const overdue=this.el("input");overdue.type="checkbox";overdue.checked=settings.include_overdue!==false;
    const overdueRow=this.el("label","person-choice");overdueRow.append(overdue,this.el("span",null,"Überfällige Aufgaben einbeziehen"));remind.append(overdueRow);
    const buttons=this.el("div","actions");
    buttons.append(this.button("✓ Erinnerungseinstellungen speichern",()=>this.request("reminder_settings_save",{enabled:enabled.checked,hour:Number(hour.value),include_overdue:overdue.checked}),"btn"));
    buttons.append(this.button("🔔 Test-Erinnerung",async()=>{try{const result=await this._hass.callWS({type:"bamlabs_family_hub/reminder_test"});this.error=result.sent?`Test-Benachrichtigung wurde in Home Assistant erstellt (${result.count} fällige Aufgaben). Öffne Home Assistant → Benachrichtigungen (Glocke). Dies ist keine Handy-Push-Nachricht.`:"Test konnte keine Benachrichtigung erstellen.";}catch(e){this.error=e.message||String(e);}this.render();},"btn secondary"));
    remind.append(buttons);intro.append(remind);
    const push=this.el("section","panel");
    const pushToggle=this.button("",()=>{this.pushSettingsOpen=!this.pushSettingsOpen;this.render();},"push-toggle");
    pushToggle.setAttribute("aria-expanded",String(this.pushSettingsOpen));
    pushToggle.setAttribute("aria-label",this.pushSettingsOpen?"Erinnerungen aufs Handy zuklappen":"Erinnerungen aufs Handy aufklappen");
    pushToggle.append(this.el("span",null,"📲 Erinnerungen aufs Handy"),this.el("span",null,this.pushSettingsOpen?"▲ Zuklappen":"▼ Aufklappen"));
    push.append(pushToggle);
    if(this.pushSettingsOpen){
    push.append(this.el("p","small","Nur mit der offiziellen Home-Assistant-Handy-App. Jeder Person ein Handy zuordnen; dann werden ausschließlich ihre eigenen fälligen Aufgaben geschickt. Standardmäßig ausgeschaltet. Wähle die Uhrzeit für jede Person. Automatische Nachrichten kommen nur bei offenen heute fälligen oder überfälligen Aufgaben; nach einem Neustart auch dann, wenn die Erinnerungszeit schon vorbei ist. Bei älteren Handy-Diensten öffnet das Tippen auf die Push-Nachricht direkt den Family Hub."));
    const ps=this.data.push_settings||{enabled:false,devices:{}};
    const pushEnabled=this.el("input");pushEnabled.type="checkbox";pushEnabled.checked=!!ps.enabled;
    const enableRow=this.el("label","person-choice");enableRow.append(pushEnabled,this.el("span",null,"Tägliche Handy-Erinnerungen aktivieren"));push.append(enableRow);
    if(!this.pushDevicesLoaded)push.append(this.el("p","small","Handy-Liste wird geladen …"));
    if(this.pushDevicesLoaded && !this.pushDevices.length)push.append(this.el("p","notice","Noch kein Handy gefunden. Installiere und verbinde die Home-Assistant-App auf dem jeweiligen Handy und erlaube Benachrichtigungen. Anschließend hier neu laden."));
    const deviceInputs={};
    const hourInputs={};
    const overdueInputs={};
    const people=this.el("div","push-person-list");
    for(const m of this.data.members){
      const person=this.el("section","push-person-card");
      person.style.setProperty("--person-accent",/^#[0-9a-fA-F]{6}$/.test(m.color||"")?m.color:"#6b90d6");
      const heading=this.el("div","push-person-heading");
      const avatar=this.el("span","push-person-avatar",(m.name||"?").slice(0,1).toUpperCase());
      heading.append(avatar,this.el("span",null,m.name));person.append(heading);
      const field=this.el("label","field");field.append(this.el("span","field-title",`Handy für ${m.name}`));
      const sel=this.el("select");const none=this.el("option",null,"Kein Handy ausgewählt");none.value="";sel.append(none);
      for(const dev of this.pushDevices){const opt=this.el("option",null,dev.name);opt.value=dev.id;sel.append(opt);}
      const configured=(ps.devices||{})[m.id]||"";
      if(configured && !this.pushDevices.some(d=>d.id===configured)){
        const missing=this.el("option",null,`Nicht mehr verfügbar: ${configured}`);missing.value=configured;sel.append(missing);
      }
      sel.value=configured;deviceInputs[m.id]=sel;field.append(sel);
      const timing=this.el("label","field");timing.append(this.el("span","field-title",`Erinnerungszeit für ${m.name}`));
      const time=this.el("select");
      for(let h=0;h<24;h++){const opt=this.el("option",null,`${String(h).padStart(2,"0")}:00 Uhr`);opt.value=String(h);time.append(opt);}
      time.value=String((ps.hours||{})[m.id]??settings.hour??8);
      timing.append(time);hourInputs[m.id]=time;
      const late=this.el("input");late.type="checkbox";late.checked=(ps.include_overdue||{})[m.id]??(settings.include_overdue!==false);
      overdueInputs[m.id]=late;
      const lateRow=this.el("label","person-choice");lateRow.append(late,this.el("span",null,`Auch überfällige Aufgaben für ${m.name} melden`));
      person.append(field,timing,lateRow);
      const line=this.el("div","push-person-actions");
      line.append(this.button(`🔔 Test an ${m.name}s Handy`,()=>this.testPush(m.id,sel.value),"btn secondary"));
      person.append(line);people.append(person);
    }
    push.append(people);
    const pushActions=this.el("div","actions");
    pushActions.append(this.button("✓ Handy-Zuordnung speichern",()=>this.request("push_settings_save",{enabled:pushEnabled.checked,
      devices:Object.fromEntries(Object.entries(deviceInputs).map(([k,v])=>[k,v.value])),
      hours:Object.fromEntries(Object.entries(hourInputs).map(([k,v])=>[k,Number(v.value)])),
      include_overdue:Object.fromEntries(Object.entries(overdueInputs).map(([k,v])=>[k,v.checked]))}),"btn"));
    pushActions.append(this.button("🔄 Handys suchen",()=>this.loadPushDevices(),"btn secondary"));
    pushActions.append(this.button("🔎 Erinnerungen prüfen",()=>this.diagnosePush(),"btn secondary"));
    push.append(pushActions);
    }
    intro.append(push);

    // Central notification preferences do not change the existing device assignments.
    const center=this.el("section","panel");
    center.append(this.button(this.notificationCenterOpen?"🔔 Benachrichtigungszentrale ▴ Zuklappen":"🔔 Benachrichtigungszentrale ▾ Aufklappen",()=>{this.notificationCenterOpen=!this.notificationCenterOpen;this.render();},"push-toggle"));
    if(this.notificationCenterOpen){
      center.append(this.el("p","small","Wähle für jedes Familienmitglied, welche Nachrichten aufs bereits zugeordnete Handy kommen dürfen. Aufgaben, Geburtstage und Dienstbeginn behalten ihre bisherigen Einstellungen. Neue Schultaschen- und Terminerinnerungen sind standardmäßig aus. Die Benachrichtigungsarten benötigen zusätzlich ihre jeweilige Aktivierung und ein zugeordnetes Handy."));
      const cfg=this.data.notification_center||{};
      const qRow=this.el("label","person-choice");const qOn=this.el("input");qOn.type="checkbox";qOn.checked=!!cfg.quiet_enabled;
      qRow.append(qOn,this.el("span",null,"🌙 Ruhezeit für Handy-Nachrichten aktivieren"));center.append(qRow);
      const qTimes=this.el("div","grid two");
      const makeHour=(title,val)=>{const field=this.el("label","field");field.append(this.el("span","field-title",title));const select=this.el("select");for(let h=0;h<24;h++){const opt=this.el("option",null,`${String(h).padStart(2,"0")}:00 Uhr`);opt.value=String(h);select.append(opt);}select.value=String(val);field.append(select);qTimes.append(field);return select;};
      const qStart=makeHour("Ab",cfg.quiet_start??21),qEnd=makeHour("Bis",cfg.quiet_end??7);
      center.append(qTimes);
      center.append(this.el("p","small","Während der Ruhezeit werden keine automatischen Handy-Erinnerungen gesendet. Terminerinnerungen können dadurch entfallen, wenn der Termin während der Ruhezeit beginnt. Testnachrichten kannst du weiterhin manuell versenden."));
      const categories={tasks:"✅ Offene Aufgaben",schoolbag:"🎒 Schultasche am Vorabend",events:"📅 Eigene Family-Hub-Termine",board:"📌 Pinnbrett-Mitteilungen",chat:"💬 Familienchat",pets:"🐾 Haustieraufgaben",documents:"📁 Dokumentenmappe",birthday:"🎂 Geburtstage (nur Eltern)",work:"💼 Dienstbeginn (nur Eltern)"};
      const checkboxes={};
      for(const m of this.data.members||[]){
        const panel=this.el("section","push-person-card");panel.style.setProperty("--person-accent",/^#[0-9a-fA-F]{6}$/.test(m.color||"")?m.color:"#6b90d6");
        panel.append(this.el("strong",null,`${m.avatar||"🙂"} ${m.name}`));
        const map={};for(const [id,title] of Object.entries(categories)){
          if((id==="birthday"||id==="work")&&m.role!=="parent")continue;
          const line=this.el("label","person-choice"),cb=this.el("input");cb.type="checkbox";
          cb.checked=(cfg.categories?.[m.id]?.[id])??(id==="tasks"||id==="birthday"||id==="work");
          line.append(cb,this.el("span",null,title));panel.append(line);map[id]=cb;
        }checkboxes[m.id]=map;center.append(panel);
      }
      center.append(this.button("✓ Benachrichtigungen speichern",()=>this.request("notification_center_save",{
        quiet_enabled:qOn.checked,quiet_start:Number(qStart.value),quiet_end:Number(qEnd.value),
        categories:Object.fromEntries(Object.entries(checkboxes).map(([mid, kinds])=>[mid,Object.fromEntries(Object.entries(kinds).map(([kind,cb])=>[kind,cb.checked]))]))
      }),"btn"));
    }
    intro.append(center);

    intro.append(this.el("h3",null,"📱 Familienkonten & Elternfreigabe"));
    intro.append(this.el("p","small","Elternprofil mit seinem bestehenden normalen HA-Konto verbinden und anschließend Elternzugang freigeben. Die Person erhält Zugriff auf die gemeinsamen Familiendaten und bereits ausgewählte Kalender, nicht auf Home-Assistant-Administratorfunktionen. Die Freigabe lässt sich jederzeit widerrufen."));
    intro.append(this.el("p","small","Jedes Kind bekommt einen persönlichen QR-Code. Der Code öffnet Family Hub auf dem Handy – ohne Passwort im QR-Code. Zur Anmeldung benötigt das Kind einmalig ein eigenes Home-Assistant-Konto ohne Administratorrechte."));
    intro.append(this.el("p","small","1. Unter Einstellungen → Personen → Benutzer ein eigenes normales Benutzerkonto für jedes Kind anlegen. 2. Hier das Konto mit dem Kind verbinden. 3. QR-Code mit dem Handy scannen und beim ersten Aufruf anmelden. Danach sieht das Kind nur seine zugewiesenen Aufgaben und Termine."));
    intro.append(this.button(this.childAccounts?"Benutzer neu laden":"Familienkonten anzeigen",()=>this.fetchChildAccounts(),"btn secondary"));
    intro.append(this.el("h3",null,"🖥️ Familientablet mit Kinderauswahl"));
    intro.append(this.el("p","small","Für das Küchentablet ein eigenes Home-Assistant-Konto ohne Administratorrechte anlegen. Nur dieses Konto zeigt die großen Kinderkacheln. Die Elternverwaltung bleibt geschützt und ist mit dem Tablet-Konto nicht zugänglich."));
    if(this.childAccounts) {
      const field=this.el("label","field"); field.append(this.el("span","field-title","Home-Assistant-Konto für das Familientablet"));
      const choice=this.el("select");const empty=this.el("option",null,"Nicht eingerichtet");empty.value="";choice.append(empty);
      for(const user of this.childAccounts.users) {
        if(Object.prototype.hasOwnProperty.call(this.childAccounts.assignments||{},user.id)) continue;
        const opt=this.el("option",null,user.name);opt.value=user.id;choice.append(opt);
      }
      choice.value=this.childAccounts.tablet_user_id||"";
      field.append(choice);intro.append(field);
      intro.append(this.button("💾 Tablet-Zugang speichern",()=>this.request("tablet_settings_save",{user_id:choice.value}),"btn"));
      intro.append(this.el("p","small","Danach am Tablet mit genau diesem Benutzer anmelden und den Family Hub öffnen. Beim Öffnen des Family Hub erscheint immer zuerst die Kinderauswahl. Über „Kind wechseln“ kommt man auch direkt zurück. Für Elternfunktionen ist eine separate Anmeldung mit einem freigegebenen Elternkonto oder Administrator-Konto erforderlich."));
    }
    page.append(intro);
    if(!this.childAccounts)return;
    const items=this.el("div","list");
    for(const m of this.data.members){
      const wrap=this.el("section","panel");
      const head=this.el("div","item");const dot=this.el("span","dot");dot.style.background=m.color;
      head.append(dot,this.el("strong",null,m.name));wrap.append(head);
      const label=this.el("label","field");label.append(this.el("span","field-title","Home-Assistant-Konto für dieses Familienmitglied"));
      const select=this.el("select");
      const empty=this.el("option",null,"Noch nicht verbunden");empty.value="";select.append(empty);
      this.childAccounts.users.filter(u=>u.id!==this.childAccounts.tablet_user_id).forEach(u=>{const opt=this.el("option",null,u.name);opt.value=u.id;select.append(opt);});
      const assigned=Object.entries(this.childAccounts.assignments).find(([,id])=>id===m.id)?.[0]||"";
      select.value=assigned;
      select.addEventListener("change",()=>this.assignChildAccount(m.id,select.value));label.append(select);wrap.append(label);
      if(m.role==="parent"){
        const granted=!!assigned && this.childAccounts.parent_access?.[assigned]===m.id;
        wrap.append(this.el("p","small",granted?"✅ Elternzugang aktiv – Familienverwaltung ohne HA-Administratorrechte.":"🔒 Elternzugang nicht freigegeben."));
        const action=this.button(granted?"Elternzugang widerrufen":"Elternzugang freigeben",()=>this.setParentAccess(m,assigned,!granted),"btn secondary");
        action.disabled=!assigned;wrap.append(action);
      }
      const buttons=this.el("div","actions");
      const qrButton=this.button("📷 QR-Code anzeigen",()=>this.showChildQr(m));qrButton.disabled=!assigned;buttons.append(qrButton);wrap.append(buttons);
      if(this.qrFor && this.qrFor.member===m.name){
        const picture=this.el("img");picture.src=this.qrFor.image;picture.alt=`QR-Code für ${m.name}`;
        picture.style.cssText="display:block;width:220px;max-width:100%;margin:16px auto;border-radius:12px;background:white;padding:12px";
        wrap.append(picture);
        wrap.append(this.el("p","small","Scannen und beim ersten Öffnen mit dem zugeordneten Home-Assistant-Konto anmelden."));
        const link=this.el("a",null,"Link zum Kinderzugang öffnen");link.href=this.qrFor.url;link.target="_blank";link.rel="noopener noreferrer";wrap.append(link);
      }
      items.append(wrap);
    }
    page.append(items);
  }
  pointBalance(memberId) {
    return (this.data.point_entries || []).filter(e => e.member_id === memberId).reduce((sum,e) => sum + Number(e.amount || 0), 0);
  }
  renderProSavings(page, child=false) {
    const members=this.data.members||[];
    const goals=this.data.pro_savings_goals||[];
    const requests=this.data.pro_goal_requests||[];
    const section=this.el("section","panel");
    section.append(this.cardTitle(child ? "🎁 Meine Wünsche" : "🎁 PRO · Wünsche & Sparziele"));
    section.append(this.el("p","small",child
      ? "Du entscheidest, wie viele freie Sterne du sparen möchtest. Mama oder Papa bestätigen deinen Wunsch. Deine übrigen Sterne bleiben für kleine Belohnungen frei."
      : "Kinder wählen selbst einen Sparbetrag. Eltern bestätigen ihn. Gesparte Sterne können nicht gleichzeitig für kleine Belohnungen ausgegeben werden."));
    for(const m of members){
      const goal=goals.find(g=>g.member_id===m.id);
      const pending=requests.find(r=>r.member_id===m.id);
      const balance=Math.max(0,this.pointBalance(m.id));
      const card=this.el("div","pro-goal-card");
      card.style.cssText="padding:16px;margin:12px 0;border-radius:14px;background:var(--card-background-color,rgba(128,128,128,.12));min-width:0;overflow-wrap:anywhere";
      card.style.borderLeft=`5px solid ${m.color||"#16a3a3"}`;
      card.append(this.el("strong",null,`${m.avatar||"🌟"} ${m.name}`));
      if(goal){
        card.append(this.el("h3",null,`${goal.emoji||"🎁"} ${goal.title}`));
        const target=Math.max(1,Number(goal.target)||1);
        const saved=Math.max(0,Number(goal.saved)||0);
        const remaining=Math.max(0,target-saved);
        const percent=Math.min(100,Math.round(saved/target*100));
        const bar=this.el("div","pro-goal-bar");
        bar.style.cssText="height:14px;border-radius:12px;background:rgba(128,128,128,.25);overflow:hidden;margin:12px 0";
        const fill=this.el("div","pro-goal-fill");fill.style.cssText=`background:#21a88b;height:100%;width:${percent}%`;bar.append(fill);
        card.append(bar,this.el("div",null,`⭐ ${saved} von ${target} Sternen gespart (${percent} %)`));
        const stats=this.el("div","pro-saving-stats");
        stats.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0";
        for(const [title,value] of [["⭐ Für kleine Belohnungen frei",balance],["🎁 Bis zum Wunsch fehlen",remaining]]){
          const tile=this.el("div",null);
          tile.style.cssText="padding:12px;border-radius:12px;background:var(--secondary-background-color,rgba(128,128,128,.13));min-width:0";
          tile.append(this.el("div","small",title),this.el("strong",null,String(value)));
          stats.append(tile);
        }
        card.append(stats);
        if(saved>=target)card.append(this.el("div","pro-goal-ready","🎉 Geschafft! Dein Wunsch ist vollständig angespart."));
        if(pending){
          card.append(this.el("p","notice",child
            ? `⏳ ${pending.amount} Sterne angefragt. Warte auf die Bestätigung deiner Eltern.`
            : `⏳ ${m.name} möchte ${pending.amount} Sterne für „${goal.title}“ sparen.`));
          if(!child){
            const actions=this.el("div","actions");
            actions.append(this.button("✅ Bestätigen",()=>this.request("pro_goal_request_decide",{request_id:pending.id,approve:true}),"btn"));
            actions.append(this.button("❌ Ablehnen",()=>this.request("pro_goal_request_decide",{request_id:pending.id,approve:false}),"btn secondary"));
            card.append(actions);
          }
        }
        if(child && remaining>0 && balance>0){
          const max=Math.min(balance,remaining);
          const form=this.el("form","formgrid");
          const amount=this.input("Wie viele Sterne möchtest du sparen?","number",String(Math.min(10,max)),"proWishAmount");
          const input=amount.querySelector("input");input.min="1";input.max=String(max);input.step="1";input.required=true;
          const options=this.el("div","actions");
          for(const [label,n] of [["⭐ 5",5],["⭐ 10",10],["⭐ Alle freien",max]]){
            if(n<=max)options.append(this.button(label,()=>{input.value=String(n);},"btn secondary"));
          }
          const submit=this.el("button","btn","🙋 Eltern um Bestätigung bitten");submit.type="submit";
          form.append(amount,options,submit);
          form.addEventListener("submit",e=>{
            e.preventDefault();const n=Number(input.value);
            if(!Number.isInteger(n)||n<1||n>max){this.error=`Bitte 1 bis ${max} Sterne auswählen.`;this.render();return;}
            this.request("pro_goal_request",{member_id:m.id,amount:n});
          });
          card.append(form);
          card.append(this.el("p","small",`Beispiel: Wenn du ${Math.min(20,max)} Sterne sparst, bleiben ${balance-Math.min(20,max)} Sterne für kleine Belohnungen frei.`));
        }
        if(!child){
          if(saved<target && balance>0){
            const deposit=this.el("form","formgrid");
            const amount=this.input("Direkt durch Eltern zurücklegen","number",String(Math.min(balance,remaining)),"proDepositAmount");
            amount.querySelector("input").min="1";amount.querySelector("input").max=String(Math.min(balance,remaining));amount.querySelector("input").required=true;
            const button=this.el("button","btn secondary","⭐ Direkt sparen");button.type="submit";
            deposit.append(amount,button);
            deposit.addEventListener("submit",e=>{e.preventDefault();this.request("pro_goal_deposit",{member_id:m.id,amount:Number(amount.querySelector("input").value)});});
            card.append(deposit);
          }
          if(saved>=target)card.append(this.button("🎁 Wunsch als erfüllt markieren",()=>{if(confirm(`Wunsch „${goal.title}“ für ${m.name} abschließen?`))this.request("pro_goal_complete",{member_id:m.id});},"btn"));
        }
      }else card.append(this.el("div","small",child?"Hier ist noch kein großer Wunsch eingetragen.":"Noch kein Wunsch hinterlegt."));
      if(!child){
        const form=this.el("form","formgrid");
        const title=this.input("Wunsch","text",goal?.title||"","proGoalTitle");title.querySelector("input").required=true;
        const target=this.input("Benötigte Sterne","number",String(goal?.target||100),"proGoalTarget");target.querySelector("input").min="1";target.querySelector("input").max="100000";
        const emoji=this.input("Symbol","text",goal?.emoji||"🎁","proGoalEmoji");emoji.querySelector("input").maxLength=8;
        const save=this.el("button","btn",goal?"Wunsch ändern":"Wunsch anlegen");save.type="submit";
        form.append(title,target,emoji,save);
        form.addEventListener("submit",e=>{e.preventDefault();this.request("pro_goal_save",{member_id:m.id,title:title.querySelector("input").value,target:Number(target.querySelector("input").value),emoji:emoji.querySelector("input").value});});
        card.append(form);
        if(goal)card.append(this.button("Wunsch entfernen (Sterne zurückgeben)",()=>{if(confirm(`Wunsch von ${m.name} entfernen und die gesparten Sterne zurückgeben?`))this.request("pro_goal_delete",{member_id:m.id});},"btn secondary"));
      }
      const history=(this.data.pro_goal_history||[]).filter(h=>h.member_id===m.id).slice().reverse().slice(0,5);
      if(history.length){
        const historyWrap=this.el("div","pro-goal-history");historyWrap.append(this.el("strong",null,"🎉 Erfüllte Wünsche"));
        for(const h of history)historyWrap.append(this.el("div","small",`${h.emoji||"🎁"} ${h.title} · ⭐ ${h.target} · ${new Date(h.at).toLocaleDateString("de-DE")}`));
        card.append(historyWrap);
      }
      section.append(card);
    }
    page.append(section);
  }
  renderProBadges(page, child=false) {
    const section=this.el("section","panel pro-badges-section");
    section.append(this.cardTitle(child ? "🏅 Meine Abzeichen" : "🏅 PRO · Abzeichen & Meilensteine"));
    section.append(this.el("p","small",child
      ? "Für kleine und große Erfolge bekommst du besondere Abzeichen. Du musst nicht schneller sein als andere!"
      : "Abzeichen sind freiwillig. Pro Kind einzeln einschalten oder ausschalten. Bereits verdiente Abzeichen bleiben gespeichert."));
    const rules=[
      ["tasks_5","✅","5 Aufgaben geschafft","tasks",5],
      ["tasks_10","✅","10 Aufgaben geschafft","tasks",10],
      ["tasks_25","🏆","25 Aufgaben geschafft","tasks",25],
      ["tasks_50","🏆","50 Aufgaben geschafft","tasks",50],
      ["routine_10","🌈","10 Routine-Schritte","routines",10],
      ["routine_25","🌈","25 Routine-Schritte","routines",25],
      ["stars_100","⭐","100 Sterne gesammelt","stars",100],
      ["wish_1","🎁","Erster Wunsch erfüllt","wishes",1]
    ];
    for (const m of this.data.members||[]) {
      const enabled=this.data.pro_badge_settings?.[m.id]===true;
      const card=this.el("div","pro-badge-person");
      card.style.setProperty("--badge-color",m.color||"#7d78df");
      card.append(this.el("h3",null,`${m.avatar||"🌟"} ${m.name}`));
      if(!child){
        const toggle=this.el("label","pro-badge-switch");
        const check=this.el("input");check.type="checkbox";check.checked=enabled;
        check.addEventListener("change",()=>this.request("pro_badge_settings_save",{member_id:m.id,enabled:check.checked}));
        toggle.append(check,this.el("span",null,"Erfolgsabzeichen für dieses Kind aktivieren"));
        card.append(toggle);
      }
      if(!enabled){card.append(this.el("p","small",child ? "Meine Abzeichen sind gerade ausgeschaltet." : "Ausgeschaltet – kein Abzeichen wird angezeigt."));section.append(card);continue;}
      const completed=(this.data.task_completions||[]).filter(e=>e.member_id===m.id).length;
      const routine=(this.data.routine_checks||[]).filter(e=>e.member_id===m.id).length;
      const earned=(this.data.point_entries||[]).filter(e=>e.member_id===m.id&&e.kind==="earned").reduce((s,e)=>s+Math.max(0,Number(e.amount||0)),0);
      const wishes=(this.data.pro_goal_history||[]).filter(e=>e.member_id===m.id).length;
      const metrics={tasks:completed,routines:routine,stars:earned,wishes};
      const awards=(this.data.pro_badge_awards||[]).filter(a=>a.member_id===m.id);
      const obtained=new Map(awards.map(a=>[a.badge_id,a]));
      const unlocked=awards.length;
      card.append(this.el("div","pro-badge-count",`🏅 ${unlocked} von ${rules.length} Abzeichen gesammelt`));
      const grid=this.el("div","pro-badge-grid");
      for(const [id,icon,label,kind,target] of rules){
        const award=obtained.get(id);
        const tile=this.el("div",`pro-badge-tile ${award?"is-unlocked":"is-locked"}`);
        const isNew=award?.at && (Date.now()-new Date(award.at).getTime())<20000;
        if(isNew)tile.classList.add("is-new");
        tile.append(this.el("div","pro-badge-icon",award?icon:"🔒"));
        tile.append(this.el("strong",null,label));
        tile.append(this.el("span","small",award
          ? `🎉 Verdient am ${new Date(award.at).toLocaleDateString("de-DE")}`
          : `${Math.min(metrics[kind],target)} / ${target} geschafft`));
        grid.append(tile);
      }
      card.append(grid);
      section.append(card);
    }
    page.append(section);
  }
  renderRewards(page, child=false) {
    const members = this.data.members || [];
    const rewards = this.data.rewards || [];
    const section = this.el("section","panel");
    section.append(this.cardTitle(child ? "⭐ Meine Sterne & Belohnungen" : "🏆 Punkte & Belohnungen"));
    section.append(this.el("p","small",child ? "Hier siehst du deine Sterne. Für erledigte Aufgaben bekommst du Punkte und kannst sie gegen schöne Belohnungen tauschen." : "Eltern vergeben Punkte bei Aufgaben und lösen Belohnungen ein. Selbst angelegte Kinderaufgaben bringen keine Punkte."));
    members.forEach(m => {
      const item = this.el("div","item");
      item.append(this.el("strong",null,m.name),this.el("span","chip",`⭐ ${this.pointBalance(m.id)} Punkte`));
      section.append(item);
    });
    if (rewards.length) {
      section.append(this.el("h3",null,"Belohnungen"));
      rewards.forEach(reward => {
        const item=this.el("div","item");
        const info=this.el("div","item-main");
        info.append(this.el("strong",null,reward.title),this.el("div","small",`⭐ ${reward.cost} Punkte`));
        item.append(info);
        if (!child) {
          const actions=this.el("div","actions");
          const picker=this.el("select");
          members.forEach(m => {const opt=this.el("option",null,m.name);opt.value=m.id;picker.append(opt);});
          actions.append(picker);
          actions.append(this.button("Einlösen",()=>{
            if (!picker.value) return;
            const name=members.find(m=>m.id===picker.value)?.name || "das Mitglied";
            if (confirm(`${reward.title} für ${name} einlösen (${reward.cost} Punkte)?`)) this.request("reward_redeem",{reward_id:reward.id,member_id:picker.value});
          },"btn secondary"));
          actions.append(this.button("×",()=>{if(confirm(`Belohnung „${reward.title}“ löschen?`)) this.request("reward_delete",{reward_id:reward.id});},"btn secondary danger"));
          item.append(actions);
        }
        section.append(item);
      });
    } else section.append(this.el("p","small","Noch keine Belohnungen angelegt."));
    if (!child) {
      const form=this.el("form","formgrid");
      const title=this.input("Neue Belohnung","text","","rewardTitle");title.querySelector("input").required=true;
      const cost=this.input("Benötigte Punkte","number","10","rewardCost");
      cost.querySelector("input").min="1";cost.querySelector("input").max="10000";cost.querySelector("input").required=true;
      const submit=this.el("button","btn","Belohnung hinzufügen");submit.type="submit";
      form.append(title,cost,submit);
      form.addEventListener("submit",e=>{e.preventDefault();this.request("reward_save",{title:title.querySelector("input").value,cost:Number(cost.querySelector("input").value)});});
      section.append(form);
    }
    page.append(section);
    if(this.data._pro_access?.kids_pro){
      this.renderProSavings(page,child);
      this.renderProBadges(page,child);
    }else if(!child){
      const pro=this.el("section","panel");
      pro.append(this.cardTitle("👑 Zusätzliche Kinder-PRO-Funktionen"));
      pro.append(this.el("p","small","🎁 Wünsche & Sparziele sowie 🏅 Erfolgsabzeichen sind optionale PRO-Erweiterungen. Deine normalen Sterne und Belohnungen funktionieren kostenlos weiter."));
      pro.append(this.el("p","small","Unter ⚙️ Einstellungen → Family Hub PRO kannst du deine Lizenz aktivieren oder den Status prüfen."));
      const old=(this.data.pro_savings_goals||[]).filter(g=>Number(g.saved||0)>0);
      if(old.length){
        pro.append(this.el("h3",null,"⭐ Bereits gesparte Sterne"));
        pro.append(this.el("p","small","Bestehende Sparziele bleiben gespeichert. Du kannst sie nach erneuter Lizenzaktivierung weiterverwenden oder die Sterne jetzt zurückbuchen."));
        for(const goal of old){
          const who=members.find(m=>m.id===goal.member_id)?.name||"Familienmitglied";
          const item=this.el("div","item");
          item.append(this.el("span",null,`${who}: ${goal.title} – ${goal.saved} Sterne reserviert`));
          item.append(this.button("⭐ Sterne zurückgeben",()=>{
            if(confirm(`Sparziel „${goal.title}“ auflösen und ${goal.saved} Sterne für ${who} zurückbuchen?`))this.request("pro_goal_delete",{member_id:goal.member_id});
          },"btn secondary"));
          pro.append(item);
        }
      }
      page.append(pro);
    }
  }
  renderLists(page, child=false) {
    const lists=(this.data.family_lists || []);
    const intro=this.el("section","panel");
    intro.append(this.cardTitle("🛒 Unsere Listen"));
    intro.append(this.el("p","small",child ? "Tippe auf ein Kästchen, wenn etwas erledigt oder eingepackt ist." : "Einkaufen, Packen und Checklisten – direkt im Family Hub. Funktioniert ohne Meal Planner."));
    if(!child) {
      const add=this.button(this.editList?"✕ Formular schließen":"➕ Neue Liste",()=>{this.editList=this.editList?null:{title:"",icon:"🛒",list_type:"shopping",member_ids:[]};this.render();});
      intro.append(add);
      if(this.editList){
        const f=this.el("form","formgrid");
        const name=this.input("Name der Liste","text",this.editList.title,"listTitle");name.querySelector("input").required=true;
        const typeField=this.el("label","field");typeField.append(this.el("span","field-title","Art der Liste"));
        const typeSel=this.el("select");[["shopping","🛒 Einkaufsliste"],["packing","🎒 Packliste"],["checklist","✅ Checkliste"]].forEach(([id,t])=>{const o=this.el("option",null,t);o.value=id;typeSel.append(o);});typeSel.value=this.editList.list_type;typeField.append(typeSel);
        const iconField=this.el("label","field");iconField.append(this.el("span","field-title","Symbol"));
        const ico=this.el("select");["🛒","🎒","🏖️","🏫","🧳","🏊","🎉","✅","🧸","🍎","🧼","🚗","🐶","⚽","🎨"].forEach(sym=>{const o=this.el("option",null,sym);o.value=sym;ico.append(o);});ico.value=this.editList.icon;iconField.append(ico);
        const assigned=this.el("fieldset","field full");assigned.append(this.el("legend","field-title","Für wen ist diese Liste sichtbar?"));
        assigned.append(this.el("p","small","Ohne Auswahl: nur für Eltern. Für gemeinsame Kinderlisten wähle die passenden Kinder aus."));
        const boxes=[];for(const m of this.data.members){const lab=this.el("label","person-choice");const cb=this.el("input");cb.type="checkbox";cb.checked=this.editList.member_ids.includes(m.id);cb.value=m.id;boxes.push(cb);lab.append(cb,this.el("span",null,m.name));assigned.append(lab);}
        const save=this.el("button","btn","✅ Liste speichern");save.type="submit";
        f.append(name,typeField,iconField,assigned,save);f.addEventListener("submit",e=>{e.preventDefault();this.request("list_save",{list_id:this.editList.id||"",title:name.querySelector("input").value,list_type:typeSel.value,icon:ico.value,member_ids:boxes.filter(c=>c.checked).map(c=>c.value)}).then(()=>{if(!this.error)this.editList=null;});});intro.append(f);
      }
    }
    page.append(intro);
    const grid=this.el("div","family-list-grid");
    const typeNames={shopping:"Einkaufen",packing:"Packen",checklist:"Checkliste"};
    for(const list of lists){
      const card=this.el("section","family-list-card");card.setAttribute("data-family-list-id",list.id);
      card.append(this.el("div","family-list-title",`${list.icon||"✅"} ${list.title}`));
      card.append(this.el("div","family-list-type",typeNames[list.list_type]||"Liste"));
      const items=list.items||[];const done=items.filter(i=>i.done).length;
      card.append(this.el("p","small",`${done} von ${items.length} geschafft`));
      const bar=this.el("div","family-list-progress");const fill=this.el("div");fill.style.width=`${items.length?Math.round(done/items.length*100):0}%`;bar.append(fill);card.append(bar);
      if(items.length===0)card.append(this.el("p","small","Noch keine Einträge."));
      for(const item of items){
        const row=this.el("label","family-list-row");const cb=this.el("input");cb.type="checkbox";cb.checked=!!item.done;cb.disabled=this.busy;cb.addEventListener("change",()=>this.request("list_item_toggle",{list_id:list.id,item_id:item.id}));
        const caption=this.el("span",item.done?"family-list-muted":null,`${item.icon||"✅"} ${item.title}`);row.append(cb,caption);
        if(!child){const del=this.button("×",()=>{if(confirm("Eintrag löschen?"))this.request("list_item_delete",{list_id:list.id,item_id:item.id});},"btn secondary danger");del.setAttribute("aria-label",`${item.title} löschen`);del.style.marginLeft="auto";row.append(del);}
        card.append(row);
      }
      if(!child){
        const form=this.el("form","actions");form.style.marginTop="12px";
        const inp=this.el("input");inp.type="text";inp.placeholder="Neuer Eintrag, z. B. Zahnbürste";inp.maxLength=100;inp.required=true;inp.style.flex="1";
        const sym=this.el("select");["✅","🛒","🎒","🍎","🧼","🧸","🏊","⚽","🎨","🚗"].forEach(icon=>{const opt=this.el("option",null,icon);opt.value=icon;sym.append(opt);});
        const add=this.el("button","btn","＋");add.type="submit";add.setAttribute("aria-label","Eintrag hinzufügen");
        form.append(sym,inp,add);form.addEventListener("submit",e=>{e.preventDefault();this.request("list_item_add",{list_id:list.id,title:inp.value,icon:sym.value});});card.append(form);
        const actions=this.el("div","family-list-actions");
        actions.append(this.button("✎ Bearbeiten",()=>{this.editList={...list,member_ids:[...list.member_ids]};this.render();},"btn secondary"));
        actions.append(this.button("🔄 Neu beginnen",()=>{if(confirm("Alle Häkchen dieser Liste zurücksetzen?"))this.request("list_reset",{list_id:list.id});},"btn secondary"));
        actions.append(this.button("🗑 Löschen",()=>{if(confirm(`Liste „${list.title}“ endgültig löschen?`))this.request("list_delete",{list_id:list.id});},"btn secondary danger"));card.append(actions);
      }
      grid.append(card);
    }
    if(!lists.length)page.append(this.el("section","panel",child?"Hier sind noch keine Listen für dich freigegeben.":"Noch keine Listen. Erstelle z. B. eine Einkaufsliste oder Packliste für den Schwimmbadbesuch."));
    else page.append(grid);
  }

  workForDate(memberId, date) {
    const iso=this.isoDate(date);
    const exceptions=(this.data.work_exceptions||[]).filter(x=>x.member_id===memberId&&x.date===iso);
    if(exceptions.length)return exceptions.slice().sort((a,b)=>(a.time||"").localeCompare(b.time||""));
    const leave=(this.data.events||[]).find(e=>e.vacation_kind==="leave"&&(e.members||[]).includes(memberId)&&e.start<=iso&&e.end>=iso);
    if(leave)return [{member_id:memberId,kind:"vacation",title:"Urlaub",time:"",end_time:"",vacation_event_id:leave.id}];
    return ((this.data.work_plan||[]).filter(x=>x.member_id===memberId&&Number(x.weekday)===(date.getDay()+6)%7)).slice().sort((a,b)=>(a.time||"").localeCompare(b.time||""));
  }
  workKindLabel(entry) {
    return entry.kind==="vacation"?"🏖️ Urlaub":entry.kind==="sick"?"🤒 Krankenstand":entry.kind==="free"?"🏡 Frei":`💼 ${entry.title}`;
  }
  renderWorkExceptions(section, people, child) {
    const h=this.el("h3",null,"📅 Wechselnde Dienste, Urlaub und freie Tage");section.append(h);
    section.append(this.el("p","small","Datumsbezogene Einträge ersetzen den regelmäßigen Dienstplan am betreffenden Tag. So kannst du jede Woche anders planen."));
    const d=this.el("div","actions");
    d.append(this.button("‹ Vorige Woche",()=>{this.workDateAnchor=this.addDays(this.workDateAnchor||new Date(),-7);this.render();},"btn secondary"));
    d.append(this.button("Diese Woche",()=>{this.workDateAnchor=new Date();this.render();},"btn secondary"));
    d.append(this.button("Nächste Woche ›",()=>{this.workDateAnchor=this.addDays(this.workDateAnchor||new Date(),7);this.render();},"btn secondary"));section.append(d);
    const monday=this.monday(this.workDateAnchor||new Date());
    section.append(this.el("p","small",`Woche: ${this.dateLabel(this.isoDate(monday))} – ${this.dateLabel(this.isoDate(this.addDays(monday,6)))}`));
    const grid=this.el("div","work-date-grid");
    for(let index=0;index<7;index++) {
      const date=this.addDays(monday,index),iso=this.isoDate(date);
      const card=this.el("div","work-date-card");card.append(this.el("strong",null,date.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"numeric"})));
      for(const member of people) {
        const rows=this.workForDate(member.id,date);
        if(!rows.length)continue;
        const label=this.el("div","work-date-person",member.name);label.style.borderLeft=`4px solid ${member.color||"#42b0a0"}`;card.append(label);
        rows.forEach(item=>{const line=this.el("div","work-date-row");line.append(this.el("span",null,`${this.workKindLabel(item)}${item.time?" · "+item.time+(item.end_time?"–"+item.end_time:""):""}`));
          if(!child && item.vacation_event_id){line.append(this.button("Zeitraum bearbeiten",()=>{const e=(this.data.events||[]).find(x=>x.id===item.vacation_event_id);if(e)this.openVacationEditor(e);},"btn secondary"));}
          if(!child && item.date){
            line.append(this.button("✏️",()=>{this.editWorkException={...item};this.render();},"btn secondary"));
            line.append(this.button("🗑️",()=>{if(confirm("Diese Tagesänderung löschen?"))this.request("work_exception_delete",{entry_id:item.id});},"btn secondary"));
          }card.append(line);});
      }
      if(!child)card.append(this.button("➕ Tagesänderung",()=>{this.editWorkException={date:iso,member_id:people[0]?.id||"",kind:"shift",title:"",time:"",end_time:""};this.render();},"btn secondary"));
      grid.append(card);
    }
    section.append(grid);
    if(child)return;
    const edit=this.editWorkException;
    if(edit) {
      const form=this.el("form","formgrid");form.append(this.el("h3",null,"📅 Tagesänderung eintragen"));
      const memberField=this.el("label","field");memberField.append(this.el("span","field-title","Familienmitglied"));
      const member=this.el("select");people.forEach(x=>{const option=this.el("option",null,x.name);option.value=x.id;member.append(option);});member.value=edit.member_id;member.disabled=!!edit.id;memberField.append(member);
      const date=this.input("Datum","date",edit.date||this.isoDate(new Date()),"date");date.querySelector("input").required=true;
      const kindField=this.el("label","field");kindField.append(this.el("span","field-title","Art"));
      const kind=this.el("select");[["shift","💼 Dienst"],["free","🏡 Frei"],["vacation","🏖️ Urlaub"],["sick","🤒 Krankenstand"]].forEach(([value,text])=>{const opt=this.el("option",null,text);opt.value=value;kind.append(opt);});kind.value=edit.kind||"shift";kindField.append(kind);
      const title=this.input("Dienstbezeichnung","text",edit.title||"","title");
      const start=this.input("Beginn","time",edit.time||"","time");const end=this.input("Ende","time",edit.end_time||"","end_time");
      const toggle=()=>{const show=kind.value==="shift";title.style.display=show?"":"none";start.style.display=show?"":"none";end.style.display=show?"":"none";title.querySelector("input").required=show;start.querySelector("input").required=show;end.querySelector("input").required=show;};kind.addEventListener("change",toggle);toggle();
      form.append(memberField,date,kindField,title,start,end);
      const save=this.el("button","btn","💾 Tagesänderung speichern");save.type="submit";form.append(save,this.button("Abbrechen",()=>{this.editWorkException=null;this.render();},"btn secondary"));
      form.addEventListener("submit",e=>{e.preventDefault();this.request("work_exception_save",{entry_id:edit.id||"",member_id:member.value,date:date.querySelector("input").value,kind:kind.value,title:title.querySelector("input").value,time:start.querySelector("input").value,end_time:end.querySelector("input").value}).then(()=>{if(!this.error){this.editWorkException=null;this.render();}});});
      section.append(form);
    }
    const alerts=this.data.work_alert||{enabled:false,minutes:30};
    const alertCard=this.el("section","panel");alertCard.append(this.el("h3",null,"🔔 Erinnerung vor Dienstbeginn"));
    alertCard.append(this.el("p","small","Optional. Verwendet das bereits bei Erinnerungen aufs Handy hinterlegte Gerät des Elternteils."));
    const checkbox=this.el("input");checkbox.type="checkbox";checkbox.checked=!!alerts.enabled;
    const label=this.el("label","field");label.append(checkbox,this.el("span",null," Dienst-Erinnerungen aktivieren"));alertCard.append(label);
    const minutes=this.el("select");[10,15,30,60].forEach(n=>{const opt=this.el("option",null,`${n} Minuten vorher`);opt.value=String(n);minutes.append(opt);});minutes.value=String(alerts.minutes||30);alertCard.append(minutes);
    alertCard.append(this.button("💾 Erinnerungen speichern",()=>this.request("work_alert_save",{enabled:checkbox.checked,minutes:Number(minutes.value)}),"btn"));section.append(alertCard);
  }

  renderWork(page, child=false) {
    const section=this.el("section","panel school-section");
    if(!child&&this.data.vacation_enabled)section.append(this.button("🏖️ Urlaubszeitraum eintragen",()=>this.openVacationEditor({vacation_kind:"leave",title:"Urlaub"}),"btn secondary"));
    section.append(this.cardTitle(child?"💼 Mein Dienstplan":"💼 Dienstplan der Eltern"));
    section.append(this.el("p","small",child?"Hier stehen deine Arbeitszeiten.":"Hier legst du den üblichen Wochenplan fest. Darunter kannst du für einzelne Tage abweichende Dienste, Urlaub und Krankenstand eintragen. Pro Tag sind auch mehrere Dienste möglich. Eine Endzeit vor der Startzeit bedeutet Nachtdienst über Mitternacht."));
    const days=["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
    const people=(this.data.members||[]).filter(m=>m.role==="parent");
    const entries=(this.data.work_plan||[]).slice().sort((a,b)=>Number(a.weekday)-Number(b.weekday)||(a.time||"").localeCompare(b.time||""));
    const currentDay=(new Date().getDay()+6)%7;
    for(const person of people){
      const group=this.el("section","school-person");
      const head=this.el("div","school-person-head");head.style.borderLeft=`7px solid ${person.color||"#41a89c"}`;
      head.append(this.el("span","school-avatar",person.avatar||"👤"),this.el("strong",null,person.name));group.append(head);
      const week=this.el("div","school-week work-week");
      for(let d=0;d<7;d++){
        const day=this.el("section",`school-day ${d===currentDay?"school-day-now":""}`);
        day.append(this.el("h3",null,`${d===currentDay?"☀️ Heute · ":""}${days[d]}`));
        const items=entries.filter(e=>e.member_id===person.id&&Number(e.weekday)===d);
        if(!items.length)day.append(this.el("div","small","Frei / kein Dienst eingetragen"));
        for(const item of items){
          const card=this.el("div","school-entry work-entry");card.append(this.el("span","school-entry-icon","💼"));
          const info=this.el("div","school-entry-info");info.append(this.el("strong",null,item.title));
          if(item.time)info.append(this.el("span","small",`${item.time}${item.end_time?" – "+item.end_time:""} Uhr${item.end_time&&item.end_time<item.time?" · Folgetag":""}`));
          card.append(info);
          if(!child){
            const workActions=this.el("div","work-entry-actions");
            const change=this.button("✏️",()=>{this.editWork={...item};this.workNewFor=null;this.render();},"btn secondary");change.title="Dienst bearbeiten";
            const remove=this.button("🗑️",()=>{if(confirm(`Dienst „${item.title}“ löschen?`))this.request("work_delete",{entry_id:item.id});},"btn secondary");remove.title="Dienst löschen";
            workActions.append(change,remove);card.append(workActions);
          }
          day.append(card);
        }
        if(!child)day.append(this.button("➕ Dienst",()=>{this.editWork=null;this.workNewFor=person.id;this.workNewDay=d;this.render();},"btn secondary"));
        week.append(day);
      }
      group.append(week);section.append(group);
    }
    if(!child){
      const edit=this.editWork, selected=edit?.member_id||this.workNewFor;
      if(selected&&people.some(m=>m.id===selected)){
        const person=people.find(m=>m.id===selected);
        const model=edit||{member_id:selected,weekday:this.workNewDay,title:"",time:"",end_time:""};
        section.append(this.el("h3",null,`${edit?"✏️ Dienst bearbeiten":"➕ Dienst hinzufügen"} · ${person.name}`));
        const form=this.el("form","formgrid");
        const dayLabel=this.el("label","field");dayLabel.append(this.el("span","field-title","Wochentag"));
        const day=this.el("select");days.forEach((name,i)=>{const o=this.el("option",null,name);o.value=String(i);day.append(o);});day.value=String(model.weekday);dayLabel.append(day);
        const title=this.input("Dienst / Tätigkeit (z. B. Frühdienst)","text",model.title,"title");title.querySelector("input").required=true;title.querySelector("input").maxLength=80;
        const start=this.input("Arbeitsbeginn","time",model.time||"","time");
        const end=this.input("Arbeitsende","time",model.end_time||"","end_time");
        const save=this.el("button","btn",edit?"💾 Änderungen speichern":"➕ Dienst speichern");save.type="submit";
        form.append(dayLabel,title,start,end,save,this.button("Abbrechen",()=>{this.editWork=null;this.workNewFor=null;this.render();},"btn secondary"));
        form.addEventListener("submit",e=>{e.preventDefault();this.request("work_save",{entry_id:model.id||"",member_id:selected,weekday:Number(day.value),title:title.querySelector("input").value,time:start.querySelector("input").value,end_time:end.querySelector("input").value}).then(()=>{if(!this.error){this.editWork=null;this.workNewFor=null;this.render();}});});
        section.append(form);
      }else section.append(this.el("p","small","Tippe beim gewünschten Elternteil auf ➕ Dienst."));
    }
    if(people.length)this.renderWorkExceptions(section,people,child);
    if(!people.length)section.append(this.el("div","empty",child?"Kein Dienstplan hinterlegt.":"Lege unter 👨‍👩‍👧 Familie zuerst ein Mitglied mit der Rolle Elternteil fest."));
    page.append(section);
  }

  schoolAbsenceFor(memberId, iso) {
    const manual=(this.data.school_absences||[]).find(a=>a.member_id===memberId && a.start<=iso && a.end>=iso);
    if(manual)return manual;
    const cfg=(this.data.school_holiday_settings||{})[memberId];
    if(!cfg?.enabled)return null;
    const cached=(this.data.school_holiday_cache||{})[`${cfg.country}:${cfg.region}`];
    return (cached?.entries||[]).filter(h=>(h.kind==="school"&&cfg.school!==false)||(h.kind==="public"&&cfg.public!==false))
      .filter(h=>h.start<=iso&&h.end>=iso)
      .map(h=>({kind:h.kind==="school"?"holiday":"free",note:h.name,start:h.start,end:h.end,automatic:true}))[0]||null;
  }
  schoolAbsenceText(a) {
    const labels={holiday:"🏖️ Ferien",illness:"🤒 Krank",free:"🏡 Schulfrei / Feiertag",other:"📌 Abwesend"};
    return `${labels[a.kind]||"📌 Abwesend"}${a.note?" · "+a.note:""}`;
  }
  schoolNowNext(memberId, now=new Date()) {
    const today=this.isoDate(now);
    const absence=this.schoolAbsenceFor(memberId,today);
    if(absence)return {absence};
    const weekday=(now.getDay()+6)%7;
    const lessons=(this.data.school_plan||[]).filter(e=>e.member_id===memberId&&Number(e.weekday)===weekday&&e.time).sort((a,b)=>a.time.localeCompare(b.time));
    const clock=`${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
    const current=lessons.find(e=>e.end_time&&e.time<=clock&&clock<e.end_time)||null;
    const next=lessons.find(e=>e.time>clock)||null;
    return {current,next,hasLessons:lessons.length>0};
  }

  renderAutoHolidays(section, people) {
    const wrap=this.el("details","school-absence-panel");
    wrap.open=!!this.autoHolidayOpen;
    wrap.addEventListener("toggle",()=>{this.autoHolidayOpen=wrap.open;});
    wrap.append(this.el("summary",null,"🌍 Schulferien & Feiertage automatisch · Österreich / Deutschland"));
    wrap.append(this.el("p","small","Freiwillig pro Kind. Wähle Land und Bundesland. Bei aktivierter Funktion werden verfügbare Ferien und Feiertage automatisch geladen und lokal gespeichert. Eigene schulfreie Tage bleiben erhalten und haben Vorrang."));
    const regions={AT:[["AT-1","Burgenland"],["AT-2","Kärnten"],["AT-3","Niederösterreich"],["AT-4","Oberösterreich"],["AT-5","Salzburg"],["AT-6","Steiermark"],["AT-7","Tirol"],["AT-8","Vorarlberg"],["AT-9","Wien"]],DE:[["DE-BW","Baden-Württemberg"],["DE-BY","Bayern"],["DE-BE","Berlin"],["DE-BB","Brandenburg"],["DE-HB","Bremen"],["DE-HH","Hamburg"],["DE-HE","Hessen"],["DE-MV","Mecklenburg-Vorpommern"],["DE-NI","Niedersachsen"],["DE-NW","Nordrhein-Westfalen"],["DE-RP","Rheinland-Pfalz"],["DE-SL","Saarland"],["DE-SN","Sachsen"],["DE-ST","Sachsen-Anhalt"],["DE-SH","Schleswig-Holstein"],["DE-TH","Thüringen"]]};
    const settings=this.data.school_holiday_settings||{};
    for(const person of people){
      const cfg=settings[person.id]||{enabled:false,country:"AT",region:"AT-4",school:true,public:true};
      const box=this.el("div","school-absence-row");box.style.display="block";box.style.borderLeft=`5px solid ${person.color||"#1d9caa"}`;
      box.append(this.el("strong",null,`${person.avatar||"🎒"} ${person.name}`));
      const form=this.el("form","formgrid");
      const addSelect=(name,values,selected)=>{const label=this.el("label","field");label.append(this.el("span","field-title",name));const sel=this.el("select");values.forEach(([v,t])=>{const o=this.el("option",null,t);o.value=v;sel.append(o);});sel.value=selected;label.append(sel);form.append(label);return sel;};
      const enabled=addSelect("Automatischer Kalender",[["off","Aus – nichts automatisch laden"],["on","Ein – Ferien und Feiertage anzeigen"]],cfg.enabled?"on":"off");
      const country=addSelect("Land",[["AT","🇦🇹 Österreich"],["DE","🇩🇪 Deutschland"]],cfg.country||"AT");
      const region=addSelect("Bundesland",regions[country.value],cfg.region||"AT-4");
      const updateRegions=()=>{const old=region.value;region.replaceChildren();regions[country.value].forEach(([v,t])=>{const o=this.el("option",null,t);o.value=v;region.append(o);});region.value=regions[country.value].some(([v])=>v===old)?old:regions[country.value][0][0];};
      country.addEventListener("change",updateRegions);
      const school=addSelect("Schulferien",[["yes","Anzeigen"],["no","Nicht anzeigen"]],cfg.school!==false?"yes":"no");
      const publicH=addSelect("Gesetzliche Feiertage",[["yes","Anzeigen"],["no","Nicht anzeigen"]],cfg.public!==false?"yes":"no");
      const submit=this.el("button","btn","💾 Ferien-Einstellungen speichern");submit.type="submit";form.append(submit);
      form.addEventListener("submit",e=>{e.preventDefault();this.request("school_holiday_save",{member_id:person.id,enabled:enabled.value==="on",country:country.value,region:region.value,school:school.value==="yes",public:publicH.value==="yes"}).then(()=>{this.autoHolidayOpen=true;});});
      box.append(form);
      if(cfg.enabled){
        const cached=(this.data.school_holiday_cache||{})[`${cfg.country}:${cfg.region}`];
        const status=!cached?"⏳ Noch keine Daten geladen (bitte kurz warten und aktualisieren).":`📅 Letzter Abruf: ${cached.updated||"unbekannt"} · ${(cached.entries||[]).length} Termine${cached.status==="partial"?" · Teilweise geladen":""}`;
        box.append(this.el("div","small",status));
        if(cached?.entries?.length){const future=cached.entries.filter(x=>x.end>=this.isoDate(new Date())).slice().sort((a,b)=>a.start.localeCompare(b.start)).slice(0,4);for(const h of future)box.append(this.el("div","small",`${h.kind==="school"?"🏖️":"📅"} ${h.name}: ${h.start}${h.end!==h.start?" bis "+h.end:""}`));}
      }
      wrap.append(box);
    }
    const actions=this.el("div","actions");actions.append(this.button("🔄 Ferientermine neu laden",()=>this.request("school_holiday_refresh",{}).then(()=>{this.autoHolidayOpen=true;}),"btn secondary"));wrap.append(actions);
    wrap.append(this.el("p","small","Quelle: OpenHolidays API (Open Data). Internetzugang beim Abruf erforderlich. Schulautonome Tage, einzelne Schultypen und regionale Ausnahmen bitte bei den manuellen Abwesenheiten prüfen und ergänzen."));
    section.append(wrap);
  }

  renderSchoolAbsences(section,people) {
    const area=this.el("div","school-absence-panel");
    const toggle=this.button(`${this.schoolAbsenceOpen?"▾":"▸"} 🏖️ Ferien, Feiertage & Abwesenheiten`,()=>{this.schoolAbsenceOpen=!this.schoolAbsenceOpen;this.render();},"btn secondary");
    area.append(toggle);
    if(!this.schoolAbsenceOpen){section.append(area);return;}
    area.append(this.el("p","small","Gilt nur für das ausgewählte Kind. Der normale Wochenplan bleibt gespeichert und wird an diesen Tagen ausgeblendet."));
    const rows=(this.data.school_absences||[]).slice().sort((a,b)=>a.start.localeCompare(b.start));
    for(const a of rows){
      const member=people.find(p=>p.id===a.member_id);
      if(!member)continue;
      const item=this.el("div","school-absence-row");
      item.append(this.el("span",null,`${member.avatar||"👤"} ${member.name}: ${this.schoolAbsenceText(a)} · ${a.start}${a.end!==a.start?" bis "+a.end:""}`));
      item.append(this.button("✏️",()=>{this.editSchoolAbsence={...a};this.render();},"btn secondary"));
      item.append(this.button("🗑️",()=>{if(confirm("Abwesenheit löschen?"))this.request("school_absence_delete",{entry_id:a.id});},"btn secondary"));
      area.append(item);
    }
    const model=this.editSchoolAbsence||{member_id:people[0]?.id||"",kind:"holiday",start:this.isoDate(new Date()),end:this.isoDate(new Date()),note:""};
    const form=this.el("form","formgrid");
    const selectField=(label,options,value)=>{
      const field=this.el("label","field");field.append(this.el("span","field-title",label));
      const select=this.el("select");for(const [v,t] of options){const option=this.el("option",null,t);option.value=v;select.append(option);}select.value=value;field.append(select);return [field,select];
    };
    const [personField,person]=selectField("Kind",people.map(p=>[p.id,p.name]),model.member_id);
    const [kindField,kind]=selectField("Art",[["holiday","🏖️ Ferien"],["free","🏡 Feiertag / Schulfrei"],["illness","🤒 Krank"],["other","📌 Sonstige Abwesenheit"]],model.kind);
    const start=this.input("Von", "date", model.start,"start");
    const end=this.input("Bis (einschließlich)", "date",model.end,"end");
    const note=this.input("Hinweis (optional)","text",model.note||"","note");
    const submit=this.el("button","btn",model.id?"💾 Änderung speichern":"➕ Abwesenheit eintragen");submit.type="submit";
    form.append(personField,kindField,start,end,note,submit);
    if(model.id)form.append(this.button("Abbrechen",()=>{this.editSchoolAbsence=null;this.render();},"btn secondary"));
    form.addEventListener("submit",event=>{
      event.preventDefault();
      this.request("school_absence_save",{entry_id:model.id||"",member_id:person.value,kind:kind.value,start:start.querySelector("input").value,end:end.querySelector("input").value,note:note.querySelector("input").value}).then(()=>{if(!this.error)this.editSchoolAbsence=null;});
    });
    area.append(form);section.append(area);
  }
  packSettings(memberId) {
    return this.data.school_pack_settings?.[memberId] || {enabled:false,subjects:{}};
  }
  packItemsFor(memberId,iso){
    if(this.schoolAbsenceFor(memberId,iso))return [];
    const settings=this.packSettings(memberId);
    if(!settings.enabled)return [];
    const weekday=(new Date(iso+"T12:00:00").getDay()+6)%7;
    const lessons=(this.data.school_plan||[]).filter(x=>x.member_id===memberId&&Number(x.weekday)===weekday);
    const seen=new Set(),results=[];
    for(const lesson of lessons){
      const subject=(lesson.title||"").trim().toLocaleLowerCase("de");
      for(const name of settings.subjects?.[subject]||[]){
        const key=subject+"|"+name.toLocaleLowerCase("de");
        if(!seen.has(key)){seen.add(key);results.push({key,name,subject:lesson.title});}
      }
    }
    return results;
  }
  renderPackSettings(group,person,mine){
    const settings=this.packSettings(person.id), box=this.el("div","school-pack-settings");
    const open=!!this.packOpenFor[person.id];
    box.append(this.button(`${open?"▾":"▸"} 🎒 Schultaschen-Packliste ${settings.enabled?"(aktiv)":"(aus)"}`,()=>{this.packOpenFor[person.id]=!open;this.render();},"btn secondary"));
    if(!open){group.append(box);return;}
    const toggle=this.el("label","school-pack-switch");
    const cb=this.el("input");cb.type="checkbox";cb.checked=!!settings.enabled;cb.disabled=this.busy;
    cb.addEventListener("change",()=>this.request("school_pack_config_save",{member_id:person.id,enabled:cb.checked,subject:"",items:[]}));
    toggle.append(cb,this.el("strong",null,"Packliste für "+person.name+" aktivieren"));box.append(toggle);
    box.append(this.el("p","small","Optional: Nur bei aktiviertem Häkchen erscheint die Packliste im Kinderkonto. Die Liste wird aus dem Stundenplan für morgen erstellt. An schulfreien Tagen wird nichts angezeigt."));
    const subjectNames=[...new Set(mine.map(s=>(s.title||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"de"));
    if(!subjectNames.length)box.append(this.el("div","small","Trage zuerst Unterrichtsfächer im Stundenplan ein."));
    for(const subject of subjectNames){
      const key=subject.toLocaleLowerCase("de"), saved=settings.subjects?.[key]||[];
      const row=this.el("form","school-pack-subject");
      const label=this.el("label","field");label.append(this.el("span","field-title",`📚 ${subject} – Was muss in die Tasche?`));
      const input=this.el("input");input.type="text";input.value=saved.join(", ");input.placeholder="z. B. Turnsachen, Trinkflasche";input.maxLength=2000;label.append(input);
      const save=this.el("button","btn secondary","💾 Speichern");save.type="submit";
      row.append(label,save);
      row.addEventListener("submit",ev=>{ev.preventDefault();const items=input.value.split(",").map(s=>s.trim()).filter(Boolean);this.request("school_pack_config_save",{member_id:person.id,enabled:!!this.packSettings(person.id).enabled,subject,items});});
      box.append(row);
    }
    group.append(box);
  }
  renderSchoolPack(page){
    const me=this.data.members?.[0];if(!me)return;
    const settings=this.packSettings(me.id);if(!settings.enabled)return;
    const target=this.packDay==="today"?new Date():this.addDays(new Date(),1);
    const iso=this.isoDate(target),absent=this.schoolAbsenceFor(me.id,iso);
    const items=this.packItemsFor(me.id,iso),done=new Set((this.data.school_pack_checks||[]).filter(c=>c.member_id===me.id&&c.date===iso).map(c=>c.key));
    const section=this.el("section","panel school-pack-child");
    section.style.setProperty("--kid-color",me.color||"#3b82f6");
    section.append(this.cardTitle("🎒 Meine Schultasche"));
    section.append(this.el("p","small","Schau nach, was du für die Schule brauchst. Tippe auf ein Kästchen, wenn es eingepackt ist."));
    const controls=this.el("div","school-pack-days");
    for(const [day,label] of [["today","Heute"],["tomorrow","Morgen"]])controls.append(this.button(label,()=>{this.packDay=day;this.render();},`btn ${this.packDay===day?"":"secondary"}`));
    section.append(controls);
    section.append(this.el("h3",null,target.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"long"})));
    if(absent)section.append(this.el("div","school-absence-badge",this.schoolAbsenceText(absent)+" – keine Schultasche nötig."));
    else if(!items.length)section.append(this.el("div","kid-week-empty","🎈 Für diesen Tag sind keine Sachen hinterlegt."));
    else {
      section.append(this.el("div","school-pack-progress",`${items.filter(i=>done.has(i.key)).length} von ${items.length} eingepackt`));
      for(const item of items){
        const row=this.el("label",`school-pack-item ${done.has(item.key)?"done":""}`);
        const cb=this.el("input");cb.type="checkbox";cb.checked=done.has(item.key);cb.disabled=this.busy;
        cb.setAttribute("aria-label",`${item.name} einpacken`);
        cb.addEventListener("change",()=>this.request("school_pack_toggle",{date:iso,key:item.key}));
        const text=this.el("span");text.append(this.el("strong",null,item.name),this.el("small",null,`Für ${item.subject}`));
        row.append(cb,text);section.append(row);
      }
      if(items.every(i=>done.has(i.key)))section.append(this.el("div","school-pack-finished","🎉 Super! Deine Schultasche ist fertig!"));
    }
    page.append(section);
  }

  learningKindLabel(kind) {
    return {homework:"Hausaufgabe",test:"Test",exam:"Schularbeit",study:"Lernübung"}[kind]||"Lernaufgabe";
  }
  learningLabel(t) {
    return [this.learningKindLabel(t.learning_kind),t.learning_subject,
      t.learning_time?t.learning_time+" Uhr":"",t.learning_minutes?t.learning_minutes+" Min. geplant":""].filter(Boolean).join(" · ");
  }
  learningData(now=new Date()) {
    const day=this.cockpitDate(now).day,today=this.isoDate(day),monday=this.monday(day),from=this.isoDate(monday),until=this.isoDate(this.addDays(monday,6));
    const child=this.data._role==="child",mid=this.data._member_id;
    const people=(this.data.members||[]).filter(m=>m.role!=="parent"&&(!child||m.id===mid));
    const tasks=(this.data.tasks||[]).filter(t=>t.learning_kind).slice().sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999")||(a.learning_time||"").localeCompare(b.learning_time||""));
    const history=(this.data.task_completions||[]).filter(e=>e.learning_kind&&e.date>=from&&e.date<=today);
    return {today,from,until,people:people.map(member=>{
      const mine=tasks.filter(t=>(t.assignees||[]).includes(member.id));
      const done=t=>child?!!t.done:this.completedFor(t,member.id);
      const open=mine.filter(t=>!done(t)),week=mine.filter(t=>t.due>=from&&t.due<=until);
      const completed=history.filter(e=>e.member_id===member.id);
      const subjects=new Map();
      for(const e of completed){const key=e.learning_subject||"Allgemein";const a=subjects.get(key)||{count:0,minutes:0};
        a.count++;a.minutes+=Number(e.learning_minutes)||0;subjects.set(key,a);}
      return {member,open,overdue:open.filter(t=>t.due&&t.due<today),todayTasks:open.filter(t=>t.due===today),
        exams:open.filter(t=>["exam","test"].includes(t.learning_kind)),weekCount:week.length,weekDone:week.filter(done).length,
        completed:completed.length,minutes:completed.reduce((sum,e)=>sum+(Number(e.learning_minutes)||0),0),
        subjects:[...subjects.entries()],recent:mine.filter(done).sort((a,b)=>(b.due||"").localeCompare(a.due||"")).slice(0,8)};
    })};
  }
  openLearningEditor(model={}) {
    const children=(this.data.members||[]).filter(m=>m.role!=="parent");
    const isChild=this.data._role==="child";
    this.tab="school";
    this.editLearning={title:"",description:"",due:this.isoDate(this.cockpitDate(new Date()).day),priority:"normal",repeat:"none",points:0,
      assignees:[isChild?this.data._member_id:(this.learningFilter||children[0]?.id)].filter(Boolean),
      learning_kind:"homework",learning_subject:"",learning_minutes:0,learning_time:"",...model};
    this.render();
    this.shadowRoot?.querySelector(".learning-editor")?.scrollIntoView?.({block:"start",behavior:"smooth"});
  }
  renderLearningEditor(card,people,child) {
    const model=this.editLearning;
    if(!model || (child&&(model.id||model.assignees?.[0]!==this.data._member_id)))return;
    const f=this.el("form","formgrid learning-editor");
    f.append(this.el("h3","full",model.id?"Lernaufgabe bearbeiten":"Neue Lernaufgabe"));
    const title=this.input("Aufgabe / Thema","text",model.title,"title");title.querySelector("input").required=true;
    const subject=this.input("Fach","text",model.learning_subject,"subject");subject.querySelector("input").required=true;subject.querySelector("input").maxLength=80;
    const kindField=this.el("label","field");kindField.append(this.el("span","field-title","Art"));
    const kind=this.el("select");
    for(const key of ["homework","test","exam","study"]){const o=this.el("option",null,this.learningKindLabel(key));o.value=key;kind.append(o);}
    kind.value=model.learning_kind;kindField.append(kind);
    const date=this.input("Fällig am / Termin","date",model.due,"due");date.querySelector("input").required=true;
    const time=this.input("Geplante Uhrzeit (optional)","time",model.learning_time,"time");time.querySelector("input").step="60";
    const mins=this.input("Geplante Dauer (Minuten)","number",String(model.learning_minutes||0),"minutes");
    mins.querySelector("input").min="0";mins.querySelector("input").max="480";mins.querySelector("input").step="1";
    const desc=this.el("label","field full");desc.append(this.el("span","field-title","Beschreibung / Lernstoff (optional)"));
    const ta=this.el("textarea");ta.value=model.description||"";ta.maxLength=1500;desc.append(ta);
    const memberField=this.el("label","field");memberField.append(this.el("span","field-title","Kind"));
    const member=this.el("select");member.required=true;
    for(const m of people){const o=this.el("option",null,m.name);o.value=m.id;member.append(o);}
    member.value=model.assignees?.[0]||people[0]?.id||"";
    if(model.done&&model.id)member.disabled=true;
    memberField.append(member);
    const points=this.input("Sterne (0–100)","number",String(model.points||0),"points");points.querySelector("input").min="0";points.querySelector("input").max="100";points.querySelector("input").disabled=!!model.done;
    const recurrence=this.el("label","field");recurrence.append(this.el("span","field-title","Lernübung wiederholen"));
    const repeat=this.el("select");for(const [v,l] of [["none","Einmalig"],["daily","Täglich"],["weekly","Wöchentlich"],["biweekly","Alle 2 Wochen"],["monthly","Monatlich"],["yearly","Jährlich"]]){
      const o=this.el("option",null,l);o.value=v;repeat.append(o);}
    repeat.value=model.repeat||"none";repeat.disabled=!!model.next_task_id;recurrence.append(repeat);
    const sync=()=>{recurrence.style.display=kind.value==="study"&&!child?"":"none";if(kind.value!=="study")repeat.value="none";};
    kind.addEventListener("change",sync);sync();
    f.append(title,subject,kindField,date,time,mins,desc);
    if(!child){f.append(memberField,points,recurrence);if(model.done)f.append(this.el("p","small full","Bereits gutgeschriebene Sterne bleiben unverändert."));}
    else f.append(this.el("p","small full","Du kannst eigene Aufgaben eintragen. Sterne legen deine Eltern fest."));
    f.append(this.el("p","small full","Die Uhrzeit dient der Planung. Fällige Einträge nutzen die vorhandenen Aufgaben-Erinnerungen zur eingestellten Erinnerungszeit."));
    const actions=this.el("div","actions full"),save=this.el("button","btn","Speichern");save.type="submit";save.disabled=this.busy;
    actions.append(save,this.button("Abbrechen",()=>{this.editLearning=null;this.render();},"btn secondary"));f.append(actions);
    f.addEventListener("submit",e=>{
      e.preventDefault();
      const fields={title:title.querySelector("input").value,description:ta.value,due:date.querySelector("input").value,
        learning_kind:kind.value,learning_subject:subject.querySelector("input").value,
        learning_minutes:Number(mins.querySelector("input").value),learning_time:time.querySelector("input").value};
      const payload=child?fields:{...fields,task_id:model.id||"",priority:model.priority||"normal",icon:model.icon||"📚",
        assignees:[member.value],repeat:kind.value==="study"?repeat.value:"none",points:Number(points.querySelector("input").value)};
      this.editLearning={...model,...payload};this.request(child?"learning_self_add":"task_save",payload);
    });
    card.append(f);
  }
  renderLearning(page,child=false) {
    const role=this.data._role, manager=["admin","parent"].includes(role);
    if(!manager&&!(child&&role==="child"&&this.data.members?.[0]?.role!=="parent"))return;
    const enabled=!!this.data.learning_enabled;
    if(!enabled&&!manager)return;
    const card=this.el("section","panel");card.append(this.cardTitle(child?"📚 Mein Lernen":"📚 Hausaufgaben & Lernmanager"));
    if(!enabled){
      card.append(this.el("p","small","Optionaler Lernplan für Hausaufgaben, Tests, Schularbeiten und Lernübungen."));
      card.append(this.button("Lernmanager aktivieren",()=>this.request("learning_settings_save",{enabled:true})));
      // Existing entries can still be corrected from the regular task list.
      if(this.editLearning?.id)this.renderLearningEditor(card,(this.data.members||[]).filter(m=>m.role!=="parent"),false);
      page.append(card);return;
    }
    const d=this.learningData(),people=d.people.map(x=>x.member);
    const actions=this.el("div","actions");
    if(people.length)actions.append(this.button(child?"+ Eigene Lernaufgabe":"+ Lernaufgabe",()=>this.openLearningEditor()));
    if(manager)actions.append(this.button("Lernmanager ausblenden",()=>{if(confirm("Lernmanager ausblenden? Vorhandene Aufgaben, Punkte und Erinnerungen bleiben aktiv."))this.request("learning_settings_save",{enabled:false});},"btn secondary"));
    card.append(actions);
    if(!people.length){card.append(this.el("div","empty","Bitte zuerst ein Kinderprofil anlegen."));page.append(card);return;}
    if(manager){
      const field=this.el("label","field");field.append(this.el("span","field-title","Ansicht für"));
      const filter=this.el("select"),all=this.el("option",null,"Alle Kinder");all.value="";filter.append(all);
      for(const p of people){const o=this.el("option",null,p.name);o.value=p.id;filter.append(o);}
      if(this.learningFilter&&!people.some(p=>p.id===this.learningFilter))this.learningFilter="";
      filter.value=this.learningFilter||"";filter.addEventListener("change",()=>{this.learningFilter=filter.value;this.render();});field.append(filter);card.append(field);
    }
    this.renderLearningEditor(card,people,child);
    for(const x of d.people.filter(x=>child||!this.learningFilter||x.member.id===this.learningFilter)){
      const group=this.el("section","school-person");
      const heading=this.el("h3",null,child?"Deine Lernübersicht":x.member.name);heading.style.borderLeft="5px solid "+(x.member.color||"#41a89c");heading.style.paddingLeft="10px";group.append(heading);
      const summary=this.el("div","chips");
      for(const [label,n] of [["Heute",x.todayTasks.length],["Überfällig",x.overdue.length],["Offen",x.open.length],["Tests & Schularbeiten",x.exams.length]])summary.append(this.el("span","chip",label+": "+n));
      group.append(summary);
      const week=this.el("div","school-live-info");
      week.append(this.el("strong",null,"Diese Woche: "+x.weekDone+" von "+x.weekCount+" fälligen Lernaufgaben erledigt"));
      const progress=this.el("progress");progress.max=Math.max(x.weekCount,1);progress.value=x.weekDone;progress.style.width="100%";progress.setAttribute("aria-label","Fortschritt fälliger Lernaufgaben");week.append(progress);
      week.append(this.el("span","small",x.completed+" Abschlüsse · "+x.minutes+" geplante Minuten erledigt (keine gemessene Lernzeit)"));group.append(week);
      if(x.subjects.length){const chips=this.el("div","chips");for(const [subject,stats] of x.subjects)chips.append(this.el("span","chip",subject+": "+stats.count+" erledigt · "+stats.minutes+" Min. geplant"));group.append(chips);}
      group.append(this.el("h4",null,"Offene Lernaufgaben"));
      if(!x.open.length)group.append(this.el("div","empty",child?"Super, alles erledigt!":"Keine offenen Lernaufgaben."));
      for(const t of x.open)group.append(child?this.childTaskRow(t,d.today):this.taskRow(t));
      const recent=this.el("details");recent.append(this.el("summary",null,"Zuletzt erledigte Einträge ("+x.recent.length+")"));
      if(!x.recent.length)recent.append(this.el("div","small","Noch keine erledigten Einträge."));
      for(const t of x.recent)recent.append(child?this.childTaskRow(t,d.today):this.taskRow(t));
      group.append(recent);card.append(group);
    }
    if(manager)card.append(this.el("p","small","Lernübungen können wiederholt werden. Die Folgeaufgabe entsteht nach Abschluss. Bei Schularbeiten und Tests wird nur der Termin als Aufgabe vermerkt."));
    page.append(card);
  }
  renderSchool(page, child=false) {
    this.renderLearning(page,child);
    const section=this.el("section","panel school-section");
    if(!child&&this.data.vacation_enabled)section.append(this.button("🏖️ Urlaub & Ferien",()=>{this.tab="calendar";this.render();},"btn secondary"));
    section.append(this.cardTitle(child ? "🎒 Mein Wochenplan" : "🎒 Schule & Kindergarten"));
    section.append(this.el("p","small",child ? "Hier siehst du deine Tage, Unterrichtsstunden und Pausen." : "Wähle für jedes Kind Kindergarten (ein Eintrag pro Tag) oder Stundenplan (beliebig viele Stunden mit Fach und Uhrzeit). Bestehende Einträge bleiben beim Wechsel erhalten."));
    const days=["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
    const entries=(this.data.school_plan||[]).slice().sort((a,b)=>Number(a.weekday)-Number(b.weekday)||(a.time||"").localeCompare(b.time||"")||(a.title||"").localeCompare(b.title||""));
    const currentDay=(new Date().getDay()+6)%7;
    const people=(this.data.members||[]).filter(m=>m.role!=="parent");
    if(!child && people.length){this.renderAutoHolidays(section,people);this.renderSchoolAbsences(section,people);}
    for(const person of people){
      const mine=entries.filter(x=>x.member_id===person.id);
      const savedMode=(this.data.school_modes||{})[person.id];
      const mode=savedMode||([0,1,2,3,4,5,6].some(d=>mine.filter(x=>Number(x.weekday)===d).length>1)?"school":"kindergarten");
      const group=this.el("section","school-person");
      const header=this.el("div","school-person-head");header.style.borderLeft=`7px solid ${person.color||"#41a89c"}`;
      const avatar=this.el("span","school-avatar",person.name.slice(0,1).toUpperCase());avatar.style.background=person.color||"#41a89c";
      header.append(avatar,this.el("strong",null,person.name));group.append(header);
      if(!child){
        const choose=this.el("label","field");choose.append(this.el("span","field-title","Plan für "+person.name));
        const modeSel=this.el("select");
        for(const [value,name] of [["kindergarten","🧸 Kindergarten · 1 Eintrag pro Tag"],["school","📚 Stundenplan · mehrere Stunden pro Tag"]]){
          const o=this.el("option",null,name);o.value=value;modeSel.append(o);
        }
        modeSel.value=mode;
        modeSel.addEventListener("change",()=>this.request("school_mode_save",{member_id:person.id,mode:modeSel.value}).then(()=>{this.editSchool=null;}));
        choose.append(modeSel);group.append(choose);
      } else group.append(this.el("p","small",mode==="school"?"📚 Mein Stundenplan":"🧸 Mein Kindergartenplan"));
      if(!child && mode==="school") {
        const archive=this.el("details","school-year-archive");
        const active=(this.data.school_year_active||{})[person.id]||"Bisheriger Stundenplan";
        archive.append(this.el("summary",null,`📚 Schuljahre verwalten · Aktuell: ${active}`));
        archive.append(this.el("p","small","Beim Start eines neuen Schuljahrs wird der bisherige Stundenplan archiviert. Der neue Plan übernimmt die Fächer als Vorlage – du musst nur Änderungen eintragen."));
        const row=this.el("div","actions");
        const next=this.input("Neues Schuljahr (z. B. 2027/28)","text","","new-school-year");
        next.querySelector("input").maxLength=32;
        row.append(next,this.button("📚 Neues Schuljahr starten",()=>{
          const label=next.querySelector("input").value.trim();
          if(!label)return alert("Bitte das neue Schuljahr eingeben.");
          if(confirm(`Stundenplan von ${person.name} als „${active}“ archivieren und „${label}“ beginnen?`))
            this.request("school_year_start",{member_id:person.id,new_label:label});
        },"btn secondary"));archive.append(row);
        const old=(this.data.school_years||[]).filter(y=>y.member_id===person.id).slice().reverse();
        if(old.length){archive.append(this.el("strong",null,"Gespeicherte Schuljahre"));
          old.forEach(y=>{const r=this.el("div","item");r.append(this.el("div","item-main",`${y.label} · ${(y.lessons||[]).length} Einträge · gesichert ${y.saved_at||""}`));
            r.append(this.button("↩ Wiederherstellen",()=>{if(confirm(`Den aktuellen Stundenplan von ${person.name} durch „${y.label}“ ersetzen? Der aktuelle wird vorher automatisch archiviert.`))this.request("school_year_restore",{member_id:person.id,year_id:y.id});},"btn secondary"));archive.append(r);});
        } else archive.append(this.el("div","small","Noch keine archivierten Schuljahre."));
        group.append(archive);
      }
      if(!child && mode==="school")this.renderPackSettings(group,person,mine);
      if(mode==="school"){
        const status=this.schoolNowNext(person.id);
        const banner=this.el("div","school-live-info");
        if(status.absence)banner.append(this.el("strong",null,this.schoolAbsenceText(status.absence)));
        else if(status.current||status.next){
          if(status.current)banner.append(this.el("strong",null,`📚 Jetzt: ${status.current.title}${status.current.end_time?" bis "+status.current.end_time:""}`));
          else banner.append(this.el("span",null,"⏳ Gerade keine Unterrichtsstunde"));
          if(status.next)banner.append(this.el("span",null,`➡️ Danach: ${status.next.title} · ${status.next.time} Uhr`));
        }else banner.append(this.el("span",null,"🌿 Aktuell kein Unterricht eingetragen"));
        group.append(banner);
      }
      const week=this.el("div","school-week");
      for(let d=0;d<7;d++){
        if(d>4&&!mine.some(x=>Number(x.weekday)===d))continue;
        const block=this.el("section",`school-day ${d===currentDay?"school-day-now":""}`);
        block.append(this.el("h3",null,`${d===currentDay?"☀️ Heute · ":""}${days[d]}`));
        const dayDate=this.addDays(this.monday(new Date()),d);
        const dayAbsence=this.schoolAbsenceFor(person.id,this.isoDate(dayDate));
        const dayItems=mine.filter(x=>Number(x.weekday)===d);
        if(dayAbsence)block.append(this.el("div","school-absence-badge",this.schoolAbsenceText(dayAbsence)));
        if(!dayItems.length && !dayAbsence)block.append(this.el("div","small","Noch nichts eingetragen"));
        for(const item of dayAbsence&&child?[]:dayItems){
          const card=this.el("div","school-entry");card.append(this.el("span","school-entry-icon",item.icon||"🎒"));
          const info=this.el("div","school-entry-info");info.append(this.el("strong",null,item.title));
          if(item.time)info.append(this.el("span","small",`${item.time}${item.end_time?" – "+item.end_time:""} Uhr`));
          card.append(info);
          if(!child){
            card.append(this.button("✏️",()=>{this.editSchool={...item};this.schoolNewFor=null;this.render();},"btn secondary"));
            card.append(this.button("🗑️",()=>{if(confirm(`Eintrag „${item.title}“ löschen?`))this.request("school_delete",{entry_id:item.id});},"btn secondary"));
          }
          block.append(card);
        }
        if(!child&&(mode==="school"||!dayItems.length)){
          block.append(this.button(mode==="school"?"➕ Stunde":"➕ Eintrag",()=>{this.editSchool=null;this.schoolNewFor=person.id;this.schoolNewDay=d;this.render();},"btn secondary"));
        }
        week.append(block);
      }
      group.append(week);section.append(group);
    }
    if(!child && people.length){
      const edit=this.editSchool;
      const selected=edit?.member_id||this.schoolNewFor;
      if(selected){
        const person=people.find(m=>m.id===selected);
        const mode=(this.data.school_modes||{})[selected]||([0,1,2,3,4,5,6].some(d=>entries.filter(x=>x.member_id===selected&&Number(x.weekday)===d).length>1)?"school":"kindergarten");
        const model=edit||{member_id:selected,weekday:this.schoolNewDay,title:"",icon:mode==="school"?"📚":"🎒",time:"",end_time:""};
        const form=this.el("form","formgrid");
        const heading=this.el("h3",null,`${edit?"✏️ Bearbeiten":"➕ Hinzufügen"} · ${person?.name||""} · ${mode==="school"?"Stundenplan":"Kindergarten"}`);
        section.append(heading);
        const dayField=this.el("label","field");dayField.append(this.el("span","field-title","Wochentag"));
        const day=this.el("select");days.forEach((name,i)=>{const o=this.el("option",null,name);o.value=String(i);day.append(o);});day.value=String(model.weekday);dayField.append(day);
        const title=this.input(mode==="school"?"Fach / Unterricht (z. B. Mathematik)":"Was steht an?", "text",model.title,"title");
        title.querySelector("input").required=true;title.querySelector("input").maxLength=80;
        const clock=this.input("Beginn (optional)","time",model.time||"","time");
        const end=this.input("Ende (optional)","time",model.end_time||"","end_time");
        const iconField=this.el("label","field");iconField.append(this.el("span","field-title","Bildsymbol"));
        const icon=this.el("select");for(const value of ["🎒","📚","✏️","🎨","⚽","🎵","🧮","🔬","📖","🏊","🧸","🥪","🚌","🌳","🧩"]){const o=this.el("option",null,value);o.value=value;icon.append(o);}icon.value=model.icon||"🎒";iconField.append(icon);
        const save=this.el("button","btn",edit?"💾 Änderungen speichern":"➕ Eintrag speichern");save.type="submit";
        form.append(dayField,title,clock,end,iconField,save);
        form.append(this.button("Abbrechen",()=>{this.editSchool=null;this.schoolNewFor=null;this.render();},"btn secondary"));
        form.addEventListener("submit",e=>{
          e.preventDefault();
          const payload={entry_id:model.id||"",member_id:selected,weekday:Number(day.value),title:title.querySelector("input").value,time:clock.querySelector("input").value,end_time:end.querySelector("input").value,icon:icon.value};
          this.request("school_save",payload).then(()=>{if(!this.error){this.editSchool=null;this.schoolNewFor=null;this.render();}});
        });
        section.append(form);
      } else section.append(this.el("p","small","Tippe beim gewünschten Kind und Tag auf ➕ Stunde oder ➕ Eintrag."));
    }
    if(!people.length)section.append(this.el("div","empty","Lege zuerst ein Familienmitglied an."));
    page.append(section);
  }
  async loadMealWeek() {
    if(!this._hass || !this.data._meal_planner_available || this.mealWeekBusy)return;
    this.mealWeekBusy=true;
    this.mealWeekError="";
    this.render();
    try {
      const requested=this.isoDate(this.monday(this.mealWeekAnchor));
      this.mealWeekData=await this._hass.callWS({type:"bamlabs_family_hub/meal_week",week_start:requested});
    } catch(e) {
      this.mealWeekData=null;
      this.mealWeekError=e.message||String(e);
    } finally {this.mealWeekBusy=false;this.render();}
  }
  renderMealWeek(page) {
    if(!this.data._meal_planner_available)return;
    const sec=this.el("section","panel");
    sec.append(this.cardTitle("🍽️ Unser Essen"));
    sec.append(this.el("p","small","Der Wochenplan aus BamLabs Meal Planner – hier nur zum Anschauen."));
    const toolbar=this.el("div","actions");
    toolbar.append(this.button("‹ Vorige Woche",()=>{this.mealWeekAnchor=this.addDays(this.mealWeekAnchor,-7);this.loadMealWeek();},"btn secondary"));
    toolbar.append(this.button("Diese Woche",()=>{this.mealWeekAnchor=new Date();this.loadMealWeek();},"btn secondary"));
    toolbar.append(this.button("Nächste Woche ›",()=>{this.mealWeekAnchor=this.addDays(this.mealWeekAnchor,7);this.loadMealWeek();},"btn secondary"));
    sec.append(toolbar);
    if(this.mealWeekBusy)sec.append(this.el("p","small","🍲 Speiseplan wird geladen …"));
    if(this.mealWeekError)sec.append(this.el("p","notice",`Speiseplan konnte nicht geladen werden: ${this.mealWeekError}`));
    const week=this.mealWeekData;
    if(!this.mealWeekBusy && week && !week.installed)sec.append(this.el("p","small","Meal Planner ist nicht eingerichtet."));
    if(week?.installed && !this.mealWeekBusy){
      const days=this.el("div","meal-week-days");
      const today=this.isoDate(new Date());
      const fmt=d=>new Date(`${d}T12:00:00`).toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"long"});
      for(const day of (week.days||[])) {
        const card=this.el("div",`meal-day-card ${day.date===today?"today":""}`);
        card.append(this.el("div","meal-day-title",`${day.date===today?"🌞 ":""}${fmt(day.date)}`));
        for(const [slot,label] of [["mittag","🥗 Mittagessen"],["abend","🌙 Abendessen"]]) {
          const meal=day[slot]||{};
          const row=this.el("div","meal-row");
          row.append(this.el("strong",null,label),this.el("span",null,meal.name?`${meal.symbol||"🍽️"} ${meal.name}`:"Noch nichts geplant"));
          card.append(row);
        }
        days.append(card);
      }
      sec.append(days);
    }
    page.append(sec);
  }
  renderChild(page) {
    const me = this.data.members[0];
    const tasks = this.data.tasks || [];
    const open = tasks.filter(t => !t.done).sort((a,b) => (a.due || "9999").localeCompare(b.due || "9999"));
    const finished = tasks.filter(t => t.done);
    const now = new Date();
    const localDay = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    const today = localDay(now);
    const doNow = open.filter(t => t.due && t.due <= today);
    const later = open.filter(t => !t.due || t.due > today);
    const dueToday = open.filter(t => t.due === today).length;
    const overdue = open.filter(t => t.due && t.due < today).length;

    const welcome = this.el("section", "panel child-welcome kid-hero");
    welcome.style.borderLeft = `6px solid ${me?.color || "#1464db"}`;
    welcome.append(this.el("div","kid-big-title",`🌈 Hallo ${me?.name || "du"}!`));
    const birthday=this.birthdayDays(me||{});
    if(birthday && birthday.days<=30)welcome.append(this.el("div","kid-sub",birthday.days===0?"🎉 Alles Gute zum Geburtstag!":`🎂 Noch ${birthday.days} Tage bis zu deinem Geburtstag!`));
    welcome.append(this.el("p", "kid-sub", "Schön, dass du da bist. Tippe einfach auf die großen Felder. Wenn du etwas geschafft hast, mach ein Häkchen.") );
    const stats = this.el("div", "child-stats");
    [["✅",`${open.length}`,"Noch zu tun"],["⭐",`${this.pointBalance(me?.id)}`,"Sterne"],["📅",`${dueToday}`,"Heute dran"]].forEach(([icon,value,label]) => {
      const stat = this.el("div", "child-stat");
      stat.append(this.el("span", "child-stat-number", `${icon} ${value}`), this.el("span", "small", label));
      stats.append(stat);
    });
    welcome.append(stats);
    const quick=this.el("div","kid-quick-grid");
    const q1=this.button("",()=>{this.tab="tasks";this.render();},"child-big-btn"); q1.append(this.el("span",null,"✅"),this.el("strong",null,"Aufgaben"),this.el("span","mini-note","Was mache ich?"));
    const q2=this.button("",()=>{this.tab="calendar";this.render();},"child-big-btn"); q2.append(this.el("span",null,"📅"),this.el("strong",null,"Termine"),this.el("span","mini-note","Was kommt heute?"));
    const q3=this.button("",()=>{this.tab="today";this.render();},"child-big-btn"); q3.append(this.el("span",null,"⭐"),this.el("strong",null,"Sterne"),this.el("span","mini-note","Meine Belohnungen"));
    const q4=this.button("",()=>{this.tab="routines";this.render();},"child-big-btn"); q4.append(this.el("span",null,"🌈"),this.el("strong",null,"Mein Tag"),this.el("span","mini-note","Meine Routine"));
    const isParent=me?.role==="parent";
    const q5=this.button("",()=>{this.tab=isParent?"work":"school";this.render();},"child-big-btn"); q5.append(this.el("span",null,isParent?"💼":"🎒"),this.el("strong",null,isParent?"Mein Dienstplan":"Schule & Kita"),this.el("span","mini-note",isParent?"Meine Arbeitszeiten":this.data.learning_enabled?"Wochenplan & Lernen":"Mein Wochenplan"));
    const q6=this.button("",()=>{this.tab="lists";this.render();},"child-big-btn"); q6.append(this.el("span",null,"🛒"),this.el("strong",null,"Listen"),this.el("span","mini-note","Was fehlt noch?"));
    const q7=this.button("",()=>{this.tab="childweek";this.weekAnchor=new Date();this.render();},"child-big-btn"); q7.append(this.el("span",null,"🗓️"),this.el("strong",null,"Meine Woche"),this.el("span","mini-note","Was kommt als Nächstes?"));
    const q8=this.button("",()=>{this.tab="success";this.render();},"child-big-btn"); q8.append(this.el("span",null,"🏆"),this.el("strong",null,"Meine Erfolge"),this.el("span","mini-note","Was habe ich geschafft?"));
    quick.append(q4,q7,q5,q6,q1,q2,q3,q8);
    if(me?.child_calendar_enabled){const cal=this.button("",()=>{this.tab="mycalendar";this.childCalendarAnchor=new Date();this.childCalendarDay=this.isoDate(new Date());this.render();},"child-big-btn");cal.append(this.el("span",null,"🗓️"),this.el("strong",null,"Mein Kalender"),this.el("span","mini-note","Mein ganzer Monat"));quick.append(cal);}
    if(this.data._meal_planner_available) {
      const mealBtn=this.button("",()=>{this.tab="meals";this.render();this.loadMealWeek();},"child-big-btn");
      mealBtn.append(this.el("span",null,"🍽️"),this.el("strong",null,"Unser Essen"),this.el("span","mini-note","Was gibt es diese Woche?"));
      quick.append(mealBtn);
    }
    if(!isParent && this.data.school_pack_settings?.[me?.id]?.enabled){
      const bag=this.button("",()=>{this.tab="pack";this.render();},"child-big-btn");
      bag.append(this.el("span",null,"🎒"),this.el("strong",null,"Schultasche"),this.el("span","mini-note","Was brauche ich morgen?"));
      quick.append(bag);
    }
    welcome.append(quick);
    if(overdue) welcome.append(this.el("p", "notice", `⏰ Achtung: ${overdue} ${overdue===1?"Aufgabe ist":"Aufgaben sind"} schon überfällig.`));
    page.append(welcome);
    // Place the children's target immediately before the actual selected view.
    // Keeping it after the large welcome card avoids landing on the shortcuts.
    page.append(this.el("div","hub-content-start"));

    if(this.tab === "meals") this.renderMealWeek(page);
    if(this.tab === "success") this.renderChildSuccess(page);
    if(this.tab === "childweek") this.renderChildWeek(page);
    if(this.tab === "mycalendar" && me?.child_calendar_enabled) this.renderChildMonth(page);
    if(this.tab === "routines") this.renderRoutines(page, true);
    if(this.tab === "school" && !isParent) this.renderSchool(page, true);
    if(this.tab === "pack" && !isParent) this.renderSchoolPack(page);
    if(this.tab === "work" && isParent) this.renderWork(page, true);
    if(this.tab === "lists") this.renderLists(page, true);
    if(this.tab === "today") this.renderRoutines(page, true);
    if(this.tab === "today" && !isParent && (this.schoolAbsenceFor(me.id,this.isoDate(new Date()))||(this.data.school_plan||[]).some(s=>s.weekday===(new Date().getDay()+6)%7))){
      const peek=this.el("section","panel");peek.append(this.cardTitle("🎒 Heute in Schule & Kita"));
      const absent=this.schoolAbsenceFor(me.id,this.isoDate(new Date()));
      if(absent)peek.append(this.el("div","school-absence-badge",this.schoolAbsenceText(absent)));
      else for(const e of (this.data.school_plan||[]).filter(s=>s.weekday===(new Date().getDay()+6)%7).sort((a,b)=>(a.time||"").localeCompare(b.time||""))){peek.append(this.el("div","school-entry",`${e.icon}  ${e.time?e.time+" Uhr · ":""}${e.title}`));}
      peek.append(this.button("Meine Woche ansehen",()=>{this.tab="school";this.render();},"btn secondary"));page.append(peek);
    }
    if(this.tab === "today") this.renderRewards(page, true);
    if(this.tab === "tasks") this.renderRewards(page, true);

    if(this.tab === "today" || this.tab === "tasks") {
      const section = this.el("section", "panel");
      section.append(this.el("h2","kid-section-title","🚀 Mach jetzt"));
      section.append(this.el("p","kid-section-note","Diese Aufgaben sind heute dran oder schon überfällig."));
      if(!doNow.length) section.append(this.el("div", "kid-empty", "Heute ist im Moment nichts Dringendes offen. Super!"));
      else doNow.forEach(t=>section.append(this.childTaskRow(t, today)));
      page.append(section);

      const laterSection = this.el("section", "panel");
      laterSection.append(this.el("h2","kid-section-title","🧩 Später"));
      laterSection.append(this.el("p","kid-section-note","Diese Aufgaben kannst du als Nächstes machen."));
      if(!later.length) laterSection.append(this.el("div", "kid-empty", "Keine weiteren offenen Aufgaben."));
      else later.forEach(t=>laterSection.append(this.childTaskRow(t, today)));
      laterSection.append(this.button(this.childForm === "task" ? "Abbrechen" : "➕ Eigene Aufgabe", () => {
        this.childForm = this.childForm === "task" ? null : "task"; this.render();
      }, "btn child-action"));
      if(this.childForm === "task") {
        const form=this.el("form","formgrid");
        const title=this.input("Was möchtest du machen?","text","","title"); title.querySelector("input").required=true;
        const due=this.input("Wann ungefähr? (freiwillig)","date","","due");
        const submit=this.el("button","btn","Aufgabe speichern"); submit.type="submit";
        form.append(title,due,submit);
        form.addEventListener("submit",e=>{
          e.preventDefault();
          this.request("child_task_create",{title:title.querySelector("input").value,due:due.querySelector("input").value}).then(()=>{
            if(!this.error) this.childForm=null;
            this.render();
          });
        });
        laterSection.append(form);
      }
      page.append(laterSection);

      if(finished.length) {
        const done = this.el("section", "panel");
        done.append(this.el("h2","kid-section-title",`🎉 Schon geschafft (${finished.length})`));
        done.append(this.el("p","kid-section-note","Wenn du aus Versehen ein Häkchen gesetzt hast, tippe einfach noch einmal darauf."));
        if(this.tab === "tasks") finished.forEach(t => done.append(this.childTaskRow(t, today)));
        else done.append(this.button(`🌟 ${finished.length} erledigte Aufgaben ansehen`,()=>{this.tab="tasks";this.render();},"btn secondary child-action"));
        page.append(done);
      }
    }
    if(this.tab === "calendar")this.renderVacation(page,true);
    if(this.tab === "today" || this.tab === "calendar") {
      const section=this.el("section","panel");
      section.append(this.el("h2","kid-section-title","📅 Meine Termine"));
      section.append(this.el("p","kid-section-note","Hier siehst du, was heute und bald los ist."));
      const events=[...(this.data.events || [])].sort((a,b)=>a.start.localeCompare(b.start));
      const upcoming = this.tab === "today" ? events.filter(e=>(e.end || e.start).slice(0,10)>=today).slice(0,5) : events;
      if(!upcoming.length) section.append(this.el("div","kid-empty","Gerade sind keine Termine eingetragen."));
      else upcoming.forEach(ev=>{
        const item=this.el("div","item");
        const info=this.el("div","item-main");
        const dateStr=ev.start.slice(0,10);
        const hour=ev.all_day || !ev.start.includes("T") ? "Ganztägig" : ev.start.slice(11,16)+" Uhr";
        info.append(this.el("strong",null,ev.title),this.el("div","small",`${this.dateLabel(dateStr)} · ${hour}`));
        item.append(info);section.append(item);
      });
      section.append(this.button(this.childForm==="event"?"Abbrechen":"➕ Eigener Termin",()=>{
        this.childForm=this.childForm==="event"?null:"event";this.render();
      },"btn child-action"));
      if(this.childForm==="event") {
        const form=this.el("form","formgrid");
        const title=this.input("Was ist geplant?","text","","title"); title.querySelector("input").required=true;
        const start=this.input("Beginn","datetime-local","","start");start.querySelector("input").required=true;
        const end=this.input("Ende","datetime-local","","end");end.querySelector("input").required=true;
        const submit=this.el("button","btn","Termin speichern");submit.type="submit";
        form.append(title,start,end,submit);
        form.addEventListener("submit",e=>{
          e.preventDefault();
          const begin=start.querySelector("input").value;
          const finish=end.querySelector("input").value;
          if(finish < begin) {this.error="Das Ende muss nach dem Beginn liegen.";this.render();return;}
          this.request("child_event_create",{title:title.querySelector("input").value,start:begin,end:finish,all_day:false}).then(()=>{
            if(!this.error) this.childForm=null;
            this.render();
          });
        });
        section.append(form);
      }
      page.append(section);
    }
    if(this.tab==="today"&&this.cockpitConfig().enabled&&this.cockpitConfig().children)this.renderCockpit(page,true);
  }

  renderChallengeBlock(page, editable=false) {
    const progress=this.data._challenge_progress||{enabled:false,goal:30,tasks:0,steps:0,count:0};
    if(!editable && !progress.enabled) return;
    const panel=this.el("section","panel family-challenge");
    panel.append(this.cardTitle("🤝 Unsere Familien-Challenge"));
    if(progress.enabled) {
      const target=Math.max(1,Number(progress.goal)||30),count=Number(progress.count)||0;
      const heading=this.el("div","family-challenge-count",`${Math.min(count,target)} von ${target} gemeinsamen Schritten`);
      panel.append(heading);
      const meter=this.el("div","family-progress-track");
      const fill=this.el("div","family-progress-fill");fill.style.width=`${Math.min(100,100*count/target)}%`;meter.append(fill);
      meter.setAttribute("role","progressbar");meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax",String(target));meter.setAttribute("aria-valuenow",String(Math.min(count,target)));
      panel.append(meter);
      panel.append(this.el("p","small",`✅ ${progress.tasks||0} Aufgaben · 🌈 ${progress.steps||0} Routine-Schritte – zusammen als Familie`));
      if(count>=target)panel.append(this.el("div","family-challenge-finish","🎉 Geschafft! Gemeinsam sind wir stark! 🎊"));
      if(progress.reward_title) {
        const reward=this.el("div","family-reward-card");
        reward.append(this.el("strong",null,`${progress.reward_emoji||"🎁"} Unsere Familienbelohnung`));
        reward.append(this.el("div","family-reward-title",progress.reward_title));
        const status=progress.reward_claimed ? "✅ Diese Woche schon eingelöst" : progress.reward_unlocked ? "🎉 Freigeschaltet!" : "🔒 Gemeinsam schaffen wir das!";
        reward.append(this.el("p","small",status));
        if(editable && progress.reward_unlocked && !progress.reward_claimed) {
          reward.append(this.button("🎁 Belohnung als eingelöst markieren",()=>this.request("family_reward_claim"),"btn"));
        }
        panel.append(reward);
      }
    } else panel.append(this.el("p","small","Die gemeinsame Challenge ist noch ausgeschaltet. Die persönlichen Punkte funktionieren unabhängig davon."));
    if(editable) {
      const settings=this.el("form","family-challenge-form");
      const enLabel=this.el("label","family-challenge-toggle");const en=this.el("input");en.type="checkbox";en.checked=!!progress.enabled;
      enLabel.append(en,this.el("span",null,"Gemeinsames Wochenziel aktivieren"));settings.append(enLabel);
      const goalLabel=this.el("label","field");goalLabel.append(this.el("span",null,"Unser Wochenziel (Aufgaben + Routine-Schritte)"));
      const goal=this.el("input");goal.type="number";goal.min="1";goal.max="500";goal.required=true;goal.value=String(progress.goal||30);
      goalLabel.append(goal);settings.append(goalLabel);
      const rewardTitleLabel=this.el("label","field");rewardTitleLabel.append(this.el("span",null,"Gemeinsame Belohnung (freiwillig)"));
      const rewardTitle=this.el("input");rewardTitle.type="text";rewardTitle.maxLength=100;rewardTitle.placeholder="z. B. Spieleabend mit der Familie";rewardTitle.value=this.data.family_challenge?.reward_title||"";
      rewardTitleLabel.append(rewardTitle);settings.append(rewardTitleLabel);
      const emojiLabel=this.el("label","field");emojiLabel.append(this.el("span",null,"Symbol zur Belohnung"));
      const emoji=this.el("input");emoji.type="text";emoji.maxLength=8;emoji.value=this.data.family_challenge?.reward_emoji||"🎁";
      emojiLabel.append(emoji);settings.append(emojiLabel);
      const save=this.button("💾 Familienziel & Belohnung speichern",()=>{},"btn");save.type="submit";settings.append(save);
      settings.addEventListener("submit",ev=>{ev.preventDefault();const amount=Number(goal.value);if(!Number.isInteger(amount)||amount<1||amount>500){this.error="Bitte ein Wochenziel zwischen 1 und 500 wählen.";this.render();return;}this.request("challenge_settings_save",{enabled:en.checked,goal:amount,reward_title:rewardTitle.value.trim(),reward_emoji:emoji.value.trim()||"🎁"});});
      panel.append(settings);
      panel.append(this.el("p","small","Das Ziel startet jede Woche am Montag automatisch neu. Keine Rangliste und kein Vergleich zwischen Kindern."));
    }
    page.append(panel);
  }
  renderFamilyStats(page) {
    this.renderReviewShortcut(page);
    const today=new Date(),start=this.monday(today),end=this.addDays(start,6);
    const from=this.isoDate(start),to=this.isoDate(end);
    const panel=this.el("section","panel");
    panel.append(this.cardTitle("🏆 Unsere Familienwoche"));
    panel.append(this.el("p","small",`Montag ${this.dateLabel(from)} bis Sonntag ${this.dateLabel(to)} · Jeder kleine Erfolg zählt!`));
    const grid=this.el("div","family-stats-grid");
    for(const member of this.data.members||[]) {
      const mine=id=>id===member.id;
      const tasks=(this.data.task_completions||[]).filter(e=>mine(e.member_id)&&e.date>=from&&e.date<=to).length;
      const steps=(this.data.routine_checks||[]).filter(e=>mine(e.member_id)&&e.date>=from&&e.date<=to).length;
      const stars=(this.data.point_entries||[]).filter(e=>mine(e.member_id)&&e.kind==="earned"&&typeof e.at==="string"&&e.at.slice(0,10)>=from&&e.at.slice(0,10)<=to).reduce((v,e)=>v+Number(e.amount||0),0);
      const card=this.el("div","family-stats-person");card.style.setProperty("--family-person-color",member.color||"#64748b");
      const name=this.el("div","family-stats-name",`${member.avatar||"🙂"} ${member.name}`);card.append(name);
      const counts=this.el("div","family-stats-counts");
      [["✅",tasks,"Aufgaben"],["🌈",steps,"Routine-Schritte"],["⭐",stars,"Neue Sterne"]].forEach(([icon,n,label])=>{
        const tile=this.el("div","family-stats-number");tile.append(this.el("strong",null,`${icon} ${n}`),this.el("span","small",label));counts.append(tile);
      });
      card.append(counts);grid.append(card);
    }
    if(!grid.childNodes.length)grid.append(this.el("p","small","Lege zuerst Familienmitglieder an."));
    panel.append(grid);panel.append(this.el("p","small","Die Wochenstatistik zählt erledigte Aufgaben erst seit v0.3.31. Bereits früher erledigte Aufgaben werden nicht rückwirkend geschätzt."));
    page.append(panel);
    this.renderChallengeBlock(page,true);
    const goals=this.el("section","panel");goals.append(this.cardTitle("🏆 Weitere gemeinsame Familienziele"),this.button(this.data.family_goals_enabled?"Familienziele öffnen":"Familienziele einrichten",()=>this.openFamilyGoals()));page.append(goals);
  }
  renderChildMonth(page) {
    // Child data is server-filtered by member. Never fetch admin/external calendars here.
    const me=this.data.members?.[0];
    if(!me?.child_calendar_enabled)return;
    const base=this.childCalendarAnchor;
    const first=new Date(base.getFullYear(),base.getMonth(),1);
    const last=new Date(base.getFullYear(),base.getMonth()+1,0);
    const start=this.isoDate(first),end=this.isoDate(last);
    const events=this.occurrences(start,end).filter(o=>o.event && (o.event.members||[]).includes(me.id));
    if(/^\d{4}-\d{2}-\d{2}$/.test(me.birthday||"")){
      const bmonth=Number(me.birthday.slice(5,7)), bday=Number(me.birthday.slice(8,10));
      if(bmonth===base.getMonth()+1){
        const actual=bmonth===2&&bday===29&&last.getDate()<29?28:bday;
        const iso=this.isoDate(new Date(base.getFullYear(),bmonth-1,actual));
        events.push({event:{title:"🎂 Mein Geburtstag",members:[me.id],all_day:true},start:iso,end:iso,time:""});
      }
    }
    const absent=(this.data.school_absences||[]).filter(a=>a.member_id===me.id&&a.start<=end&&a.end>=start);
    absent.forEach(a=>events.push({event:{title:"🏖️ "+(a.title||a.reason||"Schulfrei"),members:[me.id],all_day:true},start:a.start,end:a.end,time:""}));
    const cfg=this.data.school_holiday_settings?.[me.id];
    if(cfg?.enabled){
      const holidays=this.data.school_holiday_cache?.[`${cfg.country}:${cfg.region}`]?.entries||[];
      holidays.filter(h=>h.start<=end&&h.end>=start&&(h.kind!=="school"||cfg.school!==false)&&(h.kind!=="public"||cfg.public!==false)).forEach(h=>events.push({event:{title:`${h.kind==="school"?"🏖️":"📅"} ${h.name}`,members:[me.id],all_day:true},start:h.start,end:h.end,time:""}));
    }
    const section=this.el("section","panel");section.append(this.cardTitle("📅 Mein Kalender"));
    section.append(this.el("p","kid-section-note","Deine Termine, dein Geburtstag und deine freien Tage – nur für dich."));
    const bar=this.el("div","calbar");const nav=this.el("div","actions");
    nav.append(this.button("‹",()=>{this.childCalendarAnchor=this.monthStep(base,-1);this.childCalendarDay=this.isoDate(this.childCalendarAnchor);this.render();},"btn secondary"));
    nav.append(this.button("Heute",()=>{this.childCalendarAnchor=new Date();this.childCalendarDay=this.isoDate(new Date());this.render();},"btn secondary"));
    nav.append(this.button("›",()=>{this.childCalendarAnchor=this.monthStep(base,1);this.childCalendarDay=this.isoDate(this.childCalendarAnchor);this.render();},"btn secondary"));
    bar.append(this.el("strong",null,first.toLocaleDateString("de-AT",{month:"long",year:"numeric"})),nav);section.append(bar);
    const grid=this.el("div","calgrid child-calgrid");
    ["Mo","Di","Mi","Do","Fr","Sa","So"].forEach(day=>grid.append(this.el("div","calhead",day)));
    const offset=(first.getDay()+6)%7;const cells=Math.ceil((offset+last.getDate())/7)*7;
    for(let i=0;i<cells;i++){
      const date=this.addDays(first,i-offset),iso=this.isoDate(date),isCurrent=date.getMonth()===first.getMonth();
      const dayEvents=events.filter(o=>o.start<=iso&&o.end>=iso);
      const cell=this.el("div",`calday child-calday${isCurrent?"":" outside"}`);
      if(iso===this.childCalendarDay)cell.style.outline="2px solid var(--primary-color,#1464db)";
      const number=this.button(String(date.getDate()),()=>{this.childCalendarDay=iso;this.render();},"btn secondary");number.style.padding="5px 8px";number.setAttribute("aria-label",this.dateLabel(iso));cell.append(number);
      if(dayEvents.length)cell.append(this.el("div","child-cal-dot",`● ${dayEvents.length}`));
      grid.append(cell);
    }
    section.append(grid);
    const selected=this.childCalendarDay;
    const agenda=this.el("div","calendar-stack");agenda.append(this.el("h3",null,`📌 ${this.dateLabel(selected)}`));
    const selectedEvents=events.filter(o=>o.start<=selected&&o.end>=selected).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
    if(!selectedEvents.length)agenda.append(this.el("div","kid-empty","🌈 An diesem Tag ist nichts eingetragen."));
    else selectedEvents.forEach(o=>{
      const line=this.el("div","item");const dot=this.el("span","dot");dot.style.background=me.color||"#1464db";
      const body=this.el("div","item-main");body.append(this.el("div","item-title",o.event.title));
      body.append(this.el("div","small",o.time?o.time+" Uhr":"Ganztägig"));line.append(dot,body);agenda.append(line);
    });
    section.append(agenda);page.append(section);
  }
  renderChildSuccess(page) {
    this.renderReviewShortcut(page,true);
    const me=this.data.members[0];
    const today=new Date();
    const start=this.monday(today);
    const end=this.addDays(start,6);
    const from=this.isoDate(start), to=this.isoDate(end);
    const myId=me?.id;
    const completions=(this.data.task_completions||[]).filter(e=>e.member_id===myId&&e.date>=from&&e.date<=to);
    const routineChecks=(this.data.routine_checks||[]).filter(e=>e.member_id===myId&&e.date>=from&&e.date<=to);
    const earned=(this.data.point_entries||[]).filter(e=>e.member_id===myId&&e.kind==="earned"&&typeof e.at==="string"&&e.at.slice(0,10)>=from&&e.at.slice(0,10)<=to);
    const points=earned.reduce((sum,e)=>sum+Number(e.amount||0),0);
    const card=this.el("section","panel kid-success-hero");
    card.style.setProperty("--success-color",me?.color||"#3b82f6");
    card.append(this.el("h2","kid-section-title",`🏆 ${me?.name||"Meine"} – meine Erfolge`));
    card.append(this.el("p","kid-section-note",`Diese Woche: ${this.dateLabel(from)} bis ${this.dateLabel(to)}`));
    const summary=this.el("div","kid-success-stats");
    [["✅",completions.length,"Aufgaben geschafft"],["🌈",routineChecks.length,"Routine-Schritte"],["⭐",points,"Sterne gesammelt"]].forEach(([symbol,count,caption])=>{
      const tile=this.el("div","kid-success-stat");
      tile.append(this.el("span","kid-success-symbol",symbol),this.el("strong","kid-success-number",String(count)),this.el("span","kid-success-label",caption));
      summary.append(tile);
    });
    card.append(summary);
    card.append(this.el("div","kid-success-message",completions.length+routineChecks.length===0
      ? "🌱 Jeder kleine Schritt zählt. Fang heute an!"
      : "🎉 Toll gemacht! Du kannst stolz auf dich sein!"));
    const days=this.el("div","kid-success-days");
    for(let i=0;i<7;i++){
      const day=this.addDays(start,i),iso=this.isoDate(day);
      const count=completions.filter(e=>e.date===iso).length+routineChecks.filter(e=>e.date===iso).length;
      const item=this.el("div","kid-success-day");
      if(iso===this.isoDate(today))item.classList.add("is-today");
      item.append(this.el("div","kid-success-dayname",["Mo","Di","Mi","Do","Fr","Sa","So"][i]));
      item.append(this.el("div","kid-success-dayicon",count?"🌟":"🌱"));
      item.append(this.el("div","kid-success-daycount",count?`${count} geschafft`:"–"));
      days.append(item);
    }
    card.append(this.el("h3",null,"📅 Meine Woche auf einen Blick"),days);
    card.append(this.el("p","small","Wir zählen Aufgaben und Routine-Schritte ab Version 0.3.31. Ältere erledigte Aufgaben können wir nicht rückwirkend datieren. Deine bisherigen Sterne bleiben erhalten."));
    page.append(card);
    this.renderChallengeBlock(page,false);
    if(this.data.family_goals_enabled){const goals=this.el("section","panel");goals.append(this.button("🏆 Gemeinsame Familienziele",()=>this.openFamilyGoals()));page.append(goals);}
    if(this.data._pro_access?.kids_pro){
      this.renderProSavings(page,true);
      this.renderProBadges(page,true);
    }
    if(completions.length) {
      const list=this.el("section","panel");
      list.append(this.cardTitle("🎉 Das hast du geschafft"));
      for(const c of [...completions].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,15)){
        const item=this.el("div","item");
        item.append(this.el("span",null,"✅"),this.el("div","item-main",c.title||"Aufgabe"),this.el("span","small",this.dateLabel(c.date)));
        list.append(item);
      }
      page.append(list);
    }
  }
  renderChildWeek(page) {
    // The backend already filters child/tablet state by the selected member.
    const me=this.data.members[0];
    const start=this.monday(this.weekAnchor);
    const today=this.isoDate(new Date());
    const from=this.isoDate(start), to=this.isoDate(this.addDays(start,6));
    const title=this.el("section","panel");
    const header=this.el("div","kid-week-head");
    const avatar=this.el("span","kid-week-avatar",me?.avatar||"🙂");
    avatar.style.background=(me?.color||"#3b82f6")+"26";
    const heading=this.el("div");
    heading.append(this.el("h2","kid-section-title",`🗓️ ${me?.name||"Meine"} – meine Woche`));
    heading.append(this.el("p","kid-section-note","Hier siehst du, was an jedem Tag los ist."));
    header.append(avatar,heading);title.append(header);
    const controls=this.el("div","kid-week-controls");
    controls.append(this.button("‹ Letzte Woche",()=>{this.weekAnchor=this.addDays(this.weekAnchor,-7);this.render();},"btn secondary"));
    controls.append(this.button("Diese Woche",()=>{this.weekAnchor=new Date();this.render();},"btn secondary"));
    controls.append(this.button("Nächste Woche ›",()=>{this.weekAnchor=this.addDays(this.weekAnchor,7);this.render();},"btn secondary"));
    title.append(controls);
    const grid=this.el("div","kid-week-days");
    const tasks=this.data.tasks||[];
    const school=this.data.school_plan||[];
    const routines=this.data.routines||[];
    const occurrences=this.occurrences(from,to);
    for(let i=0;i<7;i++) {
      const date=this.addDays(start,i), iso=this.isoDate(date), weekday=(date.getDay()+6)%7;
      const day=this.el("section",`kid-week-day${iso===today?" is-today":""}`);
      day.style.setProperty("--kid-color",me?.color||"#3b82f6");
      const dhead=this.el("div","kid-week-date",`${["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"][i]} ${date.getDate()}.${date.getMonth()+1}.`);
      if(iso===today)dhead.append(this.el("small",null,"🌟 Heute"));
      day.append(dhead);
      let count=0;
      const addGroup=(symbol,label,entries,renderEntry)=>{
        if(!entries.length)return;
        const group=this.el("div","kid-week-group");
        group.append(this.el("div","kid-week-group-title",`${symbol} ${label}`));
        entries.forEach(item=>group.append(renderEntry(item)));
        day.append(group);count+=entries.length;
      };
      const due=tasks.filter(t=>t.due===iso&&!t.done);
      addGroup("✅","Aufgaben",due,task=>{
        const row=this.el("div","kid-week-entry");
        if(iso===today){
          const cb=this.el("input","check");cb.type="checkbox";cb.disabled=this.busy;cb.checked=!!task.done;
          cb.setAttribute("aria-label",`${task.title} erledigen`);
          cb.addEventListener("change",()=>this.setTaskMember(task.id,me?.id||""));
          row.append(cb);
        } else row.append(this.el("span",null,task.icon||"✅"));
        row.append(this.el("span","kid-week-entry-text",task.title));return row;
      });
      if(me?.role==="parent") {
        addGroup("💼","Dienstplan",this.workForDate(me.id,date),entry=>{
          const row=this.el("div","kid-week-entry");row.append(this.el("span",null,"💼"),this.el("span","kid-week-entry-text",`${entry.time?entry.time+(entry.end_time?"–"+entry.end_time:"")+" · ":""}${this.workKindLabel(entry)}`));return row;
        });
      } else {
        const absence=this.schoolAbsenceFor(me.id,iso);
        if(absence)addGroup("🏖️","Schule & Kita",[absence],entry=>this.el("div","kid-week-entry",this.schoolAbsenceText(entry)));
        else {
          const lessons=school.filter(x=>Number(x.weekday)===weekday).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
          if(iso===today && lessons.length){
            const status=this.schoolNowNext(me.id);
            const info=this.el("div","kid-school-status");
            if(status.current){
              info.append(this.el("strong",null,`📚 Jetzt: ${status.current.title}`));
              if(status.current.end_time)info.append(this.el("div","small",`Bis ${status.current.end_time} Uhr`));
            } else if(status.next){
              info.append(this.el("strong",null,`☕ Gerade frei – danach: ${status.next.title}`));
            } else if(lessons.some(l=>l.end_time)){
              info.append(this.el("strong",null,"🎉 Der Unterricht ist für heute vorbei"));
            }
            if(status.current && status.next)info.append(this.el("div","small",`➡️ Danach: ${status.next.title} um ${status.next.time} Uhr`));
            else if(!status.current && status.next)info.append(this.el("div","small",`Beginn ${status.next.time} Uhr`));
            if(info.childNodes.length)day.append(info);
          }
          addGroup("🎒","Schule & Kita",lessons,entry=>{
            const row=this.el("div","kid-week-entry kid-lesson-entry");
            const times=this.el("span","kid-lesson-time",entry.time?`${entry.time}${entry.end_time?"–"+entry.end_time:""} Uhr`:"Ohne Uhrzeit");
            const subject=this.el("span","kid-week-entry-text",`${entry.icon||"📚"} ${entry.title}`);
            const details=this.el("span","kid-lesson-info");details.append(times,subject);
            row.append(details);
            if(iso===today && entry.time && entry.end_time){
              const now=new Date(),clock=`${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
              if(entry.time<=clock && clock<entry.end_time)row.classList.add("is-current");
              else if(entry.end_time<=clock)row.classList.add("is-past");
            }
            return row;
          });
        }
      }
      const dayRoutines=routines.filter(r=>(r.days||[]).includes(weekday));
      if(dayRoutines.length){
        const details=this.el("details","kid-routines-fold");
        const summary=this.el("summary","kid-week-group-title",`🌈 Routinen (${dayRoutines.length})`);
        details.append(summary);
        for(const r of dayRoutines){
          const row=this.el("div","kid-week-entry");
          row.append(this.el("span",null,r.icon||"🌈"),this.el("span","kid-week-entry-text",`${r.title} (${(r.steps||[]).length} Schritte)`));
          details.append(row);
        }
        day.append(details);count+=dayRoutines.length;
      }
      addGroup("📅","Termine",occurrences.filter(o=>o.start<=iso&&o.end>=iso),o=>{
        const row=this.el("div","kid-week-entry");row.append(this.el("span",null,"📅"),this.el("span","kid-week-entry-text",`${o.time&&o.start===iso?o.time+" · ":""}${o.event.title}`));return row;
      });
      if(!count)day.append(this.el("div","kid-week-empty","🎈 Heute ist nichts geplant."));
      grid.append(day);
    }
    title.append(grid);
    title.append(this.el("p","small","Routinen kannst du am jeweiligen Tag unter 🌈 Mein Tag abhaken. Aufgaben lassen sich hier nur für heute abhaken."));
    page.append(title);
  }
  childTaskRow(task, today) {
    const item=this.el(task.checklist?.length?"div":"label",`item child-task ${task.done?"done":""}`);
    const check=this.el("input","check");check.type="checkbox";check.checked=!!task.done;check.disabled=this.busy;
    check.setAttribute("aria-label",`${task.title} ${task.done?"wieder öffnen":"erledigen"}`);
    check.addEventListener("change",()=>this.setTaskMember(task.id,this.data._member_id||""));
    if(task.checklist?.length){check.disabled=this.busy||!this.checklistReady(task,this.data._member_id);check.title="Erst alle Schritte abhaken";}
    const details=this.el(task.checklist?.length?"div":"span","item-main");details.append(this.el("strong","item-title",`${task.icon||"✅"} ${task.title}`));
    if(task.learning_kind){details.append(this.el("div","small",this.learningLabel(task)));if(task.description)details.append(this.el("div","desc",task.description));}
    if(task.points > 0) details.append(this.el("div","small",`⭐ ${task.points} Punkte`));
    if(task.repeat && task.repeat!=="none") details.append(this.el("div","small","🔁 Wiederkehrende Aufgabe"));
    if(task.due){
      const due=this.el("div","small",`${task.due<today && !task.done ? "⏰" : "📅"} Bis ${this.dateLabel(task.due)}`);
      if(!task.done && task.due<today) due.classList.add("tag-high");
      details.append(due);
    }
    if(task.checklist?.length)details.append(this.renderTaskChecklist(task,true));
    item.append(check,details);
    return item;
  }
  iconOptions() {
    return [["✅","Erledigen"],["🌞","Sonne"],["🌙","Mond"],["🪥","Zähne putzen"],["👕","Anziehen"],["🥣","Frühstück"],["🎒","Schultasche"],["🛏️","Bett"],["🧸","Spielen"],["📚","Lesen"],["🧼","Hände waschen"],["🍽️","Essen"],["🐶","Haustier"],["⭐","Stern"],["💧","Trinken"],["🧹","Aufräumen"],["🚿","Duschen"],["🚲","Draußen"],["🎨","Malen"],["🌈","Regenbogen"],["🏠","Zuhause"],["🎵","Musik"],["🧽","Putzen"],["🗑️","Müll"]];
  }
  iconPicker(label, selected="✅") {
    const field=this.el("label","field"); field.append(this.el("span","field-title",label));
    const select=this.el("select");
    for (const [symbol,title] of this.iconOptions()) {const opt=this.el("option",null,`${symbol} ${title}`);opt.value=symbol;select.append(opt);}
    select.value=selected;field.append(select);return field;
  }
  routineDone(routine,memberId,stepId) {
    const today=this.isoDate(new Date());
    return (this.data.routine_checks||[]).some(c=>c.routine_id===routine.id&&c.member_id===memberId&&c.step_id===stepId&&c.date===today);
  }
  routineToday(routine) {return (routine.days||[]).includes((new Date().getDay()+6)%7);}
  renderRoutines(page,child=false) {
    const section=this.el("section","panel routine-hero");
    section.append(this.cardTitle(child?"🌈 Mein Tagesablauf":"🌈 Unsere Tagesabläufe"));
    section.append(this.el("p","small",child?"Tippe auf ein Bild, wenn du etwas geschafft hast. Morgen geht es wieder von vorne los.":"Morgen, Abend oder eigene Routinen. Große Bilder helfen auch Kindern, die noch nicht lesen können."));
    const all=(this.data.routines||[]);
    const today=all.filter(r=>this.routineToday(r));
    if(child){
      if(!today.length)section.append(this.el("div","kid-empty","🎈 Heute hast du keine Routine. Viel Spaß!"));
      else {const grid=this.el("div","routine-grid");today.forEach(r=>grid.append(this.routineCard(r,this.data._member_id)));section.append(grid);}
    }else{
      const todaySection=this.el("section","today-routines");
      todaySection.append(this.el("h3","kid-section-title","🌞 Das steht heute an"));
      todaySection.append(this.el("p","kid-section-note","Jedes Kind kann seine Schritte direkt hier auf dem Familientablet abhaken."));
      const personList=this.el("div","routine-person-list");
      // Keep all routines of one child together, in the configured member order.
      for(const member of this.data.members){
        const mine=today.filter(r=>(r.member_ids||[]).includes(member.id));
        if(!mine.length)continue;
        const group=this.el("section","routine-person-group");
        const head=this.el("div","routine-person-head");
        const hex=/^#[0-9a-fA-F]{6}$/.test(member.color||"")?member.color:"#64748b";
        head.style.backgroundColor=hex;
        // White or dark text, depending on the luminance of the profile colour.
        const red=parseInt(hex.slice(1,3),16),green=parseInt(hex.slice(3,5),16),blue=parseInt(hex.slice(5,7),16);
        const luminance=(0.2126*red+0.7152*green+0.0722*blue)/255;
        head.style.color=luminance>0.62?"#142033":"#ffffff";
        const avatar=this.el("span","routine-person-avatar",member.name.slice(0,1).toUpperCase());
        const who=this.el("div","routine-person-heading");
        who.append(this.el("strong",null,`👤 ${member.name}`));
        const total=mine.reduce((sum,r)=>sum+(r.steps||[]).length,0);
        const done=mine.reduce((sum,r)=>sum+(r.steps||[]).filter(step=>this.routineDone(r,member.id,step.id)).length,0);
        who.append(this.el("span",null,done===total?"🎉 Alles geschafft!":`${done} von ${total} Schritten geschafft`));
        head.append(avatar,who);
        const status=this.el("span","routine-person-status",done===total?"✅ Fertig":"🧩 Noch zu tun");
        head.append(status);
        group.append(head);
        const progress=this.el("div","routine-person-progress");
        const meter=this.el("div","routine-meter");
        const fill=this.el("div","routine-meter-fill");
        fill.style.width=`${total?done/total*100:100}%`;
        fill.style.backgroundColor=hex;
        meter.append(fill);progress.append(meter);group.append(progress);
        const cards=this.el("div","routine-person-cards");
        mine.forEach(r=>cards.append(this.routineCard(r,member.id)));
        group.append(cards);
        personList.append(group);
      }
      if(!personList.children.length) todaySection.append(this.el("div","kid-empty","🎉 Heute steht keine Routine an."));
      else todaySection.append(personList);
      section.append(todaySection);
      section.append(this.el("h3","kid-section-title","⚙️ Routinen verwalten"));
      const grid=this.el("div","routine-grid");
      if(!all.length)section.append(this.el("div","kid-empty","Noch keine Tagesabläufe erstellt. Beginne mit einer Morgenroutine!"));
      all.forEach(r=>{
        const card=this.el("div","routine-card");
        card.append(this.el("div","routine-name",`${r.icon} ${r.title}`));
        card.append(this.el("p","routine-quiet",`${(r.member_ids||[]).map(id=>this.memberName(id)).join(", ")} · ${["Mo","Di","Mi","Do","Fr","Sa","So"].filter((_,i)=>r.days.includes(i)).join(" · ")}`));
        const row=this.el("div","actions");
        row.append(this.button("✏️ Bearbeiten",()=>{this.editRoutine=JSON.parse(JSON.stringify(r));this.render();},"btn secondary"));
        row.append(this.button("🗑️ Löschen",()=>{if(confirm(`Routine „${r.title}“ löschen?`))this.request("routine_delete",{routine_id:r.id});},"btn secondary danger"));
        card.append(row);
        grid.append(card);
      });
      section.append(grid);
      section.append(this.button(this.editRoutine?"Abbrechen":"➕ Neuen Tagesablauf erstellen",()=>{this.editRoutine=this.editRoutine?null:{title:"",icon:"🌞",days:[0,1,2,3,4,5,6],member_ids:[],steps:[{id:"",icon:"🪥",title:"Zähne putzen"},{id:"",icon:"👕",title:"Anziehen"}]};this.render();},"btn"));
      if(this.editRoutine)section.append(this.routineForm());
    }
    page.append(section);
  }
  routineCard(r,memberId,compact=false) {
    const card=this.el("section","routine-card");
    const me=this.data.members.find(m=>m.id===memberId);
    if(!compact){const head=this.el("div","routine-head");head.append(this.el("span","routine-emoji",r.icon),this.el("span","routine-name",r.title));card.append(head);}
    else card.append(this.el("div","routine-quiet",`${me?.name||"Person"} · heute`));
    const done=r.steps.filter(step=>this.routineDone(r,memberId,step.id)).length;
    card.append(this.el("div","small",done===r.steps.length?"🎉 Alles geschafft!":`${done} von ${r.steps.length} geschafft`));
    const meter=this.el("div","routine-meter");const fill=this.el("div","routine-meter-fill");fill.style.width=`${done/(r.steps.length||1)*100}%`;meter.append(fill);card.append(meter);
    const steps=this.el("div","routine-step-grid");
    for(const step of r.steps){
      const checked=this.routineDone(r,memberId,step.id);
      const b=this.button("",()=>this.request("routine_toggle",{routine_id:r.id,step_id:step.id,member_id:memberId}),`routine-step ${checked?"done":""}`);
      b.setAttribute("aria-pressed",String(checked));b.setAttribute("aria-label",`${step.title}: ${checked?"geschafft":"noch offen"}`);
      b.append(this.el("span","routine-symbol",step.icon),this.el("strong",null,step.title),this.el("span","small",checked?"✅ Geschafft":"Tippe mich an"));
      steps.append(b);
    }
    card.append(steps);return card;
  }
  routineForm() {
    const model=this.editRoutine;
    const form=this.el("form","formgrid");
    const title=this.input("Wie heißt die Routine?","text",model.title,"title");title.querySelector("input").required=true;
    const icon=this.iconPicker("Bild für den Tagesablauf",model.icon);
    title.querySelector("input").addEventListener("input",()=>{model.title=title.querySelector("input").value;});
    icon.querySelector("select").addEventListener("change",()=>{model.icon=icon.querySelector("select").value;});
    const days=this.el("fieldset","full");days.style.border="0";days.style.padding="0";days.append(this.el("legend","field-title","An welchen Tagen?"));
    const dayChecks=[];
    ["Mo","Di","Mi","Do","Fr","Sa","So"].forEach((day,i)=>{const lab=this.el("label","routine-day");const cb=this.el("input");cb.type="checkbox";cb.checked=model.days.includes(i);dayChecks.push(cb);cb.addEventListener("change",()=>{model.days=dayChecks.map((c,j)=>c.checked?j:null).filter(v=>v!==null);});lab.append(cb,this.el("span",null,day));days.append(lab);});
    const people=this.el("fieldset","full");people.style.border="0";people.style.padding="0";people.append(this.el("legend","field-title","Für wen?"));
    const who=[];this.data.members.forEach(m=>{const lab=this.el("label","person-choice");const cb=this.el("input");cb.type="checkbox";cb.checked=model.member_ids.includes(m.id);who.push([m.id,cb]);cb.addEventListener("change",()=>{model.member_ids=who.filter(([_,c])=>c.checked).map(([id])=>id);});lab.append(cb,this.el("span",null,m.name));people.append(lab);});
    const stepBlock=this.el("div","routine-form-steps");stepBlock.append(this.el("h3",null,"🧩 Schritte – in der richtigen Reihenfolge"));
    const redraw=()=>{
      stepBlock.querySelectorAll(".routine-step-edit").forEach(node=>node.remove());
      model.steps.forEach((step,i)=>{
        const row=this.el("div","routine-step-edit");const iconField=this.iconPicker("Bild",step.icon||"✅");
        iconField.querySelector("select").addEventListener("change",()=>{step.icon=iconField.querySelector("select").value;});
        const text=this.input(`Schritt ${i+1}`,"text",step.title,"step");text.querySelector("input").required=true;
        text.querySelector("input").addEventListener("input",()=>{step.title=text.querySelector("input").value;});
        row.append(iconField,text,this.button("×",()=>{model.steps.splice(i,1);this.render();},"btn secondary danger"));stepBlock.append(row);
      });
    };
    redraw();
    const add=this.button("➕ Schritt hinzufügen",()=>{if(model.steps.length<12){model.steps.push({id:"",icon:"✅",title:""});this.render();}},"btn secondary");
    add.classList.add("full");const save=this.el("button","btn full","✅ Tagesablauf speichern");save.type="submit";
    form.append(title,icon,days,people,stepBlock,add,save);
    form.addEventListener("submit",e=>{
      e.preventDefault();
      if(!model.steps.length){this.error="Bitte mindestens einen Schritt hinzufügen";this.render();return;}
      const chosenDays=dayChecks.map((v,i)=>v.checked?i:null).filter(v=>v!==null);
      const member_ids=who.filter(([_,cb])=>cb.checked).map(([id])=>id);
      if(!chosenDays.length||!member_ids.length){this.error="Bitte Person und Wochentag wählen";this.render();return;}
      this.request("routine_save",{routine_id:model.id||"",title:title.querySelector("input").value,icon:icon.querySelector("select").value,days:chosenDays,member_ids,steps:model.steps.map(s=>({...s,title:s.title.trim()}))}).then(()=>{if(!this.error){this.editRoutine=null;this.render();}});
    });
    return form;
  }
  renderPointsAdmin(page) {
    if(!["admin","parent"].includes(this.data._role)) return;
    const panel=this.el("section","panel");
    panel.append(this.cardTitle("⭐ Punkte & Sterne verwalten"));
    panel.append(this.el("p","small","Verfügbare Sterne aller Familienmitglieder. Bereits eingelöste oder zurückgelegte Sterne bleiben unverändert."));
    for(const m of this.data.members||[]) {
      const balance=this.pointBalance(m.id);
      const row=this.el("div","panel");
      row.append(this.el("strong",null,`${m.avatar||"🙂"} ${m.name} · ⭐ ${balance} Punkte`));
      const form=this.el("div","formgrid");
      const amount=this.input("Anzahl Punkte","number","1","pointAmount");
      const input=amount.querySelector("input"); input.min="1"; input.max="1000000"; input.step="1";
      const reason=this.input("Grund (optional)","text","","pointReason"); reason.querySelector("input").maxLength=180;
      form.append(amount,reason);
      const actions=this.el("div","actions");
      const change=(operation)=>{
        const n=Number(input.value);
        if(operation!=="reset" && (!Number.isSafeInteger(n)||n<1||n>1000000)){alert("Bitte eine gültige Anzahl eingeben.");return;}
        if(operation==="subtract" && n>balance){alert("Nicht genügend verfügbare Punkte.");return;}
        if(operation!=="add" && !confirm(operation==="reset"?`Alle verfügbaren Punkte von ${m.name} zurücksetzen?`:`${n} Punkte von ${m.name} abziehen?`))return;
        this.request("points_adjust",{member_id:m.id,operation,amount:operation==="reset"?1:n,reason:reason.querySelector("input").value});
      };
      actions.append(this.button("+ Punkte hinzufügen",()=>change("add")),this.button("− Punkte abziehen",()=>change("subtract"),"btn secondary danger"),this.button("Zurücksetzen",()=>change("reset"),"btn secondary danger"));
      row.append(form,actions);panel.append(row);
    }
    page.append(panel);
  }
  renderMembers(page) {
    this.renderPointsAdmin(page);
    const card=this.el("section","panel");card.append(this.cardTitle("Familienmitglieder"));
    const add=this.button(this.editMember?"Bearbeitung abbrechen":"+ Familienmitglied hinzufügen",()=>{this.editMember=this.editMember?null:{name:"",color:"#3B82F6",avatar:"🙂",role:"child"};this.render();});if(this.data._role==="admin")card.append(add);
    if(this.editMember && this.data._role==="admin"){
      const f=this.el("form","formgrid");const n=this.input("Name","text",this.editMember.name,"name");n.querySelector("input").required=true;
      const c=this.input("Farbe","color",this.editMember.color,"color");
      const avatarLabel=this.el("label","field");
      avatarLabel.append(this.el("span","field-title","Bild-Symbol für die Kinderauswahl"));
      const avatarSelect=this.el("select");
      ["🙂","👧","👦","🧒","👩","👨","👶","🦊","🐻","🐼","🐰","🦄","🐱","🐶","🌈","⭐"].forEach(symbol=>{
        const o=this.el("option",null,symbol);o.value=symbol;avatarSelect.append(o);
      });
      avatarSelect.value=this.editMember.avatar||"🙂";
      avatarLabel.append(avatarSelect);
      const roleLabel=this.el("label","field");roleLabel.append(this.el("span","field-title","Familienrolle"));
      const roleSel=this.el("select");for(const [value,label] of [["child","🧒 Kind"],["parent","👨‍👩‍👧 Elternteil"]]){const opt=this.el("option",null,label);opt.value=value;roleSel.append(opt);}
      roleSel.value=this.editMember.role||"child";roleLabel.append(roleSel);
      const birthday=this.input("Geburtsdatum (optional)","date",this.editMember.birthday||"","birthday");
      const calLabel=this.el("label","field full");calLabel.append(this.el("span","field-title","📅 Kinder-Monatskalender (FREE)"));
      const calToggle=this.el("input");calToggle.type="checkbox";calToggle.checked=!!this.editMember.child_calendar_enabled;calToggle.style.width="24px";
      calLabel.append(calToggle,this.el("span","small","Nur zugeordnete Termine anzeigen. Keine privaten Termine anderer Personen."));
      f.append(n,c,avatarLabel,roleLabel,birthday,calLabel);
      const save=this.el("div","full");const submit=this.el("button","btn","Speichern");submit.type="submit";save.append(submit);
      f.append(save);f.addEventListener("submit",e=>{e.preventDefault();this.request("member_save",{member_id:this.editMember.id||"",name:n.querySelector("input").value,color:c.querySelector("input").value,avatar:avatarSelect.value,role:roleSel.value,birthday:birthday.querySelector("input").value,child_calendar_enabled:calToggle.checked});});card.append(f);
    }
    const list=this.el("div","list");
    this.data.members.forEach(m=>{const r=this.el("div","item");const dot=this.el("span","dot");dot.style.background=m.color;
      const name=this.el("div","item-main item-title",`${m.avatar||"🙂"} ${m.name} · ${m.role==="parent"?"Elternteil":"Kind"}${m.birthday?" · 🎂 "+m.birthday.slice(8,10)+"."+m.birthday.slice(5,7)+".":""}`);r.append(dot,name);
      if(this.data._role==="admin"){
        r.append(this.button("Bearbeiten",()=>{this.editMember={...m};this.render();},"btn secondary"));
        r.append(this.button("Löschen",()=>{if(confirm(`„${m.name}“ löschen? Aufgaben bleiben erhalten, aber die Zuordnung wird entfernt.`))this.request("member_delete",{member_id:m.id});},"btn secondary danger"));
      }list.append(r);
    });
    if(!this.data.members.length)list.append(this.el("div","empty","Noch keine Familienmitglieder angelegt."));
    card.append(list);page.append(card);
    const settings=this.data.birthday_settings||{};
    const notify=this.el("section","panel");notify.append(this.cardTitle("🎁 Geburtstags-Erinnerungen für Eltern"));
    notify.append(this.el("p","small","Optional. Standardmäßig ausgeschaltet. Am Geburtstag und einmal vorab erhalten Eltern eine Home-Assistant-Mitteilung; bei eingerichteten Eltern-Handys zusätzlich eine Push-Nachricht."));
    const form=this.el("form","formgrid");
    const enabled=this.el("label","field");enabled.append(this.el("span","field-title","Erinnerung aktivieren"));
    const checkbox=this.el("input");checkbox.type="checkbox";checkbox.checked=!!settings.enabled;checkbox.style.width="24px";enabled.append(checkbox);
    const lead=this.el("label","field");lead.append(this.el("span","field-title","Vorher erinnern"));const leadSel=this.el("select");
    [1,3,7,14].forEach(n=>{const o=this.el("option",null,`${n} Tag${n!==1?"e":""} vorher`);o.value=n;leadSel.append(o);});leadSel.value=String(settings.days_before||7);lead.append(leadSel);
    const hour=this.el("label","field");hour.append(this.el("span","field-title","Uhrzeit"));const hourSel=this.el("select");
    for(let h=0;h<24;h++){const o=this.el("option",null,`${String(h).padStart(2,"0")}:00 Uhr`);o.value=h;hourSel.append(o);}hourSel.value=String(settings.hour??8);hour.append(hourSel);
    const save=this.el("button","btn","Erinnerungen speichern");save.type="submit";
    form.append(enabled,lead,hour,save);form.addEventListener("submit",ev=>{ev.preventDefault();this.request("birthday_settings_save",{enabled:checkbox.checked,days_before:Number(leadSel.value),hour:Number(hourSel.value)});});
    notify.append(form);page.append(notify);
    this.renderBirthdays(page);

  }
  householdData(now=new Date()) {
    const day=this.cockpitDate(now).day, today=this.isoDate(day), until=this.isoDate(this.addDays(day,6));
    const open=(this.data.tasks||[]).filter(t=>t.household&&!this.completedForAll(t))
      .sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999")||a.title.localeCompare(b.title));
    const week=open.filter(t=>t.due&&t.due<=until);
    const people=(this.data.members||[]).map(m=>{const mine=week.filter(t=>(t.assignees||[]).includes(m.id)&&!this.completedFor(t,m.id));
      return {member:m,count:mine.length,minutes:mine.reduce((sum,t)=>sum+(Number(t.household_minutes)||0),0)};});
    return {today,until,open,week,people,overdue:open.filter(t=>t.due&&t.due<today),todayTasks:open.filter(t=>t.due===today)};
  }
  newHouseholdTask(template={}) {
    this.editTask={title:"",description:"",due:this.isoDate(this.cockpitDate(new Date()).day),priority:"normal",repeat:"weekly",points:0,
      assignees:[],household:true,household_room:"",household_minutes:15,household_rotation:[],...template};
    this.render();
    this.shadowRoot?.querySelector(".household-editor")?.scrollIntoView?.({block:"start",behavior:"smooth"});
  }
  renderHousehold(page) {
    if(!["admin","parent"].includes(this.data._role))return;
    const card=this.el("section","panel");card.append(this.cardTitle("🧹 Haushalts- & Putzplan"));
    if(!this.data.household_enabled){
      card.append(this.el("p","small","Optionaler Plan für wiederkehrende Hausarbeiten mit festen oder wechselnden Zuständigkeiten."));
      card.append(this.button("Haushaltsplan aktivieren",()=>this.request("household_settings_save",{enabled:true})));
      page.append(card);return;
    }
    const d=this.householdData(), actions=this.el("div","actions");
    actions.append(this.button("+ Haushaltsaufgabe",()=>this.newHouseholdTask()));
    actions.append(this.button("Plan ausblenden",()=>{if(confirm("Haushaltsplan ausblenden? Bereits angelegte Aufgaben und Wiederholungen bleiben aktiv."))this.request("household_settings_save",{enabled:false});},"btn secondary"));
    card.append(actions);
    const summary=this.el("div","chips");
    for(const [label,n] of [["Heute",d.todayTasks.length],["Überfällig",d.overdue.length],["Bis "+this.dateLabel(d.until)+" inkl. überfällig",d.week.length],["Alle offen",d.open.length]])summary.append(this.el("span","chip",label+": "+n));
    card.append(summary);
    const presets=this.el("div","actions");
    for(const [title,room,minutes,repeat,icon] of [
      ["Geschirrspüler ausräumen","Küche",10,"daily","🍽️"],["Bad putzen","Bad",30,"weekly","🧽"],
      ["Staubsaugen","Wohnbereich",20,"weekly","🧹"],["Müll hinausbringen","Haushalt",5,"weekly","🗑️"],
      ["Wäsche zusammenlegen","Wäsche",15,"weekly","👕"]]){
      presets.append(this.button("+ "+title,()=>this.newHouseholdTask({title,household_room:room,household_minutes:minutes,repeat,icon}),"btn secondary"));
    }
    card.append(this.el("h3",null,"Vorlagen"),presets);
    card.append(this.el("h3",null,"Offene Hausarbeiten nach Bereich"));
    const groups=new Map();
    for(const t of d.open){const key=t.household_room||"Allgemein";if(!groups.has(key))groups.set(key,[]);groups.get(key).push(t);}
    if(!d.open.length)card.append(this.el("div","empty","Noch keine Hausarbeiten angelegt."));
    for(const [room,tasks] of groups){
      card.append(this.el("h4",null,room));
      for(const t of tasks){const row=this.el("div","item"),main=this.el("div","item-main");
        main.append(this.el("div","item-title",(t.icon||"🧹")+" "+t.title));
        const assigned=(t.assignees||[]).map(id=>this.memberName(id)).join(", ")||"Nicht zugewiesen";
        const roster=(t.household_rotation||[]).map(id=>this.memberName(id));
        main.append(this.el("div","small",[t.due?this.dateLabel(t.due):"Ohne Termin",assigned,t.household_minutes?t.household_minutes+" Min.":"",roster.length>1?"Wechsel: "+roster.join(" → "):""].filter(Boolean).join(" · ")));
        row.append(main,this.button("Bearbeiten",()=>{this.editTask={...t,assignees:[...t.assignees]};this.render();this.shadowRoot?.querySelector(".household-editor")?.scrollIntoView?.({block:"start"});},"btn secondary"));
        card.append(row);
      }
    }
    card.append(this.el("h3",null,"Aufwand bis "+this.dateLabel(d.until)));
    card.append(this.el("p","small","Offene, fällige Zuweisungen inklusive überfälliger Aufgaben. Gemeinsame Aufgaben zählen mit voller Dauer pro Person."));
    for(const {member,count,minutes} of d.people){
      const row=this.el("div","item");row.append(this.el("div","item-main",member.name),this.el("span","chip",count+" Aufgaben · "+minutes+" Min."));card.append(row);
    }
    card.append(this.el("p","small","Nach Abschluss erscheint automatisch der nächste reguläre Termin. Bei Wechselaufgaben übernimmt die nächste Person; verpasste Termine werden nicht nachträglich vervielfacht."));
    page.append(card);
  }
  renderTasks(page) {
    if(["admin","parent"].includes(this.data._role)){const shortcut=this.el("section","panel");shortcut.append(this.cardTitle("📋 Aufgaben-Vorlagen"),this.button(this.data.task_templates_enabled?"Vorlagen öffnen":"Vorlagen einrichten",()=>this.openTemplates()));page.append(shortcut);}
    this.renderHousehold(page);
    const card=this.el("section","panel");card.append(this.cardTitle("Aufgaben & Haushalt"));
    card.append(this.button(this.editTask?"Bearbeitung abbrechen":"+ Neue Aufgabe",()=>{this.editTask=this.editTask?null:{title:"",description:"",due:"",priority:"normal",repeat:"none",points:0,assignees:[]};this.render();}));
    if(this.editTask){
      const f=this.el("form","formgrid household-editor");const title=this.input("Aufgabe","text",this.editTask.title,"title");title.querySelector("input").required=true;
      const due=this.input("Fällig am (optional)","date",this.editTask.due,"due");
      const iconField=this.iconPicker("Symbol zur Aufgabe",this.editTask.icon||"✅");
      const desc=this.el("label","field full");desc.append(this.el("span","field-title","Beschreibung (optional)"));
      const ta=this.el("textarea");ta.value=this.editTask.description||"";ta.maxLength=1500;desc.append(ta);
      const priority=this.el("label","field");priority.append(this.el("span","field-title","Priorität"));
      const select=this.el("select");[["low","Niedrig"],["normal","Normal"],["high","Hoch"]].forEach(([k,v])=>{const o=this.el("option",null,v);o.value=k;select.append(o);});select.value=this.editTask.priority;priority.append(select);
      const recurring=this.el("label","field");recurring.append(this.el("span","field-title","Wiederholung"));
      const repeat=this.el("select");[["none","Einmalig"],["daily","Jeden Tag"],["weekly","Jede Woche"],["biweekly","Alle 2 Wochen"],["monthly","Jeden Monat"],["yearly","Jedes Jahr"]].forEach(([id,label])=>{const opt=this.el("option",null,label);opt.value=id;repeat.append(opt);});
      repeat.value=this.editTask.repeat||"none";recurring.append(repeat);
      recurring.append(this.el("span","small","Bei Wiederholung bitte den ersten Fälligkeitstag wählen (z. B. Samstag). Nach dem Abhaken entsteht automatisch der nächste Termin."));
      const earned=this.input("Punkte für diese Aufgabe (0–100)","number",String(this.editTask.points||0),"points");
      earned.querySelector("input").min="0";earned.querySelector("input").max="100";
      const assigned=this.el("fieldset","field full");assigned.style.border="0";assigned.style.padding="0";
      assigned.append(this.el("legend","field-title","Zuständig (mehrere möglich)"));
      const checks=[];
      this.data.members.forEach(m=>{const label=this.el("label","person-choice");const ch=this.el("input");ch.type="checkbox";ch.value=m.id;ch.checked=this.editTask.assignees.includes(m.id);checks.push(ch);label.append(ch,this.el("span",null,m.name));assigned.append(label);});
      if(!this.data.members.length)assigned.append(this.el("span","small","Noch keine Personen angelegt – Aufgabe kann auch unzugeordnet bleiben."));
      const householdFields=this.el("div","full");
      let householdPayload=()=>({});
      if((this.data.household_enabled||this.editTask.household)&&!this.editTask.next_task_id){
        const enabled=this.el("input");enabled.type="checkbox";enabled.checked=!!this.editTask.household;
        const label=this.el("label","person-choice");label.append(enabled,this.el("span",null,"Im Haushaltsplan anzeigen"));householdFields.append(label);
        const details=this.el("div","formgrid");
        const room=this.input("Bereich / Raum","text",this.editTask.household_room||"","household_room");room.querySelector("input").maxLength=60;
        const minutes=this.input("Geschätzte Dauer (Minuten)","number",String(this.editTask.household_minutes||0),"household_minutes");
        minutes.querySelector("input").min="0";minutes.querySelector("input").max="480";minutes.querySelector("input").step="1";
        const rotation=this.el("input");rotation.type="checkbox";rotation.checked=(this.editTask.household_rotation||[]).length>1;
        const rlabel=this.el("label","person-choice full");rlabel.append(rotation,this.el("span",null,"Zuständigkeit nach jeder Wiederholung wechseln"));
        const rosterBox=this.el("div","full");const roster=[...(this.editTask.household_rotation||[])].filter(id=>this.data.members.some(m=>m.id===id));
        const drawRoster=()=>{
          rosterBox.replaceChildren(this.el("p","small","Personen in gewünschter Reihenfolge hinzufügen. Die erste Person beginnt; bei bestehenden Aufgaben bleibt die aktuelle zuständig."));
          for(const [index,id] of roster.entries()){
            const line=this.el("div","actions");line.append(this.el("span","chip",(index+1)+". "+this.memberName(id)));
            if(index>0)line.append(this.button("↑",()=>{[roster[index-1],roster[index]]=[roster[index],roster[index-1]];drawRoster();},"btn secondary"));
            if(index<roster.length-1)line.append(this.button("↓",()=>{[roster[index+1],roster[index]]=[roster[index],roster[index+1]];drawRoster();},"btn secondary"));
            line.append(this.button("Entfernen",()=>{roster.splice(index,1);drawRoster();},"btn secondary"));rosterBox.append(line);
          }
          const available=this.el("div","actions");
          for(const m of this.data.members.filter(m=>!roster.includes(m.id)))available.append(this.button("+ "+m.name,()=>{roster.push(m.id);drawRoster();},"btn secondary"));
          rosterBox.append(available);
        };
        drawRoster();details.append(room,minutes,rlabel,rosterBox);householdFields.append(details);
        const sync=()=>{details.style.display=enabled.checked?"":"none";rosterBox.style.display=rotation.checked?"":"none";assigned.style.display=enabled.checked&&rotation.checked?"none":"";};
        enabled.addEventListener("change",sync);rotation.addEventListener("change",sync);sync();
        householdPayload=()=>({
          household:enabled.checked,household_room:enabled.checked?room.querySelector("input").value:"",
          household_minutes:enabled.checked?Number(minutes.querySelector("input").value):0,
          household_rotation:enabled.checked&&rotation.checked?[...roster]:[]
        });
        f.addEventListener("submit",e=>{
          if(enabled.checked&&rotation.checked&&(roster.length<2||repeat.value==="none")){
            e.preventDefault();e.stopImmediatePropagation();alert("Bitte mindestens zwei Personen und eine Wiederholung wählen.");}
        });
      }
      const checklist=this.checklistEditor(this.editTask.checklist);
      if(this.editTask.done||this.editTask.done_members?.length||this.editTask.next_task_id||Object.values(this.editTask.checklist_progress||{}).some(v=>v.length)){checklist.input.readOnly=true;checklist.field.append(this.el("span","small","Begonnene oder erledigte Aufgaben behalten ihre Checkliste."));}
      const bottom=this.el("div","full");const save=this.el("button","btn","Aufgabe speichern");save.type="submit";bottom.append(save);
      f.append(title,iconField,due,priority,recurring,earned,desc,checklist.field,assigned,householdFields,bottom);
      f.addEventListener("submit",e=>{e.preventDefault();this.request("task_save",{task_id:this.editTask.id||"",title:title.querySelector("input").value,description:ta.value,due:due.querySelector("input").value,priority:select.value,repeat:repeat.value,points:Number(earned.querySelector("input").value),icon:iconField.querySelector("select").value,assignees:checks.filter(c=>c.checked).map(c=>c.value),checklist:checklist.read(),...householdPayload()});});
      card.append(f);
    }
    const filter=this.el("label","field");filter.append(this.el("span","field-title","Aufgaben anzeigen für"));
    const picker=this.el("select");const all=this.el("option",null,"Alle Familienmitglieder");all.value="";picker.append(all);
    for(const member of this.data.members){const option=this.el("option",null,member.name);option.value=member.id;picker.append(option);}
    picker.value=this.taskFilter||"";
    picker.addEventListener("change",()=>{this.taskFilter=picker.value;this.render();});filter.append(picker);card.append(filter);
    const visible=this.data.tasks.filter(t=>!this.taskFilter||(t.assignees||[]).includes(this.taskFilter));
    const pending=visible.filter(t=>this.taskFilter?!this.completedFor(t,this.taskFilter):!this.completedForAll(t)).sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999"));
    const done=visible.filter(t=>this.taskFilter?this.completedFor(t,this.taskFilter):this.completedForAll(t));
    card.append(this.el("h3",null,`Offen (${pending.length})`));
    if(!pending.length)card.append(this.el("div","empty","Keine offenen Aufgaben."));else pending.forEach(t=>card.append(this.taskRow(t)));
    card.append(this.el("h3",null,`Erledigt (${done.length})`));
    done.forEach(t=>card.append(this.taskRow(t)));page.append(card);
    this.renderRewards(page);
  }
  taskRow(t) {
    const fullyDone=this.completedForAll(t);
    const r=this.el("div",`item ${fullyDone?"done":""}`);
    if((t.assignees||[]).length<=1){
      const ch=this.el("input","check");ch.type="checkbox";ch.checked=fullyDone;ch.title="Erledigt ändern";ch.disabled=this.busy||!this.checklistReady(t,t.assignees?.[0]||"");
      ch.addEventListener("change",()=>this.setTaskMember(t.id,t.assignees?.[0]||""));r.append(ch);
    }
    const main=this.el("div","item-main");main.append(this.el("div","item-title",`${t.icon||"✅"} ${t.title}`));
    if(t.description)main.append(this.el("div","desc",t.description));
    const tags=this.el("div","chips");if(t.due)tags.append(this.el("span","chip",`📅 ${this.dateLabel(t.due)}`));
    if(t.learning_kind)tags.append(this.el("span","chip","📚 "+this.learningLabel(t)));
    if(t.household)tags.append(this.el("span","chip","🧹 "+(t.household_room||"Haushalt")+(t.household_minutes?" · "+t.household_minutes+" Min.":"")));
    if(t.points>0)tags.append(this.el("span","chip",`⭐ ${t.points} Punkte`));
    if(t.priority==="high")tags.append(this.el("span","chip tag-high","Wichtig"));
    const repeatNames={daily:"Täglich",weekly:"Wöchentlich",biweekly:"Alle 2 Wochen",monthly:"Monatlich",yearly:"Jährlich"};
    if(repeatNames[t.repeat])tags.append(this.el("span","chip",`🔁 ${repeatNames[t.repeat]}`));
    if(t.completed_repeat)tags.append(this.el("span","chip","🔁 Wiederholung erstellt"));
    t.assignees.forEach(id=>{const member=this.data.members.find(m=>m.id===id);if(member){const chip=this.el("span","chip",member.name);chip.style.borderLeft=`4px solid ${member.color}`;tags.append(chip);}});
    main.append(tags);
    if(t.checklist?.length)main.append(this.renderTaskChecklist(t));
    if(t.assignees?.length>1){
      const statuses=this.el("div","member-badges");statuses.style.marginTop="12px";
      for(const mid of t.assignees){
        const label=this.el("label","person-choice");
        const cb=this.el("input","check");cb.type="checkbox";cb.checked=this.completedFor(t,mid);cb.disabled=this.busy||!this.checklistReady(t,mid);
        cb.addEventListener("change",()=>this.setTaskMember(t.id,mid));
        label.append(cb,this.el("span",null,`${this.memberName(mid)} · ${cb.checked?"geschafft":"offen"}`));statuses.append(label);
      }
      main.append(statuses);
    }
    r.append(main);
    const buttons=this.el("div","actions");buttons.append(this.button("✎",()=>{if(t.learning_kind){this.openLearningEditor(t);return;}this.tab="tasks";this.editTask={...t,assignees:[...t.assignees]};this.render();},"btn secondary"));
    buttons.append(this.button("×",()=>{if(confirm(`Aufgabe „${t.title}“ wirklich löschen?`))this.request("task_delete",{task_id:t.id});},"btn secondary danger"));r.append(buttons);return r;
  }
}
if (!customElements.get("bamlabs-family-hub-panel")) {
  customElements.define("bamlabs-family-hub-panel",BamLabsFamilyHubPanel);
}

/* PRO preview: responsive savings goal cards. */
