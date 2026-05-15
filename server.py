import asyncio
import math
import random
import time
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BANDS = {
    "gamma": {"base": 0.45, "speed": 1.90, "phase": 0.0},
    "beta": {"base": 0.42, "speed": 1.45, "phase": 0.9},
    "alpha": {"base": 0.52, "speed": 1.05, "phase": 1.8},
    "theta": {"base": 0.58, "speed": 0.72, "phase": 2.7},
    "delta": {"base": 0.62, "speed": 0.42, "phase": 3.6},
}


def clamp(value: float, low: float = 0.06, high: float = 0.94) -> float:
    return min(high, max(low, value))


def fake_band_value(t: float, band: dict) -> float:
    wave_a = math.sin(t * band["speed"] + band["phase"]) * 0.15
    wave_b = math.sin(t * (band["speed"] * 0.37) + band["phase"] * 1.7) * 0.08
    noise = (random.random() - 0.5) * 0.05
    return round(clamp(band["base"] + wave_a + wave_b + noise), 4)


@app.get("/")
async def root():
    return {
        "status": "MindSampler bridge running",
        "brainwave_websocket": "ws://127.0.0.1:8000/ws/brainwaves",
        "source": "fake-test-data-now-muse-sdk-later",
    }


@app.websocket("/ws/brainwaves")
async def brainwave_stream(websocket: WebSocket):
    await websocket.accept()
    started_at = time.time()

    try:
        while True:
            t = time.time() - started_at

            packet = {
                "source": "fake-bridge",
                "time": round(t, 3),
                "gamma": fake_band_value(t, BANDS["gamma"]),
                "beta": fake_band_value(t, BANDS["beta"]),
                "alpha": fake_band_value(t, BANDS["alpha"]),
                "theta": fake_band_value(t, BANDS["theta"]),
                "delta": fake_band_value(t, BANDS["delta"]),
            }

            await websocket.send_json(packet)
            await asyncio.sleep(0.09)

    except WebSocketDisconnect:
        print("Brainwave client disconnected")
