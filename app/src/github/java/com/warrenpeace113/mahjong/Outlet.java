package com.warrenpeace113.mahjong;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;

/**
 * Where this app comes from, and what goes with that. This one is from GitHub: it looks there for new versions of itself, a friend gets it as
 * a file, and nothing is for sale. The app in Google Play has an Outlet of its own (src/play).
 */
final class Outlet {
    static final String NAME = "github";
    /** Whether the app itself and a new version of it lie on the Shelf, for others to take. */
    static final boolean FILES = true;

    /** Calls App.what(...) in the page. */
    interface Ear { void tell(String what, String json); }

    private final Activity at;
    private final Update update;

    Outlet(Activity at, Ear ear) {
        this.at = at;
        update = new Update(at, at.getString(R.string.depot), x -> ear.tell("fromStore", x));
    }

    /** Is there a newer version? The answer comes through App.fromStore, and so does how far it is with update. */
    void check() { update.look(); }

    /** Get it and install it. */
    void update() { update.get(); }

    /** Whether Android lets this app install one, or will ask first. */
    boolean mayInstall() { return at.getPackageManager().canRequestPackageInstalls(); }

    /** What a friend gets: the app itself. With an Android phone they open the file to install it. */
    Intent gift() {
        Uri app = Shelf.uri(at, Shelf.APP);
        Intent i = new Intent(Intent.ACTION_SEND).setType(Shelf.APK).putExtra(Intent.EXTRA_STREAM, app).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri(Shelf.APP, app));
        return i;
    }

    /** The app's page in a store, if it has one. */
    String link() { return ""; }

    void shop(String what, String x) { /* nothing is for sale here */ }

    void back() { /* the app is in front again */ }

    void close() { update.close(); }
}
