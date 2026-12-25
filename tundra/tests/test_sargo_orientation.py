import runpy
import unittest
from pathlib import Path

sensor = runpy.run_path(Path(__file__).resolve().parents[1]/'runtime/sargo-orientation.py')


class Orientation(unittest.TestCase):
    def test_absolute_orientation(self):
        for magnetic, alpha in [((0,20,-40),0), ((-20,0,-40),270), ((0,-20,-40),180)]:
            orientation = sensor['magnetic_orientation']((0,0,9.81), magnetic)
            self.assertAlmostEqual(orientation['alpha'], alpha)
            self.assertAlmostEqual(orientation['beta'], 0)
            self.assertAlmostEqual(orientation['gamma'], 0)

    def test_undefined_heading(self):
        self.assertIsNone(sensor['magnetic_orientation']((0,0,0),(1,20,30)))
        self.assertIsNone(sensor['magnetic_orientation']((0,0,9.81),(0,0,30)))

    def test_rotation_dwell_independent_of_sample_rate(self):
        for step in (40,200):
            rotation = sensor['RotationFilter']()
            changes = [ms for ms in range(0,801,step) if rotation.change('normal',ms*1000000)]
            self.assertEqual(changes, [400])
            for ms,value in [(900,'left-up'),(980,None),(1140,'left-up'),(1360,'normal')]:
                self.assertIsNone(rotation.change(value,ms*1000000))

    def test_slow_hal_samples_can_turn_the_screen(self):
        rotation = sensor['RotationFilter']()
        changes = [rotation.change(v, ms * 1000000) for ms, v in
                   [(0, 'normal'), (800, 'normal'), (1600, 'right-up'), (2400, 'right-up')]]
        self.assertEqual(changes, [None, 'normal', None, 'right-up'])

    def test_return_near_boundary_and_flat_pose(self):
        rotation = sensor['RotationFilter']()
        events = []
        for ms in range(0,3200,100):
            value = 'normal' if ms<600 or 1400<=ms<2100 else 'right-up'
            if rotation.change(value, ms*1000000):
                events.append(value)
        self.assertEqual(events, ['normal','right-up'])
        self.assertIsNone(sensor['orientation'](7.2,0,6.6))
