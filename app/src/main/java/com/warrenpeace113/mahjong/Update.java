package com.warrenpeace113.mahjong;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.util.Arrays;
import java.util.HashSet;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Brings the app up to date. When the game is opened, its page asks for a look at what GitHub has (Depot). Is that newer, the page
 * says so, and once you've said yes, the file is fetched, looked over and handed to Android, which asks you and installs it.
 */
final class Update {
    /** How things stand, for the page: lost (no way to tell), shut (GitHub keeps new versions to itself), same, new, loading, ready or bad. */
    interface Ear { void said(String json); }

    private final Context at;
    private final Ear ear;
    private final Depot depot;
    private final ExecutorService one = Executors.newSingleThreadExecutor();
    private Depot.Offer offer;                              // a newer version than this one

    Update(Context at, String where, Ear ear) {
        this.at = at.getApplicationContext();
        this.ear = ear;
        depot = new Depot(where);
    }

    /** Is there anything newer? */
    void look() {
        one.execute(() -> {
            try {
                Depot.Offer o = depot.latest();
                offer = o.build > build(at.getPackageManager().getPackageInfo(at.getPackageName(), 0)) ? o : null;
                if (offer == null) Shelf.fresh(at).delete(); // what's left of the last time
                say(offer == null ? "same" : "new", offer);
            } catch (Exception e) {
                Log.i("Mahjong", "no word on updates: " + e);
                say(e instanceof Depot.Shut ? "shut" : "lost", null);
            }
        });
    }

    /** Get it and install it. */
    void get() {
        one.execute(() -> {
            try {
                if (offer == null) offer = depot.latest();
                File f = Shelf.fresh(at);
                if (!Depot.is(f, offer)) depot.fetch(offer, f, p -> {
                    try { ear.said(new JSONObject().put("state", "loading").put("part", p).toString()); } catch (JSONException e) { /* only words */ }
                });
                if (!genuine(f)) {
                    f.delete();
                    throw new SecurityException("not an update for this app");
                }
                say("ready", null);
                install();
            } catch (Exception e) {
                Log.w("Mahjong", "no update: " + e);
                offer = null;                               // the next try starts with what's there by then
                say("bad", null);
            }
        });
    }

    void close() { one.shutdownNow(); }

    private void say(String state, Depot.Offer o) {
        try {
            JSONObject x = new JSONObject().put("state", state);
            if (o != null) x.put("version", o.version).put("news", o.news);
            ear.said(x.toString());
        } catch (JSONException e) { /* only words */ }
    }

    /** This app, newer, and signed with the same key or its successor (app/sign.sh). Android makes sure of that as well, but would only say
        that it can't be installed. */
    @SuppressWarnings("deprecation")
    private boolean genuine(File f) throws PackageManager.NameNotFoundException {
        PackageManager m = at.getPackageManager();
        boolean now = Build.VERSION.SDK_INT >= 28;          // before that there are no successors
        int whose = PackageManager.GET_SIGNATURES | (now ? PackageManager.GET_SIGNING_CERTIFICATES : 0);
        PackageInfo its = m.getPackageArchiveInfo(f.getPath(), whose), our = m.getPackageInfo(at.getPackageName(), whose);
        if (its == null || !our.packageName.equals(its.packageName) || build(its) <= build(our)) return false;
        Signature[] a = its.signatures, b = our.signatures;
        if (now && its.signingInfo != null && our.signingInfo != null) {
            a = its.signingInfo.getSigningCertificateHistory(); // the file's own key and all that vouch for it
            b = our.signingInfo.getApkContentsSigners();        // the one this app has
        }
        return a == null || a.length == 0 || new HashSet<>(Arrays.asList(a)).containsAll(Arrays.asList(b)); // some phones don't say whose a file is
    }

    @SuppressWarnings("deprecation")
    private static long build(PackageInfo p) { return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode; }

    /** From here on it's between you and Android. The first time, it also asks whether this app may install others. (Clear task: else, the next
        time, Android may only bring back the screen where you allowed that.) */
    private void install() {
        Uri app = Shelf.uri(at, Shelf.NEW);
        Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(app, Depot.APK).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        i.setClipData(ClipData.newRawUri(Shelf.NEW, app));
        at.startActivity(i);
    }
}
