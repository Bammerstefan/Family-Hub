"""Isolated tests of real handler bodies, without a running Home Assistant."""
import ast, asyncio, unittest
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4

path=Path(__file__).resolve().parents[1]/'custom_components/bamlabs_family_hub/__init__.py'
source=ast.parse(path.read_text())
names={'_owner','_parent_member','_family_manager','_prune_parent_access','_child_member','_visible_state',
       'ws_parent_access_save','ws_task_save','ws_task_delete','ws_child_assign','ws_member_save','ws_backup_export','ws_calendar_select',
       'ws_tablet_settings_save','ws_pro_license_clear','ws_push_settings_save'}
nodes=[]
for node in source.body:
    if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef)) and node.name in names:
        node.decorator_list=[]
        nodes.append(node)
scope={'DOMAIN':'family','uuid4':uuid4,'_pro_license_status':lambda s:{},'_pro_kids_enabled':lambda s:False,
       '_meal_planner_installed':lambda h:False,'_challenge_progress':lambda s:0,'_text':lambda v,n:v[:n],
       '_optional_date':lambda v:v,'_routine_icon':lambda v:v}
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
                    'parent_access':{},'tablet_user_id':'tablet','pro_license_token':'do-not-expose','push_settings':{'devices':{}}}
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
    async def test_tablet_and_inactive_fail_closed(self):
        await self.grant()
        self.conny.is_active=False
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.conny)))
        self.conny.is_active=True;self.state['tablet_user_id']='conny'
        self.assertFalse(scope['_family_manager'](self.hub,Connection(self.conny)))
if __name__=='__main__':unittest.main()
