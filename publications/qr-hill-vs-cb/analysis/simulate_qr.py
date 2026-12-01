import os, pickle
import numpy as np
import matplotlib.pyplot as plt
from scipy import integrate
from scipy.optimize import root_scalar
from pathlib import Path

plt.close('all')

# Set directories
base_dir = Path.cwd().parent
data_dir = base_dir /'data'

from functions import huxleymodel, hillmodel, parameters

# %% Load muscle parameter values
muspar = parameters.load()
rate_func = lambda x: huxleymodel.ratefunc_hux57(x, muspar)


# %% Quick-release settings
lmtc0   = float(os.environ.get('lmtc0',43e-3))  # [m] MTC length before QR
dur_qr  = float(os.environ.get('dur_qr',0))  # [s] duration of QR

t_start = 0.3     # [s] quick-release onset
t_end = 0.4       # [s] simulation end
dt_output = 5e-4  # [s] common output spacing for both release types


# %% Define inputs of the system
def compute_inputs(t, lmtc_pre, dur_qr, dlmtc=-2e-4, t_start=0.3, tstim_on=0.1, tstim_off=0.4):
    """
    Compute MTC length and velocity of QR experiment together with muscle
    stimulation.
    """
    if dur_qr < 0:
        raise ValueError("dstep must be non-negative.")

    t = np.asarray(t)
    lmtc_pst = lmtc_pre+dlmtc
    
    stim = np.where(
        (t >= tstim_on) & (t < tstim_off),
        1.0,
        0.0,
    )

    if dur_qr == 0:
        lmtc = np.where(t < t_start, lmtc_pre, lmtc_pst)
        vmtc = np.zeros_like(t, dtype=float)
        return stim, lmtc, vmtc

    lmtc = np.where(
        t < t_start,
        lmtc_pre,
        np.where(
            t < t_start + dur_qr,
            lmtc_pre
            + (lmtc_pst - lmtc_pre) * (t - t_start) / dur_qr,
            lmtc_pst,
        ),
    )
    
    vmtc = np.where(
        (t >= t_start) & (t < t_start + dur_qr),
        (lmtc_pst - lmtc_pre) / dur_qr,
        0.0,
    )
    return stim, lmtc, vmtc

u = lambda t: (*compute_inputs(t, lmtc_pre=lmtc0, dur_qr=dur_qr, t_start=t_start), x0, lce_reference)


# %% Initial conditions
gamma0 = muspar['gamma_0']

fsee0,lcerel0 = hillmodel.force_eq(lmtc0,gamma0,muspar)[0:2]
lce0 = lcerel0*muspar['lce_opt']
lce_reference = float(lce0)  # Fixed reference for the characteristic coordinates.
fisomrel0 = hillmodel.force_length(lcerel0, muspar)[0]
q0 = hillmodel.act_state(gamma0,lcerel0,muspar)[0]


# %% Now set the domain for x0
lce_L = 0.5 * muspar['lce_opt']   # [m] smallest expected lce value
lce_R = 1.5 * muspar['lce_opt']   # [m] largest expected lce value

x1 = (lce0 - lce_R) * muspar['scale_factor'] / muspar['lce_opt']  # [h] left bound xi
x2 = (lce0 - lce_L) * muspar['scale_factor'] / muspar['lce_opt']  # [h] right bound xi

# Initial state vector for xi, with step size dx
x0 = np.arange(x1,x2, muspar['h'] / muspar['bin_nr'])

# NOTE: n0 is assumed steady state
# First compute f0 and g0
fx0, gx0 = rate_func(x0)  # [Hz]

# SS condition is given by f/(f+g) | f(x)>0
nSS = np.zeros(len(x0))  # initiate n0 for indexing by fin
# Find locations where f(x)>0
i = fx0 > 0

# Initial state vector for n0
# Isometric steady state condition: f/(f+g)
nSS[i] = fx0[i] / (fx0[i] + gx0[i])

# n0 such that fce0 + fpe0 = fse0
n0 = nSS * q0 * fisomrel0

# %% Run simulation
def odefun(t,x, inputs=None):
    "Quick function to simulate both Hux & Hill model"
    "Combine gamma as shared state"
    
    inputs = u(t) if inputs is None else inputs
    x_hux = x[:-1]
    x_hill = np.concatenate([x[0:1], x[-1:]])
    xdot_hux, y_hux = huxleymodel.simu_mtc(t,x_hux,inputs,rate_func,muspar)
    xdot_hill = hillmodel.simu_mtc(t,x_hill,inputs,muspar)[0]
    xdot = np.concatenate([xdot_hux, xdot_hill[-1:]])
    return xdot

# Initial states
gamma0, lce0, lcerel0 = np.atleast_1d(gamma0), np.atleast_1d(lce0), np.atleast_1d(lce0/muspar['lce_opt'])
state0 = np.concatenate([gamma0, lce0, n0, lcerel0])

# Test function
stated0 = odefun(0,state0)


# %% 1. Simulate up to the release
teval = np.arange(0, t_end, dt_output)

# Before the release, keep MTC length constant (also exactly at t_start).
def odefun_pre(t, state):
    stim = u(t)[0]
    inputs = (stim, lmtc0, 0.0, x0, lce_reference)
    return odefun(t, state, inputs)

t_pre = np.append(teval[teval < t_start], t_start)
sol_pre = integrate.solve_ivp(
    odefun_pre, [0, t_start], state0,
    method='RK45', max_step=5e-4, rtol=1e-6, atol=1e-9,
    t_eval=t_pre,
)
if not sol_pre.success:
    raise RuntimeError(sol_pre.message)

state_release = sol_pre.y[:, -1].copy()


