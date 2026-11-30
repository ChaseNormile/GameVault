package com.gamevault.vault.dto;

import com.gamevault.vault.dto.VaultDto.*;
import com.gamevault.vault.model.*;

public final class VaultMapper {
    private VaultMapper() {}

    private static Entry entry(VaultEntry entry) {
        return new Entry(entry.getId(), entry.getExternalId(), entry.getTitle(), entry.getCoverUrl(),
                entry.getGenres(), entry.getPlatform(), entry.getEdition(), entry.getNotes(),
                entry.getCreatedAt(), entry.getUpdatedAt());
    }

    public static Copy copy(CollectionItem item) {
        return new Copy(entry(item), item.getFormat(), item.getCondition(), item.getCompleteness(),
                item.getPurchasePrice(), item.getPurchaseDate(), item.getMarketValue(), item.getPriceSource(),
                item.getRating(), item.getCompletion());
    }

    public static Wish wish(WishlistItem item) {
        return new Wish(entry(item), item.getTargetPrice(), item.getPriority());
    }

    public static Price price(PricePoint point) {
        return new Price(point.getRecordedAt(), point.getMarketValue(), point.getPriceSource());
    }

    public static Snapshot snapshot(Valuation point) {
        return new Snapshot(point.getRecordedAt(), point.getMarketValue(), point.getInvested(),
                point.getValuedCount(), point.getDemoCount());
    }
}
