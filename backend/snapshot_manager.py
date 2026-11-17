"""
Snapshot Management System
Handles webcam snapshot storage with automatic cleanup and first-image preservation
"""
import base64
import hashlib
import os
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import logging

from config import DATA_DIR, SNAPSHOT_INTERVAL_SECONDS, SNAPSHOT_KEEP_LATEST

logger = logging.getLogger(__name__)


class SnapshotManager:
    """
    Manages webcam snapshots with automatic cleanup.
    - Stores first snapshot permanently as {roll_number}.jpg
    - Keeps only the latest N snapshots for monitoring
    - Automatically deletes old snapshots to prevent database/storage bloat
    """
    
    def __init__(self):
        self.snapshots_dir = DATA_DIR / "snapshots"
        self.snapshots_dir.mkdir(parents=True, exist_ok=True)
        self._last_cleanup: Dict[Tuple[str, str], float] = {}
    
    def get_snapshot_dir(self, slot_id: str, roll_number: str) -> Path:
        """Get the snapshot directory for a specific candidate"""
        roll = roll_number.upper()
        candidate_dir = self.snapshots_dir / slot_id / roll
        candidate_dir.mkdir(parents=True, exist_ok=True)
        return candidate_dir
    
    def get_first_snapshot_path(self, slot_id: str, roll_number: str) -> Path:
        """Get the path for the permanent first snapshot"""
        roll = roll_number.upper()
        return self.get_snapshot_dir(slot_id, roll) / f"{roll}.jpg"
    
    def save_snapshot(
        self,
        slot_id: str,
        roll_number: str,
        image_data: bytes,
        timestamp: Optional[str] = None
    ) -> Dict[str, any]:
        """
        Save a webcam snapshot with automatic cleanup.
        
        Args:
            slot_id: Exam slot ID
            roll_number: Student roll number
            image_data: Raw image bytes (JPEG format)
            timestamp: Optional timestamp (defaults to current time)
        
        Returns:
            Dictionary with save result and paths
        """
        roll = roll_number.upper()
        candidate_dir = self.get_snapshot_dir(slot_id, roll)
        
        # Generate timestamp if not provided
        if timestamp is None:
            timestamp = str(int(time.time()))
        
        # Paths
        first_snapshot = self.get_first_snapshot_path(slot_id, roll)
        current_snapshot = candidate_dir / f"snapshot_{timestamp}.jpg"
        
        # Check if first snapshot exists BEFORE saving
        first_existed_before = first_snapshot.exists()
        
        result = {
            "saved": False,
            "first_snapshot_exists": first_existed_before,
            "current_path": str(current_snapshot),
            "first_path": str(first_snapshot),
            "cleaned": 0
        }
        
        try:
            # Save current snapshot
            current_snapshot.write_bytes(image_data)
            result["saved"] = True
            result["size_kb"] = len(image_data) // 1024
            
            # Save first snapshot if it doesn't exist
            if not first_existed_before:
                first_snapshot.write_bytes(image_data)
                result["first_snapshot_created"] = True
                result["first_snapshot_exists"] = True  # Update flag after creation
                logger.info(f"First snapshot saved for {roll} in slot {slot_id}")
            
            # Cleanup old snapshots (keep only latest N)
            self._cleanup_old_snapshots(candidate_dir, first_snapshot)
            result["cleaned"] = self._get_cleanup_count(candidate_dir)
            
            return result
            
        except Exception as e:
            logger.error(f"Failed to save snapshot for {roll}: {e}")
            result["error"] = str(e)
            return result
    
    def _cleanup_old_snapshots(self, candidate_dir: Path, first_snapshot: Path):
        """
        Keep only the latest N snapshots, delete older ones.
        Never delete the first snapshot (permanent reference image).
        """
        try:
            # Get all snapshot files (excluding the permanent first snapshot)
            snapshots = []
            for file in candidate_dir.glob("snapshot_*.jpg"):
                if file != first_snapshot:
                    snapshots.append((file.stat().st_mtime, file))
            
            # Sort by modification time (newest first)
            snapshots.sort(reverse=True)
            
            # Keep only the latest N snapshots
            keep_count = max(1, SNAPSHOT_KEEP_LATEST)  # At least keep 1
            to_delete = snapshots[keep_count:]
            
            # Delete old snapshots
            deleted = 0
            for _, file_path in to_delete:
                try:
                    file_path.unlink()
                    deleted += 1
                except Exception as e:
                    logger.warning(f"Failed to delete old snapshot {file_path}: {e}")
            
            if deleted > 0:
                logger.debug(f"Cleaned up {deleted} old snapshots from {candidate_dir.name}")
                
        except Exception as e:
            logger.error(f"Snapshot cleanup failed for {candidate_dir}: {e}")
    
    def _get_cleanup_count(self, candidate_dir: Path) -> int:
        """Get count of current snapshot files (excluding first snapshot)"""
        try:
            count = 0
            for file in candidate_dir.glob("snapshot_*.jpg"):
                count += 1
            return count
        except:
            return 0
    
    def get_latest_snapshot(self, slot_id: str, roll_number: str) -> Optional[bytes]:
        """Get the most recent snapshot for a candidate"""
        candidate_dir = self.get_snapshot_dir(slot_id, roll_number.upper())
        
        try:
            # Get all snapshots (excluding first snapshot)
            snapshots = []
            for file in candidate_dir.glob("snapshot_*.jpg"):
                snapshots.append((file.stat().st_mtime, file))
            
            if not snapshots:
                # Return first snapshot if no current snapshots exist
                first = self.get_first_snapshot_path(slot_id, roll_number)
                if first.exists():
                    return first.read_bytes()
                return None
            
            # Return newest snapshot
            snapshots.sort(reverse=True)
            latest_file = snapshots[0][1]
            return latest_file.read_bytes()
            
        except Exception as e:
            logger.error(f"Failed to get latest snapshot: {e}")
            return None
    
    def get_first_snapshot(self, slot_id: str, roll_number: str) -> Optional[bytes]:
        """Get the permanent first snapshot for a candidate (for faculty display)"""
        first_snapshot = self.get_first_snapshot_path(slot_id, roll_number)
        
        try:
            if first_snapshot.exists():
                return first_snapshot.read_bytes()
            return None
        except Exception as e:
            logger.error(f"Failed to get first snapshot: {e}")
            return None
    
    def get_snapshot_info(self, slot_id: str, roll_number: str) -> Dict[str, any]:
        """Get information about snapshots for a candidate"""
        roll = roll_number.upper()
        candidate_dir = self.get_snapshot_dir(slot_id, roll)
        first_snapshot = self.get_first_snapshot_path(slot_id, roll)
        
        info = {
            "roll_number": roll,
            "slot_id": slot_id,
            "first_snapshot_exists": first_snapshot.exists(),
            "first_snapshot_path": str(first_snapshot) if first_snapshot.exists() else None,
            "current_snapshots": 0,
            "total_size_kb": 0
        }
        
        try:
            # Count current snapshots
            snapshots = list(candidate_dir.glob("snapshot_*.jpg"))
            info["current_snapshots"] = len(snapshots)
            
            # Calculate total size
            total_size = 0
            if first_snapshot.exists():
                total_size += first_snapshot.stat().st_size
            for snapshot in snapshots:
                total_size += snapshot.stat().st_size
            
            info["total_size_kb"] = total_size // 1024
            info["latest_snapshot_time"] = max(
                [s.stat().st_mtime for s in snapshots]
            ) if snapshots else None
            
        except Exception as e:
            info["error"] = str(e)
        
        return info
    
    def cleanup_slot_snapshots(self, slot_id: str):
        """Clean up all snapshots for a completed exam slot"""
        slot_dir = self.snapshots_dir / slot_id
        
        if not slot_dir.exists():
            return {"cleaned": 0}
        
        try:
            deleted_candidates = 0
            deleted_files = 0
            total_size = 0
            
            # For each candidate in the slot
            for candidate_dir in slot_dir.iterdir():
                if candidate_dir.is_dir():
                    # Count files and size before deletion
                    for file in candidate_dir.glob("*.jpg"):
                        total_size += file.stat().st_size
                        deleted_files += 1
                    
                    # Delete all snapshots for this candidate
                    for file in candidate_dir.glob("*.jpg"):
                        file.unlink()
                    
                    # Remove candidate directory if empty
                    try:
                        candidate_dir.rmdir()
                        deleted_candidates += 1
                    except:
                        pass  # Directory not empty, that's okay
            
            logger.info(f"Cleaned up {deleted_files} snapshots ({total_size // 1024} KB) for slot {slot_id}")
            
            return {
                "cleaned": deleted_files,
                "candidates": deleted_candidates,
                "size_kb": total_size // 1024
            }
            
        except Exception as e:
            logger.error(f"Failed to cleanup slot snapshots: {e}")
            return {"error": str(e)}


# Global snapshot manager instance
snapshot_manager = SnapshotManager()
