"""Isolated tests of real handler bodies, without a running Home Assistant."""
import ast, asyncio, unittest
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4
from datetime import date, datetime, timedelta
from calendar import monthrange

path=Path(__file__).resolve().parents[1]/'custom_components/bamlabs_family_hub/__init__.py'
source=ast.parse(path.read_text())
names={'_event_time','_work_for_date','_list_visible_to_member','ws_list_item_toggle','ws_vacation_settings_save','ws_vacation_checklist_create','ws_event_save','ws_event_delete','_text','_optional_date','_learning_fields','ws_learning_settings_save','ws_learning_self_add','_owner','_parent_member','_family_manager','_prune_parent_access','_child_member','_visible_state','_cockpit_settings','ws_cockpit_settings_save',
       'ws_household_settings_save','_household_next_assignees','_next_task_due','_done_members','_done_for','_all_done','ws_task_toggle','ws_parent_access_save','ws_task_save','ws_task_delete','ws_child_assign','ws_member_save','ws_backup_export','ws_calendar_select',
       'ws_tablet_settings_save','ws_pro_license_clear','ws_push_settings_save'}
nodes=[]
for node in source.body:
    if isinstance(node,ast.Assign) and any(isinstance(t,ast.Name) and t.id in ('_COCKPIT_KEYS','_LEARNING_KINDS','_VACATION_KINDS') for t in node.targets):nodes.append(node)
    if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef)) and node.name in names:
        node.decorator_list=[]
        nodes.append(node)
scope={'DOMAIN':'family','uuid4':uuid4,'_pro_license_status':lambda s:{},'_pro_kids_enabled':lambda s:False,
       '_meal_planner_installed':lambda h:False,'_challenge_progress':lambda s:0,'_text':lambda v,n:v[:n],
       '_optional_date':lambda v:v,'_routine_icon':lambda v:v, 'date':date,'datetime':datetime,'timedelta':timedelta,'monthrange':monthrange,
       'dt_util':SimpleNamespace(now=lambda:datetime(2026,12,27,12)), '_award_pro_badges':lambda *args:None, '_child_holiday_cache':lambda *args:{}}
exec(compile(ast.Module(body=nodes,type_ignores=[]),str(path),'exec'),scope)

class Connection:
    def __init__(self,user):self.user=user;self.result=None;self.error=None
    def send_result(self,_,result):self.result=result;self.error=None
    def send_error(self,_,code,msg):self.error=code;self.result=None
class Store:
    async def async_save(self,state):self.saved=True
