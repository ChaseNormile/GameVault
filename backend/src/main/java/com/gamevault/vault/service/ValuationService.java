package com.gamevault.vault.service;

import com.gamevault.vault.dto.VaultDto.Dashboard;
import com.gamevault.vault.dto.VaultMapper;
import com.gamevault.vault.model.*;
import com.gamevault.vault.repository.*;
import com.gamevault.vault.service.pricing.DemoPricingProvider;
import java.math.*;
import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ValuationService {
    private final CollectionRepository collection;
    private final ValuationRepository valuations;

    public ValuationService(CollectionRepository collection, ValuationRepository valuations) {
        this.collection = collection;
        this.valuations = valuations;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Dashboard dashboard(long owner) {
        var copies = collection.findByOwnerIdOrderByCreatedAtDescIdDesc(owner);
        var totals = summarize(copies);
        var history = valuations.findTop180ByOwnerIdOrderByRecordedAtDescIdDesc(owner);
        return new Dashboard(copies.size(), totals.valued(), totals.purchases(), totals.comparable(),
                totals.demoCount(), totals.market(), totals.invested(), totals.gain(), totals.percentage(),
                copies.stream().filter(ValuationService::isValued)
                        .max(Comparator.comparing(CollectionItem::getMarketValue)).map(VaultMapper::copy).orElse(null),
                copies.stream().limit(5).map(VaultMapper::copy).toList(),
                copies.stream().filter(copy -> copy.getCompletion() == CollectionItem.Completion.PLAYING)
                        .limit(5).map(VaultMapper::copy).toList(),
                group(copies, CollectionItem::getPlatform),
                copies.stream().flatMap(copy -> copy.getGenres().isEmpty()
                                ? java.util.stream.Stream.of("Uncategorized") : copy.getGenres().stream().distinct())
                        .collect(Collectors.groupingBy(Function.identity(), TreeMap::new, Collectors.counting())),
                group(copies, item -> item.getCompletion().name()), history.reversed().stream()
                        .map(VaultMapper::snapshot).toList());
    }

    void snapshot(long owner, Instant now) {
        var totals = summarize(collection.findByOwnerIdOrderByCreatedAtDescIdDesc(owner));
        valuations.save(new Valuation(owner, now, totals.market(), totals.invested(), totals.valued(), totals.demoCount()));
    }

    private static Map<String, Long> group(List<CollectionItem> copies, Function<CollectionItem, String> classifier) {
        return copies.stream().collect(Collectors.groupingBy(classifier, TreeMap::new, Collectors.counting()));
    }

    static Totals summarize(List<CollectionItem> copies) {
        BigDecimal market = BigDecimal.ZERO;
        BigDecimal invested = BigDecimal.ZERO;
        BigDecimal comparableMarket = BigDecimal.ZERO;
        BigDecimal comparableCost = BigDecimal.ZERO;
        long valued = 0;
        long purchases = 0;
        long comparable = 0;
        long demoCount = 0;
        for (var copy : copies) {
            var cost = copy.getPurchasePrice();
            var value = copy.getMarketValue();
            boolean genuine = isValued(copy);
            if (DemoPricingProvider.ID.equals(copy.getPriceSource())) demoCount++;
            if (genuine) {
                market = market.add(value);
                valued++;
            }
            if (cost != null) {
                invested = invested.add(cost);
                purchases++;
            }
            if (genuine && cost != null) {
                comparableMarket = comparableMarket.add(value);
                comparableCost = comparableCost.add(cost);
                comparable++;
            }
        }
        BigDecimal gain = comparable == 0 ? null : comparableMarket.subtract(comparableCost);
        BigDecimal percentage = comparableCost.signum() == 0 ? null
                : gain.movePointRight(2).divide(comparableCost, 2, RoundingMode.HALF_UP);
        return new Totals(market, invested, gain, percentage, valued, purchases, comparable, demoCount);
    }

    private static boolean isValued(CollectionItem item) {
        return item.getMarketValue() != null && !DemoPricingProvider.ID.equals(item.getPriceSource());
    }

    record Totals(BigDecimal market, BigDecimal invested, BigDecimal gain, BigDecimal percentage,
            long valued, long purchases, long comparable, long demoCount) {}
}
