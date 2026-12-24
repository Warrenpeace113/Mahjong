package com.warrenpeace113.mahjong;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.graphics.Rect;
import android.graphics.drawable.ColorDrawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.DisplayCutout;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.DatagramSocket;
import java.net.Socket;
import java.util.Collections;

/** Shows the game (assets/index.html) on the whole screen and does for it what a web page can't: see Phone below. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net"; // an address Android sets aside for pages inside an app
    private static final long NAP = 3 * 60 * 1000;                      // how long a game goes on in the background, in ms

    private final Handler main = new Handler(Looper.getMainLooper());
    private FrameLayout frame;
    private WebView web;
    private Keep keep;
    private Lan lan;
    private ConnectivityManager net;
    private ClipboardManager clip;
    private WifiManager.MulticastLock hearing;
    private SharedPreferences looks;
    private volatile String id = "";
    private boolean asleep;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        net = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        clip = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        looks = getSharedPreferences("looks", MODE_PRIVATE);
        keep = new Keep(getFilesDir());
        lan = new Lan(new Lan.Ear() {
            @Override
            public void heard(String text) { tell("fromWifi", JSONObject.quote(text)); }

            @Override
            public void wifi(boolean on) { tell("onWifi", String.valueOf(on)); }
        }, new Lan.Way() {
            @Override
            public void pick(DatagramSocket s) throws IOException {
                Network n = wifi();
                if (n != null) n.bindSocket(s);
            }

            @Override
            public void pick(Socket s) throws IOException {
                Network n = wifi();
                if (n != null) n.bindSocket(s);
            }
        });
        WifiManager w = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        if (w != null) {
            hearing = w.createMulticastLock("mahjong"); // without it, a phone may not notice calls meant for everyone
            hearing.setReferenceCounted(false);
        }
        frame = new FrameLayout(this);
        if (Build.VERSION.SDK_INT >= 28) { // on its side, the game keeps clear of the camera, and the strip beside it takes the table's color
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
            frame.setOnApplyWindowInsetsListener((v, in) -> {
                DisplayCutout c = in.getDisplayCutout();
                v.setPadding(c == null ? 0 : c.getSafeInsetLeft(), 0, c == null ? 0 : c.getSafeInsetRight(), 0);
                return in;
            });
        }
        setContentView(frame);
        int table = looks.getInt("table", Color.parseColor("#8c2147"));
        paint(table, table);
        show();
    }

    private void show() {
        WebView old = web;
        web = new WebView(this);
        web.setBackgroundColor(looks.getInt("table", Color.parseColor("#8c2147"))); // no white flash while the game opens
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        frame.removeAllViews();
        frame.addView(web);
        if (old != null) old.destroy();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // tiles may clack before the first tap
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100); // the table is laid out to the pixel. For bigger tiles there is "Large print tiles"

        web.addJavascriptInterface(new Phone(), "Phone");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!HOST.equals(uri.getHost())) return null;
                if ("/".equals(uri.getPath())) {
                    try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html")); } catch (IOException e) { /* can't happen: it's in the app */ }
                }
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOST.equals(uri.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception e) { /* nothing here opens links */ }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view == web) main.post(MainActivity.this::show); // Android took its memory: open the game again where it was
                return true;
            }
        });
        web.loadUrl("https://" + HOST + "/");
    }

    /** Calls App.what(...) in the page. */
    private void tell(String what, String value) {
        main.post(() -> {
            if (web != null) web.evaluateJavascript("App." + what + "(" + value + ")", null);
        });
    }

    /** The Wi-Fi this phone is on, if any. */
    private Network wifi() {
        for (Network n : net.getAllNetworks()) {
            NetworkCapabilities c = net.getNetworkCapabilities(n);
            if (c != null && !c.hasTransport(NetworkCapabilities.TRANSPORT_VPN) && (c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))) return n;
        }
        return null;
    }

    /* ---------- What the page can ask for ----------
       In the page this is window.Phone. The calls arrive on a thread of their own. */
    private final class Phone {
        /** What was saved under a name, or an empty text. */
        @JavascriptInterface
        public String read(String name) { return keep.read(name); }

        @JavascriptInterface
        public void write(String name, String text) { keep.write(name, text); }

        /** Look for other phones on the Wi-Fi. What they say comes back through App.fromWifi. */
        @JavascriptInterface
        public void join(String me) {
            main.post(() -> {
                id = me;
                if (!asleep) listen(true);
            });
        }

        @JavascriptInterface
        public void say(String text) { lan.say(text); }

        /** Whether there is internet. */
        @JavascriptInterface
        public boolean online() {
            Network n = net.getActiveNetwork();
            NetworkCapabilities c = n == null ? null : net.getNetworkCapabilities(n);
            return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
        }

        @JavascriptInterface
        public void copy(String text) { clip.setPrimaryClip(ClipData.newPlainText("Mahjong", text)); }

        @JavascriptInterface
        public String paste() {
            ClipData c = clip.getPrimaryClip();
            CharSequence t = c == null || c.getItemCount() == 0 ? null : c.getItemAt(0).getText();
            return t == null ? "" : t.subSequence(0, Math.min(t.length(), 100000)).toString();
        }

        /** Send a text with any app that can. */
        @JavascriptInterface
        public void share(String text) {
            main.post(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }

        /** The colors next to the phone's own bars. */
        @JavascriptInterface
        public void look(String top, String bottom) {
            int t = Color.parseColor(top), b = Color.parseColor(bottom);
            main.post(() -> {
                paint(t, b);
                if (t == b) looks.edit().putInt("table", t).apply(); // for the next start
            });
        }

        /** Between these heights, a swipe from the edge moves tiles instead of going back. */
        @JavascriptInterface
        public void guard(int top, int bottom) {
            if (Build.VERSION.SDK_INT < 29) return;
            main.post(() -> web.setSystemGestureExclusionRects(bottom > top ? Collections.singletonList(new Rect(0, top, web.getWidth(), bottom)) : Collections.<Rect>emptyList()));
        }

        /** Keep the screen on. */
        @JavascriptInterface
        public void awake(boolean on) {
            main.post(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public String version() {
            try {
                PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
                return p.versionName;
            } catch (Exception e) {
                return "";
            }
        }
    }

    @SuppressWarnings("deprecation")
    private void paint(int top, int bottom) {
        Window w = getWindow();
        w.setBackgroundDrawable(new ColorDrawable(top));
        frame.setBackgroundColor(top);
        w.setStatusBarColor(top);
        w.setNavigationBarColor(bottom);
        if (Build.VERSION.SDK_INT >= 29) w.setNavigationBarContrastEnforced(false);
        View v = w.getDecorView();
        int dark = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR, below = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; // dark signs on a light bar
        int f = v.getSystemUiVisibility() & ~dark & ~below;
        v.setSystemUiVisibility(f | (Color.luminance(top) > .5 ? dark : 0) | (Color.luminance(bottom) > .5 ? below : 0));
    }

    private void listen(boolean on) {
        if (id.isEmpty()) return;
        try {
            if (hearing != null) { if (on) hearing.acquire(); else if (hearing.isHeld()) hearing.release(); }
        } catch (RuntimeException e) { /* it works without on most phones */ }
        if (on) lan.start(id); else lan.stop();
    }

    /* ---------- Coming and going ---------- */

    private final Runnable nap = () -> {
        asleep = true;
        listen(false);
        web.onPause();
        web.pauseTimers();
    };

    @Override
    protected void onStart() {
        super.onStart();
        main.removeCallbacks(nap);
        if (!asleep) return;
        asleep = false;
        web.onResume();
        web.resumeTimers();
        listen(true);
    }

    @Override
    protected void onStop() {
        super.onStop();
        keep.flush();
        main.postDelayed(nap, NAP); // a quick look at a message doesn't stop a game with others
    }

    @Override
    protected void onDestroy() {
        main.removeCallbacksAndMessages(null);
        listen(false);
        if (asleep) web.resumeTimers(); // this one is shared by everything in the app
        web.destroy();
        web = null;
        super.onDestroy();
    }

    /** The page closes what is on top. If there is nothing to close, the app goes to the background. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.__back ? __back() : false", done -> {
            if (!"true".equals(done)) moveTaskToBack(true);
        });
    }
}
