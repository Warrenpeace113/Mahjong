package com.android.billingclient.api;
public class BillingResult { final int c; public BillingResult(int c) { this.c = c; } public int getResponseCode() { return c; } public String getDebugMessage() { return "code " + c; } }
