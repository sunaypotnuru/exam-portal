"""
Tests for GPU configuration, sandbox GPU scheduling/rlimits/env isolation,
non-intrusive nvidia-smi telemetry, and Docker GPU compose/setup integrity.
"""

import os
import subprocess
import sys
from pathlib import Path
from unittest import mock

import pytest

ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


def test_gpu_config_rtx4060_vram_clamping():
    import gpu_config as gc

    # RTX 4060 has ~8188 MB VRAM; 3 concurrent jobs -> 85% * 8188 / 3 = ~2319 MB -> capped at requested 2048 MB
    assert gc.effective_gpu_memory_limit_mb(8188, 2048, 3) == 2048
    # If faculty configured 4096 MB/job with 4 concurrent jobs on 8188 MB VRAM -> clamped safely to ~1739 MB
    clamped = gc.effective_gpu_memory_limit_mb(8188, 4096, 4)
    assert clamped == int((8188 * 0.85) // 4)
    assert clamped * 4 < 8188

    frac = gc.effective_gpu_memory_fraction(8188, 2048, 3)
    assert 0.08 <= frac <= 0.30


def test_gpu_ml_framework_detection_and_sandbox_env(tmp_path, monkeypatch):
    import polyglot_sandbox as ps

    wdir_plain = tmp_path / "plain"
    wdir_plain.mkdir()
    (wdir_plain / "main.py").write_text("print(2 + 2)\n", encoding="utf-8")
    assert ps._uses_gpu_ml_frameworks("python", wdir_plain) is False

    wdir_ml = tmp_path / "ml"
    wdir_ml.mkdir()
    (wdir_ml / "train.py").write_text("import torch\nprint(torch.__name__)\n", encoding="utf-8")
    assert ps._uses_gpu_ml_frameworks("python", wdir_ml) is True
    assert ps._uses_gpu_ml_frameworks("c", wdir_ml) is False

    monkeypatch.setattr(ps, "HAS_GPU", False)
    env_cpu = ps._sandbox_env(wdir_ml, extra={"UAI_GPU_MEMORY_LIMIT_MB": "99999", "APP_SECRET_KEY": "nope"})
    assert env_cpu["CUDA_VISIBLE_DEVICES"] == ""
    assert "UAI_GPU_MEMORY_LIMIT_MB" not in env_cpu
    assert "APP_SECRET_KEY" not in env_cpu

    monkeypatch.setattr(ps, "HAS_GPU", True)
    env_gpu = ps._sandbox_env(
        wdir_ml,
        extra={"UAI_GPU_MEMORY_LIMIT_MB": "99999", "LD_LIBRARY_PATH": "/evil", "SUPABASE_KEY": "bad"},
        gpu_mode=True,
    )
    assert env_gpu["CUDA_MODULE_LOADING"] == "LAZY"
    assert env_gpu["TF_FORCE_GPU_ALLOW_GROWTH"] == "true"
    assert env_gpu["PYTORCH_CUDA_ALLOC_CONF"] == "expandable_segments:True"
    assert env_gpu["UAI_GPU_MEMORY_LIMIT_MB"] != "99999"
    assert env_gpu.get("LD_LIBRARY_PATH") != "/evil"
    assert "SUPABASE_KEY" not in env_gpu


def test_compute_rlimit_as_bytes_scales_for_gpu_mode():
    import polyglot_sandbox as ps

    cpu_cap = ps._compute_rlimit_as_bytes(gpu_mode=False)
    gpu_cap = ps._compute_rlimit_as_bytes(gpu_mode=True)
    assert gpu_cap >= 32768 * 1024 * 1024
    assert gpu_cap > cpu_cap


def test_detect_gpu_prefers_nvidia_smi_before_torch():
    import main as m

    fake_out = subprocess.CompletedProcess(
        args=["nvidia-smi"],
        returncode=0,
        stdout="NVIDIA GeForce RTX 4060 Laptop GPU, 8188, 512, 575.51, 14\n",
        stderr="",
    )
    with mock.patch("main.shutil.which", return_value="/usr/bin/nvidia-smi"), \
         mock.patch("main.subprocess.run", return_value=fake_out):
        info = m._detect_gpu()

    assert info["available"] is True
    assert "RTX 4060" in info["name"]
    assert info["memory_total_mb"] == 8188
    assert info["memory_used_mb"] == 512
    assert info["driver_version"] == "575.51"
    assert info["utilization_percent"] == 14
    assert "gpu_config" in info


def test_docker_gpu_files_and_entrypoint_configured():
    entrypoint_path = ROOT / "docker-entrypoint.sh"
    if not entrypoint_path.is_file():
        entrypoint_path = Path("/usr/local/bin/docker-entrypoint.sh")
    entrypoint = entrypoint_path.read_text(encoding="utf-8")
    setup_bat = (ROOT / "SETUP_GPU_DOCKER.bat").read_text(encoding="utf-8")

    assert "01-nvidia-runtime.conf" in entrypoint
    assert "GPU_MEMORY_LIMIT_MB='2048'" in setup_bat
    assert "MAX_CONCURRENT_GPU_JOBS='3'" in setup_bat

    # docker-compose.gpu.yml and Dockerfile live at repo root (not copied into runtime image /app)
    gpu_yml_path = ROOT / "docker-compose.gpu.yml"
    if gpu_yml_path.is_file():
        gpu_yml = gpu_yml_path.read_text(encoding="utf-8")
        assert 'shm_size: "2gb"' in gpu_yml
        assert "CUDA_MODULE_LOADING" in gpu_yml
        assert "PYTORCH_CUDA_ALLOC_CONF" in gpu_yml

    dockerfile_path = ROOT / "Dockerfile"
    if dockerfile_path.is_file():
        dockerfile = dockerfile_path.read_text(encoding="utf-8")
        assert "00-nvidia-pip.conf" in dockerfile
        assert "ldconfig" in dockerfile
    else:
        assert Path("/etc/ld.so.conf.d/00-nvidia-pip.conf").is_file()


def test_live_gpu_pytorch_and_tensorflow_when_hardware_present():
    """On a GPU-enabled host/container, verify PyTorch and TensorFlow both see CUDA."""
    import gpu_config as gc

    if not gc.HAS_GPU:
        pytest.skip("CPU-only host (GPU_ENABLED!=true or no NVIDIA GPU attached)")

    import torch
    assert torch.cuda.is_available(), "HAS_GPU=True but torch.cuda.is_available() returned False"
    assert torch.cuda.device_count() >= 1

    try:
        import tensorflow as tf
        gpus = tf.config.list_physical_devices("GPU")
        assert len(gpus) >= 1, "HAS_GPU=True but TensorFlow sees zero GPU devices"
    except ImportError:
        pass
