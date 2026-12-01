import os, sys, scipy
import numpy as np
import pandas as pd
from pathlib import Path

# Set directories
cwd = Path.cwd()
base_dir = Path.cwd().parent
data_dir = base_dir /'data'

# %% Step
lmtc_set = np.arange(46,36.5,-1)/1000

for i_qr,lmtc0 in enumerate(lmtc_set):
    os.environ['lmtc0'] = str(lmtc0)
    os.environ['dur_qr'] = str(0)
    
    with open("simulate_qr.py") as f:
        code = f.read()
    exec(code)
    
    filename = f'step_QR{i_qr+1:02d}.csv'
    filepath = os.path.join(data_dir,filename)
    data = np.vstack((time,lmtc_hill,lmtc_hux,lce_hill,lce_hux,fce_hill,fce_hux,fsee_hill,fsee_hux)).T       
    pd.DataFrame(data).to_csv(filepath,index=False,
            header=['Time [s]','Lmtc_hill [m]', 'Lmtc_hux [m]', 
                    'Lce_hill [m]', 'Lce_hux [m]', 'Fce_hill [N]', 'Fce_hux [N]',
                    'Fsee_hill [N]', 'Fsee_hux [N]'])
    
# %% Real
for i_qr,lmtc0 in enumerate(lmtc_set):
    os.environ['lmtc0'] = str(lmtc0)
    os.environ['dur_qr'] = str(10e-3)
    
    with open("simulate_qr.py") as f:
        code = f.read()
    exec(code)

    filename = f'real_QR{i_qr+1:02d}.csv'
    filepath = os.path.join(data_dir,filename)
    data = np.vstack((time,lmtc_hill,lmtc_hux,lce_hill,lce_hux,fce_hill,fce_hux,fsee_hill,fsee_hux)).T       
    pd.DataFrame(data).to_csv(filepath,index=False,
            header=['Time [s]','Lmtc_hill [m]', 'Lmtc_hux [m]', 
                    'Lce_hill [m]', 'Lce_hux [m]', 'Fce_hill [N]', 'Fce_hux [N]',
                    'Fsee_hill [N]', 'Fsee_hux [N]'])