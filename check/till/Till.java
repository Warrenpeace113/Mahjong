package com.warrenpeace113.mahjong;

import android.app.Activity;
import android.os.Handler;
import com.android.billingclient.api.*;
import java.util.*;

/** Does the app from Google Play tell its page the right things about the shop? With a stand-in for Google Play: check/till.sh */
public class Till {
    static final List<String> said = new ArrayList<>();
    static int n;

    static void ok(String what, boolean yes) { if (!yes) { System.out.println("FAILED " + what + "\n  " + said); System.exit(1); } n++; System.out.println("ok  " + what); }
    static String last() { Handler.run(); return said.isEmpty() ? "" : said.get(said.size() - 1); }
    static String goods = "[\"tiles_deco\",\"mat_onyx\"]";
    static Outlet open() { said.clear(); return new Outlet(new Activity(), (w, j) -> said.add(w + " " + j)); }
    static void answer(int code, Purchase... l) { BillingClient.it.ear.onPurchasesUpdated(new BillingResult(code), l.length == 0 ? null : Arrays.asList(l)); }

    public static void main(String[] x) {
        Outlet o = open(); BillingClient g = BillingClient.it; g.goods.put("tiles_deco", "$1.99"); g.goods.put("mat_onyx", "$0.99");
        o.shop("goods", goods); String s = last();
        ok("what is for sale, with its prices", s.contains("fromShop") && s.contains("{\"id\":\"tiles_deco\",\"price\":\"$1.99\"}") && s.contains("\"owned\":[]"));
        o.shop("buy", "tiles_deco"); Handler.run(); ok("the sheet for the right one comes up", g.asked.equals("tiles_deco")); answer(1); s = last(); ok("changed their mind", s.contains("\"id\":\"tiles_deco\",\"state\":\"cancelled\""));
        o.shop("buy", "tiles_deco"); Handler.run(); answer(6); ok("something went wrong", last().contains("\"state\":\"failed\""));
        g.flow = 3; o.shop("buy", "tiles_deco"); ok("the sheet doesn't come up", last().contains("\"id\":\"tiles_deco\",\"state\":\"failed\"")); g.flow = 0;
        o.shop("buy", "nothing_like_it"); ok("not for sale", last().contains("\"id\":\"nothing_like_it\",\"state\":\"failed\""));
        Purchase p = new Purchase("tiles_deco", Purchase.PurchaseState.PURCHASED); g.owned.add(p); o.shop("buy", "tiles_deco"); Handler.run(); answer(0, p); s = last(); ok("bought, and Google hears that it has arrived", s.contains("\"id\":\"tiles_deco\",\"state\":\"bought\"") && s.contains("\"owned\":[{\"id\":\"tiles_deco\"") && p.told);
        Purchase q = new Purchase("mat_onyx", Purchase.PurchaseState.PENDING); g.owned.add(q); o.shop("buy", "mat_onyx"); Handler.run(); answer(0, q); s = last(); ok("paid for in cash: not theirs yet, and not confirmed", s.contains("\"id\":\"mat_onyx\",\"state\":\"later\"") && !s.contains("\"owned\":[{\"id\":\"mat_onyx\"") && !q.told);
        said.clear(); q.state = Purchase.PurchaseState.PURCHASED; answer(0, q); s = last(); ok("the cash has arrived while the game is open", s.contains("\"id\":\"\",\"state\":\"\"") && s.contains("\"id\":\"mat_onyx\",\"at\":5") && q.told);
        q.told = false; said.clear(); o.back(); s = last(); ok("or while it was away", s.contains("\"id\":\"mat_onyx\",\"at\":5") && s.contains("\"id\":\"tiles_deco\",\"at\":5") && q.told);
        o.shop("buy", "tiles_deco"); Handler.run(); answer(7); s = last(); ok("they have it already", s.contains("\"id\":\"tiles_deco\",\"state\":\"bought\"") && s.contains("\"owned\":[{\"id\":\"tiles_deco\""));
        o.shop("buy", "tiles_deco"); Handler.run(); said.clear(); answer(0, q); ok("something from earlier comes through in the middle of it", last().contains("\"id\":\"\",\"state\":\"\"")); answer(1); ok("and the other one is still answered", last().contains("\"id\":\"tiles_deco\",\"state\":\"cancelled\""));
        o.shop("restore", ""); ok("restored", last().contains("\"state\":\"restored\"")); g.lists = 2; o.shop("restore", ""); ok("Google Play doesn't answer", last().contains("\"state\":\"unreached\"")); g.lists = 0;
        o.close(); said.clear(); o.shop("goods", goods); o.back(); ok("nothing more once the app is closed", last().isEmpty());

        o = open(); g = BillingClient.it; g.opens = 3; o.shop("goods", goods); ok("without Google Play nothing is said", last().isEmpty()); o.shop("restore", ""); ok("only when asked", last().contains("unreached")); o.shop("buy", "tiles_deco"); ok("and nothing can be bought", last().contains("\"state\":\"failed\""));
        g.opens = 0; g.goods.put("tiles_deco", "$1.99"); said.clear(); o.back(); ok("and it's there as soon as Google Play is", last().contains("$1.99")); ok("a friend gets a link", o.gift().said.equals("https://play.google.com/store/apps/details?id=com.greyhaveninteractive.mahjong"));
        System.out.println(n + " checks passed");
    }
}
