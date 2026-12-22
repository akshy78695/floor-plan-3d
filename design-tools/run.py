import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
import lib, scenes

args = sys.argv[1:]
res = int(os.environ.get('RES', '720')); spp = int(os.environ.get('SPP', '64'))
out = os.environ.get('OUT', 'out')
names = args or list(scenes.R)
for n in names:
    t = time.time()
    lib._mats.clear()
    lib.reset(res, spp)
    scenes.R[n]()
    lib.render(os.path.join(out, n + '.png'))
    print('RENDERED', n, round(time.time() - t, 1), flush=True)
