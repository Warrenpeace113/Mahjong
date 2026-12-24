package com.warrenpeace113.mahjong;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * What the game remembers: the match, the settings, the cards and the people, one file each. The game saves after every
 * move, so the newest text is written a moment later, and right away when the app goes to the background.
 */
final class Keep {
    private final File dir;
    private final Map<String, String> waiting = new LinkedHashMap<>();
    private final Object disk = new Object();
    private final ScheduledExecutorService later = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "keep");
        t.setDaemon(true);
        return t;
    });
    private boolean planned;

    Keep(File dir) {
        this.dir = dir;
    }

    /** What was saved under this name, or an empty text. */
    String read(String name) {
        synchronized (waiting) {
            String w = waiting.get(name);
            if (w != null) return w;
        }
        synchronized (disk) {
            try (InputStream in = new FileInputStream(file(name))) {
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                byte[] part = new byte[8192];
                for (int n; (n = in.read(part)) > 0; ) b.write(part, 0, n);
                return new String(b.toByteArray(), StandardCharsets.UTF_8);
            } catch (IOException e) {
                return "";
            }
        }
    }

    void write(String name, String text) {
        file(name);
        synchronized (waiting) {
            waiting.put(name, text);
            if (planned) return;
            planned = true;
        }
        later.schedule(this::flush, 500, TimeUnit.MILLISECONDS);
    }

    void flush() {
        synchronized (disk) {
            Map<String, String> now;
            synchronized (waiting) {
                now = new LinkedHashMap<>(waiting);
                planned = false;
            }
            for (Map.Entry<String, String> e : now.entrySet()) {
                File to = file(e.getKey()), draft = new File(dir, e.getKey() + ".new"); // first beside it, then in its place: never half a file
                try (FileOutputStream out = new FileOutputStream(draft)) {
                    out.write(e.getValue().getBytes(StandardCharsets.UTF_8));
                    out.getFD().sync();
                } catch (IOException x) {
                    continue; // the next save tries again
                }
                if (draft.renameTo(to)) synchronized (waiting) {
                    if (waiting.get(e.getKey()) == e.getValue()) waiting.remove(e.getKey());
                }
            }
        }
    }

    private File file(String name) {
        if (!name.matches("[a-z0-9-]{1,60}")) throw new IllegalArgumentException(name);
        return new File(dir, name + ".json");
    }
}