class Test(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        def user(uid,admin=False,active=True,system=False):
            return SimpleNamespace(id=uid,is_admin=admin,is_active=active,system_generated=system)
        self.admin=user('admin',True);self.conny=user('conny');self.child=user('child');self.tablet=user('tablet');self.other=user('other')
        self.inactive=user('inactive',active=False);self.system=user('system',system=True)
        self.users={u.id:u for u in (self.admin,self.conny,self.child,self.tablet,self.other,self.inactive,self.system)}
        async def get_user(uid):return self.users.get(uid)
        self.state={'members':[{'id':'p','role':'parent'},{'id':'c','role':'child'}],'tasks':[],'child_users':{'conny':'p','child':'c'},
                    'events':[],'point_entries':[],'task_completions':[],'parent_access':{},'tablet_user_id':'tablet','pro_license_token':'do-not-expose','push_settings':{'devices':{}}}
        self.hub={'state':self.state,'lock':asyncio.Lock(),'store':Store()}
        self.hass=SimpleNamespace(data={'family':self.hub},auth=SimpleNamespace(async_get_user=get_user))
    async def call(self,fn,user,**data):
        c=Connection(user)
        await scope[fn](self.hass,c,{'id':1,**data})
        return c
    async def grant(self,actor=None,uid='conny',mid='p',enabled=True):
        return await self.call('ws_parent_access_save',actor or self.admin,user_id=uid,member_id=mid,enabled=enabled)
    async def test_explicit_and_revocable(self):
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.conny)))
        self.assertIsNone((await self.grant()).error)
        self.assertTrue(scope['_family_manager'](self.hub,Connection(self.conny)))
        state=scope['_visible_state'](self.hub,Connection(self.conny))
        self.assertEqual(state['_role'],'parent')
        for k in ('pro_license_token','child_users','parent_access','push_settings'):self.assertNotIn(k,state)
        self.assertIsNone((await self.grant(enabled=False)).error)
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.conny)))
    async def test_cannot_self_elevate(self):
        for u in (self.conny,self.child,self.tablet,self.other):
            self.assertEqual((await self.grant(u)).error,'unauthorized')
        for uid,mid in [('child','c'),('other','p'),('tablet','p'),('inactive','p'),('system','p')]:
            self.assertEqual((await self.grant(uid=uid,mid=mid)).error,'invalid_user')
        self.assertEqual(self.state['parent_access'],{})
    async def test_task_creation_deletion_and_admin_boundaries(self):
        data=dict(task_id='',title='Geschirrspüler',description='',due='',priority='normal',assignees=['c'],repeat='none',points=0,icon='✅')
        for u in (self.conny,self.child,self.tablet,self.other):
            self.assertEqual((await self.call('ws_task_save',u,**data)).error,'unauthorized')
        await self.grant()
        c=await self.call('ws_task_save',self.conny,**data)
        self.assertIsNone(c.error);self.assertEqual(c.result['_role'],'parent')
        self.assertNotIn('pro_license_token',c.result)
        taskid=self.state['tasks'][0]['id']
        self.assertIsNone((await self.call('ws_task_delete',self.conny,task_id=taskid)).error)
        self.assertEqual(self.state['tasks'],[])
        for fn in ('ws_child_assign','ws_member_save','ws_backup_export','ws_calendar_select','ws_tablet_settings_save','ws_pro_license_clear','ws_push_settings_save'):
            self.assertEqual((await self.call(fn,self.conny)).error,'unauthorized',fn)
        self.assertEqual((await self.grant(self.conny,uid='child',mid='c')).error,'unauthorized')
    async def test_reassignment_and_demotion(self):
        await self.grant()
        self.state['members'][0]['role']='child'
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.conny)))
        scope['_prune_parent_access'](self.state)
        self.assertEqual(self.state['parent_access'],{})
        self.state['members'][0]['role']='parent';await self.grant()
        await self.call('ws_child_assign',self.admin,member_id='p',user_id='other')
        self.assertEqual(self.state['parent_access'],{})
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.other)))
    async def test_cockpit_settings_only_parent_and_admin(self):
        config=dict(enabled=True,children=False,cards={k:True for k in scope['_COCKPIT_KEYS']})
        self.assertFalse(scope['_cockpit_settings'](None)['enabled'])
        for u in (self.conny,self.child,self.tablet,self.other):
            self.assertEqual((await self.call('ws_cockpit_settings_save',u,**config)).error,'unauthorized')
        self.assertIsNone((await self.call('ws_cockpit_settings_save',self.admin,**config)).error)
        await self.grant()
        self.assertIsNone((await self.call('ws_cockpit_settings_save',self.conny,**config)).error)
        self.assertEqual(self.state['cockpit_settings'],config)
        self.assertEqual((await self.call('ws_cockpit_settings_save',self.conny,enabled=True,children=True,cards={'bogus':True})).error,'invalid_settings')
    async def test_household_rotation_points_undo_and_permissions(self):
        data=dict(task_id='',title='Bad putzen',description='',due='2026-12-27',priority='normal',
                  assignees=[],repeat='weekly',points=5,icon='✅',household=True,household_room='Bad',
                  household_minutes=20,household_rotation=['c','p'])
        self.assertEqual((await self.call('ws_task_save',self.admin,**data)).error,'invalid_data')
        self.assertEqual((await self.call('ws_household_settings_save',self.child,enabled=True)).error,'unauthorized')
        await self.grant()
        self.assertIsNone((await self.call('ws_household_settings_save',self.conny,enabled=True)).error)
        self.assertEqual((await self.call('ws_task_save',self.conny,**{**data,'household_rotation':['c','missing']})).error,'invalid_data')
        self.assertEqual((await self.call('ws_task_save',self.conny,**{**data,'repeat':'none'})).error,'invalid_data')
        self.assertIsNone((await self.call('ws_task_save',self.conny,**data)).error)
        t=self.state['tasks'][0]
        self.assertEqual(t['assignees'],['c'])
        child=scope['_visible_state'](self.hub,Connection(self.child))
        self.assertNotIn('household_enabled',child)
        self.assertNotIn('household_rotation',child['tasks'][0])
        self.assertIsNone((await self.call('ws_task_toggle',self.child,task_id=t['id'])).error)
        nxt=self.state['tasks'][1]
        self.assertEqual(nxt['due'],'2027-01-03')
        self.assertEqual(nxt['assignees'],['p'])
        self.assertEqual(nxt['household_room'],'Bad')
        self.assertEqual(nxt['household_minutes'],20)
        self.assertEqual(self.state['point_entries'][0]['amount'],5)
        self.assertEqual((await self.call('ws_task_toggle',self.child,task_id=nxt['id'])).error,'unauthorized')
        self.assertIsNone((await self.call('ws_task_toggle',self.child,task_id=t['id'])).error)
        self.assertEqual(len(self.state['tasks']),1)
        self.assertEqual(t['repeat'],'weekly')
        self.assertEqual(self.state['point_entries'],[])
        self.assertIsNone((await self.call('ws_household_settings_save',self.conny,enabled=False)).error)
        self.assertIsNone((await self.call('ws_task_toggle',self.child,task_id=t['id'])).error)
        self.assertEqual(self.state['tasks'][1]['assignees'],['p'])
        self.assertEqual(scope['_household_next_assignees'](self.state['tasks'][1],{'c','p'}),['c'])
        self.assertEqual(scope['_household_next_assignees'](self.state['tasks'][1],{'p'}),['p'])
        self.assertEqual(scope['_household_next_assignees'](self.state['tasks'][1],set()),[])
    async def test_household_ordinary_edits_retain_metadata(self):
        await self.call('ws_household_settings_save',self.admin,enabled=True)
        data=dict(task_id='',title='Müll',description='',due='2026-12-27',priority='normal',assignees=['p'],
                  repeat='weekly',points=0,icon='✅')
        await self.call('ws_task_save',self.admin,**data,household=True,household_room='Küche',household_minutes=10)
        t=self.state['tasks'][0]
        await self.call('ws_task_save',self.admin,**{**data,'task_id':t['id'],'title':'Müll raus'})
        self.assertTrue(t['household']);self.assertEqual(t['household_room'],'Küche')
        self.assertEqual(t['household_minutes'],10)
        await self.call('ws_task_toggle',self.admin,task_id=t['id'],member_id='p')
        self.assertEqual(self.state['tasks'][1]['assignees'],['p'])
    async def test_learning_roles_and_validation(self):
        data=dict(task_id='',title='Mathe S. 12',description='Nr. 1–3',due='2026-12-28',
                  priority='normal',assignees=['c'],repeat='none',points=4,icon='📚',
                  learning_kind='homework',learning_subject='Mathematik',learning_minutes=25,learning_time='16:00')
        self.assertEqual((await self.call('ws_task_save',self.admin,**data)).error,'invalid_data')
        for u in (self.child,self.other,self.conny,self.tablet):
            self.assertEqual((await self.call('ws_learning_settings_save',u,enabled=True)).error,'unauthorized')
        await self.grant()
        self.assertIsNone((await self.call('ws_learning_settings_save',self.conny,enabled=True)).error)
        for changes in ({'assignees':['p']},{'assignees':[]},{'assignees':['c','p']},{'due':''},
                        {'learning_time':'25:00'},{'learning_subject':' '},{'learning_minutes':481},
                        {'repeat':'weekly'},{'learning_kind':'unknown'},{'learning_time':'1:00'}):
            self.assertEqual((await self.call('ws_task_save',self.conny,**{**data,**changes})).error,'invalid_data',changes)
        self.assertEqual((await self.call('ws_task_save',self.child,**data)).error,'unauthorized')
        self.assertIsNone((await self.call('ws_task_save',self.conny,**data)).error)
        t=self.state['tasks'][0]
        self.assertEqual(t['learning_subject'],'Mathematik')
        self.assertEqual(t['learning_minutes'],25)
        self.assertTrue(scope['_visible_state'](self.hub,Connection(self.child))['learning_enabled'])
        self.assertIsNone((await self.call('ws_task_toggle',self.child,task_id=t['id'])).error)
        entry=self.state['task_completions'][0]
        self.assertEqual(entry['learning_minutes'],25)
        self.assertEqual(entry['learning_subject'],'Mathematik')
        self.assertEqual(self.state['point_entries'][0]['amount'],4)
        self.assertIsNone((await self.call('ws_task_toggle',self.child,task_id=t['id'])).error)
        self.assertEqual(self.state['task_completions'],[])
        self.assertEqual(self.state['point_entries'],[])
    async def test_learning_self_add_and_child_scope(self):
        self.state['members'].append({'id':'d','role':'child'})
        self.state['child_users']['other']='d'
        fields=dict(title='Englisch lernen',due='2026-12-27',learning_kind='study',learning_subject='Englisch',
                    learning_minutes=10,learning_time='15:00')
        self.assertEqual((await self.call('ws_learning_self_add',self.child,**fields)).error,'unauthorized')
        await self.call('ws_learning_settings_save',self.admin,enabled=True)
        self.assertEqual((await self.call('ws_learning_self_add',self.conny,**fields)).error,'unauthorized')
        self.assertIsNone((await self.call('ws_learning_self_add',self.child,**fields,points=100,assignees=['d'])).error)
        task=self.state['tasks'][0]
        self.assertEqual(task['assignees'],['c']);self.assertEqual(task['points'],0)
        self.assertEqual(scope['_visible_state'](self.hub,Connection(self.other))['tasks'],[])
        self.assertEqual((await self.call('ws_task_toggle',self.other,task_id=task['id'])).error,'unauthorized')
        await self.call('ws_learning_settings_save',self.admin,enabled=False)
        self.assertEqual((await self.call('ws_learning_self_add',self.child,**fields)).error,'unauthorized')
        self.assertIsNone((await self.call('ws_task_toggle',self.child,task_id=task['id'])).error)
        self.assertEqual(self.state['point_entries'],[])
    async def test_learning_recurrence_and_old_client_edit(self):
        await self.call('ws_learning_settings_save',self.admin,enabled=True)
        data=dict(task_id='',title='Vokabeln üben',description='',due='2026-12-27',priority='normal',
                  assignees=['c'],repeat='daily',points=2,icon='📚')
        self.assertIsNone((await self.call('ws_task_save',self.admin,**data,learning_kind='study',
                                         learning_subject='Englisch',learning_minutes=15,learning_time='17:00')).error)
        task=self.state['tasks'][0]
        await self.call('ws_task_save',self.admin,**{**data,'task_id':task['id'],'title':'Vokabeln wiederholen'})
        self.assertEqual(task['learning_kind'],'study')
        self.assertIsNone((await self.call('ws_task_toggle',self.child,task_id=task['id'])).error)
        next_task=self.state['tasks'][1]
        self.assertEqual(next_task['due'],'2026-12-28')
        self.assertEqual(next_task['learning_subject'],'Englisch')
        self.assertEqual(next_task['learning_time'],'17:00')
        self.assertEqual(next_task['learning_minutes'],15)
        self.assertEqual(next_task['points'],2)
        self.assertIsNone((await self.call('ws_task_toggle',self.child,task_id=task['id'])).error)
        self.assertEqual(len(self.state['tasks']),1)
        self.assertEqual(task['repeat'],'daily')
    async def test_vacation_calendar_leave_and_permissions(self):
        data=dict(event_id='',title='Urlaub',description='',start='2026-12-28',end='2027-01-03',
                  all_day=True,repeat='none',members=['p'],vacation_kind='leave',vacation_place='')
        self.assertEqual((await self.call('ws_event_save',self.admin,**data)).error,'invalid_data')
        for u in (self.child,self.other,self.tablet,self.conny):
            self.assertEqual((await self.call('ws_vacation_settings_save',u,enabled=True)).error,'unauthorized')
        await self.grant()
        self.assertIsNone((await self.call('ws_vacation_settings_save',self.conny,enabled=True)).error)
        for changes in ({'members':['c']},{'members':[]},{'repeat':'weekly'},{'end':'2026-12-27'},
                        {'end':'2028-01-01'},{'all_day':False,'start':'2026-12-28T09:00','end':'2026-12-28T10:00'}):
            self.assertEqual((await self.call('ws_event_save',self.conny,**{**data,**changes})).error,'invalid_data',changes)
        self.assertEqual((await self.call('ws_event_save',self.child,**data)).error,'unauthorized')
        self.state['work_plan']=[{'id':'shift','member_id':'p','weekday':0,'title':'Dienst','time':'08:00','end_time':'16:00'}]
        self.assertIsNone((await self.call('ws_event_save',self.conny,**data)).error)
        e=self.state['events'][0]
        self.assertEqual(scope['_work_for_date'](self.state,'p',date(2026,12,28))[0]['kind'],'vacation')
        self.assertEqual(scope['_work_for_date'](self.state,'p',date(2027,1,4))[0]['id'],'shift')
        self.assertEqual(scope['_visible_state'](self.hub,Connection(self.child))['events'],[])
        # Old calendar clients should retain vacation metadata.
        normal={k:v for k,v in data.items() if not k.startswith('vacation_')}
        self.assertIsNone((await self.call('ws_event_save',self.conny,**{**normal,'event_id':e['id'],'title':'Urlaub Weihnachten'})).error)
        self.assertEqual(e['vacation_kind'],'leave')
        self.state['work_exceptions']=[{'id':'special','member_id':'p','date':'2026-12-28','kind':'shift','time':'10:00','end_time':'12:00'}]
        self.assertEqual(scope['_work_for_date'](self.state,'p',date(2026,12,28))[0]['id'],'special')
        self.state['work_exceptions']=[]
        await self.call('ws_vacation_settings_save',self.conny,enabled=False)
        self.assertEqual(scope['_work_for_date'](self.state,'p',date(2026,12,28))[0]['kind'],'vacation')
        self.assertIsNone((await self.call('ws_event_delete',self.conny,event_id=e['id'])).error)
        self.assertEqual(scope['_work_for_date'](self.state,'p',date(2026,12,28))[0]['id'],'shift')
    async def test_vacation_checklist_shared_only_once_and_independent(self):
        self.state['members'].append({'id':'d','role':'child'})
        self.state['child_users']['other']='d'
        await self.call('ws_vacation_settings_save',self.admin,enabled=True)
        data=dict(event_id='',title='Ausflug',description='',start='2026-12-29',end='2026-12-29',
                  all_day=True,repeat='none',members=['p','c'],vacation_kind='outing',vacation_place='Zoo')
        self.assertIsNone((await self.call('ws_event_save',self.admin,**data)).error)
        e=self.state['events'][0]
        self.assertEqual(scope['_visible_state'](self.hub,Connection(self.other))['events'],[])
        self.assertEqual(len(scope['_visible_state'](self.hub,Connection(self.child))['events']),1)
        self.assertEqual((await self.call('ws_vacation_checklist_create',self.child,event_id=e['id'])).error,'unauthorized')
        await self.grant()
        for _ in range(2):
            self.assertIsNone((await self.call('ws_vacation_checklist_create',self.conny,event_id=e['id'])).error)
        self.assertEqual(len(self.state['family_lists']),1)
        l=self.state['family_lists'][0]
        self.assertEqual(l['id'],e['vacation_list_id'])
        self.assertEqual(l['member_ids'],['p','c'])
        self.assertTrue(len(l['items'])>0)
        self.assertEqual(scope['_visible_state'](self.hub,Connection(self.other))['family_lists'],[])
        self.assertEqual((await self.call('ws_list_item_toggle',self.other,list_id=l['id'],item_id=l['items'][0]['id'])).error,'unauthorized')
        self.assertIsNone((await self.call('ws_list_item_toggle',self.child,list_id=l['id'],item_id=l['items'][0]['id'])).error)
        self.assertTrue(l['items'][0]['done'])
        self.assertIsNone((await self.call('ws_event_delete',self.conny,event_id=e['id'])).error)
        self.assertEqual(len(self.state['family_lists']),1)
        self.assertTrue(l['items'][0]['done'])
    async def test_tablet_and_inactive_fail_closed(self):
        await self.grant()
        self.conny.is_active=False
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.conny)))
        self.conny.is_active=True;self.state['tablet_user_id']='conny'
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.conny)))
if __name__=='__main__':unittest.main()
