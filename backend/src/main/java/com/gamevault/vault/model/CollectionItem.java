package com.gamevault.vault.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.*;

@Entity
@Table(name = "collection_items")
public class CollectionItem extends VaultEntry {
    public enum Format { PHYSICAL, DIGITAL }
    public enum Condition { NEW, LIKE_NEW, GOOD, FAIR, POOR, NOT_APPLICABLE }
    public enum Completeness { LOOSE, COMPLETE_IN_BOX, SEALED, NOT_APPLICABLE }
    public enum Completion { NOT_STARTED, PLAYING, COMPLETED, ABANDONED }

    @Enumerated(EnumType.STRING) private Format format;
    @Enumerated(EnumType.STRING) private Condition condition;
    @Enumerated(EnumType.STRING) private Completeness completeness;
    private BigDecimal purchasePrice;
    private LocalDate purchaseDate;
    private BigDecimal marketValue;
    private String priceSource;
    private Integer rating;
    @Enumerated(EnumType.STRING) private Completion completion;

    protected CollectionItem() {}
    public CollectionItem(long owner, Instant now) { super(owner, now); }

    public void describeCopy(Format format, Condition condition, Completeness completeness,
            BigDecimal purchasePrice, LocalDate purchaseDate, Integer rating, Completion completion) {
        this.format = format;
        this.condition = condition;
        this.completeness = completeness;
        this.purchasePrice = purchasePrice;
        this.purchaseDate = purchaseDate;
        this.rating = rating;
        this.completion = completion;
    }

    public void appraise(BigDecimal marketValue, String priceSource, Instant now) {
        this.marketValue = marketValue;
        this.priceSource = priceSource;
        touch(now);
    }

    public Format getFormat() { return format; }
    public Condition getCondition() { return condition; }
    public Completeness getCompleteness() { return completeness; }
    public BigDecimal getPurchasePrice() { return purchasePrice; }
    public LocalDate getPurchaseDate() { return purchaseDate; }
    public BigDecimal getMarketValue() { return marketValue; }
    public String getPriceSource() { return priceSource; }
    public Integer getRating() { return rating; }
    public Completion getCompletion() { return completion; }
}
