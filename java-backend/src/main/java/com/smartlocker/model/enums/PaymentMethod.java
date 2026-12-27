package com.smartlocker.model.enums;

public enum PaymentMethod {
    CAMPUS_CARD("Campus Card"),
    UPI_INSTANT("UPI / Instant"),
    CREDIT_CARD("Credit Card"),
    NET_BANKING("Net Banking");

    private final String displayName;

    PaymentMethod(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
