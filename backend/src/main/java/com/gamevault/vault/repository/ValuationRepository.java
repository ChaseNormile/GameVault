package com.gamevault.vault.repository;

import com.gamevault.vault.model.Valuation;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ValuationRepository extends JpaRepository<Valuation, Long> {
    List<Valuation> findTop180ByOwnerIdOrderByRecordedAtDescIdDesc(long ownerId);
}
