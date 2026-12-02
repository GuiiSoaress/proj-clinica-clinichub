package com.clinichub.clinichub.model.dto;

import java.time.LocalDateTime;

import com.clinichub.clinichub.model.entity.Consulta;

public record DadosItemAgendaClinica(
    Long id,
    Long medicoId,
    String medicoNome,
    String especialidade,
    String pacienteNome,
    LocalDateTime dataHora,
    int duracaoMinutos,
    String unidade,
    String status
) {
    public DadosItemAgendaClinica(Consulta consulta) {
        this(
            consulta.getId(),
            consulta.getMedico().getId(),
            consulta.getMedico().getNome(),
            consulta.getMedico().getEspecialidade() != null ? consulta.getMedico().getEspecialidade().name() : "",
            consulta.getPaciente().getNome(),
            consulta.getData(),
            60,
            "Clínica Centro",
            consulta.getMotivoCancelamento() != null ? "cancelada" : "proxima"
        );
    }
}
