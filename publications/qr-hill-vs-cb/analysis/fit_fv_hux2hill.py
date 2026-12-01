import os, pickle, sys
import scipy
import numpy as np
import matplotlib.pyplot as plt
from pathlib import Path

# Set directories
base_dir = Path(__file__).resolve().parent.parent
data_dir = base_dir / 'data'
func_dir = base_dir / 'analysis'
sys.path.append(str(func_dir))

from functions import huxleymodel, huxley_fvfit, hillmodel, parameters

# %% Muscle parameter values (Hill & Huxley)
muspar = parameters.load()
rate_func = lambda x: huxleymodel.ratefunc_hux57(x, muspar)

# %% Derive Hill CE force-velocity relationship
q = 1
lcerel = 1
# vce = np.linspace(-muspar['b']*muspar['fmax']/muspar['a'], muspar['b']*muspar['fmax']/muspar['a'], 100)
vce = np.linspace(-muspar['b']*muspar['fmax']/muspar['a'], 0, 51)[:-1]
vcerel = vce/muspar['lce_opt']
fcerel = hillmodel.vce2fce(vce,q,lcerel,muspar)[1]

fv_hill = np.vstack([vcerel,fcerel])

# %% Fit Hux 2 Hill

# %%
def vcerel2fcerel(huxPar,vcerel, muspar):
    muspar['f1'] = huxPar[0]
    muspar['g2'] = huxPar[1]
    muspar['g1'] = huxPar[2]
    muspar['g3'] = 0
    
    x_ss = np.linspace(-10.0,10.0,1000)
    fx0,gx0 = rate_func(x_ss)
    n_ss = fx0/(fx0+gx0) ##  inital state vector for n0, isometric ss condition is given by f(f+g)|f(x)>0!!
    muspar['k_f'] = np.trapezoid(x_ss*n_ss,x_ss)  # [m] % note trapz obligatory!! because dx~=constant
    
    # muspar['k_f'] = np.sum(x_ss*n_ss)
        
    x_min = -10.0
    x_max = 10.0
    Nx = 5000

    x = np.linspace(x_min, x_max, Nx)
    dx = x[1] - x[0]
        
    u = vcerel*muspar['scale_factor']
    
    fx, gx = rate_func(x)

    # Quasi-static oplossing
    if abs(u) < 1e-12:
        n = fx/(fx+gx)
        fcerel = np.trapezoid(x*n,x)/muspar['k_f']
        return fcerel, n

    n = np.zeros_like(x)

    # -----------------------------
    # Verkorting
    # -----------------------------
    if u > 0:
        n[0] = 0.0

        for i in range(1,len(x)):

            A = (fx[i] + gx[i]) / u
            B = fx[i] / u

            if abs(A) < 1e-12:
                n[i] = n[i-1]
            else:
                e = np.exp(-A*dx)
                n[i] = n[i-1]*e + (B/A)*(1-e)

    # -----------------------------
    # Verlengen
    # -----------------------------
    else:
        n[-1] = 0.0

        for i in range(len(x)-2,-1,-1):

            A = (fx[i] + gx[i]) / u
            B = fx[i] / u

            if abs(A) < 1e-12:
                n[i] = n[i+1]
            else:
                e = np.exp(A*dx)
                n[i] = n[i+1]*e + (B/A)*(1-e)
    
    fcerel = np.trapezoid(x*n,x)/muspar['k_f']
    # fcerel = np.sum(x*n)/muspar['k_f']
    
    return fcerel, n, x

def computeError(huxPar,fv_hill, muspar, c=0.23): 
    print(huxPar)
    if len(huxPar)<3:
        huxPar = np.append(huxPar,huxPar[0]*c)
    
    vcerel_hill, fcerel_hill = fv_hill
    vcerel_hux = vcerel_hill
    fcerel_hux = np.array([vcerel2fcerel(huxPar,v,muspar)[0] for v in vcerel_hill])    
    fv_hux = np.vstack([vcerel_hux, fcerel_hux])
    
    # Compute distances
    distances = huxley_fvfit.compute_distance(fv_hill, fv_hux)
    
    print(np.sum(distances**2))
    return np.sum(distances**2), fv_hux


# %% Do optim
# cost = lambda x: computeError(x,fv_hill,muspar,c=0.23)[0]
# bounds = [(1, 2e3), (1, 5e3)] 
# # result = scipy.optimize.dual_annealing(cost, bounds)
# result = scipy.optimize.differential_evolution(cost, bounds)

# print(result.x)

# huxPar = np.array([806, 3819]) # best smooth [of all ints!!]
# err, fv_hux = computeError(huxPar, fv_hill, muspar, c=0.23)
# print(err)


# %% Small grid search: keep g1/f1 fixed at 0.23
# Search around the parameter values used above.
f1_values = np.arange(802, 812)
g2_values = np.arange(3815, 3824)
# f1_values = np.arange(755, 765)
# g2_values = np.arange(3850, 3870)
errors = np.zeros((len(g2_values), len(f1_values)))

for i, g2 in enumerate(g2_values):
    for j, f1 in enumerate(f1_values):
        errors[i, j], _ = computeError([f1, g2], fv_hill, muspar, c=0.23)
    print(f"Finished row {i + 1} of {len(g2_values)}")

# Find the best combination on this grid.
best_i, best_j = np.unravel_index(np.argmin(errors), errors.shape)
best_f1 = f1_values[best_j]
best_g2 = g2_values[best_i]
print(f"Best grid values: f1 = {best_f1:.1f}, g2 = {best_g2:.1f}")
print(f"Sum of squared distances = {errors[best_i, best_j]:.6g}")

# %% Contour plot of the fit error
fig, ax = plt.subplots()
contours = ax.contourf(f1_values, g2_values, errors, levels=20)
fig.colorbar(contours, ax=ax, label='Sum of squared distances')
ax.plot(best_f1, best_g2, 'r*', markersize=12, label='Best grid combination')
ax.set_xlabel(r'$f_1$ (s$^{-1}$)')
ax.set_ylabel(r'$g_2$ (s$^{-1}$)')
ax.set_title(r'Grid search ($g_1/f_1 = 0.23$)')
ax.legend()
fig.tight_layout()
plt.show()
