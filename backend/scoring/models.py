from django.db import models


class Player(models.Model):
    name = models.CharField(max_length=255)
    team = models.CharField(max_length=255, blank=True)
    belt = models.CharField(max_length=50, blank=True)
    weight_class = models.CharField(max_length=50, blank=True)

    def __str__(self) -> str:
        return self.name


class Match(models.Model):
    STATUS_PENDING = "pending"
    STATUS_RUNNING = "running"
    STATUS_FINISHED = "finished"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_RUNNING, "Running"),
        (STATUS_FINISHED, "Finished"),
    ]

    red_player = models.ForeignKey(
        Player, related_name="red_matches", on_delete=models.CASCADE
    )
    blue_player = models.ForeignKey(
        Player, related_name="blue_matches", on_delete=models.CASCADE
    )
    duration_seconds = models.PositiveIntegerField(default=300)
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING
    )
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    # Tracks total seconds elapsed before the current run segment (supports pause/resume)
    paused_elapsed_seconds = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.red_player} vs {self.blue_player}"


class ScoreEvent(models.Model):
    COMP_RED = "red"
    COMP_BLUE = "blue"

    COMPETITOR_CHOICES = [
        (COMP_RED, "Red"),
        (COMP_BLUE, "Blue"),
    ]

    match = models.ForeignKey(Match, related_name="events", on_delete=models.CASCADE)
    competitor = models.CharField(max_length=10, choices=COMPETITOR_CHOICES)
    event_type = models.CharField(max_length=50)
    points_delta = models.IntegerField(default=0)
    advantage_delta = models.IntegerField(default=0)
    penalty_delta = models.IntegerField(default=0)
    time_in_match = models.PositiveIntegerField(help_text="Seconds since match start")
    undone = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["time_in_match", "created_at"]

    def __str__(self) -> str:
        return f"{self.match_id} {self.competitor} {self.event_type} (+{self.points_delta})"
