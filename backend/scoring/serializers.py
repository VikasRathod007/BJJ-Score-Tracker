from rest_framework import serializers

from .models import Match, Player, ScoreEvent
from .services import calculate_match_state


class PlayerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Player
        fields = ["id", "name", "team", "belt", "weight_class"]


class ScoreEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScoreEvent
        fields = [
            "id",
            "match",
            "competitor",
            "event_type",
            "points_delta",
            "advantage_delta",
            "penalty_delta",
            "time_in_match",
            "undone",
            "created_at",
        ]
        read_only_fields = ["id", "created_at", "undone", "match"]


class MatchSerializer(serializers.ModelSerializer):
    red_player = PlayerSerializer(read_only=True)
    blue_player = PlayerSerializer(read_only=True)
    red_player_id = serializers.PrimaryKeyRelatedField(
        source="red_player", queryset=Player.objects.all(), write_only=True
    )
    blue_player_id = serializers.PrimaryKeyRelatedField(
        source="blue_player", queryset=Player.objects.all(), write_only=True
    )

    class Meta:
        model = Match
        fields = [
            "id",
            "red_player",
            "blue_player",
            "red_player_id",
            "blue_player_id",
            "duration_seconds",
            "status",
            "started_at",
            "ended_at",
            "paused_elapsed_seconds",
            "created_at",
        ]
        read_only_fields = ["id", "created_at", "paused_elapsed_seconds"]


class MatchDetailSerializer(MatchSerializer):
    events = ScoreEventSerializer(many=True, read_only=True)
    state = serializers.SerializerMethodField()

    class Meta(MatchSerializer.Meta):
        fields = MatchSerializer.Meta.fields + ["events", "state"]

    def get_state(self, obj: Match) -> dict:
        events = obj.events.all()
        return calculate_match_state(events)
