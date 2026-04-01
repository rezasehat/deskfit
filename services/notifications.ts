import type { NotificationChannel, ReminderPreview, ReminderSettings } from "@/types";

function createReminder(
  id: string,
  title: string,
  description: string,
  nextTrigger: string,
  channel: NotificationChannel,
): ReminderPreview {
  return { id, title, description, nextTrigger, channel };
}

export function buildReminderPreview(reminders: ReminderSettings): ReminderPreview[] {
  const previews: ReminderPreview[] = [];

  if (reminders.standUpReminder) {
    previews.push(
      createReminder(
        "movement-1",
        "Waktunya berdiri",
        "2 menit gerak ringan untuk memecah duduk lama.",
        reminders.preferredBlocks[0] ? `${reminders.preferredBlocks[0]} hari ini` : "Setiap 50 menit",
        "movement",
      ),
    );
  }

  if (reminders.drinkWaterReminder) {
    previews.push(
      createReminder(
        "water-1",
        "Minum air",
        "Tambahkan 1 gelas agar target hidrasi lebih mudah tercapai.",
        "Dalam 40 menit",
        "water",
      ),
    );
  }

  if (reminders.mealReminder) {
    previews.push(
      createReminder(
        "meal-1",
        "Check-in makan",
        "Catat makan utama agar rekomendasi swap lebih cerdas.",
        "Sebelum makan siang",
        "meal",
      ),
    );
  }

  if (reminders.workoutReminder) {
    previews.push(
      createReminder(
        "workout-1",
        "Latihan hari ini",
        "Sesi singkat tetap berarti, bahkan jika hanya 10 menit.",
        "Jam 18:30",
        "workout",
      ),
    );
  }

  if (reminders.sleepReminder) {
    previews.push(
      createReminder(
        "sleep-1",
        "Persiapan tidur",
        "Mulai turunkan tempo malam agar recovery lebih baik.",
        "1 jam sebelum tidur",
        "system",
      ),
    );
  }

  if (reminders.weeklyCheckInReminder) {
    previews.push(
      createReminder(
        "review-1",
        "Review mingguan",
        "Lihat progres tanpa fokus ke timbangan saja.",
        "Minggu malam",
        "system",
      ),
    );
  }

  return previews;
}
