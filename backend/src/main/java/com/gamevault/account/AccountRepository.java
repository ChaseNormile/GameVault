package com.gamevault.account;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface AccountRepository extends JpaRepository<Account, Long> {
    Optional<Account> findByEmail(String email);

    @Modifying
    @org.springframework.transaction.annotation.Transactional
    @Query(value = """
            insert into accounts(email, password_hash) values (:email, :hash)
            on conflict (email) do nothing
            """, nativeQuery = true)
    int register(@Param("email") String email, @Param("hash") String hash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.id = :id")
    Optional<Account> lockById(@Param("id") long id);
}
