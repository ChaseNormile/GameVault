package com.gamevault.vault.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "price_history")
public class PricePoint {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private long itemId;
    private Instant recordedAt;
    private BigDecimal marketValue;
    private String priceSource;

    protected PricePoint() {}
    public PricePoint(long itemId, Instant recordedAt, BigDecimal marketValue, String priceSource) {
        this.itemId = itemId;
        this.recordedAt = recordedAt;
        this.marketValue = marketValue;
        this.priceSource = priceSource;
    }

    public Instant getRecordedAt() { return recordedAt; }
    public BigDecimal getMarketValue() { return marketValue; }
    public String getPriceSource() { return priceSource; }
}
