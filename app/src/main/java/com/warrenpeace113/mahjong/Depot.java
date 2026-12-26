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
 * Where new versions of the app lie: the package that every release of this repository fills (app/offer.js). GitHub keeps packages
 * the way container images are kept: anyone may ask for a pass, with it for a list of what is in there, and then for the file.
 * Nothing in here needs Android, so it can be tried without a phone, too.
 */
final class Depot {
    /** What the newest version is, and where its file can be found. */
    static final class Offer {
        final long build, size;
        final String version, news, digest;

        Offer(long build, String version, String news, String digest, long size) {
            this.build = build;
            this.version = version;
            this.news = news;
            this.digest = digest;
            this.size = size;
        }
    }

    interface Part { void done(int percent); }

    static final String APK = "application/vnd.android.package-archive";
    private static final String LIST = "application/vnd.oci.image.manifest.v1+json";
    private static final int WAIT = 15000;                  // for an answer, in ms
    private static final long MOST = 100L << 20;            // no version of this app is larger

    private final String home, name;                        // https://ghcr.io and warrenpeace113/mahjong

    Depot(String where) {
        int at = where.indexOf('/', where.indexOf("//") + 2);
        home = where.substring(0, at);
        name = where.substring(at + 1);
    }

    /** What is there now. */
    Offer latest() throws IOException, JSONException {
        JSONObject list = new JSONObject(text(open("/v2/" + name + "/manifests/latest", LIST, pass())));
        JSONObject notes = list.getJSONObject("annotations"), file = null;
        JSONArray l = list.getJSONArray("layers");
        for (int i = 0; i < l.length() && file == null; i++) if (APK.equals(l.getJSONObject(i).optString("mediaType"))) file = l.getJSONObject(i);
        if (file == null) throw new IOException("no app in there");
        String digest = file.getString("digest");
        if (!digest.matches("sha256:[0-9a-f]{64}")) throw new IOException("a digest that can't be checked");
        return new Offer(Long.parseLong(notes.getString("build")), notes.getString("version"), notes.optString("news"), digest, file.getLong("size"));
    }

    /** Gets the file. It's only there under this name once all of it has come and is what it should be. */
    void fetch(Offer offer, File to, Part part) throws IOException, JSONException {
        if (offer.size <= 0 || offer.size > MOST) throw new IOException("not the size of an app");
        File half = new File(to.getPath() + ".part");
        HttpURLConnection c = open("/v2/" + name + "/blobs/" + offer.digest, "*/*", pass());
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
    private String pass() throws IOException, JSONException {
        return new JSONObject(text(open("/token?service=" + new URL(home).getHost() + "&scope=repository:" + name + ":pull", "application/json", null))).getString("token");
    }

    /** Files lie on another machine: GitHub says where, and there the pass must not come along. */
    private HttpURLConnection open(String path, String what, String pass) throws IOException {
        URL at = new URL(home + path);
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
            if (code < 300 || code > 399 || to == null) throw new IOException(path + " says " + code);
            at = new URL(at, to);
            if (home.startsWith("https:") && !"https".equals(at.getProtocol())) throw new IOException("sent somewhere that isn't safe");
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
