package com.warrenpeace113.mahjong;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.view.Gravity;
import android.view.ViewGroup;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The game is a page, and a phone shows pages with a part of its own, Android System WebView or Chrome. Google Play keeps it up to date. Where that
 * hasn't happened for years the page would come out broken, so there this is shown instead: what's missing, and the way to get it.
 */
final class Older extends LinearLayout {
    private static final int NEEDED = 105; // Chrome's number for it, from August 2022. Everything the page is made of is there from this one on

    /** Whether this phone's part is too old, or not there at all. */
    static boolean is(Activity at) {
        try {
            Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(WebSettings.getDefaultUserAgent(at));
            return m.find() && Integer.parseInt(m.group(1)) < NEEDED;
        } catch (RuntimeException e) {
            return true;
        }
    }

    Older(Activity at) {
        super(at);
        PackageInfo p = WebView.getCurrentWebViewPackage();
        String name = p == null || p.applicationInfo == null ? "Android System WebView" : p.applicationInfo.loadLabel(at.getPackageManager()).toString(), id = p == null ? "com.google.android.webview" : p.packageName;
        float dp = getResources().getDisplayMetrics().density;
        int side = Math.round(28 * dp);
        setOrientation(VERTICAL);
        setGravity(Gravity.CENTER);
        setPadding(side, side, side, side);
        setBackgroundColor(Color.parseColor("#8c2147"));
        addView(text(at, "One update first", 30, true));
        TextView why = text(at, "The game needs a newer version of " + name + ". It’s a part of your phone, and Google Play has the update.", 18, false);
        why.setPadding(0, Math.round(14 * dp), 0, side);
        addView(why);
        TextView go = text(at, "Update " + name, 18, true);
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(Color.parseColor("#f2b04a"));
        shape.setCornerRadius(14 * dp);
        go.setBackground(shape);
        go.setTextColor(Color.parseColor("#2c1420"));
        go.setPadding(side, Math.round(16 * dp), side, Math.round(16 * dp));
        go.setClickable(true);
        go.setFocusable(true);
        go.setOnClickListener(v -> {
            for (String to : new String[] {"market://details?id=", "https://play.google.com/store/apps/details?id="}) try {
                at.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(to + id)));
                return;
            } catch (RuntimeException e) { /* the other way, then */ }
        });
        addView(go);
    }

    private static TextView text(Activity at, String s, int size, boolean bold) {
        TextView t = new TextView(at);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(Color.parseColor("#fffdf8"));
        t.setGravity(Gravity.CENTER);
        t.setLineSpacing(0, 1.15f);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setLayoutParams(new LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        return t;
    }
}
