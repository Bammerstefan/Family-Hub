"""Isolated tests of real handler bodies, without a running Home Assistant."""
import ast, asyncio, unittest, base64
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4
from datetime import date, datetime, timedelta
from calendar import monthrange
from zoneinfo import ZoneInfo

path=Path(__file__).resolve().parents[1]/'custom_components/bamlabs_family_hub/__init__.py'
source=ast.parse(path.read_text())
names={'_chat_push_pass','ws_chat_badge','_family_goal_count','_family_goal_view','ws_family_goals_state','ws_family_goal_action','_gift_owner','_gift_cents','_gift_items','_gift_view','ws_gift_state','ws_gift_action','_checklist_steps','_checklist_checked','_checklist_started','ws_task_checklist_set','_review_settings','_review_identity','_review_day','_review_summary','_review_view','_challenge_progress','ws_weekly_review','ws_weekly_review_settings_save','_template_presets','_template_manager','_template_int','_template_rows','_template_view','ws_task_template_state','ws_task_template_action','_print_week_data','ws_print_week','_document_identity','_document_people','_document_due','_document_view','_document_field','_document_reminder_allowed','ws_document_state','ws_document_action','_send_document_notifications','_pet_identity','_pet_occurrence','_pet_view','_pet_photo','ws_pet_state','ws_pet_action','_send_pet_notifications','_money_children','_money_child','_money_meta','_money_empty','_money_totals','_money_amount','_money_next_due','_money_skip_past','_money_book','_money_view','ws_money_state','ws_money_settings_save','ws_money_action','_money_run_due','_chat_eligible','_chat_identity','_chat_unread','_chat_meta','_chat_thread_summary','_chat_index','_chat_find','ws_chat_settings_save','ws_chat_state','ws_chat_messages','ws_chat_send','ws_chat_read','_send_chat_notifications','_board_reader','_board_active','_board_view','ws_board_settings_save','ws_board_reader_save','ws_board_post_save','ws_board_read','ws_board_post_delete','_send_board_notifications','_notify_category','_notify_in_quiet','_event_time','_work_for_date','_list_visible_to_member','ws_list_item_toggle','ws_vacation_settings_save','ws_vacation_checklist_create','ws_event_save','ws_event_delete','_text','_optional_date','_learning_fields','ws_learning_settings_save','ws_learning_self_add','_owner','_parent_member','_family_manager','_prune_parent_access','_child_member','_visible_state','_cockpit_settings','ws_cockpit_settings_save',
       'ws_household_settings_save','_household_next_assignees','_next_task_due','_done_members','_done_for','_all_done','ws_task_toggle','ws_parent_access_save','ws_task_save','ws_task_delete','ws_child_assign','ws_member_save','ws_backup_export','ws_calendar_select',
       'ws_tablet_settings_save','ws_pro_license_clear','ws_push_settings_save'}
nodes=[]
for node in source.body:
    if isinstance(node,ast.Assign) and any(isinstance(t,ast.Name) and t.id in ('_COCKPIT_KEYS','_LEARNING_KINDS','_VACATION_KINDS','_TASK_REPEATS') for t in node.targets):nodes.append(node)
    if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef)) and node.name in names:
        node.decorator_list=[]
        nodes.append(node)
