#%% Load packages & set directories
import json
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from matplotlib import font_manager
from scipy.integrate import trapezoid
from pathlib import Path
import cust_fig

# Set directories
baseDir = Path('/home/david/Nextcloud/Edwin/VU/Papers/hq-ampo/')
dataDir = baseDir / 'data' / 'simsSSC'
figDir = Path(__file__).resolve().parent
assetDir = figDir.parent / 'quarto' / 'assets'

plt.close('all')

#%% Select conditions
ftsValues = np.arange(0.10, 0.96, 0.05)
cfValues = [1.6]  # Full grid: np.arange(0.40, 3.01, 0.20)
kjeValues = [1.8]  # Full grid: np.arange(1, 2.01, 0.1)

#%% Load simulations and calculate mean power
# AMPO [W] = -integral(Fsee dLmtc) * CF, over one complete cycle.
rows = []
for fts in ftsValues:
    for cf in cfValues:
        for kje in kjeValues:
            fileSim = f'cf{cf:.2f}Hz_fts{fts:.2f}_kje{kje:.2f}rad.csv'
            df = pd.read_csv(dataDir / fileSim, usecols=['Time [s]', 'Phi [rad]', 'Fsee [N]', 'Lmtc [m]'])
            time, phi, fsee, lmtc = (df[c].to_numpy() for c in ['Time [s]', 'Phi [rad]', 'Fsee [N]', 'Lmtc [m]'])
            if len(time)<3 or not np.isfinite(df.to_numpy()).all() or np.any(np.diff(time)<-1e-12):
                raise ValueError(f'Invalid simulation: {fileSim}')
            if not np.isclose(time[-1]-time[0], 1/cf, rtol=1e-6) or not np.isclose(lmtc[0],lmtc[-1],atol=1e-7,rtol=0):
                raise ValueError(f'Not one closed cycle: {fileSim}')
            work = -trapezoid(fsee, lmtc)
            # Cross-check with the existing hq-ampo analysis and A1=0.042 m/rad.
            reference = -trapezoid(fsee*0.042, phi)
            if not np.isclose(work, reference, rtol=1e-7, atol=1e-7):
                raise ValueError(f'Work disagrees with original analysis: {fileSim}')
            rows.append(dict(fts=fts, cf_hz=cf, kje_rad=kje, work_j=work, ampo_w=work*cf, source=fileSim))
allResults = pd.DataFrame(rows)
assert len(allResults) == len(ftsValues)*len(cfValues)*len(kjeValues)

#%% Select maximum power for each shortening time
best = allResults.loc[allResults.groupby('fts')['ampo_w'].idxmax()].sort_values('fts').copy()
best['fts_percent'] = best.fts*100
best['cf_at_grid_boundary'] = best.cf_hz.isin([0.4,3.0])
best['kje_at_grid_boundary'] = best.kje_rad.isin([1.0,2.0])

#%% Figure style
for fontName in ['Regular', 'Semibold', 'Bold', 'It']:
    font_manager.fontManager.addfont(f'/usr/local/share/fonts/MyriadPro-{fontName}.otf')
cust_fig.style(plt, fontname='Minion Pro', fontsize=18, grid=False)
plt.rcParams['svg.fonttype'] = 'path'
colorSet = plt.rcParams['axes.prop_cycle'].by_key()['color']
colorSet[0] = '#000000'

#%% Power as a function of relative shortening time
fig, ax = plt.subplots(figsize=(6.5, 4.5), constrained_layout=True)
ax.plot(best.fts_percent, best.ampo_w, 'o-', color=colorSet[0],
        linewidth=2, markersize=4, clip_on=False)

#%% Labels etc.
ax.set_xlabel('Relatieve verkortingstijd (%)')
ax.set_ylabel('Maximaal gemiddeld vermogen (W)')
ax.set_xlim(10, 95)
ax.set_ylim(0, best.ampo_w.max()*1.1)
ax.set_xticks([10, 20, 30, 40, 50, 60, 70, 80, 90, 95])

#%% Show and save
fig.savefig(figDir / 'human_ampo_fts.svg')
# fig.savefig(figDir / 'human_ampo_fts.pdf')
# fig.savefig(figDir / 'human_ampo_fts.png', dpi=200)
# fig.savefig(assetDir / 'human-ampo-fts.svg')

ax.axvline(80,color='k',ls='--')
fig.savefig(figDir / 'human_ampo_fts_line.svg')

plt.show()


