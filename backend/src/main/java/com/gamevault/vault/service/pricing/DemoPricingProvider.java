package com.gamevault.vault.service.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;
import java.util.Optional;
import org.springframework.stereotype.Component;

@Component
public class DemoPricingProvider implements PricingProvider {
    public static final String ID = "DEMO";
    @Override public String id() { return ID; }
    @Override public String label() { return "Demonstration only"; }

    @Override
    public Optional<BigDecimal> estimate(CopyDescription copy) {
        int base = 12 + Math.floorMod(Objects.hash(copy.title(), copy.platform(), copy.edition()), 40);
        double condition = switch (copy.condition()) {
            case NEW, NOT_APPLICABLE -> 1.0;
            case LIKE_NEW -> 0.9;
            case GOOD -> 0.75;
            case FAIR -> 0.55;
            case POOR -> 0.35;
        };
        double completeness = switch (copy.completeness()) {
            case SEALED -> 1.5;
            case COMPLETE_IN_BOX, NOT_APPLICABLE -> 1.0;
            case LOOSE -> 0.65;
        };
        return Optional.of(BigDecimal.valueOf(base * condition * completeness).setScale(2, RoundingMode.HALF_UP));
    }
}
