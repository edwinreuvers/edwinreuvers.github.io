#%% Load packages & set directories
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from matplotlib import font_manager
from scipy.integrate import trapezoid
from pathlib import Path
import cust_fig

# Set directories
baseDir = Path('/home/david/Nextcloud/Edwin/VU/Papers/rat-gm-ampo/')
dataDir = baseDir / 'data'
figDir = Path(__file__).resolve().parent
assetDir = figDir.parent / 'quarto' / 'assets'

plt.close('all')


#%% Figure style
for fontName in ['Regular', 'Semibold', 'Bold', 'It']:
    font_manager.fontManager.addfont(f'/usr/local/share/fonts/MyriadPro-{fontName}.otf')
cust_fig.style(plt, fontname='Minion Pro', fontsize=18, grid=False)
plt.rcParams['svg.fonttype'] = 'path'
colorSet = plt.rcParams['axes.prop_cycle'].by_key()['color']
colorSet[0] = '#000000'
symbols = ['o', '^', 's']
muscles = ['GMe1', 'GMe2', 'GMe3']


#%% Load optimized cycles for each imposed shortening time
results = {}
for mus in muscles:
    rows = []
    for mle in np.arange(2,11.1,1)*1e-3:
        fileSim = dataDir / mus / 'simsCV' / f'{mus}_cfOpt_ftsOpt_mle{mle*1e3:{"0.1f"}}mm.csv'
        df = pd.read_csv(fileSim)
        time, lmtc, stim, fsee = df.to_numpy().T[:4]
        duration = time[-1] - time[0]
        ampo = -trapezoid(fsee, lmtc) / duration * 1e3
        cf = 1/time[-1]
        fts = np.argmin(lmtc)/(len(lmtc)-1) # [ ]
        mle = np.max(lmtc)-np.min(lmtc) # [m]
        rows.append([mle,cf,fts])
    results[mus] = np.array(rows)


#%% Power as a function of relative shortening time
fig, ax = plt.subplots(figsize=(6.5, 4.5), layout='constrained')
for number, (mus, color, marker) in enumerate(zip(muscles, colorSet, symbols), 1):
    values = results[mus]
    ax.plot(values[:, 0]*1000, values[:, 1], color=color, marker=marker,
            linewidth=2, markersize=6, label=f'Rat {number}',clip_on=False)
    halfPower = values[np.argmin(abs(values[:, 0] - 0.5)), 1]
    print(f'Rat {number}: afname bij 50% FTS = {100 * (1 - halfPower / max(values[:, 1])):.1f}%')
ax.set_xlabel('Muscle length excursion (mm)')
ax.set_xlim(2.0,11)

ax.set_ylabel('Cycle frequency (Hz)')
ax.set_ylim(0,10)
# ax.set_yticks([4,8,12,16])
ax.legend(frameon=False, loc='lower right')

fig.savefig(figDir / 'rat_mle_cf.svg')
plt.show()


#%% Power as a function of relative shortening time
fig, ax = plt.subplots(figsize=(6.5, 4.5), layout='constrained')
for number, (mus, color, marker) in enumerate(zip(muscles, colorSet, symbols), 1):
    values = results[mus]
    ax.plot(values[:, 0]*1000, values[:, 2]*100, color=color, marker=marker,
            linewidth=2, markersize=6, label=f'Rat {number}',clip_on=False)
    halfPower = values[np.argmin(abs(values[:, 0] - 0.5)), 1]
    print(f'Rat {number}: afname bij 50% FTS = {100 * (1 - halfPower / max(values[:, 1])):.1f}%')
ax.set_xlabel('Muscle length excursion (mm)')
ax.set_xlim(2.0,11)

ax.set_ylabel('Relative shortening duration (% cycle)')
ax.set_ylim(25,100)
ax.set_yticks([25,50,75,100])
ax.legend(frameon=False, loc='lower right')

fig.savefig(figDir / 'rat_mle_fts.svg')
plt.show()

