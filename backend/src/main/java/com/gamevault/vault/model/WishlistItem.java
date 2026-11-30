package com.gamevault.vault.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "wishlist_items")
public class WishlistItem extends VaultEntry {
    public enum Priority { LOW, NORMAL, HIGH }
    private BigDecimal targetPrice;
    @Enumerated(EnumType.STRING) private Priority priority;

    protected WishlistItem() {}
    public WishlistItem(long owner, Instant now) { super(owner, now); }

    public void setPreferences(BigDecimal targetPrice, Priority priority) {
        this.targetPrice = targetPrice;
        this.priority = priority;
    }

    public BigDecimal getTargetPrice() { return targetPrice; }
    public Priority getPriority() { return priority; }
}
