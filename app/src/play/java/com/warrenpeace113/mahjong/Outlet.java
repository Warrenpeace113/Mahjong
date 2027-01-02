package com.warrenpeace113.mahjong;

import android.app.Activity;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Where this app comes from, and what goes with that. This one is from Google Play: new versions come from there by themselves, a friend gets a
 * link, and the shop in the game (game/src/shop.js) sells what the studio has set up under "One-time products" in the Play Console. The game
 * says what it wants through shop, and hears about it through App.fromShop. Everything here happens on the main thread.
 */
final class Outlet {
    static final String NAME = "play";
    static final boolean FILES = false;

    /** Calls App.what(...) in the page. */
    interface Ear { void tell(String what, String json); }

    private final Activity at;
    private final Ear ear;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final BillingClient play;
    private final Map<String, ProductDetails> goods = new HashMap<>(); // what Google Play has of it, with the price for this player
    private List<String> names = Collections.emptyList();              // what the game would like to sell
    private String buying = "";                                        // what the player is just buying
    private String after = "";                                         // what to say once Google Play has picked up
    private boolean calling, closed;

    Outlet(Activity at, Ear ear) {
        this.at = at;
        this.ear = ear;
        play = BillingClient.newBuilder(at.getApplicationContext())
                .setListener((r, l) -> main.post(() -> bought(r, l)))
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
    }

    void check() { /* Google Play brings new versions by itself */ }

    void update() { }

    boolean mayInstall() { return false; }

    String link() { return "https://play.google.com/store/apps/details?id=" + at.getPackageName(); }

    /** What a friend gets: the app's page in Google Play. */
    Intent gift() { return new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, link()); }

    /** goods: which of these are for sale, and for how much? buy: this one. restore: what was bought before? */
    void shop(String what, String x) {
        main.post(() -> {
            if (closed) return;
            if ("goods".equals(what)) {
                names = list(x);
                call();
            }
            if ("buy".equals(what)) buy(x);
            if ("restore".equals(what)) {
                after = "restored";
                call();
            }
        });
    }

    /** The app is in front again. Something may have been paid for in the meantime, in a shop around the corner for example. */
    void back() {
        if (closed || names.isEmpty()) return;
        if (!play.isReady() || goods.isEmpty()) call(); else owned("", "");
    }

    void close() {
        closed = true;
        play.endConnection();
    }

    /** Google Play picks up, or is asked right away if it's still on the line. */
    private void call() {
        if (play.isReady()) {
            look();
            return;
        }
        if (calling) return;
        calling = true;
        play.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult r) {
                main.post(() -> {
                    calling = false;
                    if (r.getResponseCode() == BillingResponseCode.OK) {
                        look();
                        return;
                    }
                    Log.i("Mahjong", "no shop here: " + r.getDebugMessage());
                    if (!after.isEmpty()) say("", "unreached", null);
                    after = "";
                });
            }

            @Override
            public void onBillingServiceDisconnected() { main.post(() -> calling = false); } // the library calls again by itself
        });
    }

    private void look() {
        if (closed || names.isEmpty()) return;
        List<QueryProductDetailsParams.Product> l = new ArrayList<>();
        for (String n : names) l.add(QueryProductDetailsParams.Product.newBuilder().setProductId(n).setProductType(ProductType.INAPP).build());
        play.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(l).build(), (r, found) -> main.post(() -> {
            if (r.getResponseCode() == BillingResponseCode.OK) for (ProductDetails d : found.getProductDetailsList()) if (offer(d) != null) goods.put(d.getProductId(), d);
            String state = after;
            after = "";
            owned("", state);
        }));
    }

    private static ProductDetails.OneTimePurchaseOfferDetails offer(ProductDetails d) {
        List<ProductDetails.OneTimePurchaseOfferDetails> l = d.getOneTimePurchaseOfferDetailsList();
        return l != null && !l.isEmpty() ? l.get(0) : d.getOneTimePurchaseOfferDetails();
    }

    /** Google Play's own sheet comes up over the game. What becomes of it is heard in bought. */
    private void buy(String name) {
        ProductDetails d = goods.get(name);
        if (d == null) {
            say(name, "failed", null);
            return;
        }
        BillingFlowParams.ProductDetailsParams.Builder one = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
        String token = offer(d).getOfferToken();
        if (token != null && !token.isEmpty()) one.setOfferToken(token);
        buying = name;
        BillingResult r = play.launchBillingFlow(at, BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(one.build())).build());
        if (r.getResponseCode() != BillingResponseCode.OK) bought(r, null);
    }

    private void bought(BillingResult r, List<Purchase> l) {
        int code = r.getResponseCode();
        String name = buying;
        if (code == BillingResponseCode.OK && l != null) {
            keep(l);
            Purchase it = null;
            for (Purchase p : l) if (p.getProducts().contains(name)) it = p;
            if (it == null) {
                say("", "", l);                            // something from earlier has come through
                return;
            }
            buying = "";
            say(name, it.getPurchaseState() == Purchase.PurchaseState.PENDING ? "later" : "bought", l); // later: paid for in cash, say. Once that's through, this is called again, or back finds it
            return;
        }
        buying = "";
        if (code == BillingResponseCode.ITEM_ALREADY_OWNED) {
            owned(name, "bought");
            return;
        }
        if (code != BillingResponseCode.USER_CANCELED) Log.w("Mahjong", "not bought: " + code + " " + r.getDebugMessage());
        say(name, code == BillingResponseCode.USER_CANCELED ? "cancelled" : "failed", null);
    }

    /** Everything that belongs to this player, and then how things stand. */
    private void owned(String name, String state) {
        play.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(), (r, l) -> main.post(() -> {
            if (r.getResponseCode() != BillingResponseCode.OK) {
                say(name, "restored".equals(state) ? "unreached" : "bought".equals(state) ? "failed" : "", null);
                return;
            }
            keep(l);
            say(name, state, l);
        }));
    }

    /** Google Play wants to hear within three days that a purchase has arrived. Otherwise it gives the money back. */
    private void keep(List<Purchase> l) {
        for (Purchase p : l) if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED && !p.isAcknowledged())
            play.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), r -> {
                if (r.getResponseCode() != BillingResponseCode.OK) Log.w("Mahjong", "not acknowledged, next time again: " + r.getDebugMessage());
            });
    }

    /** What is for sale, what belongs to the player, and what became of what was asked for. */
    private void say(String name, String state, List<Purchase> l) {
        if (closed) return;
        try {
            JSONArray sale = new JSONArray(), own = new JSONArray();
            for (ProductDetails d : goods.values()) sale.put(new JSONObject().put("id", d.getProductId()).put("price", offer(d).getFormattedPrice()));
            if (l != null) for (Purchase p : l) if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED)
                for (String id : p.getProducts()) own.put(new JSONObject().put("id", id).put("at", p.getPurchaseTime()).put("proof", p.getPurchaseToken()));
            ear.tell("fromShop", new JSONObject().put("by", "play").put("goods", sale).put("owned", own).put("id", name).put("state", state).toString());
        } catch (JSONException e) { /* only words */ }
    }

    private static List<String> list(String json) {
        List<String> l = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(json);
            for (int i = 0; i < a.length(); i++) l.add(a.getString(i));
        } catch (JSONException e) { /* then there is nothing */ }
        return l;
    }
}
