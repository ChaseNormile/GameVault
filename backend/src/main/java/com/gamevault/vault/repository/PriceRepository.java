package com.gamevault.vault.repository;

import com.gamevault.vault.model.PricePoint;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PriceRepository extends JpaRepository<PricePoint, Long> {
    List<PricePoint> findTop180ByItemIdOrderByRecordedAtDescIdDesc(long itemId);
}
