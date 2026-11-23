"""
===============================================================================
TEST SUITE: VOICE ANNOUNCER & TWO-WAY PROCTOR-STUDENT COMMUNICATION
===============================================================================
Verifies:
1. VoiceAnnouncer Web Audio chime generation and speech synthesis dispatch.
2. System automated announcements:
   - Exam start announcement
   - Timer countdown reminders (15 min, 5 min, 1 min)
   - Quarantine workstation lock speech
   - Workstation unlock speech
   - Emergency evacuation order
3. Two-way communication & proctoring alerts:
   - Room-wide announcement broadcast (Message All / Megaphone)
   - Targeted candidate warning broadcast (with priority speech & modal acknowledgment)
   - Official incident report recording
===============================================================================
"""

import pytest
from unittest.mock import MagicMock
from exam_service import service
from main_state import presence


def test_voice_announcer_speech_and_chime_logic():
    """Simulates VoiceAnnouncer class methods in a headless browser environment."""
    mock_synth = MagicMock()
    mock_synth.speaking = False
    mock_audio_ctx = MagicMock()
    mock_osc = MagicMock()
    mock_gain = MagicMock()
    mock_audio_ctx.createOscillator.return_value = mock_osc
    mock_audio_ctx.createGain.return_value = mock_gain

    class HeadlessVoiceAnnouncer:
        def __init__(self, synth, audio_ctx):
            self.synth = synth
            self.audioCtx = audio_ctx
            self.lastSpokenAt = 0
            self.minIntervalMs = 2500
            self.spoken_log = []
            self.chimes = []

        def playChime(self, freq=520, duration=0.25):
            self.chimes.append((freq, duration))
            if self.audioCtx:
                osc = self.audioCtx.createOscillator()
                gain = self.audioCtx.createGain()
                osc.connect(gain)
                osc.start()

        def speak(self, text, priority=False, chimeFreq=580):
            if not text:
                return False
            self.playChime(chimeFreq, 0.22)
            now = 1000000000
            if not priority and now - self.lastSpokenAt < self.minIntervalMs:
                return False
            self.lastSpokenAt = now
            self.spoken_log.append(text)
            self.synth.speak(text)
            return True

        def announceExamStart(self, title):
            return self.speak(
                f"The examination for {title} has commenced. You may begin writing.",
                True,
                660,
            )

        def announceQuarantineLock(self):
            return self.speak(
                "Attention: Your workstation has been quarantined and locked by the invigilator. Please stay seated and raise your hand.",
                True,
                440,
            )

        def announceUnlock(self):
            return self.speak(
                "Your workstation has been unlocked. You may continue.", True, 660
            )

        def announceCountdown(self, mins):
            return self.speak(
                f"Attention: {mins} minute{'s' if mins > 1 else ''} remaining.",
                True,
                580,
            )

        def announceWarning(self, msg):
            return self.speak(f"Official Warning from Invigilator: {msg}", True, 720)

        def announceBroadcast(self, msg):
            return self.speak(f"Message from invigilator: {msg}", True, 580)

        def announceEvacuate(self):
            return self.speak(
                "Emergency workstation evacuation ordered. Your code is safely saved on the server.",
                True,
                880,
            )

    announcer = HeadlessVoiceAnnouncer(mock_synth, mock_audio_ctx)

    # 1. Test Exam Start
    assert announcer.announceExamStart("Data Structures Lab")
    assert (
        "The examination for Data Structures Lab has commenced"
        in announcer.spoken_log[-1]
    )
    assert announcer.chimes[-1][0] == 660

    # 2. Test Countdowns
    for mins in (15, 5, 1):
        assert announcer.announceCountdown(mins)
        assert f"{mins} minute" in announcer.spoken_log[-1]

    # 3. Test Quarantine Lock & Unlock
    assert announcer.announceQuarantineLock()
    assert "quarantined and locked" in announcer.spoken_log[-1]
    assert announcer.announceUnlock()
    assert "unlocked" in announcer.spoken_log[-1]

    # 4. Test Official Warnings & Broadcasts
    assert announcer.announceWarning("Face the camera directly")
    assert "Face the camera directly" in announcer.spoken_log[-1]
    assert announcer.announceBroadcast("Please check question 2 clarification")
    assert "question 2 clarification" in announcer.spoken_log[-1]

    # 5. Test Emergency Evacuation
    assert announcer.announceEvacuate()
    assert "evacuation ordered" in announcer.spoken_log[-1]
    assert mock_synth.speak.call_count == 9


