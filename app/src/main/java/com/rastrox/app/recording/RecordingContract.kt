package com.rastrox.app.recording

object RecordingContract {
    const val PREFS_NAME = "rastrox_recording_state"
    const val KEY_ACTIVE = "active"
    const val KEY_PAUSED = "paused"
    const val KEY_ROUTE_ID = "route_id"
    const val KEY_ROUTE_NAME = "route_name"
    const val KEY_SEGMENT_OPEN = "segment_open"

    const val ACTION_START = "com.rastrox.app.recording.START"
    const val ACTION_PAUSE = "com.rastrox.app.recording.PAUSE"
    const val ACTION_RESUME = "com.rastrox.app.recording.RESUME"
    const val ACTION_STOP = "com.rastrox.app.recording.STOP"
    const val ACTION_STATE_CHANGED = "com.rastrox.app.recording.STATE_CHANGED"
    const val EXTRA_ROUTE_NAME = "route_name"
}
