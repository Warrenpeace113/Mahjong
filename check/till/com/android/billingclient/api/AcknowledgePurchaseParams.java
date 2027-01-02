package com.android.billingclient.api;
public class AcknowledgePurchaseParams { String t; public static class Builder { final AcknowledgePurchaseParams p = new AcknowledgePurchaseParams(); public Builder setPurchaseToken(String t) { p.t = t; return this; } public AcknowledgePurchaseParams build() { return p; } } public static Builder newBuilder() { return new Builder(); } }