scope={'DOMAIN':'family','base64':base64,'uuid4':uuid4,'_pro_license_status':lambda s:{},'_pro_kids_enabled':lambda s:False,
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
    async def test_board_roles_visibility_and_revisions(self):
        data=dict(post_id='',revision=0,title='Morgen',body='Schultasche vorbereiten',recipient_ids=['c'],priority='important',pinned=True,expires='2026-12-28',push_requested=False)
        self.assertEqual((await self.call('ws_board_post_save',self.admin,**data)).error,'unauthorized')
        self.assertEqual((await self.call('ws_board_settings_save',self.child,enabled=True)).error,'unauthorized')
        await self.grant()
        self.assertIsNone((await self.call('ws_board_settings_save',self.conny,enabled=True)).error)
        self.assertEqual((await self.call('ws_board_post_save',self.child,**data)).error,'unauthorized')
        self.assertEqual((await self.call('ws_board_post_save',self.conny,**{**data,'recipient_ids':['missing']})).error,'invalid_data')
        self.assertIsNone((await self.call('ws_board_post_save',self.conny,**data)).error)
        post=self.state['board_posts'][0]
        child=scope['_visible_state'](self.hub,Connection(self.child))['board_posts'][0]
        for k in ('recipient_ids','read_by','notified_ids','push_requested'): self.assertNotIn(k,child)
        self.assertFalse(child['read'])
        self.assertEqual((await self.call('ws_board_read',self.conny,post_id=post['id'],revision=1)).error,'unauthorized')
        self.assertEqual((await self.call('ws_board_read',self.child,post_id=post['id'],revision=0)).error,'conflict')
        self.assertIsNone((await self.call('ws_board_read',self.child,post_id=post['id'],revision=1)).error)
        self.assertIn('c',post['read_by'])
        self.assertIsNone((await self.call('ws_board_post_save',self.conny,**{**data,'post_id':post['id'],'revision':1,'pinned':False})).error)
        self.assertIn('c',post['read_by'])
        self.assertIsNone((await self.call('ws_board_post_save',self.conny,**{**data,'post_id':post['id'],'revision':2,'body':'Neuer Text'})).error)
        self.assertEqual(post['read_by'],{})
        self.assertEqual((await self.call('ws_board_read',self.child,post_id=post['id'],revision=2)).error,'conflict')
        self.assertEqual((await self.call('ws_board_post_save',self.conny,**{**data,'post_id':post['id'],'revision':1})).error,'conflict')
        await self.call('ws_board_settings_save',self.conny,enabled=False)
        self.assertEqual(scope['_visible_state'](self.hub,Connection(self.child))['board_posts'],[])
        self.assertEqual((await self.call('ws_board_read',self.child,post_id=post['id'],revision=3)).error,'unauthorized')
        self.assertEqual(len(self.state['board_posts']),1)
    async def test_board_expiry_and_admin_profile(self):
        await self.call('ws_board_settings_save',self.admin,enabled=True)
        self.assertEqual((await self.call('ws_board_reader_save',self.child,member_id='p')).error,'unauthorized')
        self.assertEqual((await self.call('ws_board_reader_save',self.admin,member_id='c')).error,'invalid_data')
        self.assertIsNone((await self.call('ws_board_reader_save',self.admin,member_id='p')).error)
        self.assertEqual(scope['_board_reader'](self.hub,Connection(self.admin)),'p')
        for expires in ('2026-12-26','2026-12-27'):
            await self.call('ws_board_post_save',self.admin,title='Test',body='Info',recipient_ids=['p','c'],expires=expires)
        posts=self.state['board_posts']
        self.assertEqual(len(scope['_visible_state'](self.hub,Connection(self.child))['board_posts']),1)
        self.assertEqual((await self.call('ws_board_read',self.child,post_id=posts[0]['id'],revision=1)).error,'unauthorized')
        self.assertIsNone((await self.call('ws_board_read',self.admin,post_id=posts[1]['id'],revision=1)).error)
        self.assertIn('p',posts[1]['read_by'])
        self.assertEqual((await self.call('ws_board_post_delete',self.child,post_id=posts[1]['id'])).error,'unauthorized')
    async def test_board_push_opt_in_quiet_and_dedup(self):
        await self.call('ws_board_settings_save',self.admin,enabled=True)
        await self.call('ws_board_post_save',self.admin,title='Privat',body='Privater Inhalt',recipient_ids=['c','p'],push_requested=True)
        self.state['push_settings']={'enabled':True,'devices':{'c':'phone_c','p':'phone_p'}}
        self.state['notification_center']={'categories':{'c':{'board':True}},'quiet_enabled':True,'quiet_start':11,'quiet_end':13}
        delivered=[]
        async def send(h,target,title,message):delivered.append((target,title,message))
        scope.update(_send_to_mobile=send,_mobile_services=lambda h:['phone_c','phone_p'],_reminder_local_now=lambda h:datetime(2026,12,27,12))
        await scope['_send_board_notifications'](self.hass)
        self.assertEqual(delivered,[])
        self.state['notification_center']['quiet_enabled']=False
        await scope['_send_board_notifications'](self.hass)
        await scope['_send_board_notifications'](self.hass)
        self.assertEqual(len(delivered),1)
        self.assertEqual(delivered[0][0],'phone_c')
        self.assertNotIn('Privat',delivered[0][2])
    async def test_chat_private_scopes_tablet_and_revoke(self):
        for m in self.state['members']:m['name']=m['id']
        self.state['members'].append({'id':'d','name':'D','role':'child'})
        self.state['child_users']['other']='d'
        self.assertEqual((await self.call('ws_chat_settings_save',self.child,enabled=True,child_ids=['c'])).error,'unauthorized')
        await self.grant()
        self.assertIsNone((await self.call('ws_chat_settings_save',self.conny,enabled=True,child_ids=['c','d'])).error)
        self.assertIsNone((await self.call('ws_board_reader_save',self.admin,member_id='p')).error)
        self.hub['tablet_selection']={'tablet':'c'}
        self.assertIsNone(scope['_chat_identity'](self.hub,Connection(self.tablet)))
        self.assertEqual((await self.call('ws_chat_state',self.tablet)).error,'unauthorized')
        data=dict(member_id='c',recipient_ids=['p'],thread_id='',body='Hallo',client_id='one')
        self.assertEqual((await self.call('ws_chat_send',self.child,**{**data,'member_id':'p'})).error,'unauthorized')
        sent=await self.call('ws_chat_send',self.child,**data)
        self.assertIsNone(sent.error);tid=sent.result['thread_id']
        duplicate=await self.call('ws_chat_send',self.child,**data)
        self.assertEqual(duplicate.result,sent.result)
        self.assertEqual(len(self.state['chat_threads'][0]['messages']),1)
        for u in (self.admin,self.conny,self.child,self.other):
            self.assertNotIn('chat_threads',scope['_visible_state'](self.hub,Connection(u)))
        self.assertEqual((await self.call('ws_chat_state',self.other)).result['threads'],[])
        self.assertEqual((await self.call('ws_chat_messages',self.other,member_id='d',thread_id=tid,before=0)).error,'unauthorized')
        self.assertEqual((await self.call('ws_chat_send',self.other,member_id='d',thread_id=tid,body='Fremd',client_id='x')).error,'unauthorized')
        idx=(await self.call('ws_chat_state',self.conny)).result
        self.assertEqual(idx['unread'],1)
        result=(await self.call('ws_chat_messages',self.conny,member_id='p',thread_id=tid,before=0)).result
        self.assertEqual(result['messages'][0]['body'],'Hallo')
        self.assertNotIn('client_id',result['messages'][0])
        self.assertIsNone((await self.call('ws_chat_read',self.conny,member_id='p',thread_id=tid,through_seq=1)).error)
        self.assertEqual((await self.call('ws_chat_state',self.conny)).result['unread'],0)
        self.assertEqual((await self.call('ws_chat_messages',self.child,member_id='c',thread_id=tid,before=0)).result['messages'][0]['read_by'],['p'])
        await self.call('ws_chat_settings_save',self.conny,enabled=True,child_ids=['d'])
        self.assertEqual((await self.call('ws_chat_state',self.child)).error,'unauthorized')
        self.assertEqual((await self.call('ws_chat_send',self.conny,member_id='p',thread_id=tid,body='Test',client_id='two')).error,'invalid_data')
        self.assertFalse((await self.call('ws_chat_state',self.conny)).result['threads'][0]['can_send'])
    async def test_chat_group_pagination_and_push(self):
        for m in self.state['members']:m['name']=m['id']
        self.state['members'].append({'id':'d','name':'D','role':'child'})
        self.state['child_users']['other']='d'
        await self.grant()
        await self.call('ws_chat_settings_save',self.conny,enabled=True,child_ids=['c','d'])
        sent=await self.call('ws_chat_send',self.conny,member_id='p',recipient_ids=['c','d'],name='Familie',body='Hi',client_id='first')
        tid=sent.result['thread_id']
        self.assertEqual((await self.call('ws_chat_state',self.other)).result['threads'][0]['name'],'Familie')
        for n in range(1,55):
            await self.call('ws_chat_send',self.conny,member_id='p',thread_id=tid,body=str(n),client_id=str(n))
        page=(await self.call('ws_chat_messages',self.child,member_id='c',thread_id=tid,before=0)).result
        self.assertEqual(len(page['messages']),50);self.assertTrue(page['has_more'])
        older=(await self.call('ws_chat_messages',self.child,member_id='c',thread_id=tid,before=page['messages'][0]['seq'])).result
        self.assertEqual(len(older['messages']),5);self.assertFalse(older['has_more'])
        self.state['push_settings']={'enabled':True,'devices':{'c':'phone_c','d':'phone_d'}}
        self.state['notification_center']={'categories':{'c':{'chat':True},'d':{'chat':True}},'quiet_enabled':True,'quiet_start':11,'quiet_end':13}
        delivered=[]
        async def send(h,target,title,message):delivered.append((target,title,message))
        scope.update(_send_to_mobile=send,_mobile_services=lambda h:['phone_c','phone_d'],_reminder_local_now=lambda h:datetime(2026,12,27,12))
        await scope['_send_chat_notifications'](self.hass);self.assertEqual(delivered,[])
        await self.call('ws_chat_read',self.child,member_id='c',thread_id=tid,through_seq=55)
        self.state['notification_center']['quiet_enabled']=False
        await scope['_send_chat_notifications'](self.hass);await scope['_send_chat_notifications'](self.hass)
        self.assertEqual(len(delivered),1);self.assertEqual(delivered[0][0],'phone_d');self.assertNotIn('Hi',delivered[0][2])
    async def test_money_permissions_and_ledger(self):
        self.state['members'].append({'id':'d','name':'D','role':'child'})
        self.state['child_users']['other']='d'
        self.assertEqual((await self.call('ws_money_settings_save',self.child,enabled=True)).error,'unauthorized')
        await self.grant()
        self.assertIsNone((await self.call('ws_money_settings_save',self.conny,enabled=True)).error)
        async def action(user,**fields):
            return await self.call('ws_money_action',user,member_id=fields.pop('member_id','c'),**fields)
        book=dict(action='book',amount_cents=1250,note='Geld',client_id='credit')
        for u in (self.child,self.tablet,self.other):
            self.assertEqual((await action(u,**book)).error,'unauthorized')
        for _ in range(2):
            self.assertIsNone((await action(self.conny,**book)).error)
        self.assertEqual((await action(self.conny,action='book',amount_cents=-2000,note='Zu viel',client_id='bad')).error,'invalid_data')
        self.assertIsNone((await action(self.conny,action='book',amount_cents=-250,note='Buch',client_id='debit')).error)
        own=(await self.call('ws_money_state',self.child)).result
        self.assertEqual(own['accounts'][0]['balance_cents'],1000)
        self.assertEqual(len(own['accounts'][0]['entries']),2)
        self.assertEqual([a['member_id'] for a in own['accounts']],['c'])
        self.assertEqual((await self.call('ws_money_state',self.other)).result['accounts'][0]['balance_cents'],0)
        self.assertEqual((await action(self.child,member_id='d',action='request_create',amount_cents=100,note='Fremd',client_id='x')).error,'unauthorized')
        self.hub['tablet_selection']={'tablet':'c'}
        self.assertEqual((await self.call('ws_money_state',self.tablet)).error,'unauthorized')
        for user in (self.admin,self.conny,self.child,self.tablet,self.other):
            self.assertNotIn('money_accounts',scope['_visible_state'](self.hub,Connection(user)))
    async def test_money_goals_and_approval(self):
        await self.call('ws_money_settings_save',self.admin,enabled=True)
        async def action(user=self.admin,**fields):
            return await self.call('ws_money_action',user,member_id='c',**fields)
        await action(action='book',amount_cents=1000,note='Start',client_id='start')
        result=await action(action='goal_save',note='Spiel',amount_cents=800,client_id='goal')
        self.assertIsNone(result.error)
        gid=result.result['accounts'][0]['goals'][0]['id']
        self.assertIsNone((await action(action='goal_reserve',goal_id=gid,amount_cents=600,expected_cents=0)).error)
        self.assertEqual((await action(action='goal_reserve',goal_id=gid,amount_cents=900,expected_cents=600)).error,'invalid_data')
        self.assertEqual((await action(action='goal_reserve',goal_id=gid,amount_cents=500,expected_cents=0)).error,'invalid_data')
        self.assertEqual((await action(action='book',amount_cents=-401,note='X',client_id='expense')).error,'invalid_data')
        request=await action(self.child,action='request_create',amount_cents=300,note='Buch',client_id='req')
        self.assertIsNone(request.error)
        rid=request.result['accounts'][0]['requests'][0]['id']
        self.assertEqual((await action(self.child,action='request_decide',request_id=rid,approve=True)).error,'unauthorized')
        for _ in range(2):
            approved=await action(action='request_decide',request_id=rid,approve=True)
            self.assertIsNone(approved.error)
        a=approved.result['accounts'][0]
        self.assertEqual((a['balance_cents'],a['reserved_cents'],a['available_cents'],a['entry_count']),(700,600,100,2))
        req=await action(self.child,action='request_create',amount_cents=100,note='X',client_id='req2')
        rid=req.result['accounts'][0]['requests'][0]['id']
        await action(action='request_decide',request_id=rid,approve=False)
        deleted=await action(action='goal_delete',goal_id=gid)
        self.assertEqual(deleted.result['accounts'][0]['available_cents'],700)
    async def test_money_monthly_schedule_and_pause(self):
        clock=scope['dt_util'].now
        try:
            await self.call('ws_money_settings_save',self.admin,enabled=True)
            r=await self.call('ws_money_action',self.admin,member_id='c',action='schedule',frequency='monthly',first_due='2026-12-31',amount_cents=500)
            self.assertIsNone(r.error)
            account=self.state['money_accounts']['c']
            for y,m,d,count,next_due in [(2027,1,31,2,'2027-02-28'),(2027,2,28,3,'2027-03-31'),(2027,3,31,4,'2027-04-30')]:
                scope['dt_util'].now=lambda:datetime(y,m,d,12)
                await scope['_money_run_due'](self.hass)
                await scope['_money_run_due'](self.hass)
                self.assertEqual(len(account['entries']),count)
                self.assertEqual(account['schedule']['next_due'],next_due)
            await self.call('ws_money_settings_save',self.admin,enabled=False)
            scope['dt_util'].now=lambda:datetime(2027,5,5,12)
            await scope['_money_run_due'](self.hass)
            self.assertEqual(len(account['entries']),4)
            await self.call('ws_money_settings_save',self.admin,enabled=True)
            self.assertEqual(account['schedule']['next_due'],'2027-05-31')
            await scope['_money_run_due'](self.hass)
            self.assertEqual(len(account['entries']),4)
            self.assertEqual(scope['_money_next_due'](date(2027,5,31),'weekly',31),date(2027,6,7))
        finally:
            scope['dt_util'].now=clock
    async def test_pet_permissions_and_shared_completion(self):
        scope['_reminder_local_now']=lambda h:datetime(2026,12,28,12)
        self.state['members'].append({'id':'d','name':'D','role':'child'})
        self.state['child_users']['other']='d'
        async def act(user=self.admin,**fields):
            return await self.call('ws_pet_action',user,**fields)
        self.assertEqual((await act(self.child,action='settings',enabled=True)).error,'unauthorized')
        await self.grant()
        self.assertIsNone((await act(self.conny,action='settings',enabled=True)).error)
        self.assertEqual((await act(self.child,action='profile',name='Hund',species='Hund')).error,'unauthorized')
        self.assertEqual((await act(action='profile',name='Hund',species='Hund',photo='https://example.org/a.jpg')).error,'invalid_data')
        created=await act(self.conny,action='profile',name='Hund',species='Hund')
        self.assertIsNone(created.error)
        pid=created.result['profiles'][0]['id']
        task=await act(action='task',pet_id=pid,name='Füttern',category='feed',start='2026-12-28',repeat='daily',assignees=['c','d'])
        self.assertIsNone(task.error)
        tid=task.result['tasks'][0]['id']
        await act(action='task',pet_id=pid,name='Nur C',category='care',start='2026-12-28',repeat='daily',assignees=['c'])
        a=(await self.call('ws_pet_state',self.other)).result
        self.assertEqual([t['id'] for t in a['tasks']],[tid])
        for u in (self.child,self.other):
            self.assertIsNone((await act(u,action='complete',task_id=tid,occurrence='2026-12-28')).error)
        self.assertEqual(len(self.state['pet_history']),1)
        self.assertEqual((await act(self.other,action='undo',task_id=tid,occurrence='2026-12-28')).error,'unauthorized')
        self.assertEqual((await self.call('ws_pet_state',self.other)).result['history'],[])
        self.assertIsNone((await act(self.conny,action='undo',task_id=tid,occurrence='2026-12-28')).error)
        await act(self.child,action='complete',task_id=tid,occurrence='2026-12-28')
        scope['_reminder_local_now']=lambda h:datetime(2026,12,29,12)
        self.assertFalse((await self.call('ws_pet_state',self.child)).result['tasks'][0]['completed'])
        self.assertEqual((await act(self.child,action='complete',task_id=tid,occurrence='2026-12-28')).error,'invalid_data')
        await act(action='profile_archive',pet_id=pid,enabled=False)
        self.assertEqual((await self.call('ws_pet_state',self.child)).result['profiles'],[])
        for u in (self.admin,self.conny,self.child,self.other):
            visible=scope['_visible_state'](self.hub,Connection(u))
            for key in ('pet_profiles','pet_tasks','pet_history','pet_notified'):self.assertNotIn(key,visible)
        await act(action='settings',enabled=False)
        self.assertEqual((await self.call('ws_pet_state',self.child)).error,'unauthorized')
    async def test_pet_weekly_once_and_reminders(self):
        scope['_reminder_local_now']=lambda h:datetime(2026,12,28,12)
        async def act(**fields):return await self.call('ws_pet_action',self.admin,**fields)
        await act(action='settings',enabled=True)
        result=await act(action='profile',name='Hund',species='Hund')
        pid=result.result['profiles'][0]['id']
        result=await act(action='task',pet_id=pid,name='Pflege',category='care',start='2026-12-28',repeat='weekly',assignees=['c'],clock='13:00',remind=True)
        t=result.result['tasks'][0]
        self.assertEqual(scope['_pet_occurrence'](t,date(2027,1,4)),'2027-01-04')
        self.assertIsNone(scope['_pet_occurrence'](t,date(2026,12,29)))
        self.assertEqual(scope['_pet_occurrence']({**t,'repeat':'once'},date(2026,12,29)),'2026-12-28')
        self.state['push_settings']={'enabled':True,'devices':{'c':'phone'}}
        self.state['notification_center']={'categories':{'c':{'pets':True}}}
        messages=[]
        async def send(h,target,title,message):messages.append((target,title,message))
        scope['_send_to_mobile']=send;scope['_mobile_services']=lambda h:['phone']
        await scope['_send_pet_notifications'](self.hass)
        self.assertEqual(messages,[])
        scope['_reminder_local_now']=lambda h:datetime(2026,12,28,13,5)
        await scope['_send_pet_notifications'](self.hass);await scope['_send_pet_notifications'](self.hass)
        self.assertEqual(len(messages),1)
        await act(action='complete',task_id=t['id'],occurrence='2026-12-28')
        scope['_reminder_local_now']=lambda h:datetime(2027,1,4,13,5)
        self.state['notification_center'].update(quiet_enabled=True,quiet_start=12,quiet_end=14)
        await scope['_send_pet_notifications'](self.hass)
        self.assertEqual(len(messages),1)
        self.state['notification_center']['quiet_enabled']=False
        await scope['_send_pet_notifications'](self.hass)
        self.assertEqual(len(messages),2)
    async def test_document_access_archive_and_delete(self):
        scope['_reminder_local_now']=lambda h:datetime(2026,12,28,12)
        self.state['members'].append({'id':'d','name':'D','role':'child'})
        self.state['child_users']['other']='d'
        async def act(user=self.admin,**fields):
            return await self.call('ws_document_action',user,**fields)
        self.assertEqual((await act(self.child,action='settings',enabled=True)).error,'unauthorized')
        await self.grant()
        self.assertIsNone((await act(self.conny,action='settings',enabled=True)).error)
        values=dict(action='save',client_id='one',title='Reisepass',category='identity',owner_id='c',expires='2027-01-05',reference='Mappe',shared_ids=['c'],reminder_ids=['p','c'])
        self.assertEqual((await act(self.child,**values)).error,'unauthorized')
        bad=await act(self.conny,**{**values,'reminder_ids':['d']})
        self.assertEqual(bad.error,'invalid_data')
        for _ in range(2):
            result=await act(self.conny,**values)
            self.assertIsNone(result.error)
        self.assertEqual(len(result.result['records']),1)
        rid=result.result['records'][0]['id']
        self.assertEqual(result.result['records'][0]['days_left'],8)
        self.assertEqual((await self.call('ws_document_state',self.other)).result['records'],[])
        child=(await self.call('ws_document_state',self.child)).result
        self.assertEqual(child['records'][0]['title'],'Reisepass')
        self.assertNotIn('shared_ids',child['records'][0]);self.assertNotIn('reminder_ids',child['records'][0]);self.assertNotIn('client_id',child['records'][0])
        self.hub['tablet_selection']={'tablet':'c'}
        self.assertEqual((await self.call('ws_document_state',self.tablet)).error,'unauthorized')
        for u in (self.admin,self.conny,self.child,self.other,self.tablet):
            self.assertNotIn('document_records',scope['_visible_state'](self.hub,Connection(u)))
        await act(self.conny,action='archive',record_id=rid,enabled=False)
        self.assertEqual((await self.call('ws_document_state',self.child)).result['records'],[])
        await act(self.conny,action='archive',record_id=rid,enabled=True)
        self.assertEqual(len((await self.call('ws_document_state',self.child)).result['records']),1)
        await act(self.conny,**{**values,'record_id':rid,'shared_ids':[],'reminder_ids':['p']})
        self.assertEqual((await self.call('ws_document_state',self.child)).result['records'],[])
        await act(self.conny,action='delete',record_id=rid)
        self.assertEqual(self.state['document_records'],[])
        await act(action='settings',enabled=False)
        self.assertEqual((await self.call('ws_document_state',self.child)).error,'unauthorized')
    async def test_document_expiry_reminder_and_privacy(self):
        scope['_reminder_local_now']=lambda h:datetime(2026,12,28,12)
        async def act(**fields):return await self.call('ws_document_action',self.admin,**fields)
        await act(action='settings',enabled=True)
        data=dict(action='save',client_id='test',title='Geheimer Titel',category='insurance',expires='2027-01-31',reminder_days=30,reminder_ids=['p'])
        result=await act(**data)
        self.assertIsNone(result.error)
        rid=result.result['records'][0]['id']
        self.state['push_settings']={'enabled':True,'devices':{'p':'phone'}}
        self.state['notification_center']={'categories':{'p':{'documents':True}}}
        sent=[]
        async def send(h,target,title,message):sent.append((target,title,message))
        scope['_send_to_mobile']=send;scope['_mobile_services']=lambda h:['phone']
        await scope['_send_document_notifications'](self.hass)
        self.assertEqual(sent,[])
        scope['_reminder_local_now']=lambda h:datetime(2027,1,1,12)
        await scope['_send_document_notifications'](self.hass);await scope['_send_document_notifications'](self.hass)
        self.assertEqual(len(sent),1)
        self.assertNotIn('Geheimer Titel',str(sent))
        await act(**{**data,'record_id':rid,'title':'Neuer Titel'})
        await scope['_send_document_notifications'](self.hass)
        self.assertEqual(len(sent),1)
        await act(**{**data,'record_id':rid,'expires':'2027-02-01'})
        scope['_reminder_local_now']=lambda h:datetime(2027,1,2,12)
        self.state['notification_center'].update(quiet_enabled=True,quiet_start=11,quiet_end=13)
        await scope['_send_document_notifications'](self.hass)
        self.assertEqual(len(sent),1)
        self.state['notification_center']['quiet_enabled']=False
        await scope['_send_document_notifications'](self.hass)
        self.assertEqual(len(sent),2)
        await act(action='archive',record_id=rid,enabled=False)
        await scope['_send_document_notifications'](self.hass)
        self.assertEqual(len(sent),2)
    async def test_print_week_permissions_and_minimal_snapshot(self):
        self.state['members'][0].update(name='Parent',birthday='1980-12-29')
        self.state['members'][1].update(name='Child')
        self.state['tasks']=[{'id':'in','title':'Inside','due':'2026-12-28','assignees':['c'],'description':'Private note'},
                             {'id':'out','title':'Outside','due':'2027-01-04','assignees':['c']}]
        self.state['events']=[{'id':'e','title':'Termin','start':'2026-12-28T08:00','end':'2026-12-28T09:00','members':[],'description':'Private'}]
        self.state['document_records']=[{'title':'Secret document'}]
        self.state['chat_threads']=[{'title':'Private chat'}]
        self.state['money_accounts']={'c':{'balance':100}}
        self.state['pets_enabled']=True
        self.state['pet_profiles']=[{'id':'dog','name':'Hund','photo':'Private'}]
        self.state['pet_tasks']=[{'id':'daily','pet_id':'dog','name':'Feed','repeat':'daily','start':'2026-12-28','assignees':['c'],'clock':'08:00','note':'Private'},
          {'id':'once','pet_id':'dog','name':'Vet','repeat':'once','start':'2026-12-30','assignees':['p']},
          {'id':'weekly','pet_id':'dog','name':'Walk','repeat':'weekly','start':'2026-12-29','assignees':['c']}]
        self.state['pet_history']=[{'task_id':'daily','occurrence':'2026-12-28'}]
        for u in (self.child,self.tablet,self.conny,self.other,self.system,self.inactive):
            self.assertEqual((await self.call('ws_print_week',u,start='2026-12-28')).error,'unauthorized')
        await self.grant()
        self.assertEqual((await self.call('ws_print_week',self.conny,start='2026-12-29')).error,'invalid_data')
        result=(await self.call('ws_print_week',self.conny,start='2026-12-28')).result
        self.assertEqual(result['end'],'2027-01-03')
        self.assertEqual([x['id'] for x in result['data']['tasks']],['in'])
        self.assertEqual(len(result['pets']),9)
        self.assertTrue(result['pets'][0]['completed'])
        self.assertEqual([x['date'] for x in result['pets'] if x['name']=='Vet'],['2026-12-30'])
        self.assertNotIn('Private',str(result));self.assertNotIn('Secret document',str(result))
        for key in ('document_records','chat_threads','money_accounts','pet_history','pet_profiles'):self.assertNotIn(key,result['data'])
        self.state['pets_enabled']=False
        self.assertEqual((await self.call('ws_print_week',self.admin,start='2026-12-28')).result['pets'],[])
    async def test_task_template_permissions_revision_and_presets(self):
        for m in self.state["members"]:m.update(name=m["id"],color="#123456")
        async def act(user=self.admin,**fields):
            return await self.call('ws_task_template_action',user,**fields)
        for u in (self.child,self.tablet,self.conny,self.other,self.system,self.inactive):
            self.assertEqual((await self.call('ws_task_template_state',u)).error,'unauthorized')
            self.assertEqual((await act(u,action='settings',enabled=True)).error,'unauthorized')
        await self.grant()
        self.assertIsNone((await act(self.conny,action='settings',enabled=True)).error)
        presets=(await self.call('ws_task_template_state',self.conny)).result['templates']
        self.assertEqual(len(presets),5)
        self.assertTrue(all(t['builtin'] for t in presets))
        self.assertEqual((await act(self.conny,action='delete',template_id=presets[0]['id'],revision=1)).error,'invalid_data')
        row={'title':'Test','description':'Details','offset':2,'repeat':'weekly','priority':'high','points':5}
        bad=await act(self.conny,action='save',client_id='bad',name='Bad',rows=[{**row,'points':101}])
        self.assertEqual(bad.error,'invalid_data')
        results=[]
        for _ in range(2):
            results.append((await act(self.conny,action='save',client_id='new',name='Test',rows=[row])).result)
        self.assertEqual(results[0]['template_id'],results[1]['template_id'])
        tid=results[0]['template_id']
        self.assertEqual(len(self.state['task_templates']),1)
        self.assertNotIn('client_id',results[0]['templates'][-1])
        changed=await act(self.conny,action='save',template_id=tid,revision=1,client_id='edit',name='Neu',rows=[row])
        self.assertIsNone(changed.error)
        retry=await act(self.conny,action='save',template_id=tid,revision=1,client_id='edit',name='Neu',rows=[row])
        self.assertEqual(retry.result['templates'][-1]['revision'],2)
        stale=await act(self.conny,action='save',template_id=tid,revision=1,client_id='other',name='Alt',rows=[row])
        self.assertEqual(stale.error,'invalid_data')
        for u in (self.admin,self.conny,self.child,self.tablet):
            state=scope['_visible_state'](self.hub,Connection(u))
            self.assertNotIn('task_templates',state);self.assertNotIn('task_template_runs',state)
    async def test_task_template_atomic_apply_and_existing_task_integration(self):
        async def act(user=self.admin,**fields):
            return await self.call('ws_task_template_action',user,**fields)
        await act(action='settings',enabled=True)
        rows=[{'title':'A','offset':0,'points':5,'repeat':'weekly'},{'title':'B','offset':2,'points':0}]
        saved=await act(action='save',client_id='new',name='Paket',rows=rows)
        tid=saved.result['template_id']
        base=dict(action='apply',template_id=tid,revision=1,client_id='batch')
        items=[{'index':0,'due':'2026-12-28','points':7,'assignees':['c']},{'index':1,'due':'2026-12-30','points':0,'assignees':['p']}]
        for invalid in [[items[0],{**items[1],'assignees':['missing']}],[items[0],{**items[1],'index':0}],[items[0],{**items[1],'points':-1}]]:
            self.assertEqual((await act(**base,items=invalid)).error,'invalid_data')
            self.assertEqual(self.state['tasks'],[])
        self.assertEqual((await act(self.child,**base,items=items)).error,'unauthorized')
        result=await act(**base,items=items)
        self.assertIsNone(result.error);self.assertEqual(result.result['created'],2)
        self.assertEqual(len(result.result['tasks']),2)
        repeat=await act(**base,items=items)
        self.assertTrue(repeat.result['duplicate']);self.assertEqual(len(self.state['tasks']),2)
        mine=scope['_visible_state'](self.hub,Connection(self.child))['tasks']
        self.assertEqual(len(mine),1);self.assertEqual(mine[0]['points'],7)
        self.assertEqual(mine[0]['repeat_anchor'],'2026-12-28')
        self.assertIsNone((await self.call('ws_task_toggle',self.child,task_id=mine[0]['id'],member_id='c')).error)
        self.assertEqual(self.state['point_entries'][0]['amount'],7)
        self.assertTrue(any(t['due']=='2027-01-04' for t in self.state['tasks']))
        self.assertIsNone((await act(action='delete',template_id=tid,revision=1)).error)
        self.assertEqual(len(self.state['tasks']),3)
        await act(action='settings',enabled=False)
        self.assertEqual((await act(**base,items=items)).error,'unauthorized')
    async def test_chat_immediate_push_and_badge_privacy(self):
        await self.grant()
        for m in self.state['members']:m['name']=m['id']
        await self.call('ws_chat_settings_save',self.conny,enabled=True,child_ids=['c'])
        self.state['push_settings']={'enabled':True,'devices':{'c':'phone_c'}}
        self.state['notification_center']={'categories':{'c':{'chat':True}}}
        sent=[];jobs=[];started=asyncio.Event();release=asyncio.Event()
        async def send(h,target,title,message):
            sent.append((target,title,message));started.set()
            if len(sent)==1:await release.wait()
        scope.update(_send_to_mobile=send,_mobile_services=lambda h:['phone_c'],_reminder_local_now=lambda h:datetime(2026,12,27,12))
        self.hass.async_create_task=lambda coro:jobs.append(asyncio.create_task(coro))
        first=await self.call('ws_chat_send',self.conny,member_id='p',recipient_ids=['c'],body='Geheim',client_id='one')
        self.assertIsNone(first.error);self.assertEqual(len(jobs),1)
        await asyncio.wait_for(started.wait(),1)
        tid=first.result['thread_id']
        second=await self.call('ws_chat_send',self.conny,member_id='p',thread_id=tid,body='Noch geheim',client_id='two')
        self.assertEqual(len(jobs),2)
        await asyncio.sleep(0);release.set();await asyncio.gather(*jobs)
        self.assertEqual(len(sent),2);self.assertTrue(all('geheim' not in x[2].lower() for x in sent))
        await scope['_send_chat_notifications'](self.hass);self.assertEqual(len(sent),2)
        badge=await self.call('ws_chat_badge',self.child)
        self.assertEqual(badge.result['unread'],2);self.assertNotIn('Geheim',str(badge.result));self.assertEqual(badge.result['member_id'],'c')
        self.assertEqual((await self.call('ws_chat_badge',self.conny)).result['unread'],0)
        self.assertEqual((await self.call('ws_chat_badge',self.tablet)).error,'unauthorized')
        self.state['notification_center'].update(quiet_enabled=True,quiet_start=11,quiet_end=13)
        self.assertTrue((await self.call('ws_chat_badge',self.child)).result['quiet'])
        await self.call('ws_chat_send',self.conny,member_id='p',thread_id=tid,body='Ruhezeit',client_id='three')
        await asyncio.gather(*jobs);self.assertEqual(len(sent),2)
        self.state['notification_center']['quiet_enabled']=False
        await scope['_send_chat_notifications'](self.hass);self.assertEqual(len(sent),3)

    async def test_family_goals_progress_permissions_and_snapshot(self):
        await self.grant()
        async def act(user=self.conny,**p):return await self.call('ws_family_goal_action',user,**p)
        self.assertEqual((await act(self.child,action='settings',enabled=True)).error,'unauthorized')
        await act(action='settings',enabled=True)
        today=scope['dt_util'].now().date().isoformat()
        d=dict(action='save',client_id='goal',title='Gemeinsam',reward='Spieleabend',metric='both',target=2,start=today,end=today)
        for bad in ({'target':0},{'metric':'bad'},{'start':'2020-01-01'},{'end':'2000-01-01'}):
            self.assertEqual((await act(**{**d,**bad})).error,'invalid_data')
        created=await act(**d);self.assertIsNone(created.error);g=created.result['goals'][0];gid=g['id']
        self.assertEqual(len((await act(**d)).result['goals']),1)
        self.assertEqual((await act(action='claim',goal_id=gid,revision=1)).error,'invalid_data')
        self.state['task_completions']=[{'task_id':'t','member_id':'c','date':today}]*2
        self.state['routine_checks']=[{'routine_id':'r','step_id':'s','member_id':'p','date':today}]*2
        child=await self.call('ws_family_goals_state',self.child)
        self.assertEqual(child.result['goals'][0]['count'],2)
        self.assertNotIn('client_id',child.result['goals'][0]);self.assertFalse(child.result['goals'][0]['can_claim'])
        self.assertEqual((await act(self.child,action='claim',goal_id=gid,revision=1)).error,'unauthorized')
        self.assertTrue((await self.call('ws_family_goals_state',self.conny)).result['goals'][0]['can_claim'])
        done=await act(action='claim',goal_id=gid,revision=1);self.assertIsNone(done.error)
        self.assertEqual(done.result['goals'][0]['count'],2)
        self.state['task_completions']=[];self.state['routine_checks']=[]
        self.assertEqual((await self.call('ws_family_goals_state',self.child)).result['goals'][0]['count'],2)
        self.assertEqual((await act(action='claim',goal_id=gid,revision=2)).error,'invalid_data')
        self.assertNotIn('family_goals',scope['_visible_state'](self.hub,Connection(self.admin)))
        await act(action='archive',goal_id=gid,revision=2,enabled=False)
        self.assertEqual((await self.call('ws_family_goals_state',self.child)).result['goals'],[])
        await act(action='settings',enabled=False)
        self.assertEqual(len(self.state['family_goals']),1)
        self.assertEqual((await self.call('ws_family_goals_state',self.child)).error,'unauthorized')

    async def test_gift_private_plans_and_archive(self):
        for m in self.state["members"]:m.update(name=m["id"],color="#123456")
        await self.grant()
        async def act(user=self.admin,**kw):
            return await self.call('ws_gift_action',user,**kw)
        for u in (self.child,self.tablet,self.other,self.system,self.inactive):
            self.assertEqual((await self.call('ws_gift_state',u)).error,'unauthorized')
            self.assertEqual((await act(u,action='settings',enabled=True)).error,'unauthorized')
        self.assertIsNone((await act(action='settings',enabled=True)).error)
        data=dict(action='save',client_id='plan',recipient_id='p',due='2027-01-30',occasion='Geburtstag',budget=4000,
                  items=[{'title':'Überraschung','cents':1250,'status':'bought','note':'Versteck'},{'title':'Idee','cents':None,'status':'idea'}])
        res=await act(**data)
        self.assertIsNone(res.error);plan=res.result['plans'][0];pid=plan['id']
        self.assertNotIn('owner_uid',plan);self.assertNotIn('client_id',plan)
        self.assertEqual(len((await act(**data)).result['plans']),1)
        self.assertEqual((await self.call('ws_gift_state',self.conny)).result['plans'],[])
        # Even another manager who knows the ID cannot read or change the plan.
        for action in ('archive','delete'):
            self.assertEqual((await act(self.conny,action=action,plan_id=pid,revision=1)).error,'invalid_data')
        self.assertEqual((await act(self.conny,**{**data,'plan_id':pid,'revision':1})).error,'invalid_data')
        own=await act(self.conny,**{**data,'occasion':'Eigen','items':[]})
        self.assertEqual(len(own.result['plans']),1);self.assertNotEqual(own.result['plans'][0]['id'],pid)
        for u in (self.admin,self.conny,self.child,self.tablet):
            state=scope['_visible_state'](self.hub,Connection(u))
            self.assertNotIn('gift_plans',state)
            self.assertNotIn('Überraschung',str(state))
        edited=await act(**{**data,'plan_id':pid,'revision':1,'client_id':'edit','budget':5000})
        self.assertEqual(edited.result['plans'][0]['revision'],2)
        self.assertEqual((await act(**{**data,'plan_id':pid,'revision':1,'client_id':'stale'})).error,'invalid_data')
        archived=await act(action='archive',plan_id=pid,revision=2,enabled=False)
        self.assertTrue(archived.result['plans'][0]['archived'])
        await act(action='settings',enabled=False)
        self.assertEqual((await self.call('ws_gift_state',self.admin)).result['plans'],[])
        self.assertEqual(len(self.state['gift_plans']),2)
        await act(action='settings',enabled=True)
        self.assertEqual(len((await self.call('ws_gift_state',self.admin)).result['plans']),1)
        self.assertIsNone((await act(action='delete',plan_id=pid,revision=3)).error)
        self.assertEqual(len(self.state['gift_plans']),1)

    async def test_gift_validation_atomic_and_revoke(self):
        await self.grant()
        await self.call('ws_gift_action',self.admin,action='settings',enabled=True)
        data=dict(action='save',client_id='new',recipient_id='c',occasion='Weihnachten',due='2027-12-24',budget=0,items=[])
        for bad in ({'budget':True},{'budget':-1},{'budget':1.5},{'due':'2027-02-29'},{'due':''},{'recipient_id':'missing'},
                    {'items':[{'title':'A','cents':-1}]},{'items':[{'title':'A','status':'unknown'}]},{'items':[{'title':'A','note':'x'*301}]},
                    {'items':[{'title':'A'}]*41}):
            self.assertEqual((await self.call('ws_gift_action',self.conny,**{**data,**bad})).error,'invalid_data')
            self.assertEqual(self.state['gift_plans'],[])
        self.assertIsNone((await self.call('ws_gift_action',self.conny,**data)).error)
        await self.grant(enabled=False)
        self.assertEqual((await self.call('ws_gift_state',self.conny)).error,'unauthorized')
        self.assertEqual(len(self.state['gift_plans']),1)

    async def test_checklist_progress_and_repeat(self):
        data=dict(task_id='',title='Schultasche',description='',due='2026-12-27',priority='normal',
                  assignees=['p','c'],repeat='daily',points=4,icon='✅',checklist=['Hefte','Jause'])
        self.assertIsNone((await self.call('ws_task_save',self.admin,**data)).error)
        task=self.state['tasks'][0];tid=task['id']
        async def step(user,mid,index,checked=True,**kw):
            return await self.call('ws_task_checklist_set',user,task_id=kw.get('task_id',tid),member_id=mid,index=index,
                                   checked=checked,step=kw.get('step',data['checklist'][index]))
        async def toggle(user,mid):
            return await self.call('ws_task_toggle',user,task_id=tid,member_id=mid)
        self.assertEqual((await toggle(self.child,'c')).error,'invalid_data')
        self.assertEqual((await step(self.child,'p',0)).error,'unauthorized')
        self.assertEqual((await step(self.other,'c',0)).error,'unauthorized')
        self.assertEqual((await step(self.admin,'c',0,step='Alt')).error,'invalid_data')
        await step(self.admin,'p',0);await step(self.child,'c',1);await step(self.child,'c',1)
        self.assertEqual(task['checklist_progress'],{'p':[0],'c':[1]})
        await step(self.child,'c',1,False);await step(self.child,'c',1)
        mine=scope['_visible_state'](self.hub,Connection(self.child))['tasks'][0]
        self.assertEqual(mine['checklist_progress'],{'c':[1]})
        self.assertEqual((await toggle(self.child,'c')).error,'invalid_data')
        self.assertEqual((await self.call('ws_task_save',self.admin,**{**data,'task_id':tid,'checklist':['Neu']})).error,'invalid_data')
        await step(self.child,'c',0)
        self.assertIsNone((await toggle(self.child,'c')).error)
        self.assertEqual(len(self.state['point_entries']),1)
        self.assertEqual((await step(self.child,'c',0,False)).error,'invalid_data')
        self.assertEqual(len(self.state['tasks']),1)
        await step(self.admin,'p',1)
        self.assertIsNone((await toggle(self.admin,'p')).error)
        self.assertEqual(len(self.state['tasks']),2)
        successor=self.state['tasks'][1]
        self.assertEqual(successor['checklist'],data['checklist'])
        self.assertEqual(successor['checklist_progress'],{})
        self.assertEqual(successor['due'],'2026-12-28')
        await step(self.child,'c',0,task_id=successor['id'])
        self.assertEqual((await toggle(self.child,'c')).error,'invalid_data')
        self.assertEqual(len(self.state['tasks']),2)

    async def test_checklist_template_and_legacy_tasks(self):
        legacy={'id':'legacy','title':'Alt','done':True,'assignees':['c']}
        self.state['tasks'].append(legacy.copy())
        async def act(**kw):return await self.call('ws_task_template_action',self.admin,**kw)
        await act(action='settings',enabled=True)
        invalid=await act(action='save',client_id='bad',name='Bad',rows=[{'title':'A','checklist':[''] }])
        self.assertEqual(invalid.error,'invalid_data')
        saved=await act(action='save',client_id='new',name='Paket',rows=[{'title':'A','repeat':'weekly','checklist':['Eins','Zwei']}])
        tid=saved.result['template_id']
        result=await act(action='apply',template_id=tid,revision=1,client_id='run',items=[{'index':0,'due':'2026-12-28','assignees':['c']}])
        self.assertIsNone(result.error)
        self.assertEqual(self.state['tasks'][0],legacy)
        self.assertEqual(self.state['tasks'][1]['checklist'],['Eins','Zwei'])
        self.assertEqual(self.state['tasks'][1]['checklist_progress'],{})
        await act(action='delete',template_id=tid,revision=1)
        self.assertEqual(len(self.state['tasks']),2)

    async def test_weekly_review_comparison_and_timezone(self):
        now=datetime(2026,12,30,12,tzinfo=ZoneInfo('Europe/Vienna'))
        self.state['members'][0].update(name='Parent')
        self.state['members'][1].update(name='Child')
        self.state['task_completions']=[
            {'member_id':'c','task_id':'a','date':'2026-12-28'},
            {'member_id':'c','task_id':'a','date':'2026-12-28'},
            {'member_id':'c','task_id':'b','date':'2026-12-30'},
            {'member_id':'c','task_id':'future','date':'2026-12-31'},
            {'member_id':'c','task_id':'prev','date':'2026-12-21'},
            {'member_id':'c','task_id':'prev-late','date':'2026-12-24'},
            {'member_id':'p','task_id':'parent','date':'2026-12-29'}]
        self.state['routine_checks']=[{'member_id':'c','routine_id':'r','step_id':'s','date':'2026-12-29'}]*2
        self.state['point_entries']=[
            {'id':'1','member_id':'c','amount':5,'kind':'earned','at':'2026-12-27T23:30:00+00:00'},
            {'id':'2','member_id':'c','amount':-2,'kind':'redeemed','at':'2026-12-28T10:00:00+01:00'},
            {'id':'3','member_id':'c','amount':2,'kind':'earned','at':'2026-12-21T10:00:00+01:00'},
            {'id':'4','member_id':'c','amount':99,'kind':'earned','at':'2026-12-24T10:00:00+01:00'},
            {'id':'5','member_id':'p','amount':8,'kind':'earned','at':'2026-12-28T11:00:00+01:00'}]
        result=scope['_review_summary'](self.state,now,0,{'c','p'})
        self.assertEqual((result['start'],result['end'],result['through']),('2026-12-28','2027-01-03','2026-12-30'))
        self.assertEqual(result['previous_through'],'2026-12-23')
        self.assertEqual([x['member_id'] for x in result['profiles']],['p','c'])
        child=result['profiles'][1]
        self.assertEqual(child['totals'],{'tasks':2,'steps':1,'stars':5})
        self.assertEqual(child['previous'],{'tasks':1,'steps':0,'stars':2})
        self.assertEqual(child['active_days'],3);self.assertIn('regular',child['highlights'])
        self.assertEqual(child['days'][0]['counts']['stars'],5)
        self.assertIsNone(child['days'][3]['counts'])
        self.assertEqual(result['total'],{'tasks':3,'steps':1,'stars':13})
        old=scope['_review_summary'](self.state,now,1,{'c'})
        self.assertEqual(old['profiles'][0]['totals']['tasks'],2)
        self.assertEqual(old['profiles'][0]['totals']['stars'],101)
    async def test_weekly_review_permissions_and_shared_goal(self):
        scope['_reminder_local_now']=lambda h:datetime(2026,12,28,12)
        self.state['members'][0].update(name='Parent');self.state['members'][1].update(name='Child')
        self.state['family_challenge']={'enabled':True,'goal':3,'reward_title':'Ausflug','reward_emoji':'🎁'}
        self.state['task_completions']=[{'member_id':'c','task_id':'a','date':'2026-12-28'},{'member_id':'p','task_id':'b','date':'2026-12-28'}]
        self.assertEqual((await self.call('ws_weekly_review',self.child,offset=0)).error,'unauthorized')
        settings=dict(enabled=True,children=True,family_goal=True)
        for u in (self.child,self.tablet,self.conny,self.other,self.system,self.inactive):
            self.assertEqual((await self.call('ws_weekly_review_settings_save',u,**settings)).error,'unauthorized')
        await self.grant()
        parent=await self.call('ws_weekly_review_settings_save',self.conny,**settings)
        self.assertIsNone(parent.error);self.assertEqual(len(parent.result['profiles']),2)
        child=(await self.call('ws_weekly_review',self.child,offset=0)).result
        self.assertEqual([p['member_id'] for p in child['profiles']],['c'])
        self.assertEqual(child['total']['tasks'],1)
        self.assertEqual(child['goal']['count'],2)
        self.assertIsNone((await self.call('ws_weekly_review',self.child,offset=1)).result['goal'])
        self.hub['tablet_selection']={'tablet':'c'}
        self.assertEqual((await self.call('ws_weekly_review',self.tablet,offset=0)).result['profiles'][0]['member_id'],'c')
        self.assertEqual((await self.call('ws_weekly_review',self.child,offset=9)).error,'invalid_data')
        await self.call('ws_weekly_review_settings_save',self.admin,enabled=True,children=False,family_goal=False)
        self.assertEqual((await self.call('ws_weekly_review',self.child,offset=0)).error,'unauthorized')
        self.assertIsNone((await self.call('ws_weekly_review',self.conny,offset=0)).result['goal'])
        await self.call('ws_weekly_review_settings_save',self.admin,enabled=False,children=True,family_goal=True)
        self.assertEqual((await self.call('ws_weekly_review',self.conny,offset=0)).result['profiles'],[])
    async def test_tablet_and_inactive_fail_closed(self):
        await self.grant()
        self.conny.is_active=False
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.conny)))
        self.conny.is_active=True;self.state['tablet_user_id']='conny'
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.conny)))
if __name__=='__main__':unittest.main()
