package com.warrenpeace113.mahjong;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Phones on the same Wi-Fi, or on one phone's hotspot. Each one calls out every two seconds. Whoever hears it
 * connects, and from then on what one phone says, the others hear. A text always says how things stand now, so only
 * the newest one counts. Plain java.net, so it can be tried out on a computer.
 *
 * iPhones may not call out to everyone. They look for a sign instead, which MainActivity puts up, and then connect to the
 * door it names. See Lan.swift.
 */
final class Lan {
    interface Ear {
        void heard(String text);
        /** Whether there is a network that other phones could be on. */
        void wifi(boolean on);
        /** Where others can come in: a port, or 0 when the door is shut. */
        void door(int port);
    }

    /** Which network to go through: when the Wi-Fi has no internet, Android would send everything over mobile data. */
    interface Way {
        void pick(DatagramSocket s) throws IOException;
        void pick(Socket s) throws IOException;
    }

    static final int PORT = 21987;
    private static final int LONGEST = 20000, MOST = 24; // characters in a text, phones
    private static final int CALL = 2000, SIGN = 4000, SILENCE = 14000, AGAIN = 3000, POLITE = 5000; // milliseconds

    private final Ear ear;
    private final Way way;
    private final Map<String, Link> links = new HashMap<>();      // by the other phone's id
    private final Map<String, long[]> calling = new HashMap<>();  // phones we hear but aren't connected to: since when, and when we last tried
    private final Map<String, Closeable> open = new HashMap<>();
    private volatile String me = "", last = "";
    private volatile int port, round; // round: counts starts and stops, so that threads from before know they are done

    Lan(Ear ear, Way way) {
        this.ear = ear;
        this.way = way;
    }

    synchronized void start(String id) {
        stop();
        last = "";
        me = id;
        final int r = round;
        run("door", () -> door(r));
        run("ear", () -> listen(r));
        run("call", () -> call(r));
    }

    synchronized void stop() {
        round++;
        if (port != 0) ear.door(0);
        port = 0;
        for (Closeable c : open.values()) shut(c);
        open.clear();
        for (Link l : new ArrayList<>(links.values())) l.close();
        links.clear();
        calling.clear();
    }

    /** Tell every phone, and whoever connects later. */
    void say(String text) {
        List<Link> all;
        synchronized (this) {
            last = text;
            all = new ArrayList<>(links.values());
        }
        for (Link l : all) l.send(text);
    }

    /* ---------- Finding each other ---------- */

