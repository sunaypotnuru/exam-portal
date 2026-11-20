# GPU Setup Guide - ExamProctor v7

## Overview
GPU acceleration enables students to train TensorFlow/PyTorch models during exams without timeout issues.

## Prerequisites

### Windows
1. NVIDIA GPU (GTX 1060 or better, 4GB+ VRAM recommended)
2. Latest NVIDIA drivers: https://www.nvidia.com/Download/index.aspx
3. NVIDIA Container Toolkit:
   ```powershell
   # Install via Chocolatey
   choco install nvidia-container-toolkit
   ```
4. Docker Desktop with WSL2 backend enabled

### Linux
1. NVIDIA GPU with CUDA support
2. NVIDIA drivers: `sudo apt install nvidia-driver-535`
3. NVIDIA Container Toolkit:
   ```bash
   distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
   curl -s -L https://nvidia.github.io/nvidia-docker/gpgkey | sudo apt-key add -
   curl -s -L https://nvidia.github.io/nvidia-docker/$distribution/nvidia-docker.list | sudo tee /etc/apt/sources.list.d/nvidia-docker.list
   sudo apt-get update && sudo apt-get install -y nvidia-container-toolkit
   sudo systemctl restart docker
   ```

## Verification

```bash
# Test GPU access
nvidia-smi

# Should show GPU details, driver version, and CUDA version
```

## Deployment

### Option 1: Batch Script (Windows)
```batch
START_WITH_GPU.bat
```

### Option 2: Manual (All Platforms)
```bash
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
```

## Verification Inside Container

```bash
# Check GPU visibility
docker exec uai-exam-server nvidia-smi

# Test TensorFlow GPU
docker exec uai-exam-server python -c "import tensorflow as tf; print(tf.config.list_physical_devices('GPU'))"

# Test PyTorch GPU  
docker exec uai-exam-server python -c "import torch; print(torch.cuda.is_available())"
```

## Resource Limits
- GPU memory per student: 4GB (configurable via GPU_MEMORY_LIMIT_MB)
- Concurrent GPU jobs: 4 students (configurable via MAX_CONCURRENT_GPU_JOBS)
- CPU fallback: Automatic if GPU unavailable

## Troubleshooting

### "nvidia-smi: command not found"
- Install NVIDIA drivers
- Reboot after installation

### "could not select device driver"
- Install NVIDIA Container Toolkit
- Restart Docker service

### "Failed to initialize NVML"
- Update GPU drivers to latest version
- Check GPU is not in use by other applications

## Performance Impact
- Training time: 10-50x faster vs CPU
- Memory overhead: +2GB VRAM per concurrent student
- CPU usage: Reduced during training (GPU handles compute)
