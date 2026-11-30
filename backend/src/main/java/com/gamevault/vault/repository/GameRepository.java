package com.gamevault.vault.repository;

import com.gamevault.vault.model.Game;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface GameRepository extends JpaRepository<Game, Long> {
    @Modifying
    @Query(value = """
            insert into games(external_id, title, cover_url, genres)
            values (:id, :title, :cover, cast(:genres as jsonb)) on conflict (external_id) do nothing
            """, nativeQuery = true)
    void insertIfMissing(@Param("id") long id, @Param("title") String title,
            @Param("cover") String cover, @Param("genres") String genres);
}