    private void call(int r) {
        for (int i = 0; i < 50 && port == 0; i++) rest(20);
        Boolean was = null;
        while (r == round) {
            List<InetAddress> to = new ArrayList<>();
            try {
                for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                    if (!n.isUp() || n.isLoopback() || n.isPointToPoint()) continue;
                    for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getBroadcast() != null) to.add(a.getBroadcast());
                }
                if (!to.isEmpty()) to.add(InetAddress.getByAddress(new byte[] {-1, -1, -1, -1}));
            } catch (Exception e) { /* no network right now */ }
            boolean up = !to.isEmpty();
            if (r == round && (was == null || was != up)) ear.wifi(was = up);
            if (up && port > 0) {
                byte[] b = ("MJ1 " + me + " " + port).getBytes(StandardCharsets.US_ASCII);
                for (int i = 0; i < 2; i++) { // once through the Wi-Fi, once wherever the phone itself would send it, such as its own hotspot
                    try (DatagramSocket s = new DatagramSocket()) {
                        s.setBroadcast(true);
                        if (i == 0) way.pick(s);
                        for (InetAddress a : to) {
                            try { s.send(new DatagramPacket(b, b.length, a, PORT)); } catch (IOException e) { /* not that way */ }
                        }
                    } catch (IOException e) { /* next time */ }
                }
            }
            rest(CALL);
        }
    }

    private void listen(int r) {
        byte[] b = new byte[200];
        while (r == round) {
            try (DatagramSocket s = new DatagramSocket(null)) {
                s.setReuseAddress(true);
                s.bind(new InetSocketAddress(PORT));
                if (!keep("ear", s, r)) return;
                while (r == round) {
                    DatagramPacket p = new DatagramPacket(b, b.length);
                    s.receive(p);
                    called(new String(b, 0, p.getLength(), StandardCharsets.US_ASCII), p.getAddress(), r);
                }
            } catch (IOException e) { /* the network changed: listen again */ }
            rest(1000);
        }
    }

    private void called(String text, final InetAddress from, final int r) {
        String[] w = text.split(" ");
        if (w.length != 3 || !w[0].equals("MJ1") || !w[1].matches("[a-z0-9]{4,24}") || w[1].equals(me) || !w[2].matches("[0-9]{1,5}")) return;
        final int door = Integer.parseInt(w[2]);
        if (door < 1 || door > 65535) return;
        synchronized (this) {
            if (r != round || links.containsKey(w[1]) || links.size() >= MOST || calling.size() > 200) return;
            long now = System.nanoTime() / 1000000;
            long[] c = calling.get(w[1]);
            if (c == null) calling.put(w[1], c = new long[] {now, now - AGAIN});
            // The phone whose id comes first connects. If that doesn't work out, the other one tries too.
            if (now - c[1] < AGAIN || me.compareTo(w[1]) > 0 && now - c[0] < POLITE) return;
            c[1] = now;
        }
        run("dial", () -> {
            for (int i = 0; i < 2 && r == round; i++) {
                Socket s = new Socket();
                try {
                    if (i == 0) way.pick(s);
                    s.connect(new InetSocketAddress(from, door), 2500);
                    new Link(s, true).begin(r);
                    return;
                } catch (IOException e) { shut(s); }
            }
        });
    }

    private void door(int r) {
        while (r == round) {
            try (ServerSocket s = new ServerSocket()) {
                s.bind(new InetSocketAddress(0), 16);
                if (!keep("door", s, r)) return;
                port = s.getLocalPort();
                ear.door(port);
                while (r == round) {
                    Socket k = s.accept();
                    int n;
                    synchronized (this) { n = links.size(); }
                    if (n >= MOST) shut(k); else new Link(k, false).begin(r);
                }
            } catch (IOException e) { /* open it again */ }
            rest(1000);
        }
    }

    /* ---------- One connection ---------- */

    private final class Link {
        private final Socket socket;
        private final boolean dialed;
        private String id = "", next;
        private boolean closed;

        Link(Socket socket, boolean dialed) {
            this.socket = socket;
            this.dialed = dialed;
        }

        void begin(final int r) throws IOException {
            socket.setTcpNoDelay(true);
            socket.setSoTimeout(SILENCE);
            run("say", this::write);
            run("hear", () -> read(r));
        }

        synchronized void send(String text) {
            next = text;
            notifyAll();
        }

        synchronized void close() {
            closed = true;
            shut(socket);
            notifyAll();
        }

        private void write() {
            try {
                OutputStream out = socket.getOutputStream();
                String line = "MJ1 " + me;
                while (true) {
                    out.write((line + "\n").getBytes(StandardCharsets.UTF_8));
                    out.flush();
                    synchronized (this) {
                        if (next == null && !closed) wait(SIGN); // nothing new: an empty line shows we're still here
                        if (closed) return;
                        line = next == null ? "" : next;
                        next = null;
                    }
                }
            } catch (IOException | InterruptedException e) { close(); }
        }

        private void read(int r) {
            try {
                InputStream in = new BufferedInputStream(socket.getInputStream(), 8192);
                String[] w = line(in).split(" ");
                if (w.length != 2 || !w[0].equals("MJ1") || !w[1].matches("[a-z0-9]{4,24}") || w[1].equals(me)) return;
                id = w[1];
                if (!enter(this, r)) return;
                long second = 0;
                int n = 0;
                while (true) {
                    String text = line(in);
                    long now = System.nanoTime() / 1000000000;
                    if (now != second) { second = now; n = 0; }
                    if (++n > 60) rest(50); // more than any game would say
                    if (!text.isEmpty() && r == round) ear.heard(text);
                }
            } catch (IOException e) { /* they left, or the network did */
            } finally {
                close();
                leave(this);
            }
        }

        private String line(InputStream in) throws IOException {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            for (int c; (c = in.read()) != '\n'; b.write(c)) if (c < 0 || b.size() >= LONGEST) throw new IOException("The end");
            return new String(b.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    /** Two phones may have connected to each other at the same moment: both keep the same one of the two. */
    private synchronized boolean enter(Link l, int r) {
        if (r != round) return false;
        Link old = links.get(l.id);
        boolean first = me.compareTo(l.id) < 0;
        if (old != null && !old.closed && old.dialed == first && l.dialed != first) return false;
        links.put(l.id, l);
        calling.remove(l.id);
        if (old != null) old.close();
        if (!last.isEmpty()) l.send(last);
        return true;
    }

    private synchronized void leave(Link l) {
        if (links.get(l.id) == l) links.remove(l.id);
    }

    /* ---------- Small things ---------- */

    /** Something to close when we stop. False if that has happened already. */
    private synchronized boolean keep(String name, Closeable c, int r) {
        if (r != round) return false;
        open.put(name, c);
        return true;
    }

    private static void run(String name, final Runnable r) {
        Thread t = new Thread(() -> {
            try { r.run(); } catch (RuntimeException e) { /* never take the game down */ }
        }, "lan-" + name);
        t.setDaemon(true);
        t.start();
    }

    private static void shut(Closeable c) {
        try { c.close(); } catch (IOException e) { /* closed already */ }
    }

    private static void rest(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
}
