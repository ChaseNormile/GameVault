package com.gamevault.vault.repository;

import com.gamevault.vault.model.WishlistItem;
import java.util.Optional;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;

public interface WishlistRepository extends JpaRepository<WishlistItem, Long> {
    @EntityGraph(attributePaths = "game")
    Optional<WishlistItem> findByIdAndOwnerId(long id, long ownerId);

    @EntityGraph(attributePaths = "game")
    Page<WishlistItem> findByOwnerId(long ownerId, Pageable page);
}