# %% 2. Only for an instantaneous step: compute dx and shift Huxley CE length
dx = 0.0
if dur_qr == 0:
    sol_root = root_scalar(
        huxleymodel.force_eq_error,
        x0=-0.1,
        args=(state_release[:-1], u(t_start), muspar, rate_func, t_start),
    )
    if not sol_root.converged:
        raise RuntimeError("Force-equilibrium solve failed.")
    dx = sol_root.root
    state_release[1] += dx / muspar['scale_factor'] * muspar['lce_opt']


# %% 3. Simulate the first fine_duration seconds with higher accuracy
fine_duration = 20e-3  # [s] high-accuracy interval after release onset
max_step_fine = 1e-5

t_fine_end = min(t_start + fine_duration, t_end)
t_fine_start = t_start
state_fine_start = state_release

# An extremely short release gets its own short simulation, not tiny steps
# throughout the entire fine interval.
short_release = 0 < dur_qr < max_step_fine
if short_release:
    # Use the release velocity up to its endpoint; it becomes zero afterwards.
    def odefun_release(t, state):
        input_time = min(t, np.nextafter(t_start + dur_qr, t_start))
        return odefun(t, state, u(input_time))

    sol_release = integrate.solve_ivp(
        odefun_release, [t_start, t_start + dur_qr], state_release,
        method='RK45', max_step=dur_qr / 10, rtol=1e-11, atol=1e-14,
        t_eval=[t_start, t_start + dur_qr],
    )
    if not sol_release.success:
        raise RuntimeError(sol_release.message)
    t_fine_start = t_start + dur_qr
    state_fine_start = sol_release.y[:, -1]

t_fine = teval[(teval > t_fine_start) & (teval < t_fine_end)]
t_fine = np.concatenate(([t_fine_start], t_fine, [t_fine_end]))
sol_fine = integrate.solve_ivp(
    odefun, [t_fine_start, t_fine_end], state_fine_start,
    method='RK45', max_step=max_step_fine, rtol=1e-9, atol=1e-12,
    t_eval=t_fine,
)
if not sol_fine.success:
    raise RuntimeError(sol_fine.message)

if short_release:
    sol_fine.t = np.concatenate((sol_release.t[:1], sol_fine.t))
    sol_fine.y = np.hstack((sol_release.y[:, :1], sol_fine.y))

# Join the results. For a step, keep both states at t_start to show the jump.
if dur_qr == 0:
    time = np.concatenate((sol_pre.t, sol_fine.t))
    state = np.hstack((sol_pre.y, sol_fine.y))
else:
    time = np.concatenate((sol_pre.t, sol_fine.t[1:]))
    state = np.hstack((sol_pre.y, sol_fine.y[:, 1:]))


# %% 4. Simulate the remaining time with the original accuracy
if t_fine_end < t_end:
    t_post = np.append(teval[(teval > t_fine_end) & (teval < t_end)], t_end)
    sol_post = integrate.solve_ivp(
        odefun, [t_fine_end, t_end], sol_fine.y[:, -1],
        method='RK45', max_step=5e-4, rtol=1e-6, atol=1e-9,
        t_eval=t_post,
    )
    if not sol_post.success:
        raise RuntimeError(sol_post.message)
    time = np.concatenate((time, sol_post.t))
    state = np.hstack((state, sol_post.y))


# %% Post-process
lce_hux = state[1]
lce_hill = state[-1] * muspar['lce_opt']
dLce_step = dx / muspar['scale_factor'] * muspar['lce_opt'] * 1e6

# Select by time, not fixed indices: a step has two samples at t_start.
if dur_qr == 0:
    pre_hux, pre_hill = sol_pre.y[1, -1], sol_pre.y[-1, -1] * muspar['lce_opt']
    post_hux = np.interp(t_start + 10e-3, sol_fine.t, sol_fine.y[1])
    post_hill = np.interp(t_start + 10e-3, sol_fine.t, sol_fine.y[-1]) * muspar['lce_opt']
else:
    # Preserve the original 2 kHz averaging windows (indices 597:602, 619:624).
    pre_times = t_start + np.arange(-3, 2) * dt_output
    post_times = t_start + np.arange(19, 24) * dt_output
    pre_hux = np.mean(np.interp(pre_times, time, lce_hux))
    pre_hill = np.mean(np.interp(pre_times, time, lce_hill))
    post_hux = np.mean(np.interp(post_times, time, lce_hux))
    post_hill = np.mean(np.interp(post_times, time, lce_hill))

dLce_hux = (post_hux - pre_hux) * 1e6
dLce_hill = (post_hill - pre_hill) * 1e6

if dur_qr == 0:
    print("Instantaneous Huxley CE length change [um]:", dLce_step)
print("Huxley CE length change at 10 ms [um]:", dLce_hux)
print("Hill CE length change at 10 ms [um]:", dLce_hill)

y_hux = []
y_hill = []

for i, t in enumerate(time):
    inputs = u(t)

    # Bij een instantane release: eerste sample op t_start is vóór de sprong.
    if dur_qr == 0 and i < len(sol_pre.t):
        inputs = (inputs[0], lmtc0, 0.0, x0, lce_reference)

    _, yhux = huxleymodel.simu_mtc(
        t, state[:-1, i], inputs, rate_func, muspar
    )
    _, yhill = hillmodel.simu_mtc(
        t, state[[0, -1], i], inputs, muspar
    )

    y_hux.append(yhux)
    y_hill.append(yhill)

y_hux = np.asarray(y_hux)
y_hill = np.asarray(y_hill)

fce_hux = y_hux[:, 2]    # [N]
fce_hill = y_hill[:, 8]  # [N]
lmtc_hux = y_hux[:, 6]  # [m]
lmtc_hill = y_hill[:, 0] # [m]
fsee_hux = y_hux[:,4]
fsee_hill = y_hill[:,6]