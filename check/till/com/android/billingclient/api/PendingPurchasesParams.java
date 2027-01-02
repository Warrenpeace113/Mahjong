package com.android.billingclient.api;
public class PendingPurchasesParams { public static class Builder { boolean one; public Builder enableOneTimeProducts() { one = true; return this; } public PendingPurchasesParams build() { if (!one) throw new IllegalArgumentException(); return new PendingPurchasesParams(); } } public static Builder newBuilder() { return new Builder(); } }
