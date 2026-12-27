package com.smartlocker.model.enums;

import java.math.BigDecimal;

public enum LockerSize {
    SMALL("Small", new BigDecimal("30.00")),
    MEDIUM("Medium", new BigDecimal("50.00")),
    LARGE("Large", new BigDecimal("80.00")),
    EXTRA_LARGE("Extra Large", new BigDecimal("120.00"));

    private final String displayName;
    private final BigDecimal defaultDailyRateInr;

    LockerSize(String displayName, BigDecimal defaultDailyRateInr) {
        this.displayName = displayName;
        this.defaultDailyRateInr = defaultDailyRateInr;
    }

    public String getDisplayName() {
        return displayName;
    }

    public BigDecimal getDefaultDailyRateInr() {
        return defaultDailyRateInr;
    }
}
