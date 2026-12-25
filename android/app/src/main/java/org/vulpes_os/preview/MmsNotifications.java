package org.vulpes_os.preview;

import android.app.job.*;
import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.provider.Telephony;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Watch the native inbox so tapping an alert opens a downloaded, readable MMS. */
public final class MmsNotifications extends JobService {
  private static final int JOB = 7341;
  private static final ExecutorService worker = Executors.newSingleThreadExecutor();
  private static SharedPreferences state(Context c) { return c.getSharedPreferences("mms-alerts",0); }

  static void sync(Context c) {
    worker.execute(() -> {
      JobScheduler jobs = c.getSystemService(JobScheduler.class);
      if (!new AndroidPersonalData(c).granted("sms")) {
        jobs.cancel(JOB); state(c).edit().clear().apply(); return;
      }
      try {
        if (!state(c).contains("after")) {
          try (Cursor rows=c.getContentResolver().query(Telephony.Mms.Inbox.CONTENT_URI,
              new String[]{"_id"},null,null,"_id DESC")) {
            if (rows==null) return;
            state(c).edit().putLong("after",rows.moveToFirst()?rows.getLong(0):0).apply();
          }
        }
        if (jobs.getPendingJob(JOB)==null) arm(c);
        scan(c);
      } catch (RuntimeException e) { android.util.Log.w("Vulpes","MMS inbox unavailable",e); }
    });
  }

  private static void arm(Context c) {
    JobInfo.Builder job = new JobInfo.Builder(JOB,new ComponentName(c,MmsNotifications.class));
    for (Uri uri:new Uri[]{Telephony.Mms.CONTENT_URI,Telephony.MmsSms.CONTENT_URI})
      job.addTriggerContentUri(new JobInfo.TriggerContentUri(uri,JobInfo.TriggerContentUri.FLAG_NOTIFY_FOR_DESCENDANTS));
    c.getSystemService(JobScheduler.class).schedule(job.setTriggerContentUpdateDelay(1000)
      .setTriggerContentMaxDelay(5000).build());
  }

  private static void scan(Context c) {
    if (!new AndroidPersonalData(c).granted("sms")) return;
    SharedPreferences prefs=state(c);
    if (!prefs.contains("after")) return;
    long after=prefs.getLong("after",0);
    Set<String> pending=new HashSet<>(prefs.getStringSet("pending",Collections.emptySet()));
    String selection="_id > ?";
    if (!pending.isEmpty()) selection+=" OR _id IN ("+String.join(",",pending)+")";
    try (Cursor rows=c.getContentResolver().query(Telephony.Mms.Inbox.CONTENT_URI,
        new String[]{"_id","thread_id","m_type","read","sub"},selection,new String[]{Long.toString(after)},"_id ASC")) {
      if(rows==null)return;
      Set<String> waiting=new HashSet<>();
      while(rows.moveToNext()) {
        long id=rows.getLong(0),thread=rows.getLong(1);
        after=Math.max(after,id);
        if(rows.getInt(3)!=0)continue;
        if(rows.getInt(2)==130){waiting.add(Long.toString(id));continue;}
        if(rows.getInt(2)!=132 || thread<=0)continue;
        String sender=null;
        Uri addr=Uri.withAppendedPath(ContentUris.withAppendedId(Telephony.Mms.CONTENT_URI,id),"addr");
        try(Cursor from=c.getContentResolver().query(addr,new String[]{"address"},"type=137",null,null)){
          if(from!=null && from.moveToFirst())sender=from.getString(0);
        }
        IncomingSmsReceiver.notifyMessage(c,thread,sender==null?"MMS":sender,
          rows.isNull(4)||rows.getString(4).isEmpty()?c.getString(R.string.received_mms):rows.getString(4),id);
      }
      prefs.edit().putLong("after",after).putStringSet("pending",waiting).apply();
    }
  }

  @Override public boolean onStartJob(JobParameters params) {
    worker.execute(()->{
      try { if(new AndroidPersonalData(this).granted("sms")) {arm(this);scan(this);} }
      catch(RuntimeException e){android.util.Log.w("Vulpes","MMS notification",e);}
      finally {jobFinished(params,false);}
    });
    return true;
  }
  @Override public boolean onStopJob(JobParameters params){return true;}

  public static final class Boot extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent intent) {
      if(Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
        PendingResult result=goAsync();sync(c);worker.execute(result::finish);
      }
    }
  }
}
