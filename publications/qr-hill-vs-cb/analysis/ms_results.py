"""Read the saved quick-releases and print the numbers used in Results.

Shortening is positive; all length outcomes are in SI units.
"""

# %% Settings
from pathlib import Path
import numpy as np
import pandas as pd

base_dir = Path.cwd().parent
data_dir = base_dir / 'data'
t_start = 0.3 # [s]
t_pst10 = 0.31 # [s]
delta_lmtc = 0.2e-3  #  [m] Each quick-release reduces MTC length by 0.2 mm.


# %% Instantaneous quick-releases
rows_step = []
protocol = 'step'
for i_exp in [1,2,3,4,5,6,7,8,9,10]:
    filename = f'{protocol}_QR{i_exp:02d}.csv'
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
    
    i_pre = int(np.argmin(np.abs(time-t_start)))
    i_pst = int(np.argmin(np.abs(time-t_start)))+1
    i_pst10 = int(np.argmin(np.abs(time-t_pst10)))
    
    hill_deltalce_inst  = (lce_hill[i_pre]-lce_hill[i_pst])
    hux_deltalce_inst   = (lce_hux[i_pre]-lce_hux[i_pst])
    hill_deltalce_10ms  = (lce_hill[i_pre]-lce_hill[i_pst10])
    hux_deltalce_10ms   = (lce_hux[i_pre]-lce_hux[i_pst10])
    
    # stiffness
    ksee_hux = (fsee_hux[i_pre]-fsee_hux[i_pst])/(fsee_hux[i_pre]-fsee_hux[i_pst])
       
    rows_step.append({
        'Protocol': protocol,
        'Experiment': i_exp,
        'Hill – Initial CE length [m]': lce_hill[i_pre],
        'Huxley – Initial CE length  [m]': lce_hux[i_pre],
        'Hill – Instantaneous decrease in CE length [m]': hill_deltalce_inst,
        'Huxley – Instantaneous decrease in CE length [m]': hux_deltalce_inst,
        'Hill – Total decrease in CE length over 10 ms [m]': hill_deltalce_10ms,
        'Huxley – Total decrease in CE length over 10 ms [m]': hux_deltalce_10ms,
    })

df_step = pd.DataFrame(rows_step)

hux_deltalce_inst_avg = df_step['Huxley – Instantaneous decrease in CE length [m]'].mean()
hux_deltalce_inst_std = df_step['Huxley – Instantaneous decrease in CE length [m]'].std()

hux_deltalce_10ms_avg = df_step['Huxley – Total decrease in CE length over 10 ms [m]'].mean()
hux_deltalce_10ms_std = df_step['Huxley – Total decrease in CE length over 10 ms [m]'].std()

hill_deltalce_10ms_avg = df_step['Hill – Total decrease in CE length over 10 ms [m]'].mean()
hill_deltalce_10ms_std = df_step['Hill – Total decrease in CE length over 10 ms [m]'].std()

hux_perc_CE_of_MTC = hux_deltalce_10ms_avg/delta_lmtc*100 # [%]
hill_perc_CE_of_MTC = hill_deltalce_10ms_avg/delta_lmtc*100 # [%]
  
# %% 10-ms quick-releases
l,f,k = [],[],[]

rows_real = []
protocol = 'real'
for i_exp in [1,2,3,4,5,6,7,8,9,10]:
    filename = f'{protocol}_QR{i_exp:02d}.csv'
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
    
    i_pre = int(np.argmin(np.abs(time-t_start)))
    i_pst10 = int(np.argmin(np.abs(time-t_pst10)))
    
    hill_deltalce_10ms  = (lce_hill[i_pre]-lce_hill[i_pst10])
    hux_deltalce_10ms   = (lce_hux[i_pre]-lce_hux[i_pst10])
    
    rows_real.append({
        'Protocol': protocol,
        'Experiment': i_exp,
        'Hill – Initial CE length [m]': lce_hill[i_pre],
        'Huxley – Initial CE length  [m]': lce_hux[i_pre],
        'Hill – Instantaneous decrease in CE length [m]': np.nan,
        'Huxley – Instantaneous decrease in CE length [m]': np.nan,
        'Hill – Total decrease in CE length over 10 ms [m]': hill_deltalce_10ms,
        'Huxley – Total decrease in CE length over 10 ms [m]': hux_deltalce_10ms,
    })
    
    # stiffness
    hill_deltalsee = 0.2e-3-hill_deltalce_10ms
    hill_deltafsee = fsee_hill[i_pre]-fsee_hill[i_pst10]
    ksee_hill = hill_deltafsee/hill_deltalsee
    hux_deltalsee = 0.2e-3-hux_deltalce_10ms
    hux_deltafsee = fsee_hux[i_pre]-fsee_hux[i_pst10]
    ksee_hux = hux_deltafsee/hux_deltalsee

    l.append(hux_deltalsee/hill_deltalsee)
    f.append(hux_deltafsee/hill_deltafsee)
    k.append(ksee_hux/ksee_hill)
    
df_real = pd.DataFrame(rows_real)

hux_deltalce_10ms_avg = df_real['Huxley – Total decrease in CE length over 10 ms [m]'].mean()
hux_deltalce_10ms_std = df_real['Huxley – Total decrease in CE length over 10 ms [m]'].std()

hill_deltalce_10ms_avg = df_real['Hill – Total decrease in CE length over 10 ms [m]'].mean()
hill_deltalce_10ms_std = df_real['Hill – Total decrease in CE length over 10 ms [m]'].std()

hux_perc_CE_of_MTC = hux_deltalce_10ms_avg/delta_lmtc*100 # [%]
hill_perc_CE_of_MTC = hill_deltalce_10ms_avg/delta_lmtc*100 # [%]

# %% Both
df = pd.concat([df_step, df_real])