package com.warrenpeace113.mahjong;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.net.DatagramSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** Several phones' Lan in one process, for tests. In: "phone what text", a line each. Out: the same way. */
public final class LanMain {
    private static final Map<String, Lan> phones = new HashMap<>();

    public static void main(String[] a) throws Exception {
        if (a.length > 0) { keep(a[0]); return; }
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        for (String l; (l = in.readLine()) != null; ) {
            String[] w = l.split(" ", 3);
            Lan p = phones.computeIfAbsent(w[0], n -> new Lan(new Lan.Ear() {
                public void heard(String text) { out(n + " heard " + text); }
                public void wifi(boolean on) { out(n + " wifi " + on); }
                public void door(int port) { out(n + " door " + port); }
            }, new Lan.Way() {
                public void pick(DatagramSocket s) { }
                public void pick(Socket s) { }
            }));
            if (w[1].equals("join")) p.start(w[2]);
            if (w[1].equals("say")) p.say(w[2]);
            if (w[1].equals("stop")) p.stop();
        }
    }

    private static synchronized void out(String text) {
        byte[] b = (text + "\n").getBytes(StandardCharsets.UTF_8);
        System.out.write(b, 0, b.length);
        System.out.flush();
    }

    /** Keep.java: what was written is there, also for the next start, and a name can't lead anywhere else. */
    private static void keep(String dir) throws Exception {
        Keep k = new Keep(new File(dir));
        check(k.read("one").isEmpty(), "nothing yet");
        for (int i = 0; i < 200; i++) k.write("one", "text " + i + " ü 🀄");
        check(k.read("one").equals("text 199 ü 🀄"), "read back before it is on disk");
        check(new Keep(new File(dir)).read("one").isEmpty(), "not on disk yet");
        Thread.sleep(900);
        check(new Keep(new File(dir)).read("one").equals("text 199 ü 🀄"), "on disk a moment later");
        k.write("two", "b"); k.write("one", "c"); k.flush();
        Keep n = new Keep(new File(dir));
        check(n.read("one").equals("c") && n.read("two").equals("b"), "on disk at once when asked");
        String big = new String(new char[300000]).replace('\0', 'x'); k.write("one", big); k.flush();
        check(new Keep(new File(dir)).read("one").equals(big), "a long one");
        for (String bad : new String[] {"../x", "", "a/b", "A"}) try { k.write(bad, "x"); check(false, "bad name " + bad); } catch (IllegalArgumentException e) { /* right */ }
        String[] left = new File(dir).list(); check(left != null && left.length == 2, "no drafts left behind");
        System.out.println("ok  the app's files");
    }

    private static void check(boolean ok, String what) {
        if (!ok) throw new AssertionError(what);
    }
}
