package com.acme.hrm.security.repository;

import com.acme.hrm.security.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email); // අලුතින් එකතු කළා
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
    Optional<User> findByEmployeeId(Long employeeId);
}