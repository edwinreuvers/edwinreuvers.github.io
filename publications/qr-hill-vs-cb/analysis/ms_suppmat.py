"""Read the saved quick-releases and print the numbers used in Results.

Run with: python analysis/summarise_results.py
Shortening is positive; all length outcomes are in micrometres.
"""

# %% Settings
from pathlib import Path
import numpy as np
import pandas as pd

base_dir = Path.cwd().parent
data_dir = base_dir / 'data'
t_start = 0.3
mtc_shortening = 200.0  # Each quick-release reduces MTC length by 0.2 mm.

# %% Read each release
protocol = 'real'

rows = []
for i_exp in [4,7,10]:
    filename = f'step_QR{i_exp:02d}.csv'
    filepath = data_dir / filename
    
    data = pd.read_csv(filepath)
    time = data['Time [s]']
    lmtc = data['Lmtc_hill [m]']
    lce_hill = data['Lce_hill [m]']
    lce_hux = data['Lce_hux [m]']
    fsee_hill = data['Fsee_hill [N]']
    fsee_hux = data['Fsee_hux [N]']
    fce_hill = data['Fce_hill [N]']
    fce_hux = data['Fce_hux [N]']
    lsee_hux = lmtc-lce_hux
    
    i = int(np.argmin(np.abs(time-t_start)))
    
    lce_preQR = lce_hux[i] * 1e3
    kce_hux = (fce_hux[i]-fce_hux[i+1]) / (lce_hux[i]-lce_hux[i+1]) / 1e3
    ksee_hux = (fsee_hux[i]-fsee_hux[i+1]) / (lsee_hux[i]-lsee_hux[i+1]) / 1e3
    delta_lce = (lce_hux[i]-lce_hux[i+1])*1e6
    
    print(f'Pre-release CE length = {lce_preQR:0.1f} mm, ' +  
          f'Effective CE stiffness = {kce_hux:0.1f} N/mm, ' +
          f'Effective SEE stiffness = {ksee_hux:0.1f} N/mm, ' +
          f'Instantaneous decrease in CE length = {delta_lce:0.1f} mm')
    
    rows.append({
        'Experiment': i_exp,
        'Pre-release CE length [mm]': lce_preQR,
        'Effective CE stiffness [N/mm]': kce_hux,
        'Effective SEE stiffness [N/mm]': ksee_hux,
        'Instantaneous decrease in CE length [mm]': delta_lce
    })

df = pd.DataFrame(rows)
    
print('\n')

# %% Read each release
records = []
protocol = 'real'

i_exp = 4
for add in ['_100um','','_400um']:
    filename = f'step_QR04{add}.csv'
    filepath = data_dir / filename
    
    data = pd.read_csv(filepath)
    time = data['Time [s]']
    lmtc = data['Lmtc_hill [m]']
    lce_hill = data['Lce_hill [m]']
    lce_hux = data['Lce_hux [m]']
    fsee_hill = data['Fsee_hill [N]']
    fsee_hux = data['Fsee_hux [N]']
    fce_hill = data['Fce_hill [N]']
    fce_hux = data['Fce_hux [N]']
    lsee_hux = lmtc-lce_hux
    
    i = int(np.argmin(np.abs(time-t_start)))
    
    delta_lmtc = (lmtc[i]-lmtc[i+1])*1e6
    delta_lce = (lce_hux[i]-lce_hux[i+1])*1e6
    CEoMTC_perc = delta_lce / delta_lmtc * 100
    fce_pstQR = fce_hux[i+1] 
    
    print(f'Imposed MTC shortening = {delta_lmtc:0.1f} μm, ' +  
          f'Instantaneous decrease in CE length = {delta_lce:0.1f} mm, ' +
          f'CE shortening / MTC shortening = {CEoMTC_perc:0.1f} %, ' + 
          f'CE force after release = {fce_pstQR:0.1f}')


