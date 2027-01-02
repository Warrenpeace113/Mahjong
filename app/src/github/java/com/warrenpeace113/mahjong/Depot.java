package com.warrenpeace113.mahjong;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * Where new versions of the app lie. Every release of this repository has the app and a note about it (offer.json), which anyone
 * can read as long as the repository is public. The same app also goes into a package that can be public by itself (app/offer.js).
 * GitHub keeps packages the way container images are kept: anyone may ask for a pass, with it for a list of what is in there, and
 * then for the file. The app looks in one place after the other, so it's enough if one of them is open to everybody.
 * Nothing in here needs Android, so it can be tried without a phone, too.
 */
final class Depot {
    /** What the newest version is, and which place has it. */
    static final class Offer {
        final long build, size;
        final String version, news, digest, at;

        Offer(long build, String version, String news, String digest, long size, String at) {
            this.build = build;
            this.version = version;
            this.news = news;
            this.digest = digest;
            this.size = size;
            this.at = at;
        }
    }

    /** GitHub answers, but there is nothing that this app may see. */
    static final class Shut extends IOException {
        Shut(String why) { super(why); }
    }

    interface Part { void done(int percent); }

    static final String APK = "application/vnd.android.package-archive";
    private static final String LIST = "application/vnd.oci.image.manifest.v1+json";
    private static final int WAIT = 15000;                  // for an answer, in ms
    private static final long MOST = 100L << 20;            // no version of this app is larger

    private final String[] places;                          // .../releases/latest/download or a package, like https://ghcr.io/owner/name

    /** The places to look at, one after the other, with a space in between. */
    Depot(String where) { places = where.trim().split("\\s+"); }

    /** What is there now. */
    Offer latest() throws IOException {
        StringBuilder why = new StringBuilder();
        boolean shut = true;
        for (String at : places) {
            try {
                return release(at) ? noted(at) : listed(at);
            } catch (Exception e) {                      // then the next one
                shut &= e instanceof Shut;
                why.append(why.length() > 0 ? "; " : "").append(e.getMessage());
            }
        }
        throw shut ? new Shut(why.toString()) : new IOException(why.toString());
    }

    private static boolean release(String at) { return at.contains("/releases/"); }

    /** In a release: a note next to the app. */
    private Offer noted(String at) throws IOException, JSONException {
        JSONObject note = new JSONObject(text(open(at + "/offer.json", "*/*", null)));
        return new Offer(note.getLong("build"), note.getString("version"), note.optString("news"), sound(note.getString("digest")), note.getLong("size"), at);
    }

    /** In a package: the list of what is in it. */
    private Offer listed(String at) throws IOException, JSONException {
        JSONObject list = new JSONObject(text(open(home(at) + "/v2/" + name(at) + "/manifests/latest", LIST, pass(at))));
        JSONObject notes = list.getJSONObject("annotations"), file = null;
        JSONArray l = list.getJSONArray("layers");
        for (int i = 0; i < l.length() && file == null; i++) if (APK.equals(l.getJSONObject(i).optString("mediaType"))) file = l.getJSONObject(i);
        if (file == null) throw new IOException("no app in there");
        return new Offer(Long.parseLong(notes.getString("build")), notes.getString("version"), notes.optString("news"), sound(file.getString("digest")), file.getLong("size"), at);
    }

    private static String sound(String digest) throws IOException {
        if (!digest.matches("sha256:[0-9a-f]{64}")) throw new IOException("a digest that can't be checked");
        return digest;
    }

    private static String home(String at) { return at.substring(0, at.indexOf('/', at.indexOf("//") + 2)); }

    private static String name(String at) { return at.substring(home(at).length() + 1); }

    /** Gets the file. It's only there under this name once all of it has come and is what it should be. */
    void fetch(Offer offer, File to, Part part) throws IOException, JSONException {
        if (offer.size <= 0 || offer.size > MOST) throw new IOException("not the size of an app");
        File half = new File(to.getPath() + ".part");
        HttpURLConnection c = release(offer.at) ? open(offer.at + "/Mahjong.apk", "*/*", null) : open(home(offer.at) + "/v2/" + name(offer.at) + "/blobs/" + offer.digest, "*/*", pass(offer.at));
        try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(half)) {
            byte[] b = new byte[1 << 15];
            long n = 0;
            int told = -1;
            for (int k; (k = in.read(b)) >= 0; ) {
                n += k;
                if (n > offer.size) throw new IOException("more than was offered");
                out.write(b, 0, k);
                int p = (int) (n * 100 / offer.size);
                if (p != told) part.done(told = p);
            }
        } finally {
            c.disconnect();
        }
        if (!is(half, offer)) {
            half.delete();
            throw new IOException("not the file that was offered");
        }
        to.delete();
        if (!half.renameTo(to)) throw new IOException("no room for it");
    }

    /** Whether this file is the one that was offered, to the last bit. */
    static boolean is(File f, Offer offer) throws IOException {
        if (f.length() != offer.size) return false;
        try (InputStream in = new FileInputStream(f)) {
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            byte[] b = new byte[1 << 15];
            for (int k; (k = in.read(b)) >= 0; ) d.update(b, 0, k);
            StringBuilder s = new StringBuilder("sha256:");
            for (byte x : d.digest()) s.append(String.format("%02x", x));
            return s.toString().equals(offer.digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IOException(e); // every phone has it
        }
    }

    /** A pass that lets anyone read what is public. */
    private String pass(String at) throws IOException, JSONException {
        return new JSONObject(text(open(home(at) + "/token?service=" + new URL(at).getHost() + "&scope=repository:" + name(at) + ":pull", "application/json", null))).getString("token");
    }

    /** Files lie on another machine: GitHub says where, and there the pass must not come along. */
    private HttpURLConnection open(String from, String what, String pass) throws IOException {
        URL at = new URL(from);
        for (int i = 0; i < 5; i++) {
            HttpURLConnection c = (HttpURLConnection) at.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(WAIT);
            c.setReadTimeout(WAIT);
            c.setUseCaches(false);
            c.setRequestProperty("Accept", what);
            c.setRequestProperty("Accept-Encoding", "identity");
            if (pass != null && i == 0) c.setRequestProperty("Authorization", "Bearer " + pass);
            int code = c.getResponseCode();
            if (code == 200) return c;
            String to = c.getHeaderField("Location");
            c.disconnect();
            if (code == 401 || code == 403 || code == 404) throw new Shut(from + " says " + code);
            if (code < 300 || code > 399 || to == null) throw new IOException(from + " says " + code);
            at = new URL(at, to);
            if (from.startsWith("https:") && !"https".equals(at.getProtocol())) throw new IOException("sent somewhere that isn't safe");
        }
        throw new IOException("sent around in circles");
    }

    private static String text(HttpURLConnection c) throws IOException {
        try (InputStream in = c.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[4096];
            for (int k; (k = in.read(b)) >= 0; ) {
                out.write(b, 0, k);
                if (out.size() > 1 << 18) throw new IOException("too long");
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        } finally {
            c.disconnect();
        }
    }
}
