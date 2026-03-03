from collections import defaultdict
from typing import Iterable

from .models import ScoreEvent


def calculate_match_state(events: Iterable[ScoreEvent]) -> dict:
    """Aggregate points, advantages, and penalties from an ordered event list."""
    state = {
        "red": {"points": 0, "advantages": 0, "penalties": 0},
        "blue": {"points": 0, "advantages": 0, "penalties": 0},
    }
    max_time = 0

    for event in events:
        if event.undone:
            continue

        comp = event.competitor
        state[comp]["points"] += event.points_delta
        state[comp]["advantages"] += event.advantage_delta
        state[comp]["penalties"] += event.penalty_delta

        if event.time_in_match > max_time:
            max_time = event.time_in_match

    state["time_in_match"] = max_time
    return state

