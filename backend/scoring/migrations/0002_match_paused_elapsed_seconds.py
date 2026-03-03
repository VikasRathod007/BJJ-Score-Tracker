from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("scoring", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="match",
            name="paused_elapsed_seconds",
            field=models.PositiveIntegerField(default=0),
        ),
    ]
