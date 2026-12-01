"""Muscle parameters for the Hill-type and Huxley-type MTC models.

The models share CE force-length, activation and elastic-element properties.
Huxley cross-bridge displacement is normalised by the physical attachment
range; constant C scaling CE force is chosen such that isometric cross-bridge
distribution (n_SS(x)) yields maximal isometric CE force (at optimum CE length
and maximal active state).

All units are SI units unless stated otherwise.

Functions
---------
load()
    Return a fresh parameter dictionary, including derived Huxley scaling factors.
"""

import numpy as np
from . import huxleymodel


def load():
    """Return muscle parameters and derived Huxley model scaling factors.
    
    Returns
    -------
    muspar : dict
        CE force-length and force-velocity parameters, SEE and PEE properties,
        activation constants, attachment/detachment rates, and grid settings.
        Lengths are in m, forces in N, time constants in s, and rates in 1/s.
        ``scale_factor`` converts relative CE length changes to normalised
        cross-bridge displacement. ``k_f`` converts ``sum(x * n)`` to force [N].
    
    Notes
    -----
    The isometric distribution from the smoothed rate functions is calibrated
    numerically so that its discrete force equals ``fmax``. The reference-grid
    spacing is ``h / bin_nr``; simulation grids must use the same spacing.
    ``k_f`` includes grid spacing and is not individual cross-bridge stiffness.
    """
    muspar = {
        # Force–length and force–velocity relationships
        'w': 0.5,
        'n': 2,
        'fasymp': 1.5,
        'slopfac': 2,
        'vfactmin': 0.1,
        'lce_opt': 0.0132,       # [m] optimum CE length
        'fmax': 13.39,          # [N] maximum isometric CE force
        'a': 2.678,             # [N] Hill force constant
        'b': 0.04158,           # [m/s] Hill velocity constant

        # Elastic elements
        'ksee': 4220000.0,      # [N/m²] SEE stiffness scaling factor
        'kpee': 213000.0,       # [N/m²] PEE stiffness scaling factor
        'lsee0': 0.0283,        # [m] SEE slack length
        'lpee0': 0.0139,        # [m] PEE slack length

        # Excitation and activation
        'a_act': -7.369163055099003,
        'b_act': np.array([5.17092703, 0.5955112, 0.0]),
        'q0': 0.005,
        'gamma_0': 1e-5,
        'kCa': 8e-6,
        'tact': 0.02702702702702703,
        'tdeact': 0.02702702702702703,

        # Huxley attachment and detachment rates
        # Rate coefficients apply to normalised cross-bridge displacement.
        'f1': 806.0,
        'g1': 806.0 * 0.23,
        'g2': 3819.0,
        'g3': 0.0,

        # Cross-bridge geometry and discretisation
        'h': 1.0,              # Normalised attachment range
        'h_phys': 1e-8,         # [m] physical attachment range
        's': 2.6e-6,           # [m] sarcomere length at optimum CE length
        'bin_nr': 200,         # Number of grid intervals per attachment range
    }

    # Convert relative CE length changes to normalised cross-bridge
    # displacement:
    #     delta_x = (delta_L_CE / L_CE_opt) * scale_factor
    # Each half-sarcomere contributes half the sarcomere length change.
    muspar['scale_factor'] = muspar['s'] / (2 * muspar['h_phys'])

    # Calibrate the discrete force scaling factor in:
    #     F_CE = k_f * sum(x * n)
    # Here, x is normalised cross-bridge displacement and n is the fraction
    # of attached cross-bridges at each grid point.
    #
    # At optimum CE length and maximum activation, the isometric
    # steady-state distribution is n_ss = f / (f + g). Choose k_f so that
    # this distribution produces the prescribed maximum isometric force:
    #     k_f = fmax / sum(x * n_ss)
    #
    # For unsmoothed Huxley rate functions, n_ss is constant over 0 < x <= h.
    # The corresponding continuous-limit approximation is:
    #     k_f ≈ 2 * fmax * dx / (n_ss * h**2)
    #
    # Numerical calibration accounts for the smoothed rate functions.
    # The reference grid includes the full attachment region and its
    # smoothed boundaries; it is independent of the simulation domain.
    #
    # Because force uses a sum rather than an integral, k_f incorporates
    # the grid spacing. Simulations must use the same spacing. A shifted
    # simulation grid can introduce a small quadrature difference.
    # k_f is a force scaling factor, not individual cross-bridge stiffness.
    dx = muspar['h'] / muspar['bin_nr']
    x_ref = np.arange(-1.0, 2.0, dx)

    f, g = huxleymodel.ratefunc_hux57(x_ref, muspar)
    n_ss = np.divide(f, f + g, out=np.zeros_like(x_ref), where=f > 0)

    muspar['k_f'] = muspar['fmax'] / np.sum(x_ref * n_ss)

    return muspar