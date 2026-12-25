package org.vulpes_os.preview;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.provider.Telephony;
import android.telephony.SmsMessage;

public final class IncomingSmsReceiver extends BroadcastReceiver {
  static final String OPEN = "org.vulpes_os.preview.OPEN_SMS";
  private static final String CHANNEL = "incoming-sms";

  @Override public void onReceive(Context context, Intent intent) {
    if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction()) ||
        !new AndroidPersonalData(context).granted("sms")) return;
    NotificationManager manager = context.getSystemService(NotificationManager.class);
    if (!manager.areNotificationsEnabled()) return;
    SmsMessage[] parts = Telephony.Sms.Intents.getMessagesFromIntent(intent);
    if (parts == null || parts.length == 0 || parts[0] == null) return;
    String sender = parts[0].getOriginatingAddress();
    if (sender == null || sender.isEmpty()) return;
    StringBuilder body = new StringBuilder();
    for (SmsMessage part : parts) {
      if (part != null && part.getDisplayMessageBody() != null) body.append(part.getDisplayMessageBody());
    }
    PendingResult result = goAsync();
    new Thread(() -> {
      try {
        long thread = Telephony.Threads.getOrCreateThreadId(context, sender);
        notifyMessage(context,thread,sender,body,0);
      } catch (RuntimeException error) {
        android.util.Log.w("Vulpes","Could not post incoming SMS notification", error);
      } finally { result.finish(); }
    }, "Vulpes incoming SMS").start();
  }
  static void notifyMessage(Context context,long thread,String sender,CharSequence body,long mmsId) {
    NotificationManager manager=context.getSystemService(NotificationManager.class);
    if (!manager.areNotificationsEnabled()) return;
    manager.createNotificationChannel(new NotificationChannel(CHANNEL, context.getString(R.string.sms_channel),
      NotificationManager.IMPORTANCE_DEFAULT));
    Intent open = new Intent(context, MainActivity.class).setAction(OPEN)
      .setData(Uri.parse("vulpes:sms/" + thread)).putExtra("smsThread", thread).putExtra("mmsId",mmsId)
      .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    PendingIntent tap = PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification notification = new Notification.Builder(context, CHANNEL)
      .setSmallIcon(android.R.drawable.stat_notify_chat).setCategory(Notification.CATEGORY_MESSAGE)
      .setVisibility(Notification.VISIBILITY_PRIVATE).setContentTitle(sender).setContentText(body)
      .setContentIntent(tap).setAutoCancel(true).build();
    if (new AndroidPersonalData(context).granted("sms")) manager.notify("sms-" + thread, 0, notification);
  }
}