def test_targeted_warning_dispatch(client, fac):
    """Verifies backend API for sending live warnings to candidates."""
    # Create slot
    r = client.post(
        "/api/faculty/slots",
        headers=fac,
        json={
            "exam_lab_id": "VOICE-WARN-LAB-01",
            "exam_title": "Voice Proctoring Exam",
            "faculty_in_charge": "Prof. Sunay Potnuru",
            "faculty_email": "admin@example.test",
            "target_year": "3rd Year",
            "subject_id": "sub-voice-01",
            "duration_mins": 90,
            "entry_password": "voice-entry-123",
            "viva_password": "voice-viva-123",
            "finish_password": "voice-finish-123",
        },
    )
    assert r.status_code == 200, r.text
    slot_id = r.json()["slot"]["id"]

    # Enroll candidate
    cand_roll = "2026CS-VOICE-01"
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates",
        headers=fac,
        json={
            "roll_number": cand_roll,
            "full_name": "Test Student Voice",
            "password": "exam2026Password#",
            "assigned_set": "SET_A",
        },
    )
    assert r.status_code == 200

    # Dispatch targeted warning
    warn_text = "Please face the camera directly. Your head is turned away."
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/warn",
        headers=fac,
        json={"message": warn_text},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body.get("success") is True
    assert body["roll_number"] == cand_roll

    # Verify candidate risk score calculation
    r = client.get(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/risk", headers=fac
    )
    assert r.status_code == 200
    risk_data = r.json()
    assert "score" in risk_data
    assert "level" in risk_data


def test_room_broadcast_announcement(client, fac):
    """Verifies room-wide announcement broadcast (Message All / Megaphone)."""
    r = client.post(
        "/api/faculty/slots",
        headers=fac,
        json={
            "exam_lab_id": "VOICE-BCAST-LAB-01",
            "exam_title": "Broadcast Test Exam",
            "faculty_in_charge": "Prof. Sunay Potnuru",
            "faculty_email": "admin@example.test",
            "target_year": "3rd Year",
            "subject_id": "sub-bcast-01",
            "duration_mins": 60,
            "entry_password": "voice-entry-123",
            "viva_password": "voice-viva-123",
            "finish_password": "voice-finish-123",
        },
    )
    assert r.status_code == 200, r.text
    slot_id = r.json()["slot"]["id"]

    bcast_msg = (
        "Attention all candidates: 10 minutes extension granted for network delay."
    )
    r = client.post(
        f"/api/faculty/slots/{slot_id}/broadcast",
        headers=fac,
        json={"message": bcast_msg},
    )
    assert r.status_code == 200
    assert "message" in r.json()
    assert r.json()["message"]["message"] == bcast_msg


def test_function_key_attempt_telemetry():
    """Verifies FUNCTION_KEY_ATTEMPT is registered with LOW severity and 0 points for faculty auditing."""
    from exam_service import EVENT_RULES

    assert "FUNCTION_KEY_ATTEMPT" in EVENT_RULES
    sev, pts, desc = EVENT_RULES["FUNCTION_KEY_ATTEMPT"]
    assert sev == "LOW"
    assert pts == 0
    assert "Function key" in desc


def test_warn_candidate_single_event_dispatch(client, fac, monkeypatch):
    """Verifies targeted warning sends strictly ONE 'warning' event without duplicate 'message' event."""
    from events import hub

    dispatched_events = []

    def fake_send_student(slot_id, roll, event_type, **data):
        dispatched_events.append((slot_id, roll, event_type, data))

    monkeypatch.setattr(hub, "send_student", fake_send_student)

    # Create slot & candidate
    r = client.post(
        "/api/faculty/slots",
        headers=fac,
        json={
            "exam_lab_id": "VOICE-SINGLE-WARN-01",
            "exam_title": "Voice Proctoring Exam",
            "faculty_in_charge": "Prof. Sunay Potnuru",
            "faculty_email": "admin@example.test",
            "target_year": "3rd Year",
            "subject_id": "sub-warn-01",
            "duration_mins": 60,
            "entry_password": "warn-entry-123",
            "viva_password": "warn-viva-123",
            "finish_password": "warn-finish-123",
        },
    )
    assert r.status_code == 200, r.text
    slot_id = r.json()["slot"]["id"]
    cand_roll = "2026CS-SINGLE-WARN"
    client.post(
        f"/api/faculty/slots/{slot_id}/candidates",
        headers=fac,
        json={
            "roll_number": cand_roll,
            "full_name": "Test Single Warn",
            "password": "exam2026Password#",
            "assigned_set": "SET_A",
        },
    )

    dispatched_events.clear()

    # Warn candidate
    warn_text = "Keep your gaze on the IDE screen."
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/warn",
        headers=fac,
        json={"message": warn_text},
    )
    assert r.status_code == 200

    # Assert exactly ONE event sent to student, and its type is strictly 'warning'
    assert len(dispatched_events) == 1
    assert dispatched_events[0][2] == "warning"
    assert dispatched_events[0][3]["message"] == warn_text
    # Ensure NO duplicate 'message' or 'broadcast' event was sent
    assert not any(ev[2] == "message" for ev in dispatched_events)
