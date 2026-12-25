package org.vulpes_os.preview;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.database.ContentObserver;
import android.os.Handler;
import android.os.Looper;
import java.util.HashMap;
import java.util.Map;
import android.net.Uri;
import android.provider.CallLog;
import android.provider.ContactsContract;
import android.provider.Telephony;
import org.json.JSONArray;
import org.json.JSONObject;

/** Read-through access. Android remains the owner of contacts and telephony records. */
final class AndroidPersonalData {
  private final Context context;
  private final Handler main = new Handler(Looper.getMainLooper());
  private final Map<String, ContentObserver> observers = new HashMap<>();
  private final Map<String, Runnable> pending = new HashMap<>();
  void changed(String kind) {
    Runnable previous = pending.remove(kind);
    if (previous != null) main.removeCallbacks(previous);
    Runnable next = () -> {
      pending.remove(kind);
      VulpesApplication app = (VulpesApplication) context;
      if (app.port == null) return;
      try { app.port.postMessage(new JSONObject().put("type", "android-data-changed").put("kind", kind)); }
      catch (Exception ignored) { /* The resume event refreshes detached sessions. */ }
    };
    pending.put(kind, next);
    main.postDelayed(next, 250);
  }
  void observe() {
    for (String kind : new String[]{"contacts", "sms", "calls"}) {
      if (granted(kind) && !observers.containsKey(kind)) {
        ContentObserver observer = new ContentObserver(main) {
          @Override public void onChange(boolean selfChange) { changed(kind); }
        };
        Uri uri = kind.equals("contacts") ? ContactsContract.Contacts.CONTENT_URI :
          kind.equals("sms") ? Telephony.Sms.CONTENT_URI : CallLog.Calls.CONTENT_URI;
        try {
          context.getContentResolver().registerContentObserver(uri, true, observer);
          if (kind.equals("sms")) {
            context.getContentResolver().registerContentObserver(Telephony.Mms.CONTENT_URI, true, observer);
            context.getContentResolver().registerContentObserver(Telephony.MmsSms.CONTENT_URI, true, observer);
          }
          observers.put(kind, observer);
        } catch (SecurityException ignored) { context.getContentResolver().unregisterContentObserver(observer); }
      } else if (!granted(kind) && observers.containsKey(kind)) {
        context.getContentResolver().unregisterContentObserver(observers.remove(kind));
      }
    }
  }

  AndroidPersonalData(Context context) { this.context = context; }

  static String permission(String kind) {
    switch (kind) {
      case "contacts": return Manifest.permission.READ_CONTACTS;
      case "sms": return Manifest.permission.READ_SMS;
      case "calls": return Manifest.permission.READ_CALL_LOG;
      default: throw new IllegalArgumentException("INVALID_DATA_KIND");
    }
  }

  boolean granted(String kind) {
    return context.getSharedPreferences("personal-data", 0).getBoolean(kind, false) &&
      context.checkSelfPermission(permission(kind)) == PackageManager.PERMISSION_GRANTED;
  }

  void enable(String kind, boolean value) {
    permission(kind);
    context.getSharedPreferences("personal-data", 0).edit().putBoolean(kind, value).apply();
    observe();
    if (kind.equals("sms")) MmsNotifications.sync(context);
    changed(kind);
  }

  JSONObject status() throws Exception {
    JSONObject result = new JSONObject();
    for (String kind : new String[]{"contacts", "sms", "calls"}) result.put(kind, granted(kind));
    return result;
  }

