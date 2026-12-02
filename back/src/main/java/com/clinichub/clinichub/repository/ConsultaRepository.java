package com.clinichub.clinichub.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.clinichub.clinichub.model.entity.Consulta;

public interface ConsultaRepository extends JpaRepository<Consulta, Long> {

    boolean existsByPacienteIdAndDataBetweenAndMotivoCancelamentoIsNull(
            Long idPaciente,
            LocalDateTime primeiroHorario,
            LocalDateTime ultimoHorario
    );

    boolean existsByPacienteIdAndDataBetweenAndMotivoCancelamentoIsNullAndIdNot(
            Long idPaciente,
            LocalDateTime primeiroHorario,
            LocalDateTime ultimoHorario,
            Long idIgnorado
    );

    boolean existsByMedicoIdAndDataGreaterThanAndDataLessThanAndMotivoCancelamentoIsNull(
            Long idMedico,
            LocalDateTime inicioJanela,
            LocalDateTime fimJanela
    );

    boolean existsByMedicoIdAndDataGreaterThanAndDataLessThanAndMotivoCancelamentoIsNullAndIdNot(
            Long idMedico,
            LocalDateTime inicioJanela,
            LocalDateTime fimJanela,
            Long idIgnorado
    );

    Page<Consulta> findAllByMotivoCancelamentoIsNull(Pageable paginacao);

    Page<Consulta> findAllByPacienteId(Long pacienteId, Pageable paginacao);

    Page<Consulta> findAllByMedicoId(Long medicoId, Pageable paginacao);

    List<Consulta> findAllByMedicoIdAndDataBetweenAndMotivoCancelamentoIsNull(
            Long medicoId,
            LocalDateTime inicio,
            LocalDateTime fim
    );

    List<Consulta> findAllByMotivoCancelamentoIsNull();

    List<Consulta> findAllByMotivoCancelamentoIsNullAndConcluidaFalse();

    boolean existsByMedicoIdAndMotivoCancelamentoIsNullAndConcluidaFalse(Long medicoId);
}
