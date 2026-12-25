package org.vulpes_os.preview;

import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.database.ContentObserver;
import org.json.*;
import java.io.*;

/** Virtual Gaia filenames refer to the current MediaStore row. */
final class AndroidPhotos {
  private final Context app;
  private final ContentResolver resolver;
  private static final Uri IMAGES = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
  private static final String ALBUM = "DCIM/Vulpes/";
  AndroidPhotos(Context app){this.app=app;resolver=app.getContentResolver();}
  private ContentObserver observer;
  private final Handler main=new Handler(Looper.getMainLooper());
  private final Runnable changed=()->notifyGallery();
  private void notifyGallery(){
    VulpesApplication owner=(VulpesApplication)app;
    if(owner.port!=null)try { owner.port.postMessage(new JSONObject().put("type","photos-changed")); }
    catch(Exception ignored) { /* Gallery scans again when visible. */ }
  }
  void observe(){
    if(observer!=null || !readable())return;
    ContentObserver listener=new ContentObserver(main){
      @Override public void onChange(boolean self){main.removeCallbacks(changed);main.postDelayed(changed,400);}
    };
    try {resolver.registerContentObserver(IMAGES,true,listener);observer=listener;}catch(SecurityException ignored){}
  }
  String permission(){return Build.VERSION.SDK_INT>=33?"android.permission.READ_MEDIA_IMAGES":"android.permission.READ_EXTERNAL_STORAGE";}
  boolean readable(){return granted(permission()) || Build.VERSION.SDK_INT>=34 && granted("android.permission.READ_MEDIA_VISUAL_USER_SELECTED");}
  private boolean granted(String p){return app.checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;}
  boolean writable(){return Build.VERSION.SDK_INT>=29 || granted("android.permission.WRITE_EXTERNAL_STORAGE");}
  private String folderColumn(){return Build.VERSION.SDK_INT>=29?"relative_path":"_data";}
  private String folder(String path) {
    if(Build.VERSION.SDK_INT>=29)return ALBUM+path;
    return new File(Environment.getExternalStorageDirectory(),ALBUM+path).getPath();
  }
  private String[] columns(){return new String[]{"_id","_display_name","mime_type","date_modified","_size",folderColumn()};}
  private JSONObject info(Cursor c)throws Exception {
    long id=c.getLong(0);String name=c.getString(1), location=c.getString(5);
    String path="Android/"+id+"/"+name;
    if(location!=null && location.startsWith(folder(""))){
      path=location.substring(folder("").length());
      if(Build.VERSION.SDK_INT>=29) path+=name;
      else if(path.startsWith("/"))path=path.substring(1);
    }
    return new JSONObject().put("name","/sdcard/"+path).put("size",c.getLong(4)).put("type",c.getString(2))
      .put("lastModified",c.getLong(3)*1000);
  }
  void list(JSONArray rows,String prefix,long since)throws Exception {
    try(Cursor c=resolver.query(IMAGES,columns(),null,null,"_id ASC")){
      if(c==null)return;
      while(c.moveToNext()){
        JSONObject row=info(c);
        if(row.getLong("lastModified")>=since && row.getString("name").startsWith("/sdcard/"+prefix))rows.put(row);
      }
    }
  }
  private Cursor lookup(String path) {
    if(path.startsWith("Android/")){
      String[] parts=path.split("/",3);
      if(parts.length!=3 || !parts[1].matches("[0-9]{1,18}"))return null;
      return resolver.query(ContentUris.withAppendedId(IMAGES,Long.parseLong(parts[1])),columns(),null,null,null);
    }
    int slash=path.lastIndexOf('/');
    String selection=Build.VERSION.SDK_INT>=29?"relative_path=? AND _display_name=?":"_data=?";
    String[] args=Build.VERSION.SDK_INT>=29?new String[]{folder(path.substring(0,slash+1)),path.substring(slash+1)}:
      new String[]{folder(path)};
    return resolver.query(IMAGES,columns(),selection,args,null);
  }
  Object readOrDelete(String op,String path)throws Exception {
    try(Cursor c=lookup(path)){
      if(c==null || !c.moveToFirst())throw new FileNotFoundException("NotFoundError");
      Uri uri=ContentUris.withAppendedId(IMAGES,c.getLong(0));
      JSONObject row=info(c);
      if(!row.getString("name").equals("/sdcard/"+path))throw new FileNotFoundException("NotFoundError");
      if(op.equals("delete")){
        if(!app.getSharedPreferences("published-photos",0).getBoolean(uri.toString(),false))throw new SecurityException("Use Android Gallery to delete this photo");
        if(resolver.delete(uri,null,null)!=1)throw new IOException("DELETE_FAILED");
        app.getSharedPreferences("published-photos",0).edit().remove(uri.toString()).apply();
        return row.getString("name");
      }
      try(InputStream in=resolver.openInputStream(uri)){
        return row.put("blob",AndroidServices.readBlob(in,row.getString("type"),AndroidServices.MAX_MEDIA));
      }
    }
  }
  String save(String path,String type,byte[] bytes)throws Exception {
    if(path.isEmpty() || path.contains("..") || path.startsWith("/") || path.startsWith("Android/") || !type.startsWith("image/"))
      throw new IOException("Invalid photo name");
    try(Cursor existing=lookup(path)){if(existing!=null && existing.moveToFirst())throw new IOException("NoModificationAllowedError");}
    ContentValues data=new ContentValues();
    int slash=path.lastIndexOf('/');
    data.put("_display_name",path.substring(slash+1));data.put("mime_type",type);
    if(Build.VERSION.SDK_INT>=29){data.put("relative_path",folder(path.substring(0,slash+1)));data.put("is_pending",1);}
    else {
      File file=new File(folder(path));
      if(!file.getParentFile().isDirectory() && !file.getParentFile().mkdirs())throw new IOException("PHOTO_FOLDER_UNAVAILABLE");
      data.put("_data",file.getPath());
    }
    Uri uri=resolver.insert(IMAGES,data);
    if(uri==null)throw new IOException("PHOTO_INSERT_FAILED");
    try{
      try(OutputStream out=resolver.openOutputStream(uri)){if(out==null)throw new IOException("PHOTO_WRITE_FAILED");out.write(bytes);}
      if(Build.VERSION.SDK_INT>=29){
        data.clear();data.put("is_pending",0);
        if(resolver.update(uri,data,null,null)!=1)throw new IOException("PHOTO_PUBLISH_FAILED");
      }
      app.getSharedPreferences("published-photos",0).edit().putBoolean(uri.toString(),true).apply();
      return "/sdcard/"+path;
    } catch(Exception e){resolver.delete(uri,null,null);throw e;}
  }
}
