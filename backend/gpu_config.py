"""
GPU Configuration and Management for Student ML Training
Handles GPU detection, memory limits, and concurrent job scheduling
"""

import logging
import math
import os
import shutil
import subprocess

logger = logging.getLogger(__name__)


def env_bool(name: str, default: bool) -> bool:
    val = os.environ.get(name)
    if val is None:
        return default
    return val.strip().lower() in ("1", "true", "yes", "on")


def env_int(name: str, default: int) -> int:
    try:
        val = float(os.environ.get(name, default))
        if not math.isfinite(val):
            return default
        return int(val)
    except (TypeError, ValueError, OverflowError):
        return default


# GPU Configuration
GPU_ENABLED = env_bool("GPU_ENABLED", False)
GPU_MEMORY_LIMIT_MB = env_int("GPU_MEMORY_LIMIT_MB", 4096)
MAX_CONCURRENT_GPU_JOBS = max(1, env_int("MAX_CONCURRENT_GPU_JOBS", 4))


def detect_gpu() -> bool:
    """Detect if GPU is available without initializing CUDA in the API server process."""
    if not GPU_ENABLED:
        return False

    nvidia_smi = shutil.which("nvidia-smi")
    if nvidia_smi:
        try:
            res = subprocess.run(
                [nvidia_smi, "-L"],
                capture_output=True,
                text=True,
                timeout=5,
            )
            if res.returncode == 0 and "GPU " in (res.stdout or ""):
                logger.info(f"NVIDIA GPU detected via nvidia-smi: {res.stdout.strip().splitlines()[0]}")
                return True
        except Exception as e:
            logger.debug(f"nvidia-smi GPU detection failed: {e}")

    return False


# Detect on module load
HAS_GPU = detect_gpu()

if HAS_GPU:
    logger.info("GPU acceleration enabled for student ML training")
else:
    logger.info("Running in CPU-only mode (GPU not detected or disabled)")
