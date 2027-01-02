package com.android.billingclient.api;
import java.util.*;
public class ProductDetails { public static class OneTimePurchaseOfferDetails { final String p; OneTimePurchaseOfferDetails(String p) { this.p = p; } public String getFormattedPrice() { return p; } public String getOfferToken() { return "offer"; } }
  final String id, price; public ProductDetails(String id, String price) { this.id = id; this.price = price; } public String getProductId() { return id; } public OneTimePurchaseOfferDetails getOneTimePurchaseOfferDetails() { return new OneTimePurchaseOfferDetails(price); } public List<OneTimePurchaseOfferDetails> getOneTimePurchaseOfferDetailsList() { return Collections.singletonList(getOneTimePurchaseOfferDetails()); } }