  JSONObject page(JSONObject params) throws Exception {
    String kind = params.getString("kind");
    if (!granted(kind)) throw new SecurityException("ANDROID_DATA_PERMISSION_DENIED");
    long after = params.optLong("after", 0);
    if (after < 0) throw new IllegalArgumentException("INVALID_CURSOR");
    Uri uri;
    String[] columns;
    boolean mms = kind.equals("sms") && params.optString("transport").equals("mms");
    String selection = "_id > ?";
    switch (kind) {
      case "contacts":
        uri = ContactsContract.Contacts.CONTENT_URI;
        columns = new String[]{"_id", "display_name", "starred", "contact_last_updated_timestamp"};
        break;
      case "sms":
        if (mms) {
          uri = Telephony.Mms.CONTENT_URI;
          columns = new String[]{"_id", "thread_id", "date", "msg_box", "read", "sub"};
          selection += " AND msg_box IN (1,2,4) AND m_type IN (128,132) AND thread_id > 0";
          break;
        }
        uri = Telephony.Sms.CONTENT_URI;
        columns = new String[]{"_id", "thread_id", "address", "body", "date", "type", "read", "status"};
        break;
      default:
        uri = CallLog.Calls.CONTENT_URI;
        columns = new String[]{"_id", "number", "date", "duration", "type", "subscription_component_name", "subscription_id"};
    }
    if (kind.equals("sms")) {
      if (params.has("id")) selection += " AND _id = " + params.getLong("id");
      if (params.has("thread")) selection += " AND thread_id = " + params.getLong("thread");
    }
    JSONArray rows = new JSONArray();
    Map<String,JSONObject> byNumber=new HashMap<>();
    Map<String,String> byAccount=new HashMap<>();
    long last = after;
    boolean more = false;
    ContentResolver resolver = context.getContentResolver();
    // A key cursor avoids SQL LIMIT syntax differences between Android providers.
    try (Cursor cursor = resolver.query(uri, columns, selection, new String[]{Long.toString(after)}, "_id ASC")) {
      if (cursor == null) throw new IllegalStateException("ANDROID_PROVIDER_UNAVAILABLE");
      int bytes = 0;
      while (cursor.moveToNext()) {
        if (rows.length() >= 100 || bytes > 512 * 1024) { more = true; break; }
        JSONObject row = new JSONObject();
        for (int i = 0; i < columns.length; i++) {
          row.put(columns[i], cursor.isNull(i) ? JSONObject.NULL :
            cursor.getType(i) == Cursor.FIELD_TYPE_INTEGER ? cursor.getLong(i) : cursor.getString(i));
        }
        last = cursor.getLong(0);
        if (kind.equals("contacts")) contactDetails(last, row);
        if (kind.equals("calls")) {
          String number=row.optString("number","");
          if (!number.isEmpty() && granted("contacts")) {
            if (!byNumber.containsKey(number)) {
              Uri lookup=Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI,Uri.encode(number));
              try(Cursor person=resolver.query(lookup,new String[]{"_id","display_name"},null,null,null)) {
                byNumber.put(number,person!=null && person.moveToFirst()?new JSONObject()
                  .put("id","android:"+person.getLong(0)).put("name",person.getString(1)):null);
              }
            }
            row.put("contact",byNumber.get(number));
          }
          if(!row.isNull("subscription_component_name") && !row.isNull("subscription_id")) {
            String component=row.getString("subscription_component_name"), accountId=row.getString("subscription_id");
            String key=component+"/"+accountId;
            if(!byAccount.containsKey(key)) {
              android.content.ComponentName name=android.content.ComponentName.unflattenFromString(component);
              String label=null;
              if(name!=null)try {
                android.telecom.PhoneAccount account=context.getSystemService(android.telecom.TelecomManager.class)
                  .getPhoneAccount(new android.telecom.PhoneAccountHandle(name,accountId));
                if(account!=null && account.getLabel()!=null)label=account.getLabel().toString();
              } catch(SecurityException ignored) { /* Android may withhold the phone account. */ }
              byAccount.put(key,label);
            }
            row.put("accountLabel",byAccount.get(key));
          }
          row.remove("subscription_component_name");row.remove("subscription_id");
        }
        if (mms) mmsDetails(last, row);
        rows.put(row);
        bytes += row.toString().length() * 2;
      }
    }
    if (mms && rows.length() > 0 && params.optBoolean("participants")) addParticipants(rows);
    return new JSONObject().put("rows", rows).put("next", more ? last : JSONObject.NULL);
  }

  private void addParticipants(JSONArray rows) throws Exception {
    Map<Long, JSONArray> groups = new HashMap<>();
    for (int i = 0; i < rows.length(); i++) groups.put(rows.getJSONObject(i).getLong("thread_id"), new JSONArray());
    Map<String, String> addressBook = new HashMap<>();
    ContentResolver resolver = context.getContentResolver();
    try (Cursor c = resolver.query(Uri.withAppendedPath(Telephony.MmsSms.CONTENT_URI, "canonical-addresses"),
        new String[]{"_id","address"}, null, null, null)) {
      if (c == null) throw new IllegalStateException("ANDROID_PROVIDER_UNAVAILABLE");
      while (c.moveToNext()) addressBook.put(c.getString(0), c.getString(1));
    }
    Uri threads = Telephony.Threads.CONTENT_URI.buildUpon().appendQueryParameter("simple","true").build();
    try (Cursor c = resolver.query(threads, new String[]{"_id","recipient_ids"}, null, null, null)) {
      if (c == null) throw new IllegalStateException("ANDROID_PROVIDER_UNAVAILABLE");
      while (c.moveToNext()) {
        JSONArray recipients = groups.get(c.getLong(0));
        if (recipients == null || c.isNull(1)) continue;
        for (String id : c.getString(1).split(" ")) {
          String address = addressBook.get(id);
          if (address != null) recipients.put(address);
        }
      }
    }
    for (int i = 0; i < rows.length(); i++) {
      JSONObject row = rows.getJSONObject(i);
      row.put("participants", groups.get(row.getLong("thread_id")));
    }
  }

  private void mmsDetails(long id, JSONObject row) throws Exception {
    Uri message = ContentUris.withAppendedId(Telephony.Mms.CONTENT_URI, id);
    ContentResolver resolver = context.getContentResolver();
    JSONArray receivers = new JSONArray();
    row.put("receivers", receivers);
    try (Cursor c = resolver.query(Uri.withAppendedPath(message, "addr"), new String[]{"type","address"},
        null, null, "_id ASC")) {
      if (c == null) throw new IllegalStateException("ANDROID_PROVIDER_UNAVAILABLE");
      while (c.moveToNext()) {
        String address = c.getString(1);
        if (address == null || address.equals("insert-address-token")) continue;
        if (c.getInt(0) == 137) row.put("sender", address);
        else if (c.getInt(0) == 151 || c.getInt(0) == 130) receivers.put(address);
      }
    }
    try (Cursor c = resolver.query(Uri.withAppendedPath(message, "part"),
        new String[]{"_id","ct","cid","cl","name","text"}, null, null, "seq ASC, _id ASC")) {
      if (c == null) throw new IllegalStateException("ANDROID_PROVIDER_UNAVAILABLE");
      JSONArray parts = new JSONArray();
      row.put("parts", parts);
      while (c.moveToNext()) parts.put(new JSONObject().put("part", c.getLong(0))
        .put("type", c.getString(1)).put("id", c.getString(2)).put("location", c.getString(3))
        .put("name", c.getString(4)).put("text", c.getString(5)));
    }
  }

  JSONObject mmsPart(JSONObject params) throws Exception {
    if (!granted("sms")) throw new SecurityException("ANDROID_DATA_PERMISSION_DENIED");
    long id = params.getLong("part");
    Uri uri = ContentUris.withAppendedId(Uri.withAppendedPath(Telephony.Mms.CONTENT_URI, "part"), id);
    try (java.io.InputStream input = context.getContentResolver().openInputStream(uri)) {
      if (input == null) throw new java.io.FileNotFoundException();
      java.io.ByteArrayOutputStream data = new java.io.ByteArrayOutputStream();
      byte[] block = new byte[16384];
      int count;
      while ((count = input.read(block)) != -1) {
        if (data.size() + count > 8 * 1024 * 1024) throw new IllegalArgumentException("MMS_PART_TOO_LARGE");
        data.write(block, 0, count);
      }
      return new JSONObject().put("base64", android.util.Base64.encodeToString(data.toByteArray(), android.util.Base64.NO_WRAP));
    }
  }

  private void contactDetails(long id, JSONObject contact) throws Exception {
    JSONArray phones = new JSONArray(), emails = new JSONArray();
    contact.put("tel", phones).put("email", emails);
    try (Cursor c = context.getContentResolver().query(ContactsContract.Data.CONTENT_URI,
      new String[]{"mimetype", "data1", "data2", "data3", "is_primary"},
      "contact_id = ? AND mimetype IN (?, ?, ?)", new String[]{Long.toString(id),
        ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE,
        ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE,
        ContactsContract.CommonDataKinds.Email.CONTENT_ITEM_TYPE}, "_id ASC")) {
      if (c == null) throw new IllegalStateException("ANDROID_PROVIDER_UNAVAILABLE");
      while (c.moveToNext()) {
        String mime = c.getString(0);
        if (mime.equals(ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE)) {
          if (!contact.has("givenName")) contact.put("givenName", new JSONArray().put(c.getString(2)))
            .put("familyName", new JSONArray().put(c.getString(3)));
        } else {
          boolean phone = mime.equals(ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE);
          int type = c.getInt(2);
          String label = type == 0 ? c.getString(3) : phone ?
            (type == 2 ? "mobile" : type == 1 ? "home" : type == 3 ? "work" : "other") :
            (type == 1 ? "home" : type == 2 ? "work" : "other");
          (phone ? phones : emails).put(new JSONObject().put("value", c.getString(1))
            .put("type", new JSONArray().put(label == null ? "other" : label)).put("pref", c.getInt(4) != 0));
        }
      }
    }
  }

  Intent contactEditor(JSONObject params) throws Exception {
    if (!"contacts".equals(params.getString("kind")) || !granted("contacts"))
      throw new SecurityException("ANDROID_DATA_PERMISSION_DENIED");

    Intent intent;
    if ("createContact".equals(params.getString("operation"))) {
      intent = new Intent(Intent.ACTION_INSERT).setType(ContactsContract.RawContacts.CONTENT_TYPE);
    } else {
      long id = contactId(params);
      Uri lookup = ContactsContract.Contacts.getLookupUri(context.getContentResolver(),
        ContentUris.withAppendedId(ContactsContract.Contacts.CONTENT_URI, id));
      if (lookup == null) throw new IllegalStateException("CONTACT_NOT_FOUND");
      intent = new Intent(Intent.ACTION_EDIT).setDataAndType(lookup, ContactsContract.Contacts.CONTENT_ITEM_TYPE);
    }
    return intent.putExtra("finishActivityOnSaveCompleted", true);
  }

  private static long contactId(JSONObject params) {
    String value = params.optString("id");
    if (!value.matches("[1-9][0-9]{0,15}")) throw new IllegalArgumentException("INVALID_CONTACT");
    return Long.parseLong(value);
  }

  Intent open(JSONObject params) {
    String kind = params.optString("kind");
    if (kind.equals("contacts")) {
      if (!granted(kind)) throw new SecurityException("ANDROID_DATA_PERMISSION_DENIED");
      return new Intent(Intent.ACTION_VIEW, ContentUris.withAppendedId(ContactsContract.Contacts.CONTENT_URI, contactId(params)));
    }
    if (kind.equals("sms")) {
      if (!granted(kind)) throw new SecurityException("ANDROID_DATA_PERMISSION_DENIED");
      String target = Telephony.Sms.getDefaultSmsPackage(context);
      if (target == null) throw new IllegalStateException("NO_SMS_APP");
      long thread = params.optLong("thread");
      if (thread > 0) {
        Intent conversation = new Intent(Intent.ACTION_VIEW,
          ContentUris.withAppendedId(Telephony.Threads.CONTENT_URI, thread)).setPackage(target);
        if (conversation.resolveActivity(context.getPackageManager()) != null) return conversation;
      }
      return new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_MESSAGING).setPackage(target);
    }
    if (kind.equals("calls")) return new Intent(Intent.ACTION_VIEW, CallLog.Calls.CONTENT_URI);
    throw new IllegalArgumentException("INVALID_DATA_KIND");
  }
}
