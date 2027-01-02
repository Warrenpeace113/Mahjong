package com.warrenpeace113.mahjong;

import android.app.Activity;
import android.content.Intent;

/**
 * Where this app comes from, and what goes with that. This one is from Google Play, like the one in src/play, but while the file SHOP says
 * off it is this one that's built: nothing is for sale, and Google's payment library isn't even in the app.
 */
final class Outlet {
    static final String NAME = "play";
    static final boolean FILES = false;

    /** Calls App.what(...) in the page. */
    interface Ear { void tell(String what, String json); }

    private final Activity at;

    Outlet(Activity at, Ear ear) { this.at = at; }

    void check() { /* Google Play brings new versions by itself */ }

    void update() { }

    boolean mayInstall() { return false; }

    String link() { return "https://play.google.com/store/apps/details?id=" + at.getPackageName(); }

    /** What a friend gets: the app's page in Google Play. */
    Intent gift() { return new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, link()); }

    void shop(String what, String x) { /* nothing is for sale */ }

    void back() { /* the app is in front again */ }

    void close() { }
}
