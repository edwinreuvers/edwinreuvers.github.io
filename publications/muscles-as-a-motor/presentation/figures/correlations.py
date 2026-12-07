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

#%% Measured and predicted power per rat
fig, axs = plt.subplots(1, 3, figsize=(14, 5), layout='constrained')
for number, (mus, ax, color, marker) in enumerate(zip(muscles, axs, colorSet, symbols), 1):
    measured = pd.read_excel(dataDir / mus / f'{mus}_dataAMPO.xlsx').to_numpy()[:, 5:].astype(float).ravel()
    predicted = pd.read_excel(dataDir / mus / f'{mus}_simsAMPO.xlsx').to_numpy()[:, 5:].astype(float).ravel()
    # Neem dezelfde selectie als in de oorspronkelijke thesisfiguur.
    valid = np.isfinite(measured) & np.isfinite(predicted) & (measured >= 1) & (predicted >= 1)
    measured, predicted = measured[valid], predicted[valid]
    rSquared = np.corrcoef(measured, predicted)[0, 1] ** 2
    print(f'Rat {number}: {len(measured)} cycli, correlatie r² = {rSquared:.4f}')
    ax.plot([0, 165], [0, 165], '--', color='#a1a1a1', linewidth=1.5, zorder=0)
    ax.scatter(measured, predicted, s=24, color=color, marker=marker, alpha=0.75, edgecolors='none')
    ax.set(xlim=(0, 165), ylim=(0, 165), xticks=[0, 50, 100, 150], yticks=[0, 50, 100, 150],
           xlabel='Gemeten vermogen (mW)', title=f'Rat {number}')
    ax.set_aspect('equal')
axs[0].set_ylabel('Voorspeld vermogen (mW)')
#%% Show and save
fig.savefig(figDir / 'correlations.svg')
fig.savefig(figDir / 'correlations.pdf')
fig.savefig(assetDir / 'correlations.svg')
plt.show()
