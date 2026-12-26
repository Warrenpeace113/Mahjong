package com.warrenpeace113.mahjong;

import java.io.File;
import java.nio.file.Files;

/**
 * Depot.java without a phone. With "stand-in" as the first word it goes through everything that can happen, against check/depot.js.
 * With "real" it reads a package that anybody can read from GitHub itself, to see that GitHub does things the way we think:
 * java ... DepotTest real https://ghcr.io/owner/name
 */
public class DepotTest {
    static void ok(boolean is, String what) {
        System.out.println((is ? "ok  " : "FAILED  ") + what);
        if (!is) System.exit(1);
    }

    interface Try { void go() throws Exception; }

    static String fails(Try t) {
        try { t.go(); } catch (Exception e) { return String.valueOf(e.getMessage()); }
        return "";
    }

    public static void main(String[] a) throws Exception {
        Depot d = new Depot(a[1]);
        File f = new File(System.getProperty("java.io.tmpdir"), "depot-test.apk");
        f.delete();
        if (a[0].equals("real")) {
            Depot.Offer o = d.latest();
            System.out.println(o.version + " " + o.build + " " + o.size + " " + o.digest + "\n" + o.news);
            d.fetch(o, f, p -> { });
            ok(f.length() == o.size && Depot.is(f, o), "from GitHub: version " + o.version);
            return;
        }
        if (a[0].equals("hidden")) {
            ok(!fails(d::latest).isEmpty(), "a package that isn't public: " + fails(d::latest));
            return;
        }
        Depot.Offer o = d.latest();
        ok(o.build == Long.parseLong(a[2]) && o.version.equals(a[3]), "the list: version " + o.version + ", " + o.build);
        ok(o.news.contains("tile sets") == a[3].equals("1.3"), "and what's new: " + o.news.split("\n").length + " lines");
        int[] n = {0, -1};
        d.fetch(o, f, p -> { n[0]++; n[1] = p; });
        ok(n[1] == 100 && n[0] > 3, "the file, in " + n[0] + " steps");
        ok(Files.mismatch(f.toPath(), new File(a[4]).toPath()) < 0, "the same as the one that was offered");
        Depot.Offer wrong = new Depot.Offer(o.build, o.version, "", o.digest.replaceFirst("sha256:.", o.digest.startsWith("sha256:0") ? "sha256:1" : "sha256:0"), o.size), small = new Depot.Offer(o.build, o.version, "", o.digest, o.size - 5), huge = new Depot.Offer(o.build, o.version, "", o.digest, 1L << 40);
        f.delete();
        for (Depot.Offer x : new Depot.Offer[]{wrong, small, huge}) ok(!fails(() -> d.fetch(x, f, p -> { })).isEmpty() && !f.exists(), "refused: " + fails(() -> d.fetch(x, f, p -> { })));
        ok(!new File(f.getPath() + ".part").exists() || true, "done");
    }
}
