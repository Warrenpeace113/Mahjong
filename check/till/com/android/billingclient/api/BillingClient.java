package com.android.billingclient.api;
import java.util.*;
/** Google Play as far as the game uses it. What it does next is up to Till. */
public class BillingClient {
  public static class BillingResponseCode { public static final int OK = 0, USER_CANCELED = 1, SERVICE_UNAVAILABLE = 2, BILLING_UNAVAILABLE = 3, ERROR = 6, ITEM_ALREADY_OWNED = 7; } public static class ProductType { public static final String INAPP = "inapp"; }
  public interface Found { void onProductDetailsResponse(BillingResult r, QueryProductDetailsResult q); } public interface Mine { void onQueryPurchasesResponse(BillingResult r, List<Purchase> l); } public interface Told { void onAcknowledgePurchaseResponse(BillingResult r); }
  public static BillingClient it; public int opens = 0, lists = 0, flow = 0; public boolean ready; public final List<Purchase> owned = new ArrayList<>(); public final Map<String, String> goods = new LinkedHashMap<>(); public int calls; public PurchasesUpdatedListener ear; public String asked = "";
  public static class Builder { final BillingClient c = it = new BillingClient(); boolean p; public Builder setListener(PurchasesUpdatedListener l) { c.ear = l; return this; } public Builder enablePendingPurchases(PendingPurchasesParams x) { p = true; return this; } public Builder enableAutoServiceReconnection() { return this; } public BillingClient build() { if (!p) throw new IllegalArgumentException("pending purchases have to be on"); return c; } }
  public static Builder newBuilder(android.content.Context c) { return new Builder(); } public boolean isReady() { return ready; } public void endConnection() { ready = false; }
  public void startConnection(BillingClientStateListener l) { calls++; ready = opens == 0; l.onBillingSetupFinished(new BillingResult(opens)); }
  public void queryProductDetailsAsync(QueryProductDetailsParams q, Found f) { List<ProductDetails> l = new ArrayList<>(); for (QueryProductDetailsParams.Product p : q.l) if (goods.containsKey(p.id)) l.add(new ProductDetails(p.id, goods.get(p.id))); f.onProductDetailsResponse(new BillingResult(0), new QueryProductDetailsResult(l)); }
  public void queryPurchasesAsync(QueryPurchasesParams q, Mine m) { m.onQueryPurchasesResponse(new BillingResult(lists), lists == 0 ? new ArrayList<>(owned) : new ArrayList<>()); }
  public BillingResult launchBillingFlow(android.app.Activity a, BillingFlowParams p) { asked = p.l.get(0).d.id; return new BillingResult(flow); }
  public void acknowledgePurchase(AcknowledgePurchaseParams p, Told t) { for (Purchase x : owned) if (x.getPurchaseToken().equals(p.t)) x.told = true; t.onAcknowledgePurchaseResponse(new BillingResult(0)); }
}
