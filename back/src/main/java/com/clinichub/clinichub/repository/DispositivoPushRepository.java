package com.clinichub.clinichub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinichub.clinichub.model.entity.DispositivoPush;

public interface DispositivoPushRepository extends JpaRepository<DispositivoPush, Long> {
    Optional<DispositivoPush> findByToken(String token);
    List<DispositivoPush> findAllByUsuarioId(Long usuarioId);
}
