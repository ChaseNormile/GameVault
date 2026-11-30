package com.gamevault.vault.repository;

import com.gamevault.vault.model.CollectionItem;
import com.gamevault.vault.model.CollectionItem.Completion;
import java.util.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface CollectionRepository extends JpaRepository<CollectionItem, Long> {
    @EntityGraph(attributePaths = "game")
    Optional<CollectionItem> findByIdAndOwnerId(long id, long ownerId);

    @EntityGraph(attributePaths = "game")
    List<CollectionItem> findByOwnerIdOrderByCreatedAtDescIdDesc(long ownerId);

    @EntityGraph(attributePaths = "game")
    @Query("""
            select c from CollectionItem c left join c.game g
            where c.ownerId = :owner
            and (lower(coalesce(g.title, c.customTitle)) like :term escape '!'
                 or lower(c.edition) like :term escape '!')
            and (:platform is null or c.platform = :platform)
            and (:completion is null or c.completion = :completion)
            order by case when :sort = 'title' then lower(coalesce(g.title, c.customTitle)) end asc,
                case when :sort = 'platform' then lower(c.platform) end asc,
                case when :sort = 'value' then c.marketValue end desc nulls last,
                case when :sort = 'oldest' then c.createdAt end asc,
                case when :sort in ('newest', 'value') then c.createdAt end desc,
                c.id desc
            """)
    Page<CollectionItem> findVisible(@Param("owner") long owner, @Param("term") String term,
            @Param("platform") String platform, @Param("completion") Completion completion,
            @Param("sort") String sort, Pageable page);

    @Query("select distinct c.platform from CollectionItem c where c.ownerId = :owner order by c.platform")
    List<String> platforms(@Param("owner") long owner);
}
