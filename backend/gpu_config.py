"""
GPU Configuration and Management for Student ML Training
Handles GPU detection, memory limits, and concurrent job scheduling
"""
import os
from typing import Optional
import logging

logger = logging.getLogger(__name__)

def env_bool(name: str, default: bool) -> bool:
    val = os.environ.get(name)
    if val is None:
        return default
    return val.strip().lower() in ("1", "true", "yes", "on")

def env_int(name: str, default: int) -> int:
    try:
        return int(float(os.environ.get(name, default)))
    except (TypeError, ValueError):
        return default

# GPU Configuration
GPU_ENABLED = env_bool("GPU_ENABLED", False)
GPU_MEMORY_LIMIT_MB = env_int("GPU_MEMORY_LIMIT_MB", 4096)
MAX_CONCURRENT_GPU_JOBS = env_int("MAX_CONCURRENT_GPU_JOBS", 4)

def detect_gpu() -> bool:
    """Detect if GPU is available (TensorFlow or PyTorch)"""
    if not GPU_ENABLED:
        return False
    
    try:
        import tensorflow as tf
        gpus = tf.config.list_physical_devices('GPU')
        if gpus:
            logger.info(f"TensorFlow detected {len(gpus)} GPU(s)")
            # Configure GPU memory growth to prevent OOM
            for gpu in gpus:
                try:
                    tf.config.experimental.set_memory_growth(gpu, True)
                except RuntimeError as e:
                    logger.warning(f"Could not set memory growth: {e}")
            return True
    except Exception as e:
        logger.debug(f"TensorFlow GPU detection failed: {e}")
    
    try:
        import torch
        if torch.cuda.is_available():
            logger.info(f"PyTorch detected GPU: {torch.cuda.get_device_name(0)}")
            return True
    except Exception as e:
        logger.debug(f"PyTorch GPU detection failed: {e}")
    
    return False

# Detect on module load
HAS_GPU = detect_gpu()

if HAS_GPU:
    logger.info("GPU acceleration enabled for student ML training")
else:
    logger.info("Running in CPU-only mode (GPU not detected or disabled)")
