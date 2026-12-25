import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
s=importlib.util.spec_from_file_location('buttons',Path(__file__).resolve().parents[1]/'runtime/buttons.py')
b=importlib.util.module_from_spec(s);s.loader.exec_module(b)
class Buttons(unittest.TestCase):
 def test_only_physical_control_edges(self):
  self.assertEqual(b.key_event(1,116,1),'sleep-button-press')
  self.assertEqual(b.key_event(1,115,0),'volume-up-button-release')
  for event in [(3,116,1),(1,30,1),(1,116,2)]:self.assertIsNone(b.key_event(*event))
 def test_backlight_validation_and_wake(self):
  with tempfile.TemporaryDirectory() as d,patch.object(b,'BACKLIGHT',Path(d)):
   (Path(d)/'max_brightness').write_text('1023')
   b.control({'operation':'screen','enabled':False,'level':.5})
   self.assertEqual((Path(d)/'brightness').read_text(),'0')
   b.control({'operation':'screen','enabled':True,'level':.5})
   self.assertEqual((Path(d)/'brightness').read_text(),'512')
   for p in [{'operation':'screen','enabled':True,'level':-1},{'operation':'volume','level':float('nan')},{'operation':'exec','command':'true'}]:
    with self.assertRaises(ValueError):b.control(p)

 def test_dimming_does_not_repeat_logind_calls(self):
  with tempfile.TemporaryDirectory() as d,patch.object(b,'BACKLIGHT',Path(d)),patch.object(b,'session_idle',None),patch.object(b,'set_session_idle',return_value=True) as idle:
   (Path(d)/'max_brightness').write_text('1000')
   for enabled,level in [(True,.5),(True,.4),(False,0),(False,.3),(True,.3)]:
    b.control({'operation':'screen','enabled':enabled,'level':level})
   self.assertEqual([call.args for call in idle.call_args_list],[(False,),(True,),(False,)])
   self.assertEqual((Path(d)/'brightness').read_text(),'300')

 def test_display_state_updates_all_logind_sessions(self):
  import subprocess
  rows = [['1',32011,'droidian','','/org/freedesktop/login1/session/_31'],
          ['c2',32011,'droidian','seat0','/org/freedesktop/login1/session/c2'],
          ['2',1000,'tester','','/org/freedesktop/login1/session/_32']]
  listing = subprocess.CompletedProcess([],0,b.json.dumps({'data':[rows]}))
  for first_status in (0,1):
   with patch.object(b.subprocess,'run') as run:
    run.side_effect=[listing,subprocess.CompletedProcess([],first_status,'','error'),
                     subprocess.CompletedProcess([],0,'','')]
    self.assertEqual(b.set_session_idle(True),first_status==0)
    calls=[call.args[0] for call in run.call_args_list[1:]]
    self.assertEqual([cmd[4] for cmd in calls],[rows[0][-1],rows[1][-1]])
    self.assertTrue(all(cmd[-2:]==['b','true'] for cmd in calls))

 def test_vibration_pattern_progresses_without_blocking_and_can_be_cancelled(self):
  with tempfile.TemporaryDirectory() as d,patch.object(b,'VIBRATOR',Path(d)),patch.object(b.time,'monotonic',return_value=10):
   (Path(d)/'trigger').write_text('[transient]')
   v=b.Vibration();v.start([200,100,300])
   self.assertEqual((Path(d)/'trigger').read_text(),'none')
   self.assertEqual((Path(d)/'brightness').read_text(),'255')
   self.assertEqual(v.deadline,10.2)
   v.advance(10.1);self.assertEqual((Path(d)/'brightness').read_text(),'255')
   v.advance(10.2);self.assertEqual((Path(d)/'brightness').read_text(),'0')
   v.advance(10.31);self.assertEqual((Path(d)/'brightness').read_text(),'255')
   v.advance(10.62);self.assertEqual((Path(d)/'brightness').read_text(),'0')
   v.start([200]);v.start([]);self.assertIsNone(v.deadline);self.assertEqual((Path(d)/'brightness').read_text(),'0')
   for pattern in [None,[-1],[True],[10001],[5000,5001],[1]*33]:
    with self.assertRaises(ValueError):v.start(pattern)

 def test_wake_recovery_waits_for_gaia_and_recovers_if_unresponsive(self):
  with tempfile.TemporaryDirectory() as d,patch.object(b,'BACKLIGHT',Path(d)):
   (Path(d)/'max_brightness').write_text('1000')
   (Path(d)/'brightness').write_text('0')
   recovery=b.WakeRecovery()
   with patch.object(b,'wake_recovery',recovery):
    recovery.arm(10);recovery.advance(11)
    self.assertEqual((Path(d)/'brightness').read_text(),'0')
    b.control({'operation':'screen','enabled':True,'level':.3})
    self.assertFalse(recovery.advance(12))
    self.assertEqual((Path(d)/'brightness').read_text(),'300')
    b.control({'operation':'screen','enabled':False,'level':.3})
    recovery.arm(20);self.assertTrue(recovery.advance(21.6))
    self.assertFalse(recovery.advance(22))
    self.assertEqual((Path(d)/'brightness').read_text(),'500')
