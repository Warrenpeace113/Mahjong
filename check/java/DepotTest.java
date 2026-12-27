package com.warrenpeace113.mahjong;

import java.io.File;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.file.Files;

/**
 * Depot.java without a phone. With "stand-in" as the first word it goes through everything that can happen, against check/depot.js:
 * java ... DepotTest stand-in http://127.0.0.1:8099 <build> <version> <the app>. With "real" it reads the places after it from GitHub
 * itself, the way a phone does, to see that GitHub does things the way we think: java ... DepotTest real "https://... https://..."
 */
public class DepotTest {
    static void ok(boolean is, String what) {
        System.out.println((is ? "ok  " : "FAILED  ") + what);
        if (!is) System.exit(1);
    }

    interface Try { void go() throws Exception; }

    static Exception fails(Try t) {
        try { t.go(); } catch (Exception e) { return e; }
        return null;
    }

    /** Tells the stand-in how things are at GitHub. */
    static void set(String home, String how) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(home + "/stand-in?" + how).openConnection();
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        try (OutputStream o = c.getOutputStream()) { o.write(' '); }
        if (c.getResponseCode() != 200) throw new Exception("the stand-in says " + c.getResponseCode());
    }

    public static void main(String[] a) throws Exception {
        File f = new File(System.getProperty("java.io.tmpdir"), "depot-test.apk");
        f.delete();
        if (a[0].equals("real")) {
            Depot d = new Depot(a[1]);
            Depot.Offer o = d.latest();
            System.out.println(o.version + " " + o.build + " " + o.size + " " + o.digest + "\nfrom " + o.at + "\n" + o.news);
            d.fetch(o, f, p -> { });
            ok(f.length() == o.size && Depot.is(f, o), "from GitHub: version " + o.version);
            return;
        }
        String home = a[1], release = home + "/Warrenpeace113/Mahjong/releases/latest/download", box = home + "/warrenpeace113/mahjong";
        long build = Long.parseLong(a[2]);
        File app = new File(a[4]);
        Depot both = new Depot(release + " " + box);
        for (String[] way : new String[][]{{"private=&hidden=", release, "everything is public"}, {"private=&hidden=1", release, "only the repository is public"}, {"private=1&hidden=", box, "only the package is public"}}) {
            set(home, way[0]);
            Depot.Offer o = both.latest();
            ok(o.build == build && o.version.equals(a[3]) && o.at.equals(way[1]), way[2] + ": version " + o.version + ", " + o.build + ", from " + (o.at.equals(box) ? "the package" : "the release"));
            ok(o.news.length() > 20, "and what's new: " + o.news.split("\n").length + " lines");
            int[] n = {0, -1};
            f.delete();
            both.fetch(o, f, p -> { n[0]++; n[1] = p; });
            ok(n[1] == 100 && n[0] > 3 && Files.mismatch(f.toPath(), app.toPath()) < 0, "the file, in " + n[0] + " steps, the same as the one that was offered");
            Depot.Offer wrong = new Depot.Offer(o.build, o.version, "", o.digest.replaceFirst("sha256:.", o.digest.startsWith("sha256:0") ? "sha256:1" : "sha256:0"), o.size, o.at), small = new Depot.Offer(o.build, o.version, "", o.digest, o.size - 5, o.at), huge = new Depot.Offer(o.build, o.version, "", o.digest, 1L << 33, o.at);
            f.delete();
            for (Depot.Offer x : new Depot.Offer[]{wrong, small, huge}) {
                Exception e = fails(() -> both.fetch(x, f, p -> { }));
                ok(e != null && !f.exists(), "refused: " + (e == null ? "" : e.getMessage()));
            }
        }
        set(home, "private=1&hidden=1");
        Exception e = fails(both::latest);
        ok(e instanceof Depot.Shut, "nothing is public, and it knows why: " + (e == null ? "" : e.getMessage()));
        e = fails(new Depot("http://127.0.0.1:9/x/releases/latest/download " + box)::latest);
        ok(e != null && !(e instanceof Depot.Shut), "one can't be reached, so nobody knows: " + (e == null ? "" : e.getMessage()));
        set(home, "private=&hidden=");
        ok(new Depot("http://127.0.0.1:9/x/releases/latest/download " + box).latest().build == build, "one can't be reached, but the other one can");
    }
}
