"""
Unified proctor agent entry point.
Exposes proctor_agent implementation for backwards compatibility and cross-platform callers.
"""
try:
    from proctor_agent import *  # noqa: F401, F403
    from proctor_agent import main
except ImportError:
    from .proctor_agent import *  # noqa: F401, F403
    from .proctor_agent import main

if __name__ == "__main__":
    raise SystemExit(main())
