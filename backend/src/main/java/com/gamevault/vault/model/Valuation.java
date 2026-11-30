package com.gamevault.vault.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "collection_valuations")
public class Valuation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private long ownerId;
    private Instant recordedAt;
    private BigDecimal marketValue;
    private BigDecimal invested;
    private long valuedCount;
    private long demoCount;

    protected Valuation() {}
    public Valuation(long ownerId, Instant recordedAt, BigDecimal marketValue, BigDecimal invested,
            long valuedCount, long demoCount) {
        this.ownerId = ownerId;
        this.recordedAt = recordedAt;
        this.marketValue = marketValue;
        this.invested = invested;
        this.valuedCount = valuedCount;
        this.demoCount = demoCount;
    }

    public Instant getRecordedAt() { return recordedAt; }
    public BigDecimal getMarketValue() { return marketValue; }
    public BigDecimal getInvested() { return invested; }
    public long getValuedCount() { return valuedCount; }
    public long getDemoCount() { return demoCount; }
}
