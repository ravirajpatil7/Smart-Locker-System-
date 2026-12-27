package com.smartlocker.model;

import com.smartlocker.model.enums.LockerSize;
import com.smartlocker.model.enums.LockerStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(name = "lockers")
public class Locker {

    @Id
    @Column(name = "locker_id", length = 32, nullable = false)
    private String lockerId;

    @Column(name = "locker_number", nullable = false, unique = true, length = 32)
    private String lockerNumber;

    @Column(nullable = false, length = 120)
    private String location;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private LockerSize size;

    /** Daily rental rate in Indian Rupees (INR). */
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private LockerStatus status;

    @Column(nullable = false, length = 500)
    private String description;

    public Locker() {
    }

    public Locker(String lockerId, String lockerNumber, String location, LockerSize size,
                  BigDecimal price, LockerStatus status, String description) {
        this.lockerId = lockerId;
        this.lockerNumber = lockerNumber;
        this.location = location;
        this.size = size;
        this.price = price;
        this.status = status;
        this.description = description;
    }

    public String getLockerId() { return lockerId; }
    public void setLockerId(String lockerId) { this.lockerId = lockerId; }

    public String getLockerNumber() { return lockerNumber; }
    public void setLockerNumber(String lockerNumber) { this.lockerNumber = lockerNumber; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public LockerSize getSize() { return size; }
    public void setSize(LockerSize size) { this.size = size; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public LockerStatus getStatus() { return status; }
    public void setStatus(LockerStatus status) { this.status = status; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
