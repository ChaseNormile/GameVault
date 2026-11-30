package com.gamevault.vault.service.pricing;

import com.gamevault.vault.model.CollectionItem.*;
import java.math.BigDecimal;
import java.util.Optional;

public interface PricingProvider {
    String id();
    String label();

    Optional<BigDecimal> estimate(CopyDescription copy);

    record CopyDescription(Long externalId, String title, String platform, String edition,
            Format format, Condition condition, Completeness completeness) {}
}
