package com.smartlocker.repository;

import com.smartlocker.model.Locker;
import com.smartlocker.model.enums.LockerSize;
import com.smartlocker.model.enums.LockerStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface LockerRepository extends JpaRepository<Locker, String> {
    Optional<Locker> findByLockerNumberIgnoreCase(String lockerNumber);
    boolean existsByLockerNumberIgnoreCase(String lockerNumber);
    long countByStatus(LockerStatus status);

    @Query("""
        SELECT l FROM Locker l
        WHERE (:location IS NULL OR LOWER(l.location) = LOWER(:location))
          AND (:size IS NULL OR l.size = :size)
          AND (:status IS NULL OR l.status = :status)
          AND (:minPrice IS NULL OR l.price >= :minPrice)
          AND (:maxPrice IS NULL OR l.price <= :maxPrice)
          AND (:query IS NULL OR LOWER(l.lockerNumber) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(l.lockerId) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(l.location) LIKE LOWER(CONCAT('%', :query, '%')))
        ORDER BY l.lockerNumber ASC
    """)
    List<Locker> searchLockers(
            @Param("location") String location,
            @Param("size") LockerSize size,
            @Param("status") LockerStatus status,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice,
            @Param("query") String query
    );
}
