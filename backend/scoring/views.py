from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Match, Player, ScoreEvent
from .serializers import (
    MatchDetailSerializer,
    MatchSerializer,
    PlayerSerializer,
    ScoreEventSerializer,
)


class PlayerViewSet(viewsets.ModelViewSet):
    queryset = Player.objects.all()
    serializer_class = PlayerSerializer


class MatchViewSet(viewsets.ModelViewSet):
    queryset = Match.objects.all().select_related("red_player", "blue_player")
    serializer_class = MatchSerializer

    def get_serializer_class(self):
        if self.action in ["retrieve", "start", "pause", "end"]:
            return MatchDetailSerializer
        return super().get_serializer_class()

    # ── Scoring ──────────────────────────────────────────────────────────────

    @action(detail=True, methods=["post"])
    def events(self, request, pk=None):
        match = self.get_object()
        serializer = ScoreEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ScoreEvent.objects.create(match=match, **serializer.validated_data)
        return Response(
            MatchDetailSerializer(match).data, status=status.HTTP_201_CREATED
        )

    @action(detail=True, methods=["post"])
    def undo_last(self, request, pk=None):
        match = self.get_object()
        last_event = (
            match.events.filter(undone=False)
            .order_by("-time_in_match", "-created_at")
            .first()
        )
        if not last_event:
            return Response(
                {"detail": "No events to undo."}, status=status.HTTP_400_BAD_REQUEST
            )
        last_event.undone = True
        last_event.save(update_fields=["undone"])
        return Response(MatchDetailSerializer(match).data)

    # ── Match lifecycle ───────────────────────────────────────────────────────

    @action(detail=True, methods=["post"])
    def start(self, request, pk=None):
        """Start or resume a match. Sets started_at to now (each resume resets it)."""
        match = self.get_object()
        if match.status == Match.STATUS_PENDING:
            match.status = Match.STATUS_RUNNING
            match.started_at = timezone.now()
            match.save(update_fields=["status", "started_at"])
        return Response(MatchDetailSerializer(match).data)

    @action(detail=True, methods=["post"])
    def pause(self, request, pk=None):
        """Pause a running match. Accumulates elapsed time so resume is seamless."""
        match = self.get_object()
        if match.status == Match.STATUS_RUNNING and match.started_at:
            now = timezone.now()
            segment_seconds = int((now - match.started_at).total_seconds())
            match.paused_elapsed_seconds += segment_seconds
            match.status = Match.STATUS_PENDING
            match.save(update_fields=["status", "paused_elapsed_seconds"])
        return Response(MatchDetailSerializer(match).data)

    @action(detail=True, methods=["post"])
    def end(self, request, pk=None):
        """End a match (running or paused). Finalises elapsed time."""
        match = self.get_object()
        if match.status != Match.STATUS_FINISHED:
            if match.status == Match.STATUS_RUNNING and match.started_at:
                now = timezone.now()
                segment_seconds = int((now - match.started_at).total_seconds())
                match.paused_elapsed_seconds += segment_seconds
            match.status = Match.STATUS_FINISHED
            match.ended_at = timezone.now()
            match.save(update_fields=["status", "ended_at", "paused_elapsed_seconds"])
        return Response(MatchDetailSerializer(match).data)


class ScoreEventViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ScoreEvent.objects.all().select_related("match")
    serializer_class = ScoreEventSerializer
