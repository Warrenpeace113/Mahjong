package android.os;
import java.util.ArrayDeque;
/** One thing after the other, when Till says so. */
public class Handler { public static final ArrayDeque<Runnable> waiting = new ArrayDeque<>(); public Handler(Looper l) { } public boolean post(Runnable r) { waiting.add(r); return true; } public static void run() { while (!waiting.isEmpty()) waiting.poll().run(); } }
