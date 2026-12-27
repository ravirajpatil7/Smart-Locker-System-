package com.smartlocker.repository;

import com.smartlocker.model.LockerRental;
import com.smartlocker.model.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface LockerRentalRepository extends JpaRepository<LockerRental, String> {

    List<LockerRental> findByUserIdOrderByBookingDateDesc(String userId);
    List<LockerRental> findByLockerId(String lockerId);
    List<LockerRental> findByBookingStatusOrderByBookingDateDesc(BookingStatus status);
    List<LockerRental> findAllByOrderByBookingDateDesc();
    long countByBookingStatus(BookingStatus status);
    long countByUserId(String userId);
    long countByUserIdAndBookingStatus(String userId, BookingStatus status);

    @Query("""
        SELECT COUNT(r) > 0 FROM LockerRental r
        WHERE r.lockerId = :lockerId
          AND r.bookingStatus IN :blockingStatuses
          AND r.startDate <= :endDate
          AND r.endDate >= :startDate
          AND (:excludeRentalId IS NULL OR r.rentalId <> :excludeRentalId)
    """)
    boolean existsOverlappingRental(
            @Param("lockerId") String lockerId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("blockingStatuses") Collection<BookingStatus> blockingStatuses,
            @Param("excludeRentalId") String excludeRentalId
    );
}
