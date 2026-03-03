from rest_framework.routers import DefaultRouter

from .views import MatchViewSet, PlayerViewSet, ScoreEventViewSet

router = DefaultRouter()
router.register("players", PlayerViewSet, basename="player")
router.register("matches", MatchViewSet, basename="match")
router.register("events", ScoreEventViewSet, basename="event")

urlpatterns = router.urls

