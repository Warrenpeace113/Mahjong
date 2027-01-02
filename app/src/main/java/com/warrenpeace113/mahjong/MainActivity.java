package com.warrenpeace113.mahjong;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.ImageDecoder;
import android.graphics.Insets;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.media.AudioManager;
import android.media.ExifInterface;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.DisplayCutout;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.DatagramSocket;
import java.net.Socket;
import java.util.Collections;

/** Shows the game (assets/index.html) on the whole screen and does for it what a web page can't: see Phone below. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net"; // an address Android sets aside for pages inside an app
    private static final long NAP = 3 * 60 * 1000;                      // how long a game goes on in the background, in ms
    private static final int SNAP = 1, PICK = 2;                         // a picture for the profile: taken, or chosen
    private static final int SIDE = 640;                                 // how large it gets, along its short side

    private final Handler main = new Handler(Looper.getMainLooper());
    private FrameLayout frame;
    private WebView web;
    private Keep keep;
    private Lan lan;
    private Outlet outlet;
    private Bars bars;                                                   // the colors under the phone's own bars, where Android leaves them to the app
    private ConnectivityManager net;
    private ClipboardManager clip;
    private WifiManager.MulticastLock hearing;
    private NsdManager.RegistrationListener sign;                        // that this phone is here, for iPhones on the same Wi-Fi
    private SharedPreferences looks;
    private volatile String id = "";
    private boolean asleep;
    private boolean ready;                                               // the page is there and can be called
    private String picture;                                              // one that came before that

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        setVolumeControlStream(AudioManager.STREAM_MUSIC); // the volume keys belong to the game, also while it is quiet
        net = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        clip = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        looks = getSharedPreferences("looks", MODE_PRIVATE);
        keep = new Keep(getFilesDir());
        lan = new Lan(new Lan.Ear() {
            @Override
            public void heard(String text) { tell("fromWifi", JSONObject.quote(text)); }

            @Override
            public void wifi(boolean on) { tell("onWifi", String.valueOf(on)); }

            @Override
            public void door(int port) { main.post(() -> sign(port)); }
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
        outlet = new Outlet(this, this::tell);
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
            boolean all = Build.VERSION.SDK_INT >= 35 && getApplicationInfo().targetSdkVersion >= 35; // from here on, apps always get the whole screen, with the bars and the keyboard on top of them
            if (all) frame.setBackground(bars = new Bars());
            frame.setOnApplyWindowInsetsListener((v, in) -> {
                if (all) {
                    Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()), k = in.getInsets(WindowInsets.Type.ime());
                    bars.low = i.bottom;
                    bars.invalidateSelf();
                    v.setPadding(i.left, i.top, i.right, Math.max(i.bottom, k.bottom));
                    return in;
                }
                DisplayCutout c = in.getDisplayCutout();
                v.setPadding(c == null ? 0 : c.getSafeInsetLeft(), 0, c == null ? 0 : c.getSafeInsetRight(), 0);
                return in;
            });
        }
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        int table = looks.getInt("table", Color.parseColor("#8c2147"));
        paint(table, table);
        show();
    }

    private void show() {
        if (Older.is(this)) { // this phone can't show the game before it gets an update
            frame.removeAllViews();
            frame.addView(new Older(this));
            return;
        }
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
        ready = false;
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                if (view != web) return;
                ready = true;
                if (picture != null) gotPicture(picture);
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!HOST.equals(uri.getHost())) return null;
                if ("/".equals(uri.getPath())) {
                    try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html")); } catch (IOException e) { /* can't happen: it's in the app */ }
                }
                if (uri.getPath() != null && uri.getPath().matches("/sound/[a-z0-9-]+\\.mp3")) { // the music, and what you hear around the table
                    try { return new WebResourceResponse("audio/mpeg", null, getAssets().open(uri.getPath().substring(1))); } catch (IOException e) { /* there is no such sound */ }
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

        /** Send the app to a friend: as a file, or as a link to its page in the store. */
        @JavascriptInterface
        public void send() { main.post(() -> startActivity(Intent.createChooser(outlet.gift(), null))); }

        /** Where this app comes from: github or play. */
        @JavascriptInterface
        public String store() { return Outlet.NAME; }

        /** Its page in the store, if it has one. */
        @JavascriptInterface
        public String link() { return outlet.link(); }

        /** Is there a newer version of the app? The answer comes through App.fromStore, and so does how far it is with update. */
        @JavascriptInterface
        public void check() { outlet.check(); }

        /** Get the newer version and install it. */
        @JavascriptInterface
        public void update() { outlet.update(); }

        /** Whether Android lets this app install one, or will ask first. */
        @JavascriptInterface
        public boolean mayInstall() { return outlet.mayInstall(); }

        /** What the shop in the game wants from the store: goods, buy or restore. The answer comes through App.fromShop. */
        @JavascriptInterface
        public void shop(String what, String x) { outlet.shop(what, x); }

        /** A picture for the profile, from the camera or from the ones on the phone. It comes back through App.gotPicture. */
        @JavascriptInterface
        public void picture(boolean snap) {
            main.post(() -> {
                try {
                    if (snap) startActivityForResult(camera(), SNAP);
                    else startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE), PICK);
                } catch (Exception e) {
                    gotPicture(snap ? "no camera" : "no pictures");
                }
            });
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

    /* ---------- A picture for the profile ---------- */

    private Intent camera() {
        Shelf.photo(this).delete();
        Uri to = Shelf.uri(this, Shelf.PHOTO);
        Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, to).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri(null, to));
        // it's a picture of yourself: some camera apps listen to one of these and start with the front camera
        return i.putExtra("android.intent.extras.CAMERA_FACING", 1).putExtra("android.intent.extras.LENS_FACING_FRONT", 1).putExtra("android.intent.extra.USE_FRONT_CAMERA", true);
    }

    @Override
    protected void onActivityResult(int what, int result, Intent data) {
        super.onActivityResult(what, result, data);
        if (what != SNAP && what != PICK || result != RESULT_OK) return;
        Uri from = what == SNAP ? Shelf.uri(this, Shelf.PHOTO) : data == null ? null : data.getData();
        if (from == null) return;
        new Thread(() -> {
            String got;
            try {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                upright(from).compress(Bitmap.CompressFormat.JPEG, 88, out);
                got = "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
            } catch (Exception | OutOfMemoryError e) {
                got = "unreadable";
            }
            if (what == SNAP) Shelf.photo(this).delete();
            String text = got;
            main.post(() -> gotPicture(text));
        }).start();
    }

    /** A picture the right way up, and no larger than it needs to be. */
    private Bitmap upright(Uri from) throws IOException {
        if (Build.VERSION.SDK_INT >= 28) return ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), from), (d, info, s) -> {
            int w = info.getSize().getWidth(), h = info.getSize().getHeight();
            float k = Math.min(1f, (float) SIDE / Math.min(w, h));
            d.setTargetSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
            d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
        });
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = getContentResolver().openInputStream(from)) { BitmapFactory.decodeStream(in, null, o); }
        if (o.outWidth <= 0) throw new IOException("not a picture");
        o.inJustDecodeBounds = false;
        o.inSampleSize = 1;
        while (Math.min(o.outWidth, o.outHeight) / (o.inSampleSize * 2) >= SIDE) o.inSampleSize *= 2;
        Bitmap b;
        try (InputStream in = getContentResolver().openInputStream(from)) { b = BitmapFactory.decodeStream(in, null, o); }
        if (b == null) throw new IOException("not a picture");
        int turn;
        try (InputStream in = getContentResolver().openInputStream(from)) { turn = new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1); }
        Matrix m = new Matrix();
        float k = Math.min(1f, (float) SIDE / Math.min(b.getWidth(), b.getHeight()));
        m.setScale(turn == 2 || turn == 5 || turn == 7 || turn == 4 ? -k : k, k);
        m.postRotate(turn == 3 || turn == 4 ? 180 : turn == 6 || turn == 7 ? 90 : turn == 5 || turn == 8 ? 270 : 0);
        return Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
    }

    private void gotPicture(String text) {
        picture = ready ? null : text; // Android may have closed the game while the camera was open. Then the page isn't back yet
        if (ready) tell("gotPicture", JSONObject.quote(text));
    }

    @SuppressWarnings("deprecation")
    private void paint(int top, int bottom) {
        Window w = getWindow();
        w.setBackgroundDrawable(new ColorDrawable(top));
        if (bars == null) frame.setBackgroundColor(top);
        else {
            bars.top = top;
            bars.bottom = bottom;
            bars.invalidateSelf();
        }
        w.setStatusBarColor(top);
        w.setNavigationBarColor(bottom);
        if (Build.VERSION.SDK_INT >= 29) w.setNavigationBarContrastEnforced(false);
        View v = w.getDecorView();
        int dark = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR, below = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; // dark signs on a light bar
        int f = v.getSystemUiVisibility() & ~dark & ~below;
        v.setSystemUiVisibility(f | (Color.luminance(top) > .3 ? dark : 0) | (Color.luminance(bottom) > .3 ? below : 0));
    }

    /** Behind everything: the table's color, and under the bar at the bottom its own. */
    private static final class Bars extends Drawable {
        private final Paint paint = new Paint();
        int top, bottom, low;                                            // low: how high that bar is

        @Override
        public void draw(Canvas c) {
            Rect b = getBounds();
            paint.setColor(top);
            c.drawRect(b.left, b.top, b.right, b.bottom - low, paint);
            paint.setColor(bottom);
            c.drawRect(b.left, b.bottom - low, b.right, b.bottom, paint);
        }

        @Override
        public void setAlpha(int alpha) { }

        @Override
        public void setColorFilter(ColorFilter filter) { }

        @Override
        @SuppressWarnings("deprecation")
        public int getOpacity() { return PixelFormat.OPAQUE; }
    }

    private void listen(boolean on) {
        if (id.isEmpty()) return;
        try {
            if (hearing != null) { if (on) hearing.acquire(); else if (hearing.isHeld()) hearing.release(); }
        } catch (RuntimeException e) { /* it works without on most phones */ }
        if (on) lan.start(id); else lan.stop();
    }

    /** iPhones can't hear the calls that Android phones make. They look for a sign like this one, and connect to the port on it. */
    private void sign(int port) {
        NsdManager m = (NsdManager) getSystemService(NSD_SERVICE);
        if (m == null) return;
        try {
            if (sign != null) m.unregisterService(sign);
        } catch (IllegalArgumentException e) { /* it never went up */ }
        sign = null;
        if (port == 0 || id.isEmpty()) return;
        NsdServiceInfo i = new NsdServiceInfo();
        i.setServiceName(id + "-a"); // the end says that it's an Android phone, which doesn't look for signs itself
        i.setServiceType("_amjong._tcp");
        i.setPort(port);
        NsdManager.RegistrationListener l = new NsdManager.RegistrationListener() {
            @Override
            public void onServiceRegistered(NsdServiceInfo info) { }

            @Override
            public void onRegistrationFailed(NsdServiceInfo info, int error) { if (sign == this) sign = null; }

            @Override
            public void onServiceUnregistered(NsdServiceInfo info) { }

            @Override
            public void onUnregistrationFailed(NsdServiceInfo info, int error) { }
        };
        try {
            m.registerService(i, NsdManager.PROTOCOL_DNS_SD, l);
            sign = l;
        } catch (RuntimeException e) { /* then iPhones find this phone through the internet */ }
    }

    /* ---------- Coming and going ---------- */

    private final Runnable nap = () -> {
        asleep = true;
        listen(false);
        if (web == null) return;
        web.onPause();
        web.pauseTimers();
    };

    @Override
    protected void onStart() {
        super.onStart();
        main.removeCallbacks(nap);
        outlet.back();
        if (!asleep) return;
        asleep = false;
        if (web == null) return;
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
        sign(0);
        outlet.close();
        if (web != null) {
            if (asleep) web.resumeTimers(); // this one is shared by everything in the app
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** The page closes what is on top. If there is nothing to close, the app goes to the background. */
    private void back() {
        if (web == null) finish(); else web.evaluateJavascript("window.__back ? __back() : false", done -> {
            if (!"true".equals(done)) moveTaskToBack(true);
        });
    }

    /** How phones before Android 13 say it. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { back(); }
}
