package com.gamevault.vault.dto;

import com.gamevault.vault.model.CollectionItem.*;
import com.gamevault.vault.model.WishlistItem.Priority;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;

public final class VaultDto {
    private VaultDto() {}

    public record EntryInput(@Positive Long externalId, @Size(max = 255) String title,
            @NotBlank @Size(max = 120) String platform, @NotBlank @Size(max = 120) String edition,
            @Size(max = 2000) String notes) {
        @AssertTrue(message = "requires either a catalog game or a custom title")
        public boolean isGameSpecified() {
            return (externalId != null) != (title != null && !title.isBlank());
        }
    }

    public record CopyInput(@NotNull @Valid EntryInput entry, @NotNull Format format,
            @NotNull Condition condition, @NotNull Completeness completeness,
            @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal purchasePrice,
            @PastOrPresent LocalDate purchaseDate,
            @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal marketValue,
            @Min(1) @Max(10) Integer rating, @NotNull Completion completion) {}

    public record WishInput(@NotNull @Valid EntryInput entry,
            @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal targetPrice,
            @NotNull Priority priority) {}

    public record PriceRequest(@NotBlank @Size(max = 40) String provider) {}

    public record Entry(long id, Long externalId, String title, String coverUrl, List<String> genres,
            String platform, String edition, String notes, Instant createdAt, Instant updatedAt) {}
    public record Copy(Entry entry, Format format, Condition condition, Completeness completeness,
            BigDecimal purchasePrice, LocalDate purchaseDate, BigDecimal marketValue, String priceSource,
            Integer rating, Completion completion) {}
    public record Wish(Entry entry, BigDecimal targetPrice, Priority priority) {}
    public record Price(Instant recordedAt, BigDecimal marketValue, String priceSource) {}
    public record Snapshot(Instant recordedAt, BigDecimal marketValue, BigDecimal invested,
            long valuedCount, long demoCount) {}

    public record PageResult<T>(List<T> items, int page, int pages, long total) {
        public static <T> PageResult<T> of(Page<T> page) {
            return new PageResult<>(page.getContent(), page.getNumber(), page.getTotalPages(), page.getTotalElements());
        }
    }

    public record Dashboard(long owned, long valued, long withPurchasePrice, long comparable, long demoCount,
            BigDecimal marketValue, BigDecimal invested, BigDecimal gain, BigDecimal percentage,
            Copy mostValuable, List<Copy> recentlyAdded, List<Copy> playing, Map<String, Long> platforms,
            Map<String, Long> genres, Map<String, Long> completion, List<Snapshot> history) {}
}
