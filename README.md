# MindSampler

MindSampler is a local Mac prototype for creative biofeedback, breath marking, Solfeggio tone generation, simulated brainwave visualization, and future Muse S Athena integration.

## Current prototype

The app currently includes:

- React/Vite frontend
- Python FastAPI/WebSocket bridge
- Simulated alpha, beta, gamma, theta, and delta-style brainwave visualization
- Real-time scrolling graph
- Breath and mind-state markers using hotkeys:
  - F = bottom breath
  - J = top breath
  - C = breath catch / pressure shift
  - M = mind jump
  - Y = yawn
- Solfeggio frequency buttons:
  - 174, 285, 396, 417, 432, 528, 639, 741, 852, and 963 Hz
- Multiple tones can play at once
- Session save/delete flow
- JSON export for reviewing sessions

## Goal

The goal is to connect Muse S Athena data into the Python bridge so the React app can display real EEG-derived alpha, beta, gamma, theta, and delta band values instead of simulated data.

This is for personal exploration, creative biofeedback, and music/sound design. It is not intended as a clinical or medical product.

## Files

- `App.jsx` — React frontend prototype
- `server.py` — local Python WebSocket bridge for brainwave data

## Planned architecture

Muse S Athena  
→ Muse SDK / local Python bridge  
→ WebSocket server  
→ React graph and music interface