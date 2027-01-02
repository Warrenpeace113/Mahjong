package com.warrenpeace113.mahjong;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/**
 * Where other apps can reach one file, when they are asked to: the camera puts a picture here. From the app that comes from GitHub, a friend
 * can also get the app itself, and Android takes new versions of it from here (Outlet.FILES).
 */
public class Shelf extends ContentProvider {
    static final String PHOTO = "me.jpg", APP = "Mahjong.apk", NEW = "Mahjong-new.apk", APK = "application/vnd.android.package-archive";

    static Uri uri(Context c, String name) { return Uri.parse("content://" + c.getPackageName() + ".shelf/" + name); }

    static File photo(Context c) { return new File(c.getCacheDir(), PHOTO); }

    static File fresh(Context c) { return new File(c.getCacheDir(), NEW); }

    private File file(Uri uri) throws FileNotFoundException {
        String name = uri.getPath() == null ? "" : uri.getPath().substring(1);
        if (PHOTO.equals(name)) return photo(getContext());
        if (Outlet.FILES && APP.equals(name)) return new File(getContext().getApplicationInfo().sourceDir);
        if (Outlet.FILES && NEW.equals(name)) return fresh(getContext());
        throw new FileNotFoundException(name);
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File f = file(uri);
        return ParcelFileDescriptor.open(f, f.getName().equals(PHOTO) ? ParcelFileDescriptor.parseMode(mode) : ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri uri) { return ("/" + PHOTO).equals(uri.getPath()) ? "image/jpeg" : APK; }

    /** Its name and size, which the other app may show. */
    @Override
    public Cursor query(Uri uri, String[] columns, String where, String[] values, String order) {
        String[] want = columns == null ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : columns;
        MatrixCursor c = new MatrixCursor(want, 1);
        try {
            File f = file(uri);
            MatrixCursor.RowBuilder row = c.newRow();
            for (String w : want) row.add(OpenableColumns.DISPLAY_NAME.equals(w) ? uri.getLastPathSegment() : OpenableColumns.SIZE.equals(w) ? (Object) f.length() : null);
        } catch (FileNotFoundException e) { /* an empty answer */ }
        return c;
    }

    @Override
    public boolean onCreate() { return true; }

    @Override
    public Uri insert(Uri uri, ContentValues values) { return null; }

    @Override
    public int delete(Uri uri, String where, String[] values) { return 0; }

    @Override
    public int update(Uri uri, ContentValues values, String where, String[] with) { return 0; }
}
