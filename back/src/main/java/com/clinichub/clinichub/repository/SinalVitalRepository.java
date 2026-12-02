package com.clinichub.clinichub.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinichub.clinichub.model.entity.SinalVital;

public interface SinalVitalRepository extends JpaRepository<SinalVital, Long> {
    Optional<SinalVital> findTopByConsultaIdOrderByRegistradoEmDesc(Long consultaId);
}
