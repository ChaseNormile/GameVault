package com.gamevault.vault.service;

import com.gamevault.vault.model.CollectionItem;
import com.gamevault.vault.model.CollectionItem.*;
import com.gamevault.vault.service.pricing.DemoPricingProvider;
import com.gamevault.vault.service.pricing.PricingProvider.CopyDescription;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ValuationServiceTest {
    @Test
    void comparesOnlyMatchedCostsAndValuesAndExcludesDemoQuotes() {
        var totals = ValuationService.summarize(List.of(
                copy("20", "30", "MANUAL"), copy("25", null, null),
                copy(null, "15", "MANUAL"), copy("10", "99", "DEMO")));
        assertEquals(new BigDecimal("45"), totals.market());
        assertEquals(new BigDecimal("55"), totals.invested());
        assertEquals(new BigDecimal("10"), totals.gain());
        assertEquals(new BigDecimal("50.00"), totals.percentage());
        assertEquals(2, totals.valued());
        assertEquals(1, totals.comparable());
        assertEquals(1, totals.demoCount());
    }

    @Test
    void knownZeroCostHasGainButNoPercentage() {
        var totals = ValuationService.summarize(List.of(copy("0", "25", "MANUAL")));
        assertEquals(new BigDecimal("25"), totals.gain());
        assertNull(totals.percentage());
        assertNull(ValuationService.summarize(List.of()).gain());
    }

    @Test
    void demonstrationQuoteAdjustsForConditionAndCompleteness() {
        var provider = new DemoPricingProvider();
        var sealed = new CopyDescription(12L, "Example Game", "SNES", "Standard", Format.PHYSICAL,
                Condition.NEW, Completeness.SEALED);
        var loose = new CopyDescription(12L, "Example Game", "SNES", "Standard", Format.PHYSICAL,
                Condition.POOR, Completeness.LOOSE);
        assertTrue(provider.estimate(sealed).orElseThrow().compareTo(provider.estimate(loose).orElseThrow()) > 0);
        assertEquals(provider.estimate(sealed), provider.estimate(sealed));
        assertEquals("Demonstration only", provider.label());
    }

    private CollectionItem copy(String cost, String value, String source) {
        var item = new CollectionItem(1, Instant.EPOCH);
        item.describeCopy(Format.PHYSICAL, Condition.GOOD, Completeness.LOOSE,
                cost == null ? null : new BigDecimal(cost), null, null, Completion.NOT_STARTED);
        item.appraise(value == null ? null : new BigDecimal(value), source, Instant.EPOCH);
        return item;
    }
}
