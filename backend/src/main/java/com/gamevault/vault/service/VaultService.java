package com.gamevault.vault.service;

import com.gamevault.account.AccountRepository;
import com.gamevault.vault.dto.VaultDto.*;
import com.gamevault.vault.dto.VaultMapper;
import com.gamevault.vault.model.*;
import com.gamevault.vault.model.CollectionItem.*;
import com.gamevault.vault.repository.*;
import com.gamevault.vault.service.pricing.PricingProvider;
import com.gamevault.vault.service.pricing.PricingProvider.CopyDescription;
import java.math.*;
import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class VaultService {
    private static final String MANUAL = "MANUAL";
    private final AccountRepository accounts;
    private final CollectionRepository collection;
    private final WishlistRepository wishlist;
    private final PriceRepository prices;
    private final CatalogService catalog;
    private final ValuationService valuation;
    private final Clock clock;
    private final Map<String, PricingProvider> providers;

    public VaultService(AccountRepository accounts, CollectionRepository collection, WishlistRepository wishlist,
            PriceRepository prices, CatalogService catalog, ValuationService valuation, Clock clock,
            List<PricingProvider> providers) {
        this.accounts = accounts;
        this.collection = collection;
        this.wishlist = wishlist;
        this.prices = prices;
        this.catalog = catalog;
        this.valuation = valuation;
        this.clock = clock;
        this.providers = providers.stream().collect(Collectors.toUnmodifiableMap(PricingProvider::id, Function.identity()));
    }

    public PageResult<Copy> copies(long owner, String search, String platform, Completion completion, String order,
            int page, int size) {
        if (search.length() > 255 || platform.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Search or platform filter is too long.");
        }
        if (!Set.of("newest", "oldest", "platform", "title", "value").contains(order)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported collection sort.");
        }
        String term = "%" + search.strip().toLowerCase(Locale.ROOT)
                .replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        return PageResult.of(collection.findVisible(owner, term, platform.isBlank() ? null : platform,
                completion, order, page(page, size, Sort.unsorted())).map(VaultMapper::copy));
    }

    public List<String> platforms(long owner) { return collection.platforms(owner); }
    public Copy copy(long owner, long id) { return VaultMapper.copy(ownedCopy(owner, id)); }

    public List<Price> history(long owner, long id) {
        ownedCopy(owner, id);
        return prices.findTop180ByItemIdOrderByRecordedAtDescIdDesc(id).reversed().stream()
                .map(VaultMapper::price).toList();
    }

    @Transactional
    public Copy addCopy(long owner, CopyInput input) {
        lock(owner);
        Instant now = clock.instant();
        return saveCopy(owner, new CollectionItem(owner, now), input, now);
    }

    @Transactional
    public Copy updateCopy(long owner, long id, CopyInput input) {
        lock(owner);
        return saveCopy(owner, ownedCopy(owner, id), input, clock.instant());
    }

    private Copy saveCopy(long owner, CollectionItem item, CopyInput input, Instant now) {
        boolean isNew = item.getId() == null;
        var previous = isNew ? null : description(item);
        describe(item, input.entry(), now);
        var condition = input.format() == Format.DIGITAL ? Condition.NOT_APPLICABLE : input.condition();
        var completeness = input.format() == Format.DIGITAL ? Completeness.NOT_APPLICABLE : input.completeness();
        if (input.format() == Format.PHYSICAL
                && (condition == Condition.NOT_APPLICABLE || completeness == Completeness.NOT_APPLICABLE)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Physical copies require condition and completeness.");
        }
        item.describeCopy(input.format(), condition, completeness, input.purchasePrice(), input.purchaseDate(),
                input.rating(), input.completion());
        var submitted = input.marketValue();
        if (!equalAmount(submitted, item.getMarketValue())) {
            updatePrice(item, submitted, submitted == null ? null : MANUAL, now);
        } else if (item.getPriceSource() != null && !MANUAL.equals(item.getPriceSource())
                && !description(item).equals(previous)) {
            updatePrice(item, null, null, now);
        }
        collection.saveAndFlush(item);
        valuation.snapshot(owner, now);
        return VaultMapper.copy(item);
    }

    @Transactional
    public void deleteCopy(long owner, long id) {
        lock(owner);
        collection.delete(ownedCopy(owner, id));
        collection.flush();
        valuation.snapshot(owner, clock.instant());
    }

    public Map<String, String> providers() {
        return providers.values().stream().collect(Collectors.toMap(PricingProvider::id, PricingProvider::label));
    }

    @Transactional
    public Copy quote(long owner, long id, PriceRequest request) {
        lock(owner);
        var item = ownedCopy(owner, id);
        var provider = providers.get(request.provider());
        if (provider == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown pricing provider.");
        var value = provider.estimate(description(item))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No estimate is available."));
        value = value.setScale(2, RoundingMode.HALF_UP);
        if (value.signum() < 0 || value.precision() > 12) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The pricing provider returned an invalid estimate.");
        }
        Instant now = clock.instant();
        if (updatePrice(item, value, provider.id(), now)) {
            collection.flush();
            valuation.snapshot(owner, now);
        }
        return VaultMapper.copy(item);
    }

    private boolean updatePrice(CollectionItem item, BigDecimal value, String source, Instant now) {
        if (equalAmount(value, item.getMarketValue()) && Objects.equals(source, item.getPriceSource())) return false;
        item.appraise(value, source, now);
        collection.save(item);
        prices.save(new PricePoint(item.getId(), now, value, source));
        return true;
    }

    private static boolean equalAmount(BigDecimal first, BigDecimal second) {
        return first == null || second == null ? first == second : first.compareTo(second) == 0;
    }

    private static CopyDescription description(CollectionItem item) {
        return new CopyDescription(item.getExternalId(), item.getTitle(), item.getPlatform(), item.getEdition(),
                item.getFormat(), item.getCondition(), item.getCompleteness());
    }

    public PageResult<Wish> wishes(long owner, int page, int size) {
        return PageResult.of(wishlist.findByOwnerId(owner, page(page, size,
                Sort.by(Sort.Direction.DESC, "createdAt", "id"))).map(VaultMapper::wish));
    }

    @Transactional
    public Wish addWish(long owner, WishInput input) {
        lock(owner);
        Instant now = clock.instant();
        return saveWish(new WishlistItem(owner, now), input, now);
    }

    @Transactional
    public Wish updateWish(long owner, long id, WishInput input) {
        lock(owner);
        return saveWish(ownedWish(owner, id), input, clock.instant());
    }

    private Wish saveWish(WishlistItem wish, WishInput input, Instant now) {
        describe(wish, input.entry(), now);
        wish.setPreferences(input.targetPrice(), input.priority());
        return VaultMapper.wish(wishlist.save(wish));
    }

    @Transactional
    public void deleteWish(long owner, long id) {
        lock(owner);
        wishlist.delete(ownedWish(owner, id));
    }

    @Transactional
    public Copy moveWish(long owner, long id, CopyInput input) {
        lock(owner);
        var wish = ownedWish(owner, id);
        if (!Objects.equals(wish.getExternalId(), input.entry().externalId())
                || (wish.getExternalId() == null && !wish.getTitle().equals(input.entry().title().strip()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Keep the same game when moving a wishlist entry.");
        }
        Instant now = clock.instant();
        var copy = saveCopy(owner, new CollectionItem(owner, now), input, now);
        wishlist.delete(wish);
        return copy;
    }

    private void describe(VaultEntry item, EntryInput input, Instant now) {
        item.describe(catalog.resolve(input.externalId()), input.title(), input.platform(), input.edition(), input.notes(), now);
    }

    private CollectionItem ownedCopy(long owner, long id) {
        return collection.findByIdAndOwnerId(id, owner).orElseThrow(VaultService::notFound);
    }

    private WishlistItem ownedWish(long owner, long id) {
        return wishlist.findByIdAndOwnerId(id, owner).orElseThrow(VaultService::notFound);
    }

    private void lock(long owner) { accounts.lockById(owner).orElseThrow(VaultService::notFound); }

    private static Pageable page(int page, int size, Sort sort) {
        if (page < 0 || page > 100_000 || size < 1 || size > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page or page size.");
        }
        return PageRequest.of(page, size, sort);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Entry not found.");
    }
}
