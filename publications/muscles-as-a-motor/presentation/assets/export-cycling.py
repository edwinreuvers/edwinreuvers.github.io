"""Export the two original simulations for the offline presentation.
Geometry and VAS order verified against martin-lep-cycling/functions/parameters.py:
segments = crank, foot, shank, thigh; muscle index 3 = VAS (zero based).
No normalization or amplitude changes are applied to the source trajectories.
"""
from pathlib import Path
import json
import numpy as np

root = Path(__file__).resolve().parent
lengths = [.17, .165, .458, .4851]
result = {'segmentLengths': lengths, 'vasIndex': 3, 'displayCycleSeconds': 4, 'conditions': []}
for filename in ['LEP50_110rpm.npz', 'ampOPTps000_110rpm.npz']:
    with np.load(root / filename, allow_pickle=False) as z:
        t, phi, phid = z['time'], z['phi'], z['phid']
        assert bool(z['solver_success'])
        assert np.all(np.diff(t) > 0) and np.isclose(t[-1]-t[0], 60/110)
        assert np.isclose(phi[0, 0]-phi[0, -1], 2*np.pi)
        assert np.allclose(z['lmtc'][3], .213053 + .042*(phi[3]-phi[2]))
        points = np.cumsum(np.array(lengths)[:, None, None] * np.stack([np.cos(phi), np.sin(phi)], axis=-1), axis=0)
        assert np.max(np.ptp(points[-1], axis=0)) < 1e-6
        result['conditions'].append({
            'source': filename, 'time': t.tolist(), 'phi': phi.T.tolist(), 'phid': phid.T.tolist(),
            'vas': z['lmtc'][3].tolist(), 'vasVelocity': (.042*(phid[3]-phid[2])).tolist(),
            'ampo': float(z['AMPO']),
            'downstrokeFraction': float(np.interp(np.pi/2, -phi[0], t) / t[-1]),
        })
(root / 'cycling-data.js').write_text('window.CYCLING_DATA = ' + json.dumps(result, separators=(',', ':'), allow_nan=False) + ';\n')
print('Exported original trajectories; verified VAS mapping and fixed hip geometry.')
