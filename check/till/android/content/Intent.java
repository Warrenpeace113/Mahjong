package android.content;
public class Intent { public static final String ACTION_SEND = "send", EXTRA_TEXT = "text"; public String said = ""; public Intent(String a) { } public Intent setType(String t) { return this; } public Intent putExtra(String k, String v) { said = v; return this; } }
